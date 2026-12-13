"""Integration tests for the Fireflies.ai Clone FastAPI backend."""

import json

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, event
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.database import Base, get_db
from app.main import app
from app.services.seed import seed_database_if_empty


@pytest.fixture()
def client():
    engine = create_engine(
        "sqlite:///:memory:",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )

    @event.listens_for(engine, "connect")
    def _fk_pragma(dbapi_conn, _rec):
        cur = dbapi_conn.cursor()
        cur.execute("PRAGMA foreign_keys=ON")
        cur.close()

    TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
    Base.metadata.create_all(bind=engine)

    seed_db = TestingSessionLocal()
    seed_database_if_empty(seed_db)
    seed_db.close()

    def override_get_db():
        db = TestingSessionLocal()
        try:
            yield db
        finally:
            db.close()

    app.dependency_overrides[get_db] = override_get_db
    with TestClient(app) as test_client:
        yield test_client
    app.dependency_overrides.clear()


def test_health_and_seeded_meetings(client: TestClient):
    res = client.get("/api/health")
    assert res.status_code == 200
    assert res.json() == {"status": "ok"}

    meetings_res = client.get("/api/meetings")
    assert meetings_res.status_code == 200
    items = meetings_res.json()
    assert len(items) == 6
    assert items[0]["title"]


def test_search_filter_and_sort_meetings(client: TestClient):
    res = client.get("/api/meetings", params={"q": "HubSpot"})
    assert res.status_code == 200
    data = res.json()
    assert len(data) == 1
    assert "Acme Corp" in data[0]["title"]
    assert data[0]["matched_snippet"] is not None

    tag_res = client.get("/api/meetings", params={"tag": "engineering"})
    assert tag_res.status_code == 200
    assert len(tag_res.json()) >= 2

    part_res = client.get("/api/meetings", params={"participant": "Elena Rostova"})
    assert part_res.status_code == 200
    assert len(part_res.json()) == 2


def test_create_update_delete_meeting_from_raw_transcript(client: TestClient):
    payload = {
        "title": "Mobile Offline Sync Planning",
        "platform": "zoom",
        "participants": ["Navya", "Marcus"],
        "tags": ["mobile", "engineering"],
        "raw_transcript": (
            "[00:05] Navya: Let's review offline caching for the mobile app.\n"
            "[00:20] Marcus: I will benchmark IndexedDB hydration speed by Friday.\n"
            "[00:40] Navya: Great, let's also schedule a QA review next Tuesday."
        ),
    }
    create_res = client.post("/api/meetings", json=payload)
    assert create_res.status_code == 201
    created = create_res.json()
    meeting_id = created["id"]
    assert created["title"] == "Mobile Offline Sync Planning"
    assert len(created["segments"]) == 3
    assert created["summary_overview"]
    assert len(created["action_items"]) >= 1

    patch_res = client.patch(
        f"/api/meetings/{meeting_id}",
        json={"title": "Mobile Offline Sync v2", "participants": ["Navya", "Sarah"]},
    )
    assert patch_res.status_code == 200
    updated = patch_res.json()
    assert updated["title"] == "Mobile Offline Sync v2"
    assert [p["name"] for p in updated["participants"]] == ["Navya", "Sarah"]

    del_res = client.delete(f"/api/meetings/{meeting_id}")
    assert del_res.status_code == 204
    assert client.get(f"/api/meetings/{meeting_id}").status_code == 404


def test_upload_vtt_and_json_transcripts(client: TestClient):
    vtt_content = (
        "WEBVTT\n\n"
        "00:00:02.000 --> 00:00:10.000\n"
        "<v Alice>We need to finalize the API contract today.</v>\n\n"
        "00:00:11.000 --> 00:00:20.000\n"
        "<v Bob>I will send the OpenAPI spec after lunch.</v>\n"
    )
    res_vtt = client.post(
        "/api/meetings/upload",
        data={"title": "VTT API Review", "platform": "teams", "tags": "engineering"},
        files={"file": ("review.vtt", vtt_content.encode("utf-8"), "text/vtt")},
    )
    assert res_vtt.status_code == 201
    vtt_data = res_vtt.json()
    assert len(vtt_data["segments"]) == 2
    assert vtt_data["segments"][0]["speaker_name"] == "Alice"

    json_payload = json.dumps(
        [
            {"speaker": "Cara", "start_time": 0, "end_time": 8, "text": "Design tokens are ready."},
            {"speaker": "Dan", "start_time": 9, "end_time": 18, "text": "I will deploy Storybook today."},
        ]
    )
    res_json = client.post(
        "/api/meetings/upload",
        data={"title": "JSON Design Sync", "platform": "google_meet"},
        files={"file": ("sync.json", json_payload.encode("utf-8"), "application/json")},
    )
    assert res_json.status_code == 201
    assert len(res_json.json()["segments"]) == 2


