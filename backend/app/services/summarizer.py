"""AI summary, chapter outline, keyword, and action-item extraction service.

Uses OpenAI API when OPENAI_API_KEY is configured; otherwise falls back to a
deterministic extractive NLP pipeline so uploaded meetings always receive rich,
grounded AI notes offline.
"""

from __future__ import annotations

import json
import os
import re
from collections import Counter
from dataclasses import dataclass

import httpx

from app.services.parser import ParsedSegment

_STOPWORDS = {
    "about", "above", "after", "again", "against", "all", "also", "always", "and",
    "any", "are", "around", "because", "been", "before", "being", "between", "both",
    "but", "can", "could", "did", "does", "doing", "done", "down", "during", "each",
    "even", "every", "for", "from", "get", "getting", "going", "good", "got", "great",
    "had", "has", "have", "having", "here", "how", "into", "its", "just", "know",
    "let", "lets", "like", "look", "make", "many", "more", "most", "much", "need",
    "next", "not", "now", "off", "once", "one", "only", "other", "our", "out", "over",
    "really", "right", "said", "same", "see", "should", "since", "some", "still",
    "such", "sure", "take", "than", "that", "the", "their", "them", "then", "there",
    "these", "they", "thing", "think", "this", "those", "through", "time", "today",
    "too", "under", "until", "very", "want", "was", "way", "week", "well", "were",
    "what", "when", "where", "which", "while", "who", "will", "with", "would",
    "yeah", "yes", "you", "your",
}

_ACTION_PATTERNS = [
    re.compile(r"\b(?:i'll|i will|we'll|we will|will|need to|needs to|should|must|let's|going to|action item)\b", re.I),
    re.compile(r"\b(?:follow up|send|schedule|share|prepare|review|deploy|update|create|finalize|ship|set up)\b", re.I),
]


@dataclass
class GeneratedActionItem:
    title: str
    assignee: str
    priority: str
    source_timestamp: float


@dataclass
class GeneratedChapter:
    title: str
    summary: str
    start_time: float


@dataclass
class GeneratedSummary:
    overview: str
    bullets: list[str]
    keywords: list[str]
    chapters: list[GeneratedChapter]
    action_items: list[GeneratedActionItem]


def _extract_keywords(segments: list[ParsedSegment], top_n: int = 7) -> list[str]:
    counts: Counter[str] = Counter()
    for seg in segments:
        words = re.findall(r"[A-Za-z][A-Za-z0-9-]{3,}", seg.text.lower())
        for word in words:
            if word not in _STOPWORDS:
                counts[word] += 1
    return [word for word, _ in counts.most_common(top_n)]


def _extract_action_items(segments: list[ParsedSegment]) -> list[GeneratedActionItem]:
    items: list[GeneratedActionItem] = []
    seen_titles: set[str] = set()
    for seg in segments:
        sentences = re.split(r"(?<=[.!?])\s+", seg.text.strip())
        for sentence in sentences:
            if len(sentence) < 15:
                continue
            if any(p.search(sentence) for p in _ACTION_PATTERNS):
                clean = sentence.strip().rstrip(".")
                clean = re.sub(r"^(?:yes|yeah|okay|ok|sure|so|and),?\s+", "", clean, flags=re.I)
                if not clean:
                    continue
                normalized = clean[0].upper() + clean[1:]
                key = normalized.lower()[:45]
                if key in seen_titles:
                    continue
                seen_titles.add(key)
                priority = "high" if any(k in clean.lower() for k in ("asap", "urgent", "today", "blocker", "critical", "by friday")) else "medium"
                items.append(
                    GeneratedActionItem(
                        title=normalized[:240],
                        assignee=seg.speaker_name,
                        priority=priority,
                        source_timestamp=seg.start_time,
                    )
                )
            if len(items) >= 6:
                return items
    return items


