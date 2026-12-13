"""Database seeder with realistic Fireflies-style meetings, transcripts, summaries, and tasks."""

from datetime import datetime, timedelta, timezone

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.models import (
    ActionItem,
    Meeting,
    MeetingChapter,
    MeetingParticipant,
    MeetingTag,
    Participant,
    SegmentComment,
    Tag,
    TranscriptSegment,
    User,
)
from app.routers.auth import hash_password

AVATAR_PALETTE = [
    "#6D4AFF",
    "#EC4899",
    "#0EA5E9",
    "#10B981",
    "#F59E0B",
    "#8B5CF6",
    "#EF4444",
    "#14B8A6",
]

TAG_COLORS = {
    "product": "#6D4AFF",
    "engineering": "#0EA5E9",
    "sales": "#10B981",
    "design": "#EC4899",
    "standup": "#F59E0B",
    "customer-success": "#8B5CF6",
}


def get_or_create_participant(db: Session, name: str, email: str | None = None) -> Participant:
    """Fetch an existing participant by name or create one with a deterministic color."""
    clean = name.strip()
    existing = db.scalar(select(Participant).where(func.lower(Participant.name) == clean.lower()))
    if existing:
        return existing
    color = AVATAR_PALETTE[abs(hash(clean.lower())) % len(AVATAR_PALETTE)]
    participant = Participant(name=clean, email=email, avatar_color=color)
    db.add(participant)
    db.flush()
    return participant


def get_or_create_tag(db: Session, name: str) -> Tag:
    """Fetch an existing tag by slug/name or create one."""
    slug = name.strip().lower().lstrip("#")
    existing = db.scalar(select(Tag).where(func.lower(Tag.name) == slug))
    if existing:
        return existing
    color = TAG_COLORS.get(slug, AVATAR_PALETTE[abs(hash(slug)) % len(AVATAR_PALETTE)])
    tag = Tag(name=slug, color=color)
    db.add(tag)
    db.flush()
    return tag


def seed_demo_user_if_missing(db: Session) -> None:
    """Ensure the default demo account (NAVYA) exists for login."""
    demo_email = "navya@fireflies.ai"
    existing = db.scalar(select(User).where(func.lower(User.email) == demo_email))
    if existing:
        return
    db.add(
        User(
            name="NAVYA",
            email=demo_email,
            password_hash=hash_password("Fireflies@2026"),
            avatar_color="#F43F5E",
            plan="Free",
        )
    )
    db.commit()