def test_action_items_segments_askfred_and_export(client: TestClient):
    meeting = client.get("/api/meetings").json()[0]
    mid = meeting["id"]

    # Create, toggle, edit, and delete action item
    ai_res = client.post(
        f"/api/meetings/{mid}/action-items",
        json={"title": "Share recap deck", "assignee": "Alex Morgan", "priority": "high"},
    )
    assert ai_res.status_code == 201
    ai_id = ai_res.json()["id"]

    toggle_res = client.patch(f"/api/action-items/{ai_id}", json={"completed": True})
    assert toggle_res.status_code == 200
    assert toggle_res.json()["completed"] is True

    all_tasks = client.get("/api/action-items")
    assert all_tasks.status_code == 200
    assert any(t["id"] == ai_id for t in all_tasks.json())

    assert client.delete(f"/api/action-items/{ai_id}").status_code == 204

    # Segment soundbite & comment
    detail = client.get(f"/api/meetings/{mid}").json()
    seg_id = detail["segments"][0]["id"]
    sb_res = client.patch(f"/api/segments/{seg_id}", json={"is_soundbite": True})
    assert sb_res.status_code == 200
    assert sb_res.json()["is_soundbite"] is True

    cmt_res = client.post(
        f"/api/segments/{seg_id}/comments",
        json={"author_name": "Navya", "content": "Important kickoff decision"},
    )
    assert cmt_res.status_code == 201
    cmt_id = cmt_res.json()["id"]
    assert client.delete(f"/api/comments/{cmt_id}").status_code == 204

    # AskFred Q&A
    ask_res = client.post(f"/api/meetings/{mid}/ask", json={"question": "What are the action items?"})
    assert ask_res.status_code == 200
    assert ask_res.json()["answer"]
    assert len(ask_res.json()["citations"]) >= 1

    # Global search
    gs_res = client.get("/api/meetings/search/global", params={"q": "latency"})
    assert gs_res.status_code == 200
    assert len(gs_res.json()) >= 1

    # Export formats
    for fmt in ("md", "txt", "json"):
        exp = client.get(f"/api/meetings/{mid}/export", params={"format": fmt})
        assert exp.status_code == 200
        assert len(exp.content) > 20


def test_live_session_websocket_audio_and_finish(client: TestClient):
    # Create live session (starts in waiting_room) and admit Fred agent
    create_res = client.post(
        "/api/live/sessions",
        json={
            "title": "Live Product Architecture Call",
            "meeting_url": "https://meet.google.com/abc-defg-hij",
            "bot_name": "Fred (Fireflies Notetaker)",
            "mode": "mic",
            "participants": ["Alex Morgan", "Sarah Chen"],
            "tags": ["live", "architecture"],
            "notify_email": "navya@fireflies.ai",
            "auto_send_email": True,
        },
    )
    assert create_res.status_code == 201
    session = create_res.json()
    sid = session["id"]
    assert session["platform"] == "google_meet"
    assert session["status"] == "waiting_room"
    assert session["admitted"] is False

    admit_res = client.post(f"/api/live/sessions/{sid}/admit")
    assert admit_res.status_code == 200
    assert admit_res.json()["admitted"] is True
    assert admit_res.json()["status"] == "recording"

    # Relay live speech utterance via WebSocket
    with client.websocket_connect(f"/api/live/ws/{sid}") as ws:
        welcome = ws.receive_json()
        assert welcome["type"] == "status"
        ws.send_json(
            {
                "type": "utterance",
                "speaker_name": "Alex Morgan",
                "start_time": 0.0,
                "end_time": 8.0,
                "text": "I will send the live architecture notes after this meeting.",
                "is_soundbite": True,
            }
        )
        ack = ws.receive_json()
        assert ack["type"] == "segment"
        assert ack["segment"]["speaker_name"] == "Alex Morgan"

    # Upload recorded audio blob
    audio_res = client.post(
        f"/api/live/sessions/{sid}/audio",
        files={"file": ("recording.webm", b"RIFF0000WEBM", "audio/webm")},
    )
    assert audio_res.status_code == 200
    audio_url = audio_res.json()["audio_url"]
    assert audio_url.startswith("/api/live/media/")

    media_res = client.get(audio_url)
    assert media_res.status_code == 200
    assert media_res.content == b"RIFF0000WEBM"

    # Finish live session and verify SQLite persistence + AI summary + auto-emailed summary
    finish_res = client.post(
        f"/api/live/sessions/{sid}/finish",
        json={"duration_seconds": 45, "segments": [], "notes": "Action: Share deck by Friday"},
    )
    assert finish_res.status_code == 201
    meeting = finish_res.json()
    assert meeting["title"] == "Live Product Architecture Call"
    assert meeting["audio_url"] == audio_url
    assert len(meeting["segments"]) == 2
    assert meeting["segments"][0]["is_soundbite"] is True
    assert meeting["summary_overview"]
    assert len(meeting["action_items"]) >= 1

    emails_res = client.get(f"/api/meetings/{meeting['id']}/emails")
    assert emails_res.status_code == 200
    assert len(emails_res.json()) == 1
    assert emails_res.json()[0]["recipient_email"] == "navya@fireflies.ai"

    manual_email = client.post(
        f"/api/meetings/{meeting['id']}/email-summary",
        json={"recipient_email": "team@fireflies.ai"},
    )
    assert manual_email.status_code == 201
    assert manual_email.json()["recipient_email"] == "team@fireflies.ai"


