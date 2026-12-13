"""Workspace-wide AskFred AI Teammate chat & skills endpoints."""

from __future__ import annotations

import os
import re

import httpx
from fastapi import APIRouter, Depends, HTTPException, Response, status
from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.database import get_db
from app.models import (
    ActionItem,
    AiChatMessage,
    AiChatThread,
    Meeting,
    MeetingParticipant,
    Participant,
    User,
)
from app.routers.auth import get_optional_user
from app.schemas import (
    AiChatCitation,
    AiChatMessageRead,
    AiChatRequest,
    AiChatResponse,
    AiChatThreadRead,
)
from app.services.qa import answer_meeting_question

router = APIRouter(prefix="/api/ai", tags=["ai"])


def _tokenize(text: str) -> set[str]:
    return {w for w in re.findall(r"[A-Za-z0-9]{3,}", text.lower())}


def _generate_workspace_reply(
    db: Session,
    message: str,
    tool_key: str,
    meeting_id: int | None,
) -> tuple[str, list[dict]]:
    if meeting_id is not None:
        meeting = db.scalar(
            select(Meeting)
            .options(selectinload(Meeting.segments), selectinload(Meeting.action_items))
            .where(Meeting.id == meeting_id)
        )
        if meeting:
            res = answer_meeting_question(meeting, message)
            cits = [
                {
                    "meeting_id": meeting.id,
                    "meeting_title": meeting.title,
                    "speaker_name": c.speaker_name,
                    "start_time": c.start_time,
                    "excerpt": c.excerpt,
                }
                for c in res.citations
            ]
            return res.answer, cits

    meetings = list(
        db.scalars(
            select(Meeting)
            .options(
                selectinload(Meeting.segments),
                selectinload(Meeting.action_items),
                selectinload(Meeting.meeting_participants).selectinload(MeetingParticipant.participant),
            )
            .order_by(Meeting.meeting_date.desc())
        )
    )
    open_tasks = list(
        db.scalars(
            select(ActionItem)
            .options(selectinload(ActionItem.meeting))
            .where(ActionItem.completed == False)  # noqa: E712
            .order_by(ActionItem.id.desc())
        )
    )

    msg_lower = message.lower().strip()

    if tool_key == "daily_brief" or "daily brief" in msg_lower or msg_lower.startswith("/brief"):
        recent = meetings[:3]
        lines = [
            f"• **{m.title}** ({len(m.action_items)} tasks) — {m.summary_overview[:130]}..."
            for m in recent
        ]
        cits = [
            {
                "meeting_id": m.id,
                "meeting_title": m.title,
                "speaker_name": m.segments[0].speaker_name if m.segments else None,
                "start_time": m.segments[0].start_time if m.segments else 0.0,
                "excerpt": m.summary_overview[:140],
            }
            for m in recent
        ]
        answer = (
            f"Here is your **Daily Brief** across your {len(meetings)} workspace meetings "
            f"and {len(open_tasks)} open action items:\n\n" + "\n".join(lines)
        )
        return answer, cits

    if tool_key == "meeting_prep" or "prep" in msg_lower:
        recent = meetings[:2]
        cits = [
            {
                "meeting_id": m.id,
                "meeting_title": m.title,
                "speaker_name": None,
                "start_time": 0.0,
                "excerpt": m.summary_overview[:140],
            }
            for m in recent
        ]
        task_preview = "\n".join(
            f"• {t.title} (**{t.assignee}**)" for t in open_tasks[:4]
        )
        answer = (
            "**Meeting Prep Context** from your recent calls:\n"
            + "\n".join(f"• **{m.title}**: {m.summary_bullets[0] if m.summary_bullets else m.summary_overview[:120]}" for m in recent)
            + ("\n\n**Pending follow-ups to review:**\n" + task_preview if task_preview else "")
        )
        return answer, cits

    if tool_key == "task_manager" or any(k in msg_lower for k in ("task", "action item", "todo", "/tasks")):
        cits = []
        seen_m: set[int] = set()
        for t in open_tasks[:4]:
            if t.meeting and t.meeting.id not in seen_m:
                seen_m.add(t.meeting.id)
                cits.append(
                    {
                        "meeting_id": t.meeting.id,
                        "meeting_title": t.meeting.title,
                        "speaker_name": t.assignee,
                        "start_time": t.source_timestamp or 0.0,
                        "excerpt": t.title,
                    }
                )
        if not open_tasks:
            return "All action items across your meetings are completed!", []
        lines = [
            f"• **{t.title}** — {t.assignee}"
            + (f" (Due {t.due_date})" if t.due_date else "")
            + (f" [{t.meeting.title}]" if t.meeting else "")
            for t in open_tasks[:7]
        ]
        return f"You have **{len(open_tasks)} open action items** across your meetings:\n\n" + "\n".join(lines), cits

    if tool_key == "email_assistant" or "email" in msg_lower or msg_lower.startswith("/email"):
        latest = meetings[0] if meetings else None
        if not latest:
            return "Create or upload a meeting first so I can draft a follow-up email!", []
        bullets = "\n".join(f"- {b}" for b in (latest.summary_bullets or [])[:3])
        tasks = "\n".join(f"- {a.title} ({a.assignee})" for a in latest.action_items[:4])
        answer = (
            f"Here is a ready-to-send follow-up email based on **{latest.title}**:\n\n"
            f"**Subject:** Follow-up & Action Items: {latest.title}\n\n"
            f"Hi team,\n\nThanks for joining today's session. Key highlights:\n{bullets}\n\n"
            f"Next steps:\n{tasks}\n\nBest,\nNAVYA"
        )
        return answer, [
            {
                "meeting_id": latest.id,
                "meeting_title": latest.title,
                "speaker_name": None,
                "start_time": 0.0,
                "excerpt": latest.summary_overview[:140],
            }
        ]

    if tool_key == "slack_assistant" or "slack" in msg_lower:
        latest = meetings[0] if meetings else None
        if not latest:
            return "No meetings found yet to format a Slack update.", []
        bullets = "\n".join(f"• {b}" for b in (latest.summary_bullets or [])[:3])
        return (
            f"Slack recap snippet for **{latest.title}**:\n\n"
            f"*Meeting Recap — {latest.title}*\n{bullets}",
            [
                {
                    "meeting_id": latest.id,
                    "meeting_title": latest.title,
                    "speaker_name": None,
                    "start_time": 0.0,
                    "excerpt": latest.summary_overview[:140],
                }
            ],
        )

    if tool_key == "scheduler" or "schedule" in msg_lower or "booking" in msg_lower:
        return (
            "Your **Fireflies Scheduler** booking link is `fireflies.ai/book/navya-sync`. "
            "I can prep agendas from your last meeting automatically whenever a new invite is booked.",
            [],
        )

    # Cross-meeting semantic/keyword retrieval
    q_tokens = _tokenize(message)
    scored_hits: list[tuple[int, Meeting, str, float | None, str]] = []
    for m in meetings:
        for seg in m.segments:
            overlap = len(q_tokens & (_tokenize(seg.text) | _tokenize(seg.speaker_name)))
            if overlap > 0:
                scored_hits.append((overlap + 1, m, seg.speaker_name, seg.start_time, seg.text))
        title_overlap = len(q_tokens & (_tokenize(m.title) | _tokenize(m.summary_overview)))
        if title_overlap > 0:
            scored_hits.append((title_overlap, m, "Summary", 0.0, m.summary_overview))

    scored_hits.sort(key=lambda x: -x[0])
    top = scored_hits[:4]

    api_key = os.getenv("OPENAI_API_KEY", "").strip()
    if api_key and meetings:
        try:
            ctx = "\n".join(
                f"Meeting #{m.id} ({m.title}): {m.summary_overview}" for m in meetings[:6]
            )
            resp = httpx.post(
                "https://api.openai.com/v1/chat/completions",
                headers={"Authorization": f"Bearer {api_key}"},
                json={
                    "model": os.getenv("OPENAI_MODEL", "gpt-4o-mini"),
                    "messages": [
                        {"role": "system", "content": "You are AskFred, Fireflies.ai's AI teammate."},
                        {"role": "user", "content": f"Meetings context:\n{ctx}\n\nQuestion: {message}"},
                    ],
                    "temperature": 0.2,
                },
                timeout=20.0,
            )
            resp.raise_for_status()
            llm_ans = resp.json()["choices"][0]["message"]["content"].strip()
            cits = [
                {
                    "meeting_id": m.id,
                    "meeting_title": m.title,
                    "speaker_name": sp,
                    "start_time": ts,
                    "excerpt": txt[:150],
                }
                for _, m, sp, ts, txt in top
            ]
            return llm_ans, cits
        except Exception:
            pass

    if top:
        bullets = "\n".join(
            f"• **{m.title}** ({sp}): \"{txt[:180]}\"" for _, m, sp, _, txt in top[:3]
        )
        cits = [
            {
                "meeting_id": m.id,
                "meeting_title": m.title,
                "speaker_name": sp,
                "start_time": ts,
                "excerpt": txt[:150],
            }
            for _, m, sp, ts, txt in top[:3]
        ]
        return f"Here is what I found across your Fireflies workspace:\n\n{bullets}", cits

    recent_titles = ", ".join(m.title for m in meetings[:3])
    return (
        f"I searched across {len(meetings)} meetings ({recent_titles}). "
        "Try asking about specific topics like *latency*, *HubSpot*, *SOC 2*, *action items*, or click **Daily Brief**!",
        [],
    )


