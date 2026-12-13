"""Meeting CRUD, transcript upload, global search, AskFred Q&A, and export routes."""

from __future__ import annotations

import json
from datetime import datetime, timedelta, timezone
from typing import Literal

from fastapi import APIRouter, Depends, File, Form, HTTPException, Query, Response, UploadFile, status
from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.database import get_db
from app.models import (
    ActionItem,
    Meeting,
    MeetingChapter,
    MeetingParticipant,
    MeetingTag,
    Participant,
    SentEmail,
    Tag,
    TranscriptSegment,
    User,
)
from app.routers.auth import get_optional_user
from app.schemas import (
    AskFredRequest,
    AskFredResponse,
    EmailSummaryRequest,
    GlobalSearchHit,
    MeetingCreate,
    MeetingDetail,
    MeetingListItem,
    MeetingUpdate,
    ParticipantRead,
    SentEmailRead,
    TagRead,
)
from app.services.emailer import send_meeting_summary_email
from app.services.parser import ParsedSegment, parse_transcript
from app.services.qa import answer_meeting_question
from app.services.seed import get_or_create_participant, get_or_create_tag
from app.services.summarizer import generate_meeting_summary

router = APIRouter(prefix="/api/meetings", tags=["meetings"])


def _meeting_query_with_relations():
    return select(Meeting).options(
        selectinload(Meeting.meeting_participants).selectinload(MeetingParticipant.participant),
        selectinload(Meeting.meeting_tags).selectinload(MeetingTag.tag),
        selectinload(Meeting.chapters),
        selectinload(Meeting.action_items),
        selectinload(Meeting.segments).selectinload(TranscriptSegment.comments),
    )


def _serialize_participants(meeting: Meeting) -> list[ParticipantRead]:
    return [
        ParticipantRead(
            id=mp.participant.id,
            name=mp.participant.name,
            email=mp.participant.email,
            avatar_color=mp.participant.avatar_color,
            role=mp.role,
        )
        for mp in meeting.meeting_participants
    ]


def _serialize_tags(meeting: Meeting) -> list[TagRead]:
    return [
        TagRead(id=mt.tag.id, name=mt.tag.name, color=mt.tag.color)
        for mt in meeting.meeting_tags
    ]


def _serialize_meeting_detail(meeting: Meeting) -> MeetingDetail:
    return MeetingDetail(
        id=meeting.id,
        title=meeting.title,
        meeting_date=meeting.meeting_date,
        duration_seconds=meeting.duration_seconds,
        platform=meeting.platform,
        status=meeting.status,
        summary_overview=meeting.summary_overview,
        summary_bullets=meeting.summary_bullets or [],
        keywords=meeting.keywords or [],
        audio_url=meeting.audio_url,
        participants=_serialize_participants(meeting),
        tags=_serialize_tags(meeting),
        chapters=meeting.chapters,
        action_items=meeting.action_items,
        segments=meeting.segments,
        created_at=meeting.created_at,
        updated_at=meeting.updated_at,
    )


def _get_meeting_or_404(db: Session, meeting_id: int) -> Meeting:
    meeting = db.scalar(_meeting_query_with_relations().where(Meeting.id == meeting_id))
    if not meeting:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Meeting not found")
    return meeting