def test_auth_register_login_and_workspace_ai_chat(client: TestClient):
    # Default demo login
    demo_login = client.post(
        "/api/auth/login",
        json={"email": "navya@fireflies.ai", "password": "Fireflies@2026"},
    )
    assert demo_login.status_code == 200
    assert demo_login.json()["user"]["name"] == "NAVYA"

    # Register a new user
    reg = client.post(
        "/api/auth/register",
        json={"name": "Alex Morgan", "email": "alex.new@fireflies.ai", "password": "Password123!"},
    )
    assert reg.status_code == 201
    token = reg.json()["access_token"]
    assert reg.json()["user"]["email"] == "alex.new@fireflies.ai"

    # Fetch profile with bearer token
    me = client.get("/api/auth/me", headers={"Authorization": f"Bearer {token}"})
    assert me.status_code == 200
    assert me.json()["name"] == "Alex Morgan"

    # Invalid password rejected
    bad_login = client.post(
        "/api/auth/login",
        json={"email": "alex.new@fireflies.ai", "password": "wrong"},
    )
    assert bad_login.status_code == 401

    # Workspace AskFred AI chat + thread persistence
    chat_res = client.post(
        "/api/ai/chat",
        headers={"Authorization": f"Bearer {token}"},
        json={"message": "Give me a daily brief", "tool_key": "daily_brief"},
    )
    assert chat_res.status_code == 200
    chat_data = chat_res.json()
    assert chat_data["reply"]["content"]
    assert len(chat_data["reply"]["citations"]) >= 1

    threads_res = client.get(
        "/api/ai/threads",
        headers={"Authorization": f"Bearer {token}"},
    )
    assert threads_res.status_code == 200
    assert any(t["id"] == chat_data["thread_id"] for t in threads_res.json())


def test_scope_filter_and_segment_text_edit(client: TestClient):
    demo_login = client.post(
        "/api/auth/login",
        json={"email": "navya@fireflies.ai", "password": "Fireflies@2026"},
    )
    assert demo_login.status_code == 200
    token = demo_login.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    hosted = client.get("/api/meetings", params={"scope": "hosted"}, headers=headers)
    shared = client.get("/api/meetings", params={"scope": "shared"}, headers=headers)
    assert hosted.status_code == 200
    assert shared.status_code == 200
    hosted_ids = {m["id"] for m in hosted.json()}
    shared_ids = {m["id"] for m in shared.json()}
    assert len(hosted_ids) == 3
    assert len(shared_ids) == 3
    assert hosted_ids.isdisjoint(shared_ids)

    mid = hosted.json()[0]["id"]
    detail = client.get(f"/api/meetings/{mid}").json()
    seg_id = detail["segments"][0]["id"]

    edit_seg = client.patch(
        f"/api/segments/{seg_id}",
        json={"speaker_name": "NAVYA", "text": "Updated kickoff transcript line."},
    )
    assert edit_seg.status_code == 200
    assert edit_seg.json()["speaker_name"] == "NAVYA"
    assert edit_seg.json()["text"] == "Updated kickoff transcript line."

    date_patch = client.patch(
        f"/api/meetings/{mid}",
        json={"meeting_date": "2026-12-10T10:30:00Z"},
    )
    assert date_patch.status_code == 200
    assert date_patch.json()["meeting_date"].startswith("2026-12-10")


def test_action_item_past_due_date_rejected(client: TestClient):
    from datetime import date, timedelta

    meeting = client.get("/api/meetings").json()[0]
    mid = meeting["id"]
    yesterday = (date.today() - timedelta(days=1)).isoformat()
    tomorrow = (date.today() + timedelta(days=1)).isoformat()

    bad_create = client.post(
        f"/api/meetings/{mid}/action-items",
        json={"title": "Past task", "assignee": "NAVYA", "due_date": yesterday},
    )
    assert bad_create.status_code == 422

    ok_create = client.post(
        f"/api/meetings/{mid}/action-items",
        json={"title": "Future task", "assignee": "NAVYA", "due_date": tomorrow},
    )
    assert ok_create.status_code == 201
    item_id = ok_create.json()["id"]

    bad_patch = client.patch(
        f"/api/action-items/{item_id}",
        json={"due_date": yesterday},
    )
    assert bad_patch.status_code == 422


