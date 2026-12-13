"""AskFred Q&A service for answering questions grounded in a meeting transcript."""

from __future__ import annotations

import os
import re

import httpx

from app.models import Meeting
from app.schemas import AskFredCitation, AskFredResponse


def _tokenize(text: str) -> set[str]:
    return {w for w in re.findall(r"[A-Za-z0-9]{3,}", text.lower())}


def answer_meeting_question(meeting: Meeting, question: str) -> AskFredResponse:
    """Answer a user question about a meeting with transcript timestamp citations."""
    q_tokens = _tokenize(question)

    scored_segments = []
    for seg in meeting.segments:
        seg_tokens = _tokenize(seg.text) | _tokenize(seg.speaker_name)
        overlap = len(q_tokens & seg_tokens)
        if overlap > 0:
            scored_segments.append((overlap, seg))

    scored_segments.sort(key=lambda item: (-item[0], item[1].sequence_order))
    top_hits = [seg for _, seg in scored_segments[:3]]

    if not top_hits and meeting.segments:
        top_hits = meeting.segments[:2]

    citations = [
        AskFredCitation(
            segment_id=seg.id,
            speaker_name=seg.speaker_name,
            start_time=seg.start_time,
            excerpt=seg.text[:180] + ("..." if len(seg.text) > 180 else ""),
        )
        for seg in top_hits
    ]

    api_key = os.getenv("OPENAI_API_KEY", "").strip()
    if api_key and meeting.segments:
        try:
            context = "\n".join(
                f"[{int(s.start_time)}s] {s.speaker_name}: {s.text}" for s in meeting.segments[:100]
            )
            action_context = "\n".join(
                f"- {a.title} (Assignee: {a.assignee}, Done: {a.completed})" for a in meeting.action_items
            )
            resp = httpx.post(
                "https://api.openai.com/v1/chat/completions",
                headers={"Authorization": f"Bearer {api_key}"},
                json={
                    "model": os.getenv("OPENAI_MODEL", "gpt-4o-mini"),
                    "messages": [
                        {
                            "role": "system",
                            "content": "You are AskFred, Fireflies.ai's meeting assistant. Answer concisely based only on the meeting context.",
                        },
                        {
                            "role": "user",
                            "content": (
                                f"Meeting: {meeting.title}\nSummary: {meeting.summary_overview}\n"
                                f"Action items:\n{action_context}\n\nTranscript:\n{context}\n\nQuestion: {question}"
                            ),
                        },
                    ],
                    "temperature": 0.2,
                },
                timeout=20.0,
            )
            resp.raise_for_status()
            answer_text = resp.json()["choices"][0]["message"]["content"].strip()
            return AskFredResponse(answer=answer_text, citations=citations, mode="llm")
        except Exception:
            pass

    q_lower = question.lower()
    if any(k in q_lower for k in ("action", "task", "todo", "to-do", "deadline", "next step")):
        if meeting.action_items:
            lines = [
                f"• {a.title} — {a.assignee}" + (f" (Due {a.due_date})" if a.due_date else "")
                for a in meeting.action_items
            ]
            answer = f"Here are the tracked action items from **{meeting.title}**:\n" + "\n".join(lines)
        else:
            answer = "No action items have been recorded for this meeting yet."
        return AskFredResponse(answer=answer, citations=citations, mode="extractive")

    if any(k in q_lower for k in ("summary", "overview", "about", "recap", "tl;dr")):
        bullets = "\n".join(f"• {b}" for b in (meeting.summary_bullets or [])[:4])
        answer = f"{meeting.summary_overview}\n\n{bullets}".strip()
        return AskFredResponse(answer=answer, citations=citations, mode="extractive")

    if scored_segments:
        highlights = "\n".join(
            f"• **{seg.speaker_name}**: \"{seg.text}\"" for seg in top_hits
        )
        answer = f"Based on the transcript for **{meeting.title}**, here are the most relevant moments:\n{highlights}"
    else:
        answer = (
            f"I checked **{meeting.title}**, and while there wasn't an exact keyword match, "
            f"here is the overall summary: {meeting.summary_overview}"
        )

    return AskFredResponse(answer=answer, citations=citations, mode="extractive")
