"""Live meeting bot admission, audio capture storage, and real-time WebSocket transcription."""

from __future__ import annotations

import asyncio
import json
import re
import uuid
from datetime import datetime, timezone
from pathlib import Path

from fastapi import (
    APIRouter,
    Depends,
    File,
    Form,
    HTTPException,
    UploadFile,
    WebSocket,
    WebSocketDisconnect,
    status,
)
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session

from app.database import get_db
from app.routers.meetings import _persist_new_meeting, _serialize_meeting_detail
from app.schemas import (
    LiveFinishSegment,
    LiveSessionCreate,
    LiveSessionFinish,
    LiveSessionRead,
    MeetingDetail,
    MeetSyncPayload,
    PlatformType,
)
from app.services.emailer import send_meeting_summary_email
from app.services.parser import ParsedSegment
from app.services.transcriber import assign_remote_speaker, transcribe_audio_bytes

router = APIRouter(prefix="/api/live", tags=["live"])

MEDIA_DIR = Path(__file__).resolve().parent.parent.parent / "media"
MEDIA_DIR.mkdir(parents=True, exist_ok=True)

_LIVE_SESSIONS: dict[str, dict] = {}
_ACTIVE_WS: dict[str, set[WebSocket]] = {}
_LATEST_SESSION_ID: str | None = None

_BOT_STREAM_SCRIPT: list[tuple[str, str]] = [
    (
        "Alex Morgan",
        "Hey everyone, thanks for joining! We just admitted Fred Notetaker from the waiting room to take notes.",
    ),
    (
        "Sarah Chen",
        "Let's review our Q4 milestone status. Live WebSocket transcription latency is under 90 milliseconds and action item detection is active.",
    ),
    (
        "Marcus Vance",
        "On the frontend, I finalized the meeting notes panel and automatic email summary delivery so everyone gets the recap right after the call.",
    ),
    (
        "Priya Nair",
        "I will review the mobile transcript layout and share final design sign-off before tomorrow's release.",
    ),
    (
        "Alex Morgan",
        "Sounds great. Sarah, please run the final load test this afternoon and update the team checklist.",
    ),
    (
        "Sarah Chen",
        "Will do—I'll run the benchmark today and send the metrics summary to the team.",
    ),
]


def _detect_platform(meeting_url: str, explicit: PlatformType | None) -> PlatformType:
    if explicit is not None:
        return explicit
    url = meeting_url.lower()
    if "meet.google.com" in url:
        return "google_meet"
    if "teams.microsoft.com" in url or "teams.live.com" in url:
        return "teams"
    if "zoom.us" in url or "zoom.com" in url:
        return "zoom"
    return "zoom"


def _to_session_read(session: dict) -> LiveSessionRead:
    return LiveSessionRead(
        id=session["id"],
        title=session["title"],
        meeting_url=session["meeting_url"],
        platform=session["platform"],
        bot_name=session["bot_name"],
        mode=session["mode"],
        status=session["status"],
        admitted=bool(session.get("admitted", False)),
        host_meet_muted=bool(session.get("host_meet_muted", True)),
        meet_connected=bool(session.get("meet_connected", False)),
        meet_captions_active=bool(session.get("meet_captions_active", False)),
        active_remote_speaker=session.get("active_remote_speaker"),
        meet_participants=list(session.get("meet_participants", [])),
        audio_url=session.get("audio_url"),
        notify_email=session.get("notify_email"),
        auto_send_email=bool(session.get("auto_send_email", False)),
        started_at=session["started_at"],
        segments=session["segments"],
    )


@router.get("/active-session", response_model=LiveSessionRead | None)
def get_active_live_session() -> LiveSessionRead | None:
    """Return the most recent active live session so browser extensions can auto-attach."""
    if _LATEST_SESSION_ID and _LATEST_SESSION_ID in _LIVE_SESSIONS:
        return _to_session_read(_LIVE_SESSIONS[_LATEST_SESSION_ID])
    if _LIVE_SESSIONS:
        latest = list(_LIVE_SESSIONS.values())[-1]
        return _to_session_read(latest)
    return None