@router.get("/threads", response_model=list[AiChatThreadRead])
def list_chat_threads(
    user: User | None = Depends(get_optional_user),
    db: Session = Depends(get_db),
) -> list[AiChatThreadRead]:
    """List saved AskFred chat conversations for the sidebar."""
    stmt = (
        select(AiChatThread)
        .options(selectinload(AiChatThread.messages))
        .order_by(AiChatThread.updated_at.desc())
    )
    if user:
        stmt = stmt.where((AiChatThread.user_id == user.id) | (AiChatThread.user_id.is_(None)))
    threads = list(db.scalars(stmt.limit(20)))
    return [AiChatThreadRead.model_validate(t) for t in threads]


@router.get("/threads/{thread_id}", response_model=AiChatThreadRead)
def get_chat_thread(thread_id: int, db: Session = Depends(get_db)) -> AiChatThreadRead:
    """Retrieve a single AskFred chat thread and all its messages."""
    thread = db.scalar(
        select(AiChatThread)
        .options(selectinload(AiChatThread.messages))
        .where(AiChatThread.id == thread_id)
    )
    if not thread:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Chat thread not found")
    return AiChatThreadRead.model_validate(thread)


@router.delete("/threads/{thread_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_chat_thread(thread_id: int, db: Session = Depends(get_db)) -> Response:
    """Delete an AskFred chat thread."""
    thread = db.get(AiChatThread, thread_id)
    if not thread:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Chat thread not found")
    db.delete(thread)
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.post("/chat", response_model=AiChatResponse)
def chat_with_fred(
    payload: AiChatRequest,
    user: User | None = Depends(get_optional_user),
    db: Session = Depends(get_db),
) -> AiChatResponse:
    """Send a prompt to AskFred across the workspace (or scoped to a meeting) and persist history."""
    thread: AiChatThread | None = None
    if payload.thread_id is not None:
        thread = db.get(AiChatThread, payload.thread_id)

    if thread is None:
        clean_title = payload.message.strip()[:52]
        thread = AiChatThread(
            user_id=user.id if user else None,
            title=clean_title,
            tool_key=payload.tool_key,
        )
        db.add(thread)
        db.flush()

    user_msg = AiChatMessage(
        thread_id=thread.id,
        role="user",
        content=payload.message.strip(),
        citations=[],
    )
    db.add(user_msg)

    reply_text, citations = _generate_workspace_reply(
        db, payload.message, payload.tool_key, payload.meeting_id
    )
    bot_msg = AiChatMessage(
        thread_id=thread.id,
        role="assistant",
        content=reply_text,
        citations=citations,
    )
    db.add(bot_msg)
    db.commit()
    db.refresh(bot_msg)
    db.refresh(thread)

    return AiChatResponse(
        thread_id=thread.id,
        thread_title=thread.title,
        reply=AiChatMessageRead(
            id=bot_msg.id,
            thread_id=bot_msg.thread_id,
            role=bot_msg.role,
            content=bot_msg.content,
            citations=[AiChatCitation(**c) for c in citations],
            created_at=bot_msg.created_at,
        ),
    )
