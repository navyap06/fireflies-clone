"""Relational SQLite schema for the Fireflies.ai meeting assistant clone."""

from datetime import datetime, timezone

from sqlalchemy import (
    Boolean,
    DateTime,
    Float,
    ForeignKey,
    Integer,
    JSON,
    String,
    Text,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


def utcnow() -> datetime:
    """Return current UTC timestamp."""
    return datetime.now(timezone.utc)


class Meeting(Base):
    """Core meeting record holding metadata, AI summary, and relations."""

    __tablename__ = "meetings"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    title: Mapped[str] = mapped_column(String(255), nullable=False, index=True)
    meeting_date: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, index=True)
    duration_seconds: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    platform: Mapped[str] = mapped_column(String(50), nullable=False, default="zoom")
    status: Mapped[str] = mapped_column(String(30), nullable=False, default="ready")
    summary_overview: Mapped[str] = mapped_column(Text, nullable=False, default="")
    summary_bullets: Mapped[list[str]] = mapped_column(JSON, nullable=False, default=list)
    keywords: Mapped[list[str]] = mapped_column(JSON, nullable=False, default=list)
    audio_url: Mapped[str | None] = mapped_column(String(500), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, default=utcnow)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, default=utcnow, onupdate=utcnow
    )

    meeting_participants: Mapped[list["MeetingParticipant"]] = relationship(
        back_populates="meeting",
        cascade="all, delete-orphan",
        order_by="MeetingParticipant.id",
    )
    segments: Mapped[list["TranscriptSegment"]] = relationship(
        back_populates="meeting",
        cascade="all, delete-orphan",
        order_by="TranscriptSegment.sequence_order",
    )
    chapters: Mapped[list["MeetingChapter"]] = relationship(
        back_populates="meeting",
        cascade="all, delete-orphan",
        order_by="MeetingChapter.chapter_order",
    )
    action_items: Mapped[list["ActionItem"]] = relationship(
        back_populates="meeting",
        cascade="all, delete-orphan",
        order_by="ActionItem.id",
    )
    meeting_tags: Mapped[list["MeetingTag"]] = relationship(
        back_populates="meeting",
        cascade="all, delete-orphan",
    )


class Participant(Base):
    """Normalized participant / speaker profile reusable across meetings."""

    __tablename__ = "participants"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    name: Mapped[str] = mapped_column(String(120), nullable=False, unique=True, index=True)
    email: Mapped[str | None] = mapped_column(String(200), nullable=True)
    avatar_color: Mapped[str] = mapped_column(String(20), nullable=False, default="#6D4AFF")

    meeting_links: Mapped[list["MeetingParticipant"]] = relationship(back_populates="participant")
    segments: Mapped[list["TranscriptSegment"]] = relationship(back_populates="participant")


class MeetingParticipant(Base):
    """Many-to-many link between meetings and participants with role."""

    __tablename__ = "meeting_participants"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    meeting_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("meetings.id", ondelete="CASCADE"), nullable=False, index=True
    )
    participant_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("participants.id", ondelete="CASCADE"), nullable=False, index=True
    )
    role: Mapped[str] = mapped_column(String(40), nullable=False, default="attendee")

    meeting: Mapped["Meeting"] = relationship(back_populates="meeting_participants")
    participant: Mapped["Participant"] = relationship(back_populates="meeting_links")


class TranscriptSegment(Base):
    """Individual speaker utterance in a meeting transcript with timestamp bounds."""

    __tablename__ = "transcript_segments"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    meeting_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("meetings.id", ondelete="CASCADE"), nullable=False, index=True
    )
    participant_id: Mapped[int | None] = mapped_column(
        Integer, ForeignKey("participants.id", ondelete="SET NULL"), nullable=True
    )
    speaker_name: Mapped[str] = mapped_column(String(120), nullable=False, index=True)
    start_time: Mapped[float] = mapped_column(Float, nullable=False, default=0.0)
    end_time: Mapped[float] = mapped_column(Float, nullable=False, default=0.0)
    text: Mapped[str] = mapped_column(Text, nullable=False)
    is_soundbite: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    sequence_order: Mapped[int] = mapped_column(Integer, nullable=False, default=0)

    meeting: Mapped["Meeting"] = relationship(back_populates="segments")
    participant: Mapped["Participant | None"] = relationship(back_populates="segments")
    comments: Mapped[list["SegmentComment"]] = relationship(
        back_populates="segment",
        cascade="all, delete-orphan",
        order_by="SegmentComment.created_at",
    )


class MeetingChapter(Base):
    """AI-generated outline chapter / key topic anchored to a timestamp."""

    __tablename__ = "meeting_chapters"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    meeting_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("meetings.id", ondelete="CASCADE"), nullable=False, index=True
    )
    title: Mapped[str] = mapped_column(String(200), nullable=False)
    summary: Mapped[str] = mapped_column(Text, nullable=False, default="")
    start_time: Mapped[float] = mapped_column(Float, nullable=False, default=0.0)
    chapter_order: Mapped[int] = mapped_column(Integer, nullable=False, default=0)

    meeting: Mapped["Meeting"] = relationship(back_populates="chapters")


