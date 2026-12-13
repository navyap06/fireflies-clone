export type PlatformType = "zoom" | "google_meet" | "teams" | "upload";
export type PriorityType = "low" | "medium" | "high";

export interface Participant {
  id: number;
  name: string;
  email: string | null;
  avatar_color: string;
  role: string;
}

export interface Tag {
  id: number;
  name: string;
  color: string;
}

export interface SegmentComment {
  id: number;
  segment_id: number;
  author_name: string;
  content: string;
  created_at: string;
}

export interface TranscriptSegment {
  id: number;
  meeting_id: number;
  participant_id: number | null;
  speaker_name: string;
  start_time: number;
  end_time: number;
  text: string;
  is_soundbite: boolean;
  sequence_order: number;
  comments: SegmentComment[];
}

export interface MeetingChapter {
  id: number;
  meeting_id: number;
  title: string;
  summary: string;
  start_time: number;
  chapter_order: number;
}

export interface ActionItem {
  id: number;
  meeting_id: number;
  title: string;
  assignee: string;
  due_date: string | null;
  priority: PriorityType;
  completed: boolean;
  source_timestamp: number | null;
  created_at: string;
  meeting_title?: string | null;
}

export interface MeetingListItem {
  id: number;
  title: string;
  meeting_date: string;
  duration_seconds: number;
  platform: PlatformType;
  status: string;
  summary_overview: string;
  keywords: string[];
  participants: Participant[];
  tags: Tag[];
  action_items_total: number;
  action_items_completed: number;
  segment_count: number;
  matched_snippet: string | null;
  created_at: string;
}

export interface MeetingDetail {
  id: number;
  title: string;
  meeting_date: string;
  duration_seconds: number;
  platform: PlatformType;
  status: string;
  summary_overview: string;
  summary_bullets: string[];
  keywords: string[];
  audio_url: string | null;
  participants: Participant[];
  tags: Tag[];
  chapters: MeetingChapter[];
  action_items: ActionItem[];
  segments: TranscriptSegment[];
  created_at: string;
  updated_at: string;
}

export interface AskFredCitation {
  segment_id: number;
  speaker_name: string;
  start_time: number;
  excerpt: string;
}

export interface AskFredResponse {
  answer: string;
  citations: AskFredCitation[];
  mode: "llm" | "extractive";
}

export interface GlobalSearchHit {
  meeting_id: number;
  meeting_title: string;
  meeting_date: string;
  platform: PlatformType;
  hit_type: "title" | "participant" | "transcript" | "summary";
  segment_id: number | null;
  speaker_name: string | null;
  start_time: number | null;
  snippet: string;
}

export type LiveCaptureMode = "mic" | "tab" | "bot_stream";

export interface LiveSegmentInput {
  speaker_name: string;
  start_time: number;
  end_time: number;
  text: string;
  is_soundbite: boolean;
}

export interface LiveSession {
  id: string;
  title: string;
  meeting_url: string;
  platform: PlatformType;
  bot_name: string;
  mode: LiveCaptureMode;
  status: string;
  admitted: boolean;
  host_meet_muted?: boolean;
  meet_connected?: boolean;
  meet_captions_active?: boolean;
  active_remote_speaker?: string | null;
  meet_participants?: string[];
  audio_url: string | null;
  notify_email: string | null;
  auto_send_email: boolean;
  started_at: string;
  segments: LiveSegmentInput[];
}

export interface SentEmail {
  id: number;
  meeting_id: number;
  recipient_email: string;
  subject: string;
  body_text: string;
  body_html: string;
  delivery_mode: string;
  status: string;
  error_message: string | null;
  sent_at: string;
}

export interface AuthUser {
  id: number;
  name: string;
  email: string;
  avatar_color: string;
  plan: string;
  created_at: string;
}

export interface AuthResponse {
  access_token: string;
  token_type: "bearer";
  user: AuthUser;
}

export interface AiChatCitation {
  meeting_id: number;
  meeting_title: string;
  speaker_name: string | null;
  start_time: number | null;
  excerpt: string;
}

export interface AiChatMessage {
  id: number;
  thread_id: number;
  role: "user" | "assistant";
  content: string;
  citations: AiChatCitation[];
  created_at: string;
}

export interface AiChatThread {
  id: number;
  title: string;
  tool_key: string;
  created_at: string;
  updated_at: string;
  messages: AiChatMessage[];
}

export interface AiChatResponse {
  thread_id: number;
  thread_title: string;
  reply: AiChatMessage;
}


