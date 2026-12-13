"""Pydantic v2 request and response schemas."""

from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field


PlatformType = Literal["zoom", "google_meet", "teams", "upload"]
PriorityType = Literal["low", "medium", "high"]


class ParticipantRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    email: str | None = None
    avatar_color: str
    role: str = "attendee"


class TagRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    color: str


class SegmentCommentCreate(BaseModel):
    author_name: str = Field(default="Alex Morgan", min_length=1, max_length=120)
    content: str = Field(..., min_length=1, max_length=1000)


class SegmentCommentRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    segment_id: int
    author_name: str
    content: str
    created_at: datetime


class TranscriptSegmentInput(BaseModel):
    speaker_name: str = Field(..., min_length=1, max_length=120)
    start_time: float = Field(..., ge=0)
    end_time: float = Field(..., ge=0)
    text: str = Field(..., min_length=1)


class TranscriptSegmentRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    meeting_id: int
    participant_id: int | None = None
    speaker_name: str
    start_time: float
    end_time: float
    text: str
    is_soundbite: bool
    sequence_order: int
    comments: list[SegmentCommentRead] = Field(default_factory=list)


class SegmentUpdate(BaseModel):
    is_soundbite: bool | None = None
    speaker_name: str | None = Field(default=None, min_length=1, max_length=120)
    text: str | None = Field(default=None, min_length=1)


class ChapterInput(BaseModel):
    title: str = Field(..., min_length=1, max_length=200)
    summary: str = ""
    start_time: float = Field(default=0.0, ge=0)


class ChapterRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    meeting_id: int
    title: str
    summary: str
    start_time: float
    chapter_order: int


class ActionItemCreate(BaseModel):
    title: str = Field(..., min_length=1, max_length=400)
    assignee: str = Field(default="Unassigned", max_length=120)
    due_date: str | None = Field(default=None, max_length=40)
    priority: PriorityType = "medium"
    completed: bool = False
    source_timestamp: float | None = Field(default=None, ge=0)


class ActionItemUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=1, max_length=400)
    assignee: str | None = Field(default=None, max_length=120)
    due_date: str | None = Field(default=None, max_length=40)
    priority: PriorityType | None = None
    completed: bool | None = None


class ActionItemRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    meeting_id: int
    title: str
    assignee: str
    due_date: str | None = None
    priority: str
    completed: bool
    source_timestamp: float | None = None
    created_at: datetime
    meeting_title: str | None = None


class MeetingCreate(BaseModel):
    title: str = Field(..., min_length=1, max_length=255)
    meeting_date: datetime | None = None
    duration_seconds: int | None = Field(default=None, ge=0)
    platform: PlatformType = "upload"
    participants: list[str] = Field(default_factory=list)
    tags: list[str] = Field(default_factory=list)
    raw_transcript: str | None = None
    segments: list[TranscriptSegmentInput] | None = None
    generate_summary: bool = True


class MeetingUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=1, max_length=255)
    meeting_date: datetime | None = None
    platform: PlatformType | None = None
    participants: list[str] | None = None
    tags: list[str] | None = None
    summary_overview: str | None = None
    summary_bullets: list[str] | None = None


class MeetingListItem(BaseModel):
    id: int
    title: str
    meeting_date: datetime
    duration_seconds: int
    platform: str
    status: str
    summary_overview: str
    keywords: list[str]
    participants: list[ParticipantRead]
    tags: list[TagRead]
    action_items_total: int
    action_items_completed: int
    segment_count: int
    matched_snippet: str | None = None
    created_at: datetime


class MeetingDetail(BaseModel):
    id: int
    title: str
    meeting_date: datetime
    duration_seconds: int
    platform: str
    status: str
    summary_overview: str
    summary_bullets: list[str]
    keywords: list[str]
    audio_url: str | None = None
    participants: list[ParticipantRead]
    tags: list[TagRead]
    chapters: list[ChapterRead]
    action_items: list[ActionItemRead]
    segments: list[TranscriptSegmentRead]
    created_at: datetime
    updated_at: datetime


class AskFredRequest(BaseModel):
    question: str = Field(..., min_length=1, max_length=1000)


class AskFredCitation(BaseModel):
    segment_id: int
    speaker_name: str
    start_time: float
    excerpt: str


class AskFredResponse(BaseModel):
    answer: str
    citations: list[AskFredCitation]
    mode: Literal["llm", "extractive"]