@router.post("/sessions", response_model=LiveSessionRead, status_code=status.HTTP_201_CREATED)
def create_live_session(payload: LiveSessionCreate) -> LiveSessionRead:
    """Create a live meeting capture / Fred bot session starting in the waiting room."""
    global _LATEST_SESSION_ID
    session_id = uuid.uuid4().hex[:12]
    platform = _detect_platform(payload.meeting_url, payload.platform)
    session_data = {
        "id": session_id,
        "title": payload.title.strip(),
        "meeting_url": payload.meeting_url.strip(),
        "platform": platform,
        "bot_name": payload.bot_name.strip(),
        "mode": payload.mode,
        "status": "waiting_room",
        "admitted": False,
        "host_meet_muted": payload.mode == "tab",
        "meet_connected": False,
        "meet_captions_active": False,
        "active_remote_speaker": None,
        "meet_participants": [],
        "audio_url": None,
        "notify_email": payload.notify_email.strip() if payload.notify_email else None,
        "auto_send_email": payload.auto_send_email,
        "started_at": datetime.now(timezone.utc),
        "participants": [p.strip() for p in payload.participants if p.strip()],
        "tags": [t.strip() for t in payload.tags if t.strip()],
        "segments": [],
        "voice_profiles": [],
    }
    _LIVE_SESSIONS[session_id] = session_data
    _LATEST_SESSION_ID = session_id
    return _to_session_read(session_data)


@router.get("/sessions/{session_id}", response_model=LiveSessionRead)
def get_live_session(session_id: str) -> LiveSessionRead:
    """Get current metadata, admission state, and captured segments for an active live session."""
    session = _LIVE_SESSIONS.get(session_id)
    if not session:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Live session not found")
    return _to_session_read(session)


@router.post("/sessions/{session_id}/admit", response_model=LiveSessionRead)
def admit_meeting_agent(session_id: str) -> LiveSessionRead:
    """Admit Fred Notetaker from the waiting room into the active meeting."""
    session = _LIVE_SESSIONS.get(session_id)
    if not session:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Live session not found")
    session["admitted"] = True
    session["status"] = "recording"
    return _to_session_read(session)


@router.post("/sessions/{session_id}/deny", response_model=LiveSessionRead)
def deny_meeting_agent(session_id: str) -> LiveSessionRead:
    """Deny or remove Fred Notetaker from the meeting waiting room."""
    session = _LIVE_SESSIONS.get(session_id)
    if not session:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Live session not found")
    session["admitted"] = False
    session["status"] = "denied"
    return _to_session_read(session)


@router.post("/sessions/{session_id}/utterance", response_model=LiveFinishSegment)
def post_live_utterance(session_id: str, payload: LiveFinishSegment) -> LiveFinishSegment:
    """REST fallback to append a live transcript utterance to the session."""
    session = _LIVE_SESSIONS.get(session_id)
    if not session:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Live session not found")
    session["segments"].append(payload)
    session["status"] = "recording"
    return payload


@router.post("/sessions/{session_id}/audio")
async def upload_live_audio(session_id: str, file: UploadFile = File(...)) -> dict[str, str]:
    """Persist recorded browser audio (.webm/.ogg/.wav) for a live session."""
    session = _LIVE_SESSIONS.get(session_id)
    if not session:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Live session not found")

    ext = "webm"
    if file.filename and "." in file.filename:
        candidate = file.filename.rsplit(".", 1)[-1].lower()
        if candidate in {"webm", "ogg", "wav", "mp3", "m4a"}:
            ext = candidate

    filename = f"{session_id}.{ext}"
    target_path = MEDIA_DIR / filename
    data = await file.read()
    target_path.write_bytes(data)

    audio_url = f"/api/live/media/{filename}"
    session["audio_url"] = audio_url
    return {"audio_url": audio_url}