def _build_chapters(segments: list[ParsedSegment], keywords: list[str]) -> list[GeneratedChapter]:
    if not segments:
        return []
    bucket_count = min(4, max(1, len(segments) // 3))
    chunk_size = max(1, (len(segments) + bucket_count - 1) // bucket_count)
    chapters: list[GeneratedChapter] = []

    for idx in range(0, len(segments), chunk_size):
        chunk = segments[idx : idx + chunk_size]
        chunk_kws = _extract_keywords(chunk, top_n=2)
        topic_label = " & ".join(w.capitalize() for w in chunk_kws) if chunk_kws else f"Part {len(chapters) + 1}"
        lead_text = chunk[0].text.strip()
        if len(lead_text) > 130:
            lead_text = lead_text[:127].rsplit(" ", 1)[0] + "..."
        chapters.append(
            GeneratedChapter(
                title=f"{topic_label} Discussion",
                summary=lead_text,
                start_time=chunk[0].start_time,
            )
        )
    return chapters


def _extractive_summarize(title: str, segments: list[ParsedSegment]) -> GeneratedSummary:
    if not segments:
        return GeneratedSummary(
            overview=f"Meeting record created for '{title}'. Add transcript lines to generate detailed AI notes.",
            bullets=["No transcript segments provided yet."],
            keywords=[],
            chapters=[],
            action_items=[],
        )

    speakers = list(dict.fromkeys(seg.speaker_name for seg in segments))
    keywords = _extract_keywords(segments)
    action_items = _extract_action_items(segments)
    chapters = _build_chapters(segments, keywords)

    scored: list[tuple[int, int, ParsedSegment]] = []
    kw_set = set(keywords)
    for idx, seg in enumerate(segments):
        words = set(re.findall(r"[A-Za-z][A-Za-z0-9-]{3,}", seg.text.lower()))
        score = len(words & kw_set) * 2 + min(len(seg.text) // 40, 3)
        scored.append((score, idx, seg))

    top_segments = sorted(scored, key=lambda x: (-x[0], x[1]))[:4]
    top_segments.sort(key=lambda x: x[1])
    bullets = [f"{seg.speaker_name}: {seg.text.strip()}" for _, _, seg in top_segments]

    speaker_str = ", ".join(speakers[:4]) + (f" and {len(speakers) - 4} others" if len(speakers) > 4 else "")
    topic_str = ", ".join(keywords[:4]) if keywords else "project alignment"
    overview = (
        f"In '{title}', {speaker_str} discussed {topic_str} across {len(segments)} transcript segments. "
        f"The conversation produced {len(action_items)} tracked action item(s) and covered {len(chapters)} main topic block(s)."
    )

    return GeneratedSummary(
        overview=overview,
        bullets=bullets,
        keywords=keywords,
        chapters=chapters,
        action_items=action_items,
    )


def _llm_summarize(title: str, segments: list[ParsedSegment]) -> GeneratedSummary | None:
    api_key = os.getenv("OPENAI_API_KEY", "").strip()
    if not api_key or not segments:
        return None

    model = os.getenv("OPENAI_MODEL", "gpt-4o-mini")
    transcript_text = "\n".join(
        f"[{int(s.start_time)}s] {s.speaker_name}: {s.text}" for s in segments[:120]
    )
    prompt = (
        "Analyze this meeting transcript and return strict JSON with keys: "
        "overview (string), bullets (array of 3-5 concise strings), keywords (array of 5-8 lowercase words), "
        "chapters (array of {title, summary, start_time}), "
        "action_items (array of {title, assignee, priority ('low'|'medium'|'high'), source_timestamp}).\n\n"
        f"Title: {title}\nTranscript:\n{transcript_text}"
    )

    try:
        response = httpx.post(
            "https://api.openai.com/v1/chat/completions",
            headers={"Authorization": f"Bearer {api_key}"},
            json={
                "model": model,
                "response_format": {"type": "json_object"},
                "messages": [
                    {"role": "system", "content": "You are Fireflies AI meeting note taker."},
                    {"role": "user", "content": prompt},
                ],
                "temperature": 0.2,
            },
            timeout=20.0,
        )
        response.raise_for_status()
        payload = json.loads(response.json()["choices"][0]["message"]["content"])
        return GeneratedSummary(
            overview=str(payload.get("overview", "")),
            bullets=[str(b) for b in payload.get("bullets", [])][:6],
            keywords=[str(k).lower() for k in payload.get("keywords", [])][:8],
            chapters=[
                GeneratedChapter(
                    title=str(c.get("title", "Section")),
                    summary=str(c.get("summary", "")),
                    start_time=float(c.get("start_time", 0.0)),
                )
                for c in payload.get("chapters", [])
            ],
            action_items=[
                GeneratedActionItem(
                    title=str(a.get("title", "")),
                    assignee=str(a.get("assignee", "Unassigned")),
                    priority=str(a.get("priority", "medium")) if a.get("priority") in {"low", "medium", "high"} else "medium",
                    source_timestamp=float(a.get("source_timestamp", 0.0)),
                )
                for a in payload.get("action_items", [])
                if a.get("title")
            ],
        )
    except Exception:
        return None


def generate_meeting_summary(title: str, segments: list[ParsedSegment]) -> GeneratedSummary:
    """Generate AI summary using LLM if configured, otherwise deterministic extractive NLP."""
    llm_result = _llm_summarize(title, segments)
    if llm_result is not None:
        return llm_result
    return _extractive_summarize(title, segments)