def _persist_new_meeting(
    db: Session,
    *,
    title: str,
    meeting_date: datetime,
    duration_seconds: int | None,
    platform: str,
    participant_names: list[str],
    tag_names: list[str],
    parsed_segments: list[ParsedSegment],
    generate_summary: bool = True,
    audio_url: str | None = None,
    soundbite_indices: set[int] | None = None,
) -> Meeting:
    computed_duration = duration_seconds
    if computed_duration is None or computed_duration <= 0:
        if parsed_segments:
            computed_duration = max(60, int(max(s.end_time for s in parsed_segments)))
        else:
            computed_duration = 900

    summary_data = generate_meeting_summary(title, parsed_segments) if generate_summary else None

    meeting = Meeting(
        title=title.strip(),
        meeting_date=meeting_date,
        duration_seconds=computed_duration,
        platform=platform,
        status="ready",
        summary_overview=summary_data.overview if summary_data else "",
        summary_bullets=summary_data.bullets if summary_data else [],
        keywords=summary_data.keywords if summary_data else [],
        audio_url=audio_url,
    )
    db.add(meeting)
    db.flush()

    ordered_names = list(dict.fromkeys([n.strip() for n in participant_names if n.strip()]))
    for seg in parsed_segments:
        if seg.speaker_name not in ordered_names:
            ordered_names.append(seg.speaker_name)
    if not ordered_names:
        ordered_names = ["Alex Morgan"]

    participant_map: dict[str, Participant] = {}
    for idx, name in enumerate(ordered_names):
        p = get_or_create_participant(db, name)
        participant_map[name] = p
        db.add(
            MeetingParticipant(
                meeting_id=meeting.id,
                participant_id=p.id,
                role="host" if idx == 0 else "attendee",
            )
        )

    for tag_name in dict.fromkeys(t.strip().lower() for t in tag_names if t.strip()):
        tag = get_or_create_tag(db, tag_name)
        db.add(MeetingTag(meeting_id=meeting.id, tag_id=tag.id))

    sb_set = soundbite_indices or set()
    for seq, seg in enumerate(parsed_segments):
        p = participant_map.get(seg.speaker_name) or get_or_create_participant(db, seg.speaker_name)
        db.add(
            TranscriptSegment(
                meeting_id=meeting.id,
                participant_id=p.id,
                speaker_name=seg.speaker_name,
                start_time=seg.start_time,
                end_time=seg.end_time,
                text=seg.text,
                is_soundbite=(seq in sb_set),
                sequence_order=seq,
            )
        )

    if summary_data:
        for order, ch in enumerate(summary_data.chapters):
            db.add(
                MeetingChapter(
                    meeting_id=meeting.id,
                    title=ch.title,
                    summary=ch.summary,
                    start_time=ch.start_time,
                    chapter_order=order,
                )
            )
        for item in summary_data.action_items:
            db.add(
                ActionItem(
                    meeting_id=meeting.id,
                    title=item.title,
                    assignee=item.assignee,
                    priority=item.priority,
                    completed=False,
                    source_timestamp=item.source_timestamp,
                )
            )

    db.commit()
    return _get_meeting_or_404(db, meeting.id)


@router.get("/tags", response_model=list[TagRead])
def list_tags(db: Session = Depends(get_db)) -> list[Tag]:
    """List all topic tags available in the workspace."""
    return list(db.scalars(select(Tag).order_by(Tag.name)))


@router.get("/participants", response_model=list[ParticipantRead])
def list_participants(db: Session = Depends(get_db)) -> list[ParticipantRead]:
    """List all unique participants across meetings."""
    rows = db.scalars(select(Participant).order_by(Participant.name))
    return [
        ParticipantRead(id=p.id, name=p.name, email=p.email, avatar_color=p.avatar_color, role="attendee")
        for p in rows
    ]