def test_live_transcribe_chunk_endpoint(client: TestClient):
    import io
    import wave

    create_res = client.post(
        "/api/live/sessions",
        json={
            "title": "Tab Audio Remote Call",
            "meeting_url": "https://meet.google.com/tab-audio-test",
            "mode": "tab",
            "participants": ["NAVYA", "Other Speaker"],
            "notify_email": "vinunavu2@gmail.com",
            "auto_send_email": True,
        },
    )
    assert create_res.status_code == 201
    sid = create_res.json()["id"]
    assert create_res.json()["notify_email"] == "vinunavu2@gmail.com"
    assert client.post(f"/api/live/sessions/{sid}/admit").status_code == 200

    buf = io.BytesIO()
    with wave.open(buf, "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(16000)
        wf.writeframes(b"\x00\x00" * 16000)

    chunk_res = client.post(
        f"/api/live/sessions/{sid}/transcribe-chunk",
        data={"speaker_name": "auto", "offset_seconds": "2.5", "remote_candidates": "Kabir,Riya"},
        files={"file": ("chunk.wav", buf.getvalue(), "audio/wav")},
    )
    assert chunk_res.status_code == 200
    assert "segments" in chunk_res.json()
    assert isinstance(chunk_res.json()["segments"], list)

    # Voice clustering assigns distinct speaker labels for noticeably different pitches
    import numpy as np
    from app.services.transcriber import assign_remote_speaker

    def _tone_wav(freq: float) -> bytes:
        t = np.linspace(0, 0.8, 12800, endpoint=False)
        sig = (0.5 * np.sin(2 * np.pi * freq * t) + 0.25 * np.sin(4 * np.pi * freq * t))
        pcm = (sig * 32767).astype(np.int16).tobytes()
        out = io.BytesIO()
        with wave.open(out, "wb") as w:
            w.setnchannels(1)
            w.setsampwidth(2)
            w.setframerate(16000)
            w.writeframes(pcm)
        return out.getvalue()

    profiles: list[dict] = []
    s1 = assign_remote_speaker(_tone_wav(125.0), profiles, ["Kabir", "Riya"])
    s2 = assign_remote_speaker(_tone_wav(225.0), profiles, ["Kabir", "Riya"])
    s1_again = assign_remote_speaker(_tone_wav(128.0), profiles, ["Kabir", "Riya"])
    assert s1 == "Kabir"
    assert s2 == "Riya"
    assert s1_again == "Kabir"

    rename_res = client.post(
        f"/api/live/sessions/{sid}/rename-speaker",
        data={"old_name": "Other Speaker", "new_name": "Kabir"},
    )
    assert rename_res.status_code == 200


def test_google_meet_extension_sync(client: TestClient):
    create_res = client.post(
        "/api/live/sessions",
        json={
            "title": "Meet Extension Sync Call",
            "meeting_url": "https://meet.google.com/xyz-abcd-efg",
            "mode": "tab",
            "participants": ["NAVYA"],
        },
    )
    assert create_res.status_code == 201
    sid = create_res.json()["id"]

    active = client.get("/api/live/active-session")
    assert active.status_code == 200
    assert active.json()["id"] == sid

    sync1 = client.post(
        f"/api/live/sessions/{sid}/meet-sync",
        json={
            "host_muted": True,
            "active_remote_speaker": "Kabir Kamra",
            "participants": [
                "Kabir Kamra",
                "Riya Sharma",
                "Pin yourself to your main screen",
                "Fireflies • Meet Mic LIVE",
                "qzk-mgim-hos",
                "Others might still see your full video.",
            ],
            "captions_active": True,
            "caption": {
                "speaker_name": "Kabir Kamra",
                "text": "I will send the updated deployment checklist today.",
                "is_final": True,
            },
        },
    )
    assert sync1.status_code == 200
    body = sync1.json()
    assert body["meet_connected"] is True
    assert body["host_meet_muted"] is True
    assert body["active_remote_speaker"] == "Kabir Kamra"
    assert body["meet_participants"] == ["Kabir Kamra", "Riya Sharma"]
    assert len(body["segments"]) == 1
    assert body["segments"][0]["speaker_name"] == "Kabir Kamra"

    sync2 = client.post(
        f"/api/live/sessions/{sid}/meet-sync",
        json={"host_muted": False},
    )
    assert sync2.status_code == 200
    assert sync2.json()["host_meet_muted"] is False