class ActionItem(Base):
    """Actionable task extracted from or added to a meeting."""

    __tablename__ = "action_items"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    meeting_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("meetings.id", ondelete="CASCADE"), nullable=False, index=True
    )
    title: Mapped[str] = mapped_column(String(400), nullable=False)
    assignee: Mapped[str] = mapped_column(String(120), nullable=False, default="Unassigned")
    due_date: Mapped[str | None] = mapped_column(String(40), nullable=True)
    priority: Mapped[str] = mapped_column(String(20), nullable=False, default="medium")
    completed: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    source_timestamp: Mapped[float | None] = mapped_column(Float, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, default=utcnow)

    meeting: Mapped["Meeting"] = relationship(back_populates="action_items")


class Tag(Base):
    """Topic tag for organizing and filtering meetings."""

    __tablename__ = "tags"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    name: Mapped[str] = mapped_column(String(60), nullable=False, unique=True, index=True)
    color: Mapped[str] = mapped_column(String(20), nullable=False, default="#6D4AFF")

    meeting_links: Mapped[list["MeetingTag"]] = relationship(back_populates="tag")


class MeetingTag(Base):
    """Many-to-many join between meetings and tags."""

    __tablename__ = "meeting_tags"

    meeting_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("meetings.id", ondelete="CASCADE"), primary_key=True
    )
    tag_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("tags.id", ondelete="CASCADE"), primary_key=True
    )

    meeting: Mapped["Meeting"] = relationship(back_populates="meeting_tags")
    tag: Mapped["Tag"] = relationship(back_populates="meeting_links")


class SegmentComment(Base):
    """User comment / annotation attached to a transcript segment."""

    __tablename__ = "segment_comments"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    segment_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("transcript_segments.id", ondelete="CASCADE"), nullable=False, index=True
    )
    author_name: Mapped[str] = mapped_column(String(120), nullable=False, default="Alex Morgan")
    content: Mapped[str] = mapped_column(Text, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, default=utcnow)

    segment: Mapped["TranscriptSegment"] = relationship(back_populates="comments")


class User(Base):
    """Registered workspace user for login/registration."""

    __tablename__ = "users"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    name: Mapped[str] = mapped_column(String(120), nullable=False)
    email: Mapped[str] = mapped_column(String(200), nullable=False, unique=True, index=True)
    password_hash: Mapped[str] = mapped_column(String(255), nullable=False)
    avatar_color: Mapped[str] = mapped_column(String(20), nullable=False, default="#F43F5E")
    plan: Mapped[str] = mapped_column(String(40), nullable=False, default="Free")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, default=utcnow)

    chat_threads: Mapped[list["AiChatThread"]] = relationship(
        back_populates="user",
        cascade="all, delete-orphan",
        order_by="AiChatThread.updated_at.desc()",
    )


class AiChatThread(Base):
    """Persisted AskFred AI Teammate chat conversation."""

    __tablename__ = "ai_chat_threads"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    user_id: Mapped[int | None] = mapped_column(
        Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=True, index=True
    )
    title: Mapped[str] = mapped_column(String(200), nullable=False, default="New Chat")
    tool_key: Mapped[str] = mapped_column(String(50), nullable=False, default="general")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, default=utcnow)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, default=utcnow, onupdate=utcnow
    )

    user: Mapped["User | None"] = relationship(back_populates="chat_threads")
    messages: Mapped[list["AiChatMessage"]] = relationship(
        back_populates="thread",
        cascade="all, delete-orphan",
        order_by="AiChatMessage.id",
    )


class AiChatMessage(Base):
    """Individual user or AskFred message inside a chat thread."""

    __tablename__ = "ai_chat_messages"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    thread_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("ai_chat_threads.id", ondelete="CASCADE"), nullable=False, index=True
    )
    role: Mapped[str] = mapped_column(String(20), nullable=False)
    content: Mapped[str] = mapped_column(Text, nullable=False)
    citations: Mapped[list[dict]] = mapped_column(JSON, nullable=False, default=list)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, default=utcnow)

    thread: Mapped["AiChatThread"] = relationship(back_populates="messages")


class SentEmail(Base):
    """Persisted meeting summary email log (real SMTP delivery or in-app outbox preview)."""

    __tablename__ = "sent_emails"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    meeting_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("meetings.id", ondelete="CASCADE"), nullable=False, index=True
    )
    recipient_email: Mapped[str] = mapped_column(String(200), nullable=False)
    subject: Mapped[str] = mapped_column(String(300), nullable=False)
    body_text: Mapped[str] = mapped_column(Text, nullable=False)
    body_html: Mapped[str] = mapped_column(Text, nullable=False)
    delivery_mode: Mapped[str] = mapped_column(String(30), nullable=False, default="outbox")
    status: Mapped[str] = mapped_column(String(30), nullable=False, default="sent")
    error_message: Mapped[str | None] = mapped_column(Text, nullable=True)
    sent_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, default=utcnow)