class GlobalSearchHit(BaseModel):
    meeting_id: int
    meeting_title: str
    meeting_date: datetime
    platform: str
    hit_type: Literal["title", "participant", "transcript", "summary"]
    segment_id: int | None = None
    speaker_name: str | None = None
    start_time: float | None = None
    snippet: str


LiveCaptureMode = Literal["mic", "tab", "bot_stream"]


class LiveFinishSegment(BaseModel):
    speaker_name: str = Field(..., min_length=1, max_length=120)
    start_time: float = Field(..., ge=0)
    end_time: float = Field(..., ge=0)
    text: str = Field(..., min_length=1)
    is_soundbite: bool = False


class LiveSessionCreate(BaseModel):
    title: str = Field(default="Live Meeting Recording", min_length=1, max_length=255)
    meeting_url: str = Field(default="", max_length=500)
    bot_name: str = Field(default="Fred (Fireflies Notetaker)", min_length=1, max_length=120)
    platform: PlatformType | None = None
    mode: LiveCaptureMode = "mic"
    participants: list[str] = Field(default_factory=list)
    tags: list[str] = Field(default_factory=list)
    notify_email: str | None = Field(default=None, max_length=200)
    auto_send_email: bool = False


class LiveSessionRead(BaseModel):
    id: str
    title: str
    meeting_url: str
    platform: PlatformType
    bot_name: str
    mode: LiveCaptureMode
    status: str
    admitted: bool = False
    host_meet_muted: bool = True
    meet_connected: bool = False
    meet_captions_active: bool = False
    active_remote_speaker: str | None = None
    meet_participants: list[str] = Field(default_factory=list)
    audio_url: str | None = None
    notify_email: str | None = None
    auto_send_email: bool = False
    started_at: datetime
    segments: list[LiveFinishSegment] = Field(default_factory=list)


class MeetCaptionEvent(BaseModel):
    speaker_name: str = Field(..., min_length=1, max_length=120)
    text: str = Field(..., min_length=1)
    is_final: bool = True
    start_time: float | None = Field(default=None, ge=0)


class MeetSyncPayload(BaseModel):
    host_muted: bool | None = None
    active_remote_speaker: str | None = None
    participants: list[str] | None = None
    captions_active: bool | None = None
    caption: MeetCaptionEvent | None = None


class LiveSessionFinish(BaseModel):
    title: str | None = Field(default=None, min_length=1, max_length=255)
    duration_seconds: int | None = Field(default=None, ge=0)
    participants: list[str] = Field(default_factory=list)
    tags: list[str] = Field(default_factory=list)
    segments: list[LiveFinishSegment] = Field(default_factory=list)
    audio_url: str | None = None
    notes: str | None = None
    notify_email: str | None = Field(default=None, max_length=200)
    auto_send_email: bool = False


class EmailSummaryRequest(BaseModel):
    recipient_email: str = Field(..., min_length=3, max_length=200)
    include_transcript: bool = True
    include_action_items: bool = True


class SentEmailRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    meeting_id: int
    recipient_email: str
    subject: str
    body_text: str
    body_html: str
    delivery_mode: str
    status: str
    error_message: str | None = None
    sent_at: datetime


class UserRegister(BaseModel):
    name: str = Field(..., min_length=1, max_length=120)
    email: str = Field(..., min_length=3, max_length=200)
    password: str = Field(..., min_length=6, max_length=128)


class UserLogin(BaseModel):
    email: str = Field(..., min_length=3, max_length=200)
    password: str = Field(..., min_length=1, max_length=128)


class UserRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    email: str
    avatar_color: str
    plan: str
    created_at: datetime


class AuthResponse(BaseModel):
    access_token: str
    token_type: Literal["bearer"] = "bearer"
    user: UserRead


class AiChatCitation(BaseModel):
    meeting_id: int
    meeting_title: str
    speaker_name: str | None = None
    start_time: float | None = None
    excerpt: str


class AiChatRequest(BaseModel):
    message: str = Field(..., min_length=1, max_length=2000)
    thread_id: int | None = None
    tool_key: str = Field(default="general", max_length=50)
    meeting_id: int | None = None


class AiChatMessageRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    thread_id: int
    role: str
    content: str
    citations: list[AiChatCitation] = Field(default_factory=list)
    created_at: datetime


class AiChatThreadRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    title: str
    tool_key: str
    created_at: datetime
    updated_at: datetime
    messages: list[AiChatMessageRead] = Field(default_factory=list)


class AiChatResponse(BaseModel):
    thread_id: int
    thread_title: str
    reply: AiChatMessageRead