@router.get("/search/global", response_model=list[GlobalSearchHit])
def global_search(
    q: str = Query(..., min_length=1, max_length=200),
    db: Session = Depends(get_db),
) -> list[GlobalSearchHit]:
    """Search across all meeting titles, summaries, participants, and transcript lines."""
    needle = q.strip().lower()
    meetings = list(db.scalars(_meeting_query_with_relations().order_by(Meeting.meeting_date.desc())))
    hits: list[GlobalSearchHit] = []

    for m in meetings:
        if needle in m.title.lower():
            hits.append(
                GlobalSearchHit(
                    meeting_id=m.id,
                    meeting_title=m.title,
                    meeting_date=m.meeting_date,
                    platform=m.platform,
                    hit_type="title",
                    snippet=m.summary_overview[:160] or m.title,
                )
            )
        for mp in m.meeting_participants:
            if needle in mp.participant.name.lower():
                hits.append(
                    GlobalSearchHit(
                        meeting_id=m.id,
                        meeting_title=m.title,
                        meeting_date=m.meeting_date,
                        platform=m.platform,
                        hit_type="participant",
                        speaker_name=mp.participant.name,
                        snippet=f"Participant: {mp.participant.name}",
                    )
                )
                break
        if needle in m.summary_overview.lower():
            hits.append(
                GlobalSearchHit(
                    meeting_id=m.id,
                    meeting_title=m.title,
                    meeting_date=m.meeting_date,
                    platform=m.platform,
                    hit_type="summary",
                    snippet=m.summary_overview[:180],
                )
            )
        seg_matches = 0
        for seg in m.segments:
            if needle in seg.text.lower() or needle in seg.speaker_name.lower():
                hits.append(
                    GlobalSearchHit(
                        meeting_id=m.id,
                        meeting_title=m.title,
                        meeting_date=m.meeting_date,
                        platform=m.platform,
                        hit_type="transcript",
                        segment_id=seg.id,
                        speaker_name=seg.speaker_name,
                        start_time=seg.start_time,
                        snippet=seg.text[:180],
                    )
                )
                seg_matches += 1
                if seg_matches >= 3:
                    break
        if len(hits) >= 30:
            break

    return hits[:30]


@router.get("", response_model=list[MeetingListItem])
def list_meetings(
    q: str | None = None,
    participant: str | None = None,
    tag: str | None = None,
    platform: str | None = None,
    date_range: Literal["all", "today", "7d", "30d"] = "all",
    sort: Literal["newest", "oldest", "duration_desc", "title_asc"] = "newest",
    scope: Literal["all", "hosted", "shared"] = "all",
    current_user: User | None = Depends(get_optional_user),
    db: Session = Depends(get_db),
) -> list[MeetingListItem]:
    """List meetings with search, participant/tag/date/platform/host-scope filtering, and sorting."""
    stmt = _meeting_query_with_relations()
    if sort == "oldest":
        stmt = stmt.order_by(Meeting.meeting_date.asc())
    elif sort == "duration_desc":
        stmt = stmt.order_by(Meeting.duration_seconds.desc())
    elif sort == "title_asc":
        stmt = stmt.order_by(Meeting.title.asc())
    else:
        stmt = stmt.order_by(Meeting.meeting_date.desc())

    meetings = list(db.scalars(stmt))
    now = datetime.now(timezone.utc)

    owner_names: set[str] = set()
    if current_user:
        owner_names.add(current_user.name.strip().lower())
        if current_user.email.strip().lower() == "navya@fireflies.ai":
            owner_names.add("alex morgan")
    else:
        owner_names.update({"navya", "alex morgan"})

    results: list[MeetingListItem] = []
    q_lower = q.strip().lower() if q and q.strip() else None
    part_lower = participant.strip().lower() if participant and participant.strip() else None
    tag_lower = tag.strip().lower().lstrip("#") if tag and tag.strip() else None

    for m in meetings:
        m_date = m.meeting_date if m.meeting_date.tzinfo else m.meeting_date.replace(tzinfo=timezone.utc)
        if date_range == "today" and m_date < now - timedelta(days=1):
            continue
        if date_range == "7d" and m_date < now - timedelta(days=7):
            continue
        if date_range == "30d" and m_date < now - timedelta(days=30):
            continue
        if platform and platform != "all" and m.platform != platform:
            continue

        participants = _serialize_participants(m)
        tags = _serialize_tags(m)

        if scope != "all":
            host_names = {
                p.name.strip().lower() for p in participants if p.role == "host"
            }
            if not host_names and participants:
                host_names = {participants[0].name.strip().lower()}
            is_hosted_by_me = bool(host_names & owner_names)
            if scope == "hosted" and not is_hosted_by_me:
                continue
            if scope == "shared" and is_hosted_by_me:
                continue

        if part_lower and not any(part_lower in p.name.lower() for p in participants):
            continue
        if tag_lower and not any(tag_lower == t.name.lower() for t in tags):
            continue

        matched_snippet: str | None = None
        if q_lower:
            in_title = q_lower in m.title.lower()
            in_summary = q_lower in m.summary_overview.lower()
            in_participants = any(q_lower in p.name.lower() for p in participants)
            in_tags = any(q_lower in t.name.lower() for t in tags)
            seg_match = next(
                (s for s in m.segments if q_lower in s.text.lower() or q_lower in s.speaker_name.lower()),
                None,
            )
            if not (in_title or in_summary or in_participants or in_tags or seg_match):
                continue
            if seg_match:
                matched_snippet = f"{seg_match.speaker_name}: {seg_match.text}"

        total_tasks = len(m.action_items)
        done_tasks = sum(1 for a in m.action_items if a.completed)

        results.append(
            MeetingListItem(
                id=m.id,
                title=m.title,
                meeting_date=m.meeting_date,
                duration_seconds=m.duration_seconds,
                platform=m.platform,
                status=m.status,
                summary_overview=m.summary_overview,
                keywords=m.keywords or [],
                participants=participants,
                tags=tags,
                action_items_total=total_tasks,
                action_items_completed=done_tasks,
                segment_count=len(m.segments),
                matched_snippet=matched_snippet,
                created_at=m.created_at,
            )
        )

    return results


