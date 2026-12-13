"""Meeting summary email formatter and SMTP / outbox delivery service."""

from __future__ import annotations

import html
import os
import smtplib
from email.message import EmailMessage
from pathlib import Path

from dotenv import load_dotenv
from sqlalchemy.orm import Session

from app.models import Meeting, SentEmail

_ENV_PATH = Path(__file__).resolve().parent.parent.parent / ".env"


def _fmt_ts(sec: float) -> str:
    total = max(0, int(sec))
    return f"{total // 60:02d}:{total % 60:02d}"


def build_meeting_email_content(
    meeting: Meeting,
    *,
    include_action_items: bool = True,
    include_transcript: bool = True,
) -> tuple[str, str, str]:
    """Render subject, plain-text body, and Fireflies-styled HTML email body."""
    subject = f"Fireflies Meeting Notes: {meeting.title}"
    participants_str = ", ".join(
        mp.participant.name for mp in meeting.meeting_participants
    ) or "Workspace Participants"
    dur_mins = max(1, round(meeting.duration_seconds / 60))

    text_lines = [
        f"Meeting Summary — {meeting.title}",
        f"Date: {meeting.meeting_date.strftime('%b %d, %Y %I:%M %p UTC')} | Duration: {dur_mins} min",
        f"Participants: {participants_str}",
        "",
        "AI EXECUTIVE SUMMARY",
        meeting.summary_overview or "No summary generated.",
        "",
        "KEY TAKEAWAYS",
        *[f"• {b}" for b in (meeting.summary_bullets or [])],
    ]

    if include_action_items and meeting.action_items:
        text_lines += [
            "",
            "ACTION ITEMS",
            *[
                f"[{'x' if a.completed else ' '}] {a.title} — {a.assignee}"
                + (f" (Priority: {a.priority})" if a.priority else "")
                for a in meeting.action_items
            ],
        ]

    if include_transcript and meeting.segments:
        text_lines += [
            "",
            "TRANSCRIPT HIGHLIGHTS",
            *[
                f"[{_fmt_ts(s.start_time)}] {s.speaker_name}: {s.text}"
                for s in meeting.segments[:25]
            ],
        ]

    body_text = "\n".join(text_lines)

    bullets_html = "".join(
        f"<li style='margin-bottom:6px;color:#334155;'>{html.escape(b)}</li>"
        for b in (meeting.summary_bullets or [])
    )
    tasks_html = ""
    if include_action_items and meeting.action_items:
        rows = "".join(
            f"<li style='margin-bottom:6px;color:#334155;'>"
            f"<strong>{'✓' if a.completed else '☐'} {html.escape(a.title)}</strong> "
            f"<span style='color:#64748b;'>— {html.escape(a.assignee)}</span></li>"
            for a in meeting.action_items
        )
        tasks_html = (
            "<h3 style='margin:20px 0 8px;color:#0f172a;font-size:15px;'>Action Items</h3>"
            f"<ul style='padding-left:18px;margin:0;'>{rows}</ul>"
        )

    transcript_html = ""
    if include_transcript and meeting.segments:
        seg_rows = "".join(
            f"<p style='margin:0 0 8px;font-size:13px;color:#334155;'>"
            f"<span style='color:#6D4AFF;font-family:monospace;font-weight:600;'>[{_fmt_ts(s.start_time)}]</span> "
            f"<strong>{html.escape(s.speaker_name)}:</strong> {html.escape(s.text)}</p>"
            for s in meeting.segments[:20]
        )
        transcript_html = (
            "<h3 style='margin:20px 0 8px;color:#0f172a;font-size:15px;'>Transcript</h3>"
            f"<div style='background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:12px;'>{seg_rows}</div>"
        )

    body_html = f"""
    <div style="font-family:Inter,Segoe UI,Arial,sans-serif;max-width:640px;margin:0 auto;background:#ffffff;border:1px solid #e2e8f0;border-radius:14px;overflow:hidden;">
      <div style="background:linear-gradient(90deg,#6D4AFF,#EC4899);padding:18px 24px;color:#ffffff;">
        <div style="font-size:12px;opacity:0.9;font-weight:600;">fireflies.ai AI Notetaker</div>
        <h2 style="margin:4px 0 0;font-size:20px;">{html.escape(meeting.title)}</h2>
      </div>
      <div style="padding:22px 24px;">
        <div style="font-size:12px;color:#64748b;margin-bottom:14px;">
          {meeting.meeting_date.strftime('%b %d, %Y')} · {dur_mins} min · {html.escape(participants_str)}
        </div>
        <h3 style="margin:0 0 8px;color:#0f172a;font-size:15px;">AI Executive Summary</h3>
        <p style="margin:0 0 16px;font-size:14px;line-height:1.6;color:#334155;">
          {html.escape(meeting.summary_overview or '')}
        </p>
        <h3 style="margin:0 0 8px;color:#0f172a;font-size:15px;">Key Takeaways</h3>
        <ul style="padding-left:18px;margin:0;">{bullets_html}</ul>
        {tasks_html}
        {transcript_html}
      </div>
    </div>
    """.strip()

    return subject, body_text, body_html


def send_meeting_summary_email(
    db: Session,
    meeting: Meeting,
    recipient_email: str,
    *,
    include_action_items: bool = True,
    include_transcript: bool = True,
) -> SentEmail:
    """Send meeting summary via SMTP if configured; always persist a SentEmail record."""
    clean_recipient = recipient_email.strip()
    subject, body_text, body_html = build_meeting_email_content(
        meeting,
        include_action_items=include_action_items,
        include_transcript=include_transcript,
    )

    if _ENV_PATH.is_file():
        load_dotenv(_ENV_PATH, override=True)

    smtp_host = os.getenv("SMTP_HOST", "").strip()
    smtp_port = int((os.getenv("SMTP_PORT", "587") or "587").strip())
    smtp_user = os.getenv("SMTP_USER", "").strip()
    smtp_password = os.getenv("SMTP_PASSWORD", "").strip()
    smtp_from = os.getenv("SMTP_FROM", "").strip() or smtp_user or "fred@fireflies.ai"

    delivery_mode = "outbox"
    status_label = "saved_to_outbox"
    error_message: str | None = None

    if smtp_host and smtp_user and smtp_password:
        msg = EmailMessage()
        msg["Subject"] = subject
        msg["From"] = smtp_from
        msg["To"] = clean_recipient
        msg.set_content(body_text)
        msg.add_alternative(body_html, subtype="html")
        try:
            with smtplib.SMTP(smtp_host, smtp_port, timeout=15) as server:
                server.starttls()
                server.login(smtp_user, smtp_password)
                server.send_message(msg)
            delivery_mode = "smtp"
            status_label = "sent"
        except Exception as exc:
            delivery_mode = "outbox"
            status_label = "smtp_fallback"
            error_message = str(exc)

    record = SentEmail(
        meeting_id=meeting.id,
        recipient_email=clean_recipient,
        subject=subject,
        body_text=body_text,
        body_html=body_html,
        delivery_mode=delivery_mode,
        status=status_label,
        error_message=error_message,
    )
    db.add(record)
    db.commit()
    db.refresh(record)
    return record