@router.post("/sessions/{session_id}/transcribe-chunk")
async def transcribe_live_chunk(
    session_id: str,
    speaker_name: str = Form("auto"),
    offset_seconds: float = Form(0.0),
    remote_candidates: str = Form(""),
    file: UploadFile = File(...),
) -> dict[str, list[dict]]:
    """Transcribe a captured audio chunk with automatic multi-speaker voice clustering."""
    session = _LIVE_SESSIONS.get(session_id)
    if not session:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Live session not found")
    if session.get("status") in {"denied", "paused"}:
        return {"segments": []}

    audio_bytes = await file.read()
    requested = speaker_name.strip()
    if not requested or requested.lower() in {"auto", "other speaker"}:
        meet_active = (session.get("active_remote_speaker") or "").strip()
        if meet_active:
            clean_speaker = meet_active
        else:
            candidates = [c.strip() for c in remote_candidates.split(",") if c.strip()]
            if not candidates:
                candidates = [
                    p
                    for p in (session.get("meet_participants") or session.get("participants", []))
                    if p.strip() and p.strip().lower() not in {"navya", "other speaker"}
                ]
            profiles = session.setdefault("voice_profiles", [])
            clean_speaker = assign_remote_speaker(audio_bytes, profiles, candidates)
    else:
        clean_speaker = requested

    extracted = await asyncio.to_thread(
        transcribe_audio_bytes,
        audio_bytes,
        filename=file.filename or "chunk.wav",
        speaker_name=clean_speaker,
        offset_seconds=max(0.0, float(offset_seconds)),
    )

    created_dicts: list[dict] = []
    for item in extracted:
        seg = LiveFinishSegment(
            speaker_name=item["speaker_name"],
            start_time=item["start_time"],
            end_time=item["end_time"],
            text=item["text"],
            is_soundbite=False,
        )
        session["segments"].append(seg)
        session["status"] = "recording"
        seg_dict = seg.model_dump()
        created_dicts.append(seg_dict)
        for ws in list(_ACTIVE_WS.get(session_id, ())):
            try:
                await ws.send_json({"type": "segment", "segment": seg_dict})
            except Exception:
                pass

    return {"segments": created_dicts}


@router.post("/sessions/{session_id}/rename-speaker")
def rename_live_speaker(
    session_id: str,
    old_name: str = Form(...),
    new_name: str = Form(...),
) -> LiveSessionRead:
    """Rename an auto-detected remote speaker label across captured segments and voice clusters."""
    session = _LIVE_SESSIONS.get(session_id)
    if not session:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Live session not found")

    old_clean = old_name.strip()
    new_clean = new_name.strip()
    if not old_clean or not new_clean:
        return _to_session_read(session)

    for seg in session["segments"]:
        if seg.speaker_name == old_clean:
            seg.speaker_name = new_clean
    for prof in session.get("voice_profiles", []):
        if prof.get("label") == old_clean:
            prof["label"] = new_clean
    if new_clean not in session["participants"]:
        session["participants"].append(new_clean)
    return _to_session_read(session)


_MEET_CODE_RE = re.compile(r"^[a-z]{3}-[a-z]{4}-[a-z]{3}$", re.I)
_MEET_UI_NOISE = {
    "you",
    "meet",
    "people",
    "gemini",
    "chat",
    "activities",
    "participants",
    "audio settings",
    "video settings",
    "share screen",
    "send a reaction",
    "captions and translation",
    "hand raises",
    "raising your hand",
    "bring the call back here",
    "meeting tools",
    "meeting host",
    "ask gemini notifications",
    "gemini is available",
    "jump to the bottom",
    "drag to resize",
    "pin yourself to your main screen",
}


def _is_valid_meet_name(name: str) -> bool:
    clean = " ".join(name.strip().split())
    if len(clean) < 2 or len(clean) > 48:
        return False
    if len(clean.split()) > 4:
        return False
    lower = clean.lower()
    if lower in _MEET_UI_NOISE or _MEET_CODE_RE.match(clean):
        return False
    if any(
        bad in lower
        for bad in (
            "fireflies",
            "pin yourself",
            "others might",
            "more capturing",
            "ctrl +",
            "microphone",
            "camera",
        )
    ):
        return False
    if any(ch in clean for ch in ("•", "(", ")")) or clean.endswith("."):
        return False
    return True