@router.post("", response_model=MeetingDetail, status_code=status.HTTP_201_CREATED)
def create_meeting(payload: MeetingCreate, db: Session = Depends(get_db)) -> MeetingDetail:
    """Create a meeting from pasted transcript text or structured segments."""
    parsed_segments: list[ParsedSegment] = []
    if payload.segments:
        parsed_segments = [
            ParsedSegment(
                speaker_name=s.speaker_name.strip(),
                start_time=s.start_time,
                end_time=max(s.end_time, s.start_time + 1.0),
                text=s.text.strip(),
            )
            for s in payload.segments
        ]
    elif payload.raw_transcript:
        parsed_segments = parse_transcript(payload.raw_transcript)

    meeting = _persist_new_meeting(
        db,
        title=payload.title,
        meeting_date=payload.meeting_date or datetime.now(timezone.utc),
        duration_seconds=payload.duration_seconds,
        platform=payload.platform,
        participant_names=payload.participants,
        tag_names=payload.tags,
        parsed_segments=parsed_segments,
        generate_summary=payload.generate_summary,
    )
    return _serialize_meeting_detail(meeting)


@router.post("/upload", response_model=MeetingDetail, status_code=status.HTTP_201_CREATED)
async def upload_meeting_transcript(
    title: str = Form(...),
    platform: str = Form("upload"),
    participants: str = Form(""),
    tags: str = Form(""),
    meeting_date: str | None = Form(None),
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
) -> MeetingDetail:
    """Create a meeting by uploading a .txt, .vtt, or .json transcript file."""
    raw_bytes = await file.read()
    try:
        content = raw_bytes.decode("utf-8")
    except UnicodeDecodeError:
        content = raw_bytes.decode("latin-1")

    parsed_segments = parse_transcript(content, filename=file.filename)
    if not parsed_segments:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Could not extract any transcript utterances from the uploaded file.",
        )

    parsed_date = datetime.now(timezone.utc)
    if meeting_date:
        try:
            parsed_date = datetime.fromisoformat(meeting_date.replace("Z", "+00:00"))
        except ValueError:
            pass

    participant_list = [p.strip() for p in participants.split(",") if p.strip()]
    tag_list = [t.strip() for t in tags.split(",") if t.strip()]

    meeting = _persist_new_meeting(
        db,
        title=title,
        meeting_date=parsed_date,
        duration_seconds=None,
        platform=platform if platform in {"zoom", "google_meet", "teams", "upload"} else "upload",
        participant_names=participant_list,
        tag_names=tag_list,
        parsed_segments=parsed_segments,
        generate_summary=True,
    )
    return _serialize_meeting_detail(meeting)


