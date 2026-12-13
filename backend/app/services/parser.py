"""Multi-format transcript parser supporting .txt, .vtt, .json, and raw text."""

import json
import re
from dataclasses import dataclass


@dataclass
class ParsedSegment:
    speaker_name: str
    start_time: float
    end_time: float
    text: str


_TIMESTAMP_RE = re.compile(
    r"^(?:\[|\()?(?:(\d{1,2}):)?(\d{1,2}):(\d{2})(?:\.\d+)?(?:\]|\))?"
)
_VTT_CUE_RE = re.compile(
    r"(?:(\d{1,2}):)?(\d{2}):(\d{2})(?:[.,](\d{1,3}))?\s*-->\s*(?:(\d{1,2}):)?(\d{2}):(\d{2})(?:[.,](\d{1,3}))?"
)
_SPEAKER_LINE_RE = re.compile(
    r"^(?:\[(?P<ts1>(?:\d{1,2}:)?\d{1,2}:\d{2}(?:\.\d+)?)\]\s*)?"
    r"(?P<speaker>[A-Za-z][A-Za-z0-9 ._-]{0,48}?)"
    r"(?:\s*\((?P<ts2>(?:\d{1,2}:)?\d{1,2}:\d{2}(?:\.\d+)?)\))?"
    r":\s*(?P<text>.+)$"
)
_VTT_VOICE_TAG_RE = re.compile(r"^<v\s+([^>]+)>(.+)$", re.IGNORECASE)


def _to_seconds(hours: str | None, minutes: str, seconds: str, millis: str | None = None) -> float:
    h = int(hours) if hours else 0
    m = int(minutes)
    s = int(seconds)
    ms = int(millis.ljust(3, "0")) / 1000.0 if millis else 0.0
    return round(h * 3600 + m * 60 + s + ms, 2)


def _parse_ts_token(token: str) -> float:
    parts = token.strip("[]() ").split(":")
    if len(parts) == 3:
        return round(int(parts[0]) * 3600 + int(parts[1]) * 60 + float(parts[2]), 2)
    if len(parts) == 2:
        return round(int(parts[0]) * 60 + float(parts[1]), 2)
    return 0.0


def parse_vtt(content: str) -> list[ParsedSegment]:
    """Parse WebVTT subtitle content into timestamped speaker segments."""
    lines = [line.strip() for line in content.replace("\r\n", "\n").split("\n")]
    segments: list[ParsedSegment] = []
    idx = 0
    while idx < len(lines):
        line = lines[idx]
        match = _VTT_CUE_RE.search(line)
        if not match:
            idx += 1
            continue
        start = _to_seconds(match.group(1), match.group(2), match.group(3), match.group(4))
        end = _to_seconds(match.group(5), match.group(6), match.group(7), match.group(8))
        idx += 1
        cue_lines: list[str] = []
        while idx < len(lines) and lines[idx] != "":
            cue_lines.append(lines[idx])
            idx += 1
        raw_text = " ".join(cue_lines).strip()
        if not raw_text:
            continue

        speaker = "Speaker 1"
        text = raw_text
        voice_match = _VTT_VOICE_TAG_RE.match(raw_text)
        if voice_match:
            speaker = voice_match.group(1).strip()
            text = re.sub(r"</v>", "", voice_match.group(2)).strip()
        elif ":" in raw_text:
            prefix, rest = raw_text.split(":", 1)
            if 1 <= len(prefix.strip()) <= 40 and not prefix.strip().isdigit():
                speaker = prefix.strip()
                text = rest.strip()

        segments.append(
            ParsedSegment(
                speaker_name=speaker,
                start_time=start,
                end_time=max(end, start + 2.0),
                text=text,
            )
        )
    return segments


def parse_json_transcript(content: str) -> list[ParsedSegment]:
    """Parse JSON transcript payload (list of utterances or object with segments)."""
    data = json.loads(content)
    raw_list = data.get("segments", data.get("transcript", [])) if isinstance(data, dict) else data
    if not isinstance(raw_list, list):
        raise ValueError("JSON transcript must be a list of segments or an object with 'segments'.")

    segments: list[ParsedSegment] = []
    running_time = 0.0
    for item in raw_list:
        if not isinstance(item, dict):
            continue
        text = str(item.get("text") or item.get("utterance") or item.get("content") or "").strip()
        if not text:
            continue
        speaker = str(
            item.get("speaker_name") or item.get("speaker") or item.get("name") or "Speaker 1"
        ).strip()
        start = item.get("start_time", item.get("start"))
        end = item.get("end_time", item.get("end"))
        start_val = float(start) if isinstance(start, (int, float)) else running_time
        estimated_dur = max(4.0, round(len(text.split()) * 0.45, 1))
        end_val = float(end) if isinstance(end, (int, float)) else round(start_val + estimated_dur, 1)
        running_time = max(running_time, end_val + 0.5)
        segments.append(
            ParsedSegment(
                speaker_name=speaker,
                start_time=start_val,
                end_time=max(end_val, start_val + 1.0),
                text=text,
            )
        )
    return segments


def parse_plain_text(content: str) -> list[ParsedSegment]:
    """Parse plain text transcripts with optional timestamps and speaker prefixes."""
    lines = [line.strip() for line in content.replace("\r\n", "\n").split("\n") if line.strip()]
    segments: list[ParsedSegment] = []
    running_time = 0.0

    for line in lines:
        match = _SPEAKER_LINE_RE.match(line)
        if match:
            ts_token = match.group("ts1") or match.group("ts2")
            speaker = match.group("speaker").strip()
            text = match.group("text").strip()
            start = _parse_ts_token(ts_token) if ts_token else running_time
        else:
            ts_match = _TIMESTAMP_RE.match(line)
            if ts_match:
                start = _to_seconds(ts_match.group(1), ts_match.group(2), ts_match.group(3))
                text = line[ts_match.end():].strip(" -:")
                speaker = "Speaker 1"
            else:
                start = running_time
                speaker = "Speaker 1"
                text = line

        if not text:
            continue
        duration = max(4.0, round(len(text.split()) * 0.45, 1))
        end = round(start + duration, 1)
        running_time = end + 1.0
        segments.append(
            ParsedSegment(
                speaker_name=speaker,
                start_time=start,
                end_time=end,
                text=text,
            )
        )

    # Fix end times when explicit start timestamps exist so ranges stay contiguous
    for i in range(len(segments) - 1):
        if segments[i + 1].start_time > segments[i].start_time:
            segments[i].end_time = min(segments[i].end_time, segments[i + 1].start_time)
            if segments[i].end_time <= segments[i].start_time:
                segments[i].end_time = segments[i].start_time + 1.0

    return segments


def parse_transcript(content: str, filename: str | None = None) -> list[ParsedSegment]:
    """Detect format from filename or content and parse transcript into segments."""
    stripped = content.strip()
    if not stripped:
        return []

    ext = filename.lower().rsplit(".", 1)[-1] if filename and "." in filename else ""
    if ext == "vtt" or stripped.upper().startswith("WEBVTT"):
        parsed = parse_vtt(stripped)
        if parsed:
            return parsed

    if ext == "json" or stripped.startswith("[") or stripped.startswith("{"):
        try:
            parsed = parse_json_transcript(stripped)
            if parsed:
                return parsed
        except (json.JSONDecodeError, ValueError):
            pass

    return parse_plain_text(stripped)