@router.post("/sessions/{session_id}/meet-sync", response_model=LiveSessionRead)
async def sync_from_google_meet(session_id: str, payload: MeetSyncPayload) -> LiveSessionRead:
    """Receive real-time mute state, participant names, active speaker, and captions from Google Meet extension."""
    session = _LIVE_SESSIONS.get(session_id)
    if not session:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Live session not found")

    session["meet_connected"] = True
    if payload.host_muted is not None:
        session["host_meet_muted"] = payload.host_muted
    if payload.captions_active is not None:
        session["meet_captions_active"] = payload.captions_active
    if payload.active_remote_speaker is not None:
        clean_sp = " ".join(payload.active_remote_speaker.strip().split())
        if clean_sp and _is_valid_meet_name(clean_sp):
            session["active_remote_speaker"] = clean_sp
            if clean_sp not in session["participants"]:
                session["participants"].append(clean_sp)
    if payload.participants is not None:
        cleaned = [
            " ".join(p.strip().split())
            for p in payload.participants
            if p.strip() and _is_valid_meet_name(p)
        ]
        session["meet_participants"] = list(dict.fromkeys(cleaned))
        for p in session["meet_participants"]:
            if p not in session["participants"]:
                session["participants"].append(p)

    # Broadcast live Google Meet sync state to connected /live WebSocket clients
    state_msg = {
        "type": "meet_state",
        "meet_connected": True,
        "host_meet_muted": bool(session.get("host_meet_muted", True)),
        "meet_captions_active": bool(session.get("meet_captions_active", False)),
        "active_remote_speaker": session.get("active_remote_speaker"),
        "meet_participants": session.get("meet_participants", []),
    }
    for ws in list(_ACTIVE_WS.get(session_id, ())):
        try:
            await ws.send_json(state_msg)
        except Exception:
            pass

    if payload.caption and payload.caption.text.strip():
        cap = payload.caption
        cap_speaker = cap.speaker_name.strip()
        cap_text = cap.text.strip()
        elapsed = max(0.0, round((datetime.now(timezone.utc) - session["started_at"]).total_seconds(), 1))
        if not cap.is_final:
            for ws in list(_ACTIVE_WS.get(session_id, ())):
                try:
                    await ws.send_json(
                        {"type": "interim", "speaker_name": cap_speaker, "text": cap_text}
                    )
                except Exception:
                    pass
        else:
            start_t = cap.start_time if cap.start_time is not None else elapsed
            # Avoid duplicate consecutive identical caption lines
            last_seg = session["segments"][-1] if session["segments"] else None
            if not (
                last_seg
                and last_seg.speaker_name == cap_speaker
                and last_seg.text.strip().lower() == cap_text.lower()
            ):
                dur = max(2.0, round(len(cap_text.split()) * 0.45, 1))
                seg = LiveFinishSegment(
                    speaker_name=cap_speaker,
                    start_time=round(start_t, 1),
                    end_time=round(start_t + dur, 1),
                    text=cap_text,
                    is_soundbite=False,
                )
                session["segments"].append(seg)
                session["status"] = "recording"
                if cap_speaker not in session["participants"]:
                    session["participants"].append(cap_speaker)
                seg_dict = seg.model_dump()
                for ws in list(_ACTIVE_WS.get(session_id, ())):
                    try:
                        await ws.send_json({"type": "segment", "segment": seg_dict})
                    except Exception:
                        pass

    return _to_session_read(session)


@router.get("/media/{filename}")
def get_recorded_media(filename: str) -> FileResponse:
    """Serve recorded meeting audio files."""
    safe_name = Path(filename).name
    target = MEDIA_DIR / safe_name
    if not target.is_file():
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Audio file not found")
    return FileResponse(path=target)