def seed_database_if_empty(db: Session) -> None:
    """Populate SQLite with default user and realistic sample meetings on initial startup."""
    seed_demo_user_if_missing(db)
    existing_count = db.scalar(select(func.count()).select_from(Meeting))
    if existing_count and existing_count > 0:
        return

    now = datetime.now(timezone.utc)

    seed_meetings = [
        {
            "title": "Q4 Product Roadmap & AI Copilot Launch Sync",
            "meeting_date": now - timedelta(hours=5),
            "duration_seconds": 1940,
            "platform": "zoom",
            "tags": ["product", "engineering"],
            "participants": [
                ("Alex Morgan", "alex@fireflies-clone.io", "host"),
                ("Sarah Chen", "sarah@fireflies-clone.io", "attendee"),
                ("Marcus Vance", "marcus@fireflies-clone.io", "attendee"),
                ("Priya Nair", "priya@fireflies-clone.io", "attendee"),
            ],
            "summary_overview": (
                "The product and engineering leads aligned on the Q4 launch timeline for AskFred v2 and multi-channel "
                "transcript search. Sarah confirmed backend indexing latency dropped by 42%, while Marcus flagged "
                "export formatting edge cases for enterprise PDFs. The team locked the beta rollout for next Tuesday."
            ),
            "summary_bullets": [
                "AskFred v2 contextual citations passed internal QA with 94% accuracy across 50 test transcripts.",
                "Semantic search indexing moved to background workers, reducing P95 query latency from 680ms to 390ms.",
                "Enterprise workspace permissions and SSO remain scoped for Phase 2 in January.",
                "Beta cohort of 25 design-partner teams will receive early access next Tuesday at 10:00 AM PT.",
            ],
            "keywords": ["roadmap", "askfred", "latency", "beta", "search", "citations", "onboarding"],
            "chapters": [
                ("Opening & Q4 Launch Goals", "Alex frames the release readiness checklist and beta cohort targets.", 0.0),
                ("Search Indexing & Performance", "Sarah walks through the 42% latency reduction and caching layer.", 68.0),
                ("Export & UI Polish Blockers", "Marcus and Priya review PDF export edge cases and mobile drawer spacing.", 135.0),
                ("Beta Rollout & Next Steps", "Team confirms Tuesday launch window and owner assignments.", 202.0),
            ],
            "action_items": [
                ("Publish beta release notes and onboarding guide for the 25 design-partner accounts", "Alex Morgan", "2026-12-15", "high", False, 208.0),
                ("Benchmark transcript search P99 under 50k concurrent utterances", "Sarah Chen", "2026-12-14", "high", True, 92.0),
                ("Fix multi-page table break in Markdown and PDF summary export", "Marcus Vance", "2026-12-16", "medium", False, 152.0),
                ("Ship final empty-state illustrations for Topic Trackers", "Priya Nair", "2026-12-16", "low", False, 178.0),
            ],
            "segments": [
                ("Alex Morgan", 0.0, 18.0, "Thanks everyone for hopping on. Our main goal today is locking the Q4 launch checklist for AskFred v2 and confirming whether search performance is ready for our 25 beta teams."),
                ("Sarah Chen", 18.5, 42.0, "Good news on the backend side. After moving transcript chunking into async workers and adding SQLite FTS indexing, P95 query latency dropped from 680 milliseconds down to 390 milliseconds."),
                ("Marcus Vance", 42.5, 67.0, "That's huge. On the frontend, the instant transcript highlight and seek-bar sync feel super snappy now, even on 90-minute all-hands recordings."),
                ("Alex Morgan", 68.0, 91.0, "Awesome. Sarah, do we need any additional load testing before we flip the feature flag for the design partners?"),
                ("Sarah Chen", 92.0, 114.0, "Yes, I will run one more benchmark covering 50,000 utterances tomorrow morning just to verify P99 stays under half a second."),
                ("Priya Nair", 114.5, 134.0, "From a design perspective, users loved the split summary and transcript layout in usability testing. The only confusion was finding where to toggle soundbites."),
                ("Marcus Vance", 135.0, 156.0, "I moved the soundbite star and comment button right onto the utterance hover bar so it's immediately discoverable. Also, I still need to fix the PDF export page breaks for long bullet lists."),
                ("Priya Nair", 156.5, 180.0, "I'll also wrap up the empty-state illustrations for Topic Trackers by Wednesday so new workspaces don't feel blank before their first upload."),
                ("Alex Morgan", 180.5, 201.0, "Perfect. Let's keep SSO and granular team roles in Phase 2 for January so we don't jeopardize Tuesday's beta."),
                ("Alex Morgan", 202.0, 224.0, "I'll draft the beta release notes and email the 25 partner champions today. Let's reconvene Monday at 9 AM for final go/no-go."),
            ],
            "soundbites": [1, 4],
            "comments": [(1, "Alex Morgan", "Great latency win — let's include this metric in the launch post!")],
        },
        {
            "title": "Acme Corp Enterprise Discovery & Security Review",
            "meeting_date": now - timedelta(days=1, hours=3),
            "duration_seconds": 2580,
            "platform": "google_meet",
            "tags": ["sales", "customer-success"],
            "participants": [
                ("Alex Morgan", "alex@fireflies-clone.io", "host"),
                ("Elena Rostova", "elena@acmecorp.com", "attendee"),
                ("David Kim", "dkim@acmecorp.com", "attendee"),
            ],
            "summary_overview": (
                "Discovery call with Acme Corp's VP of Revenue Operations (Elena) and Security Architect (David). "
                "Acme currently manages 400+ weekly customer calls and wants automated action-item routing into HubSpot. "
                "David requested SOC 2 Type II documentation and data-retention controls before moving to a 120-seat pilot."
            ),
            "summary_bullets": [
                "Acme Corp runs ~400 customer discovery and CS calls per week across 120 reps.",
                "Top pain point: manual CRM note entry takes reps 25 minutes after each call.",
                "Security requires SOC 2 Type II report, 90-day transcript retention option, and EU data residency.",
                "Agreed on a 30-day pilot starting next month pending security questionnaire sign-off.",
            ],
            "keywords": ["enterprise", "hubspot", "security", "soc2", "pilot", "crm", "retention"],
            "chapters": [
                ("Current Workflow & Pain Points", "Elena describes rep note-taking bottlenecks across 400 weekly calls.", 0.0),
                ("CRM Sync & Action Item Routing", "Discussion of pushing extracted next steps directly to HubSpot deals.", 72.0),
                ("Security & Compliance Requirements", "David outlines SOC 2, encryption, and retention policy requirements.", 130.0),
            ],
            "action_items": [
                ("Send SOC 2 Type II attestation and data-processing addendum to David Kim", "Alex Morgan", "2026-12-13", "high", False, 145.0),
                ("Prepare 120-seat pilot pricing proposal with HubSpot integration tier", "Alex Morgan", "2026-12-16", "medium", False, 185.0),
                ("Confirm internal IT whitelist dates for Google Meet bot pilot", "Elena Rostova", "2026-12-18", "medium", True, 170.0),
            ],
            "segments": [
                ("Alex Morgan", 0.0, 22.0, "Elena and David, thanks for making time today. I'd love to start by understanding how your revenue team currently captures and shares call notes."),
                ("Elena Rostova", 22.5, 50.0, "Right now it's pretty fragmented. We have 120 account executives and customer success managers running roughly 400 calls a week, and everyone types notes into Google Docs before copying them to HubSpot."),
                ("Elena Rostova", 50.5, 71.0, "Reps spend at least 20 to 25 minutes after every call cleaning up action items, and half the time key objections never make it into the deal record."),
                ("Alex Morgan", 72.0, 98.0, "That's exactly what our AI summary and action-item extractor solves. Within seconds of a call ending, you get structured takeaways, speaker analytics, and clickable timestamps."),
                ("David Kim", 98.5, 129.0, "From an InfoSec standpoint, before we approve any pilot we need clarity on encryption at rest, model training policies, and whether we can configure a 90-day retention window."),
                ("Alex Morgan", 130.0, 155.0, "Absolutely. Customer transcripts are encrypted with AES-256 at rest, TLS 1.3 in transit, and zero-retention LLM agreements ensure data is never used for training. I'll send our SOC 2 Type II package right after this call."),
                ("Elena Rostova", 155.5, 178.0, "Great, I will coordinate with our IT team to whitelist the calendar integration so we can kick off a 30-day pilot next month."),
                ("Alex Morgan", 178.5, 198.0, "Sounds like a plan. I'll put together the pilot proposal and follow up with both of you by Wednesday."),
            ],
            "soundbites": [2, 5],
            "comments": [(2, "Alex Morgan", "Strong ROI metric: 25 mins saved per call x 400 calls/week.")],
        },
        {
            "title": "Architecture Deep Dive: Audio Streaming & Transcript Pipeline",
            "meeting_date": now - timedelta(days=2, hours=6),
            "duration_seconds": 2850,
            "platform": "teams",
            "tags": ["engineering"],
            "participants": [
                ("Sarah Chen", "sarah@fireflies-clone.io", "host"),
                ("Liam O'Connor", "liam@fireflies-clone.io", "attendee"),
                ("Marcus Vance", "marcus@fireflies-clone.io", "attendee"),
            ],
            "summary_overview": (
                "Engineering deep dive comparing WebSocket chunked streaming against WebVTT batch ingestion for "
                "uploaded recordings. The team standardized on normalized relational SQLite tables for segments, "
                "speakers, and chapters, and agreed to decouple summarization behind an async service interface."
            ),
            "summary_bullets": [
                "Standardized transcript parser to accept .txt, .vtt, and .json formats with uniform timestamp normalization.",
                "Relational schema separates participants, segments, chapters, tags, and action items with cascade deletes.",
                "Player seek-bar syncs via binary/linear lookup against segment [start_time, end_time] ranges.",
                "Added deterministic NLP fallback when external LLM API keys are absent.",
            ],
            "keywords": ["architecture", "sqlite", "fastapi", "webvtt", "streaming", "schema", "parser"],
            "chapters": [
                ("Ingestion Format Standards", "Evaluating .vtt, .json, and speaker-prefixed .txt parsing rules.", 0.0),
                ("Database Schema Normalization", "Reviewing foreign key constraints and cascade behaviors in SQLite.", 64.0),
                ("Bidirectional Player Sync", "Designing smooth scroll-to-active-utterance behavior in Next.js.", 122.0),
            ],
            "action_items": [
                ("Add unit tests for malformed VTT timestamps and overlapping speaker cues", "Liam O'Connor", "2026-12-14", "high", True, 52.0),
                ("Enable SQLite PRAGMA foreign_keys=ON on every connection checkout", "Sarah Chen", "2026-12-13", "high", True, 88.0),
                ("Document ER diagram and REST endpoints in README.md", "Marcus Vance", "2026-12-15", "medium", False, 145.0),
            ],
            "segments": [
                ("Sarah Chen", 0.0, 26.0, "Let's walk through the backend pipeline for transcript ingestion and summary generation. Right now users upload .txt, .vtt, or .json files, and we normalize everything into uniform segments."),
                ("Liam O'Connor", 26.5, 58.0, "I noticed some VTT files exported from Teams include <v Speaker> tags while Zoom uses 'Speaker: text'. I'll add test coverage for both plus malformed timestamps."),
                ("Sarah Chen", 64.0, 96.0, "On the database layer, let's make sure SQLite enforces foreign_keys=ON via a SQLAlchemy connect listener so deleting a meeting cleanly cascades to segments, chapters, comments, and action items."),
                ("Marcus Vance", 96.5, 128.0, "On the player side, clicking any transcript row jumps the seek bar to start_time, and as audio progresses we highlight whichever segment covers currentTime."),
                ("Liam O'Connor", 128.5, 152.0, "Clean separation. Marcus, once the endpoints stabilize, can you update the README with the schema overview and setup steps?"),
            ],
            "soundbites": [2],
            "comments": [],
        },
        {
            "title": "Design System 2.0 & Dark Mode Accessibility Critique",
            "meeting_date": now - timedelta(days=4, hours=2),
            "duration_seconds": 1620,
            "platform": "zoom",
            "tags": ["design", "product"],
            "participants": [
                ("Priya Nair", "priya@fireflies-clone.io", "host"),
                ("Marcus Vance", "marcus@fireflies-clone.io", "attendee"),
                ("Alex Morgan", "alex@fireflies-clone.io", "attendee"),
            ],
            "summary_overview": (
                "Design critique covering Fireflies-inspired purple brand tokens (#6D4AFF), dark mode contrast ratios, "
                "and transcript density. The team approved higher contrast timestamp pills and keyboard shortcuts "
                "for search navigation."
            ),
            "summary_bullets": [
                "Adopted WCAG AA contrast across both crisp light workspace and midnight dark mode.",
                "Refined speaker avatar colors to avoid clashing with active highlight borders.",
                "Added Ctrl+K global search shortcut and Enter/Shift+Enter match stepping inside transcripts.",
            ],
            "keywords": ["design", "accessibility", "contrast", "dark-mode", "typography", "shortcuts"],
            "chapters": [
                ("Color Tokens & Brand Identity", "Reviewing indigo-violet palette and neutral surfaces.", 0.0),
                ("Transcript Readability", "Adjusting line height, speaker badges, and highlight contrast.", 58.0),
            ],
            "action_items": [
                ("Verify WCAG AA contrast on muted timestamp badges in dark mode", "Priya Nair", "2026-12-14", "medium", True, 44.0),
                ("Wire Ctrl+K focus shortcut for the top global search bar", "Marcus Vance", "2026-12-15", "medium", False, 96.0),
            ],
            "segments": [
                ("Priya Nair", 0.0, 28.0, "Welcome to the Design System critique. Today we're checking our light and dark surface tokens to make sure long transcripts remain comfortable to scan for 30+ minutes."),
                ("Alex Morgan", 28.5, 55.0, "The purple active-line accent really nails the Fireflies aesthetic. Let's just make sure the timestamp pills stay legible in dark mode."),
                ("Priya Nair", 58.0, 82.0, "Agreed—I bumped the slate text token to #94A3B8 on #11131F surfaces which clears 4.5:1 contrast easily."),
                ("Marcus Vance", 82.5, 108.0, "I'll also wire up Ctrl+K to open global search from anywhere in the workspace."),
            ],
            "soundbites": [1],
            "comments": [],
        },
        {
            "title": "Weekly Engineering Sprint Standup #42",
            "meeting_date": now - timedelta(days=6, hours=1),
            "duration_seconds": 960,
            "platform": "google_meet",
            "tags": ["standup", "engineering"],
            "participants": [
                ("Sarah Chen", "sarah@fireflies-clone.io", "host"),
                ("Liam O'Connor", "liam@fireflies-clone.io", "attendee"),
                ("Marcus Vance", "marcus@fireflies-clone.io", "attendee"),
                ("Priya Nair", "priya@fireflies-clone.io", "attendee"),
            ],
            "summary_overview": (
                "Fast-paced 16-minute sprint standup reviewing open PRs, API validation fixes, and upcoming QA testing. "
                "No major blockers reported; team is on track for Friday code freeze."
            ),
            "summary_bullets": [
                "Backend action-items CRUD and cross-meeting tasks endpoint merged to main.",
                "Frontend upload modal now supports drag-and-drop .vtt, .txt, and .json transcript files.",
                "QA regression suite scheduled for Thursday afternoon.",
            ],
            "keywords": ["standup", "sprint", "upload", "testing", "release"],
            "chapters": [
                ("Backend Updates", "Sarah and Liam report on API endpoints and parser tests.", 0.0),
                ("Frontend & Design Progress", "Marcus and Priya cover upload modal and responsive layout.", 45.0),
            ],
            "action_items": [
                ("Run end-to-end smoke test on meeting creation and deletion flows", "Liam O'Connor", "2026-12-12", "medium", True, 65.0),
                ("Review open PR for mobile sidebar drawer", "Priya Nair", "2026-12-12", "low", False, 82.0),
            ],
            "segments": [
                ("Sarah Chen", 0.0, 22.0, "Morning everyone! Quick round-robin on sprint 42. Backend action items API and global search endpoints are merged and passing pytest."),
                ("Liam O'Connor", 22.5, 44.0, "I finished the VTT and JSON parsers and will run full smoke tests on meeting creation and deletion right after standup."),
                ("Marcus Vance", 45.0, 72.0, "Drag-and-drop file upload is wired up in the New Meeting modal. You can also paste raw transcript text or add structured lines directly."),
                ("Priya Nair", 72.5, 92.0, "I'll review Marcus's mobile sidebar PR this afternoon so we stay green for Friday's freeze."),
            ],
            "soundbites": [],
            "comments": [],
        },
        {
            "title": "Customer Onboarding & Retention Retrospective",
            "meeting_date": now - timedelta(days=9, hours=4),
            "duration_seconds": 2100,
            "platform": "upload",
            "tags": ["customer-success", "product"],
            "participants": [
                ("Alex Morgan", "alex@fireflies-clone.io", "host"),
                ("Elena Rostova", "elena@acmecorp.com", "attendee"),
                ("Priya Nair", "priya@fireflies-clone.io", "attendee"),
            ],
            "summary_overview": (
                "Retrospective analyzing first-week activation metrics for newly onboarded teams. Teams that assign "
                "at least three action items in their first meeting retain at 2.4x higher rates after 60 days."
            ),
            "summary_bullets": [
                "First-week activation jumps from 51% to 78% when teams start with pre-seeded sample meetings.",
                "Action item assignment is the #1 predictor of 60-day workspace retention.",
                "Customers requested one-click Markdown export for sharing notes in Notion and Slack.",
            ],
            "keywords": ["onboarding", "retention", "activation", "markdown", "notion", "metrics"],
            "chapters": [
                ("Activation Cohort Data", "Reviewing 60-day retention drivers across 180 workspaces.", 0.0),
                ("Export & Sharing Friction", "Prioritizing Markdown/TXT export and comment threads.", 60.0),
            ],
            "action_items": [
                ("Add one-click Copy as Markdown and Download .md export options", "Priya Nair", "2026-12-14", "high", True, 78.0),
                ("Track first-action-item completion funnel event", "Alex Morgan", "2026-12-17", "medium", False, 102.0),
            ],
            "segments": [
                ("Alex Morgan", 0.0, 30.0, "Looking at Q3 cohorts, teams that complete at least three action items inside their workspace during week one retain at more than double the baseline rate."),
                ("Priya Nair", 30.5, 60.0, "That matches what we heard in interviews. Also, pre-seeding example transcripts helps new users immediately see how AskFred and chapter outlines work."),
                ("Elena Rostova", 60.5, 92.0, "From the customer side, having a one-click Markdown export makes it effortless to drop meeting summaries straight into Notion or Confluence."),
                ("Alex Morgan", 92.5, 118.0, "Let's make Markdown and TXT export front and center in the meeting header, and instrument the action-item activation event."),
            ],
            "soundbites": [0],
            "comments": [(0, "Priya Nair", "Great insight to highlight in our product onboarding checklist.")],
        },
    ]

    for item in seed_meetings:
        meeting = Meeting(
            title=item["title"],
            meeting_date=item["meeting_date"],
            duration_seconds=item["duration_seconds"],
            platform=item["platform"],
            status="ready",
            summary_overview=item["summary_overview"],
            summary_bullets=item["summary_bullets"],
            keywords=item["keywords"],
        )
        db.add(meeting)
        db.flush()

        participant_map: dict[str, Participant] = {}
        for p_name, p_email, p_role in item["participants"]:
            participant = get_or_create_participant(db, p_name, p_email)
            participant_map[p_name] = participant
            db.add(
                MeetingParticipant(
                    meeting_id=meeting.id,
                    participant_id=participant.id,
                    role=p_role,
                )
            )

        for tag_name in item["tags"]:
            tag = get_or_create_tag(db, tag_name)
            db.add(MeetingTag(meeting_id=meeting.id, tag_id=tag.id))

        for order, (ch_title, ch_summary, ch_start) in enumerate(item["chapters"]):
            db.add(
                MeetingChapter(
                    meeting_id=meeting.id,
                    title=ch_title,
                    summary=ch_summary,
                    start_time=ch_start,
                    chapter_order=order,
                )
            )

        for ai_title, ai_assignee, ai_due, ai_prio, ai_done, ai_ts in item["action_items"]:
            db.add(
                ActionItem(
                    meeting_id=meeting.id,
                    title=ai_title,
                    assignee=ai_assignee,
                    due_date=ai_due,
                    priority=ai_prio,
                    completed=ai_done,
                    source_timestamp=ai_ts,
                )
            )

        created_segments: list[TranscriptSegment] = []
        soundbite_indices = set(item.get("soundbites", []))
        for seq, (speaker, start_t, end_t, text) in enumerate(item["segments"]):
            p = participant_map.get(speaker) or get_or_create_participant(db, speaker)
            seg = TranscriptSegment(
                meeting_id=meeting.id,
                participant_id=p.id,
                speaker_name=speaker,
                start_time=start_t,
                end_time=end_t,
                text=text,
                is_soundbite=(seq in soundbite_indices),
                sequence_order=seq,
            )
            db.add(seg)
            created_segments.append(seg)
        db.flush()

        for seg_idx, author, comment_text in item.get("comments", []):
            if 0 <= seg_idx < len(created_segments):
                db.add(
                    SegmentComment(
                        segment_id=created_segments[seg_idx].id,
                        author_name=author,
                        content=comment_text,
                    )
                )

    db.commit()