@router.get("/{meeting_id}", response_model=MeetingDetail)
def get_meeting(meeting_id: int, db: Session = Depends(get_db)) -> MeetingDetail:
    """Fetch full meeting detail including transcript, AI summary, chapters, and action items."""
    meeting = _get_meeting_or_404(db, meeting_id)
    return _serialize_meeting_detail(meeting)


@router.patch("/{meeting_id}", response_model=MeetingDetail)
def update_meeting(
    meeting_id: int, payload: MeetingUpdate, db: Session = Depends(get_db)
) -> MeetingDetail:
    """Update meeting metadata, participants, tags, or AI summary fields."""
    meeting = _get_meeting_or_404(db, meeting_id)

    if payload.title is not None:
        meeting.title = payload.title.strip()
    if payload.meeting_date is not None:
        meeting.meeting_date = payload.meeting_date
    if payload.platform is not None:
        meeting.platform = payload.platform
    if payload.summary_overview is not None:
        meeting.summary_overview = payload.summary_overview.strip()
    if payload.summary_bullets is not None:
        meeting.summary_bullets = payload.summary_bullets

    if payload.participants is not None:
        for link in list(meeting.meeting_participants):
            db.delete(link)
        db.flush()
        for idx, name in enumerate(dict.fromkeys(p.strip() for p in payload.participants if p.strip())):
            p = get_or_create_participant(db, name)
            db.add(
                MeetingParticipant(
                    meeting_id=meeting.id,
                    participant_id=p.id,
                    role="host" if idx == 0 else "attendee",
                )
            )

    if payload.tags is not None:
        for link in list(meeting.meeting_tags):
            db.delete(link)
        db.flush()
        for tag_name in dict.fromkeys(t.strip().lower() for t in payload.tags if t.strip()):
            tag = get_or_create_tag(db, tag_name)
            db.add(MeetingTag(meeting_id=meeting.id, tag_id=tag.id))

    db.commit()
    return _serialize_meeting_detail(_get_meeting_or_404(db, meeting_id))