@router.post("/sessions/{session_id}/finish", response_model=MeetingDetail, status_code=status.HTTP_201_CREATED)
def finish_live_session(
    session_id: str,
    payload: LiveSessionFinish,
    db: Session = Depends(get_db),
) -> MeetingDetail:
    """Finalize a live meeting, generate AI summary & action items, persist to SQLite, and optionally email summary."""
    session = _LIVE_SESSIONS.get(session_id)
    if not session:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Live session not found")

    raw_segments = list(payload.segments if payload.segments else session["segments"])
    notes_text = (payload.notes or "").strip()
    if notes_text:
        last_end = max((s.end_time for s in raw_segments), default=0.0)
        for line in notes_text.splitlines():
            clean_line = line.strip()
            if not clean_line:
                continue
            raw_segments.append(
                LiveFinishSegment(
                    speaker_name=(session["participants"][0] if session["participants"] else "NAVYA"),
                    start_time=round(last_end + 1.0, 1),
                    end_time=round(last_end + 6.0, 1),
                    text=clean_line,
                    is_soundbite=False,
                )
            )
            last_end += 6.5

    title = (payload.title or session["title"]).strip()
    participants = list(
        dict.fromkeys(
            (payload.participants or [])
            + (session.get("meet_participants") or [])
            + (session.get("participants") or [])
        )
    )
    tags = payload.tags or session["tags"] or ["live"]
    audio_url = payload.audio_url or session.get("audio_url")

    # Safety net: if live audio was recorded but no live utterances were transcribed yet,
    # transcribe the saved audio file automatically so speakers' notes are captured.
    if not raw_segments and audio_url:
        audio_file = MEDIA_DIR / Path(audio_url).name
        if audio_file.is_file():
            fallback_speaker = "Other Speaker"
            for name in participants:
                if name.strip() and name.strip().lower() not in {"navya", "alex morgan"}:
                    fallback_speaker = name.strip()
                    break
            transcribed = transcribe_audio_bytes(
                audio_file.read_bytes(),
                filename=audio_file.name,
                speaker_name=fallback_speaker,
                offset_seconds=0.0,
            )
            raw_segments = [
                LiveFinishSegment(
                    speaker_name=s["speaker_name"],
                    start_time=s["start_time"],
                    end_time=s["end_time"],
                    text=s["text"],
                    is_soundbite=False,
                )
                for s in transcribed
                if s.get("text")
            ]

    parsed_segments = [
        ParsedSegment(
            speaker_name=seg.speaker_name.strip(),
            start_time=seg.start_time,
            end_time=max(seg.end_time, seg.start_time + 1.0),
            text=seg.text.strip(),
        )
        for seg in raw_segments
        if seg.text.strip()
    ]
    soundbite_indices = {
        idx for idx, seg in enumerate(raw_segments) if seg.text.strip() and seg.is_soundbite
    }

    meeting = _persist_new_meeting(
        db,
        title=title,
        meeting_date=session["started_at"],
        duration_seconds=payload.duration_seconds,
        platform=session["platform"],
        participant_names=participants,
        tag_names=tags,
        parsed_segments=parsed_segments,
        generate_summary=True,
        audio_url=audio_url,
        soundbite_indices=soundbite_indices,
    )

    should_email = payload.auto_send_email or bool(session.get("auto_send_email"))
    recipient = (payload.notify_email or session.get("notify_email") or "").strip()
    if should_email and recipient:
        send_meeting_summary_email(
            db,
            meeting,
            recipient,
            include_action_items=True,
            include_transcript=True,
        )

    global _LATEST_SESSION_ID
    _LIVE_SESSIONS.pop(session_id, None)
    if _LATEST_SESSION_ID == session_id:
        _LATEST_SESSION_ID = None
    return _serialize_meeting_detail(meeting)