@router.delete("/{meeting_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_meeting(meeting_id: int, db: Session = Depends(get_db)) -> Response:
    """Delete a meeting and cascade-delete all segments, chapters, comments, and action items."""
    meeting = db.get(Meeting, meeting_id)
    if not meeting:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Meeting not found")
    db.delete(meeting)
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.post("/{meeting_id}/regenerate-summary", response_model=MeetingDetail)
def regenerate_summary(meeting_id: int, db: Session = Depends(get_db)) -> MeetingDetail:
    """Re-run AI summarization, chapter extraction, and keywords from stored transcript segments."""
    meeting = _get_meeting_or_404(db, meeting_id)
    parsed = [
        ParsedSegment(
            speaker_name=s.speaker_name,
            start_time=s.start_time,
            end_time=s.end_time,
            text=s.text,
        )
        for s in meeting.segments
    ]
    summary = generate_meeting_summary(meeting.title, parsed)
    meeting.summary_overview = summary.overview
    meeting.summary_bullets = summary.bullets
    meeting.keywords = summary.keywords

    for ch in list(meeting.chapters):
        db.delete(ch)
    db.flush()
    for order, ch in enumerate(summary.chapters):
        db.add(
            MeetingChapter(
                meeting_id=meeting.id,
                title=ch.title,
                summary=ch.summary,
                start_time=ch.start_time,
                chapter_order=order,
            )
        )
    db.commit()
    return _serialize_meeting_detail(_get_meeting_or_404(db, meeting_id))


@router.post("/{meeting_id}/ask", response_model=AskFredResponse)
def ask_fred(
    meeting_id: int, payload: AskFredRequest, db: Session = Depends(get_db)
) -> AskFredResponse:
    """AskFred Q&A endpoint returning grounded answers with timestamp citations."""
    meeting = _get_meeting_or_404(db, meeting_id)
    return answer_meeting_question(meeting, payload.question)


@router.post("/{meeting_id}/email-summary", response_model=SentEmailRead, status_code=status.HTTP_201_CREATED)
def email_meeting_summary(
    meeting_id: int, payload: EmailSummaryRequest, db: Session = Depends(get_db)
) -> SentEmailRead:
    """Send AI summary, action items, and transcript to the specified email address."""
    meeting = _get_meeting_or_404(db, meeting_id)
    record = send_meeting_summary_email(
        db,
        meeting,
        payload.recipient_email,
        include_action_items=payload.include_action_items,
        include_transcript=payload.include_transcript,
    )
    return SentEmailRead.model_validate(record)


@router.get("/{meeting_id}/emails", response_model=list[SentEmailRead])
def list_meeting_emails(meeting_id: int, db: Session = Depends(get_db)) -> list[SentEmailRead]:
    """List summary emails sent or queued for a meeting."""
    _get_meeting_or_404(db, meeting_id)
    rows = list(
        db.scalars(
            select(SentEmail)
            .where(SentEmail.meeting_id == meeting_id)
            .order_by(SentEmail.sent_at.desc())
        )
    )
    return [SentEmailRead.model_validate(r) for r in rows]


@router.get("/{meeting_id}/export")
def export_meeting(
    meeting_id: int,
    format: Literal["md", "txt", "json"] = "md",
    db: Session = Depends(get_db),
) -> Response:
    """Export meeting summary, action items, and transcript as Markdown, TXT, or JSON."""
    meeting = _get_meeting_or_404(db, meeting_id)
    safe_slug = "".join(c if c.isalnum() or c in "-_" else "_" for c in meeting.title.lower()).strip("_") or f"meeting_{meeting.id}"

    def fmt_ts(sec: float) -> str:
        total = int(sec)
        return f"{total // 60:02d}:{total % 60:02d}"

    if format == "json":
        detail = _serialize_meeting_detail(meeting)
        return Response(
            content=json.dumps(detail.model_dump(mode="json"), indent=2),
            media_type="application/json",
            headers={"Content-Disposition": f'attachment; filename="{safe_slug}.json"'},
        )

    if format == "txt":
        lines = [
            f"{meeting.title}",
            f"Date: {meeting.meeting_date.isoformat()} | Platform: {meeting.platform}",
            "",
            "AI SUMMARY",
            meeting.summary_overview,
            "",
            "KEY TAKEAWAYS",
            *[f"- {b}" for b in (meeting.summary_bullets or [])],
            "",
            "ACTION ITEMS",
            *[
                f"[{'x' if a.completed else ' '}] {a.title} ({a.assignee})"
                for a in meeting.action_items
            ],
            "",
            "TRANSCRIPT",
            *[f"[{fmt_ts(s.start_time)}] {s.speaker_name}: {s.text}" for s in meeting.segments],
        ]
        return Response(
            content="\n".join(lines),
            media_type="text/plain; charset=utf-8",
            headers={"Content-Disposition": f'attachment; filename="{safe_slug}.txt"'},
        )

    md_lines = [
        f"# {meeting.title}",
        f"**Date:** {meeting.meeting_date.strftime('%Y-%m-%d %H:%M UTC')}  ",
        f"**Participants:** {', '.join(mp.participant.name for mp in meeting.meeting_participants)}",
        "",
        "## AI Overview",
        meeting.summary_overview,
        "",
        "## Key Takeaways",
        *[f"- {b}" for b in (meeting.summary_bullets or [])],
        "",
        "## Action Items",
        *[
            f"- [{'x' if a.completed else ' '}] **{a.title}** — *{a.assignee}*"
            + (f" (Due {a.due_date})" if a.due_date else "")
            for a in meeting.action_items
        ],
        "",
        "## Transcript",
        *[f"- **`{fmt_ts(s.start_time)}` {s.speaker_name}:** {s.text}" for s in meeting.segments],
    ]
    return Response(
        content="\n".join(md_lines),
        media_type="text/markdown; charset=utf-8",
        headers={"Content-Disposition": f'attachment; filename="{safe_slug}.md"'},
    )