@router.websocket("/ws/{session_id}")
async def live_meeting_websocket(websocket: WebSocket, session_id: str) -> None:
    """Real-time WebSocket for waiting-room admission, live speech-to-text, and bot call streaming."""
    session = _LIVE_SESSIONS.get(session_id)
    if not session:
        await websocket.close(code=4404, reason="Live session not found")
        return

    await websocket.accept()
    _ACTIVE_WS.setdefault(session_id, set()).add(websocket)
    bot_task: asyncio.Task | None = None

    async def _run_bot_stream() -> None:
        if not session.get("admitted"):
            session["status"] = "waiting_room"
            await websocket.send_json(
                {
                    "type": "status",
                    "status": "waiting_room",
                    "message": f"{session['bot_name']} is in the waiting room. Click 'Admit Agent' to let Fred join and take notes.",
                }
            )
            while not session.get("admitted"):
                if session.get("status") == "denied":
                    await websocket.send_json(
                        {
                            "type": "status",
                            "status": "denied",
                            "message": f"{session['bot_name']} was denied entry to the meeting.",
                        }
                    )
                    return
                await asyncio.sleep(0.25)

        session["status"] = "recording"
        await websocket.send_json(
            {
                "type": "status",
                "status": "recording",
                "message": f"{session['bot_name']} admitted — capturing audio & generating live notes.",
            }
        )
        await asyncio.sleep(0.5)

        cursor_time = 0.0
        for speaker, text in _BOT_STREAM_SCRIPT:
            if session.get("status") in {"paused", "denied"}:
                return
            words = text.split()
            for chunk_end in range(3, len(words) + 1, 4):
                await websocket.send_json(
                    {
                        "type": "interim",
                        "speaker_name": speaker,
                        "text": " ".join(words[:chunk_end]),
                    }
                )
                await asyncio.sleep(0.32)

            dur = max(4.0, round(len(words) * 0.45, 1))
            seg = LiveFinishSegment(
                speaker_name=speaker,
                start_time=round(cursor_time, 1),
                end_time=round(cursor_time + dur, 1),
                text=text,
                is_soundbite=False,
            )
            cursor_time += dur + 0.5
            session["segments"].append(seg)
            await websocket.send_json({"type": "segment", "segment": seg.model_dump()})
            await asyncio.sleep(0.6)

        await websocket.send_json(
            {
                "type": "status",
                "status": "stream_complete",
                "message": "Call complete — click 'End Call & Send Summary' to save AI notes and email recap.",
            }
        )

    try:
        await websocket.send_json(
            {
                "type": "status",
                "status": session["status"],
                "message": (
                    f"{session['bot_name']} is waiting to be admitted."
                    if not session.get("admitted")
                    else f"{session['bot_name']} is recording."
                ),
            }
        )

        while True:
            raw = await websocket.receive_text()
            data = json.loads(raw)
            msg_type = data.get("type")

            if msg_type == "admit_agent":
                session["admitted"] = True
                session["status"] = "recording"
                await websocket.send_json(
                    {
                        "type": "status",
                        "status": "recording",
                        "message": f"{session['bot_name']} admitted — live note-taking active.",
                    }
                )
                if session.get("mode") == "bot_stream" and (bot_task is None or bot_task.done()):
                    bot_task = asyncio.create_task(_run_bot_stream())

            elif msg_type == "deny_agent":
                session["admitted"] = False
                session["status"] = "denied"
                if bot_task and not bot_task.done():
                    bot_task.cancel()
                await websocket.send_json(
                    {
                        "type": "status",
                        "status": "denied",
                        "message": f"{session['bot_name']} was denied from joining.",
                    }
                )

            elif msg_type == "utterance":
                text = str(data.get("text", "")).strip()
                if not text:
                    continue
                seg = LiveFinishSegment(
                    speaker_name=str(data.get("speaker_name") or "NAVYA").strip(),
                    start_time=float(data.get("start_time", 0.0)),
                    end_time=float(data.get("end_time", 2.0)),
                    text=text,
                    is_soundbite=bool(data.get("is_soundbite", False)),
                )
                session["segments"].append(seg)
                session["status"] = "recording"
                await websocket.send_json({"type": "segment", "segment": seg.model_dump()})

            elif msg_type == "start_bot_stream":
                if bot_task is None or bot_task.done():
                    bot_task = asyncio.create_task(_run_bot_stream())

            elif msg_type == "stop_bot_stream":
                if bot_task and not bot_task.done():
                    bot_task.cancel()
                session["status"] = "paused"
                await websocket.send_json(
                    {"type": "status", "status": "paused", "message": "Live bot stream paused."}
                )

    except WebSocketDisconnect:
        if bot_task and not bot_task.done():
            bot_task.cancel()
    except Exception:
        if bot_task and not bot_task.done():
            bot_task.cancel()
    finally:
        conns = _ACTIVE_WS.get(session_id)
        if conns:
            conns.discard(websocket)
            if not conns:
                _ACTIVE_WS.pop(session_id, None)
