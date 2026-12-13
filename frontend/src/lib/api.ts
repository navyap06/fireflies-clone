import {
  ActionItem,
  AiChatResponse,
  AiChatThread,
  AskFredResponse,
  AuthResponse,
  AuthUser,
  GlobalSearchHit,
  LiveCaptureMode,
  LiveSegmentInput,
  LiveSession,
  MeetingDetail,
  MeetingListItem,
  Participant,
  PlatformType,
  PriorityType,
  SegmentComment,
  SentEmail,
  Tag,
  TranscriptSegment,
} from "@/types/meeting";

const API_BASE = process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") || "";

export function getStoredToken(): string | null {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem("ff-token");
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const url = `${API_BASE}${path}`;
  const token = getStoredToken();
  const res = await fetch(url, {
    ...init,
    headers: {
      ...(init?.body instanceof FormData ? {} : { "Content-Type": "application/json" }),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(init?.headers || {}),
    },
  });

  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const errBody = await res.json();
      if (errBody?.detail) {
        message = typeof errBody.detail === "string" ? errBody.detail : JSON.stringify(errBody.detail);
      }
    } catch {
      // ignore json parse errors
    }
    throw new Error(message);
  }

  if (res.status === 204) {
    return undefined as T;
  }
  return res.json() as Promise<T>;
}

export interface MeetingFilters {
  q?: string;
  participant?: string;
  tag?: string;
  platform?: string;
  date_range?: "all" | "today" | "7d" | "30d";
  sort?: "newest" | "oldest" | "duration_desc" | "title_asc";
  scope?: "all" | "hosted" | "shared";
}

export const api = {
  listMeetings(filters: MeetingFilters = {}): Promise<MeetingListItem[]> {
    const params = new URLSearchParams();
    if (filters.q) params.set("q", filters.q);
    if (filters.participant) params.set("participant", filters.participant);
    if (filters.tag) params.set("tag", filters.tag);
    if (filters.platform && filters.platform !== "all") params.set("platform", filters.platform);
    if (filters.date_range) params.set("date_range", filters.date_range);
    if (filters.sort) params.set("sort", filters.sort);
    if (filters.scope && filters.scope !== "all") params.set("scope", filters.scope);
    const qs = params.toString();
    return request<MeetingListItem[]>(`/api/meetings${qs ? `?${qs}` : ""}`);
  },

  listTags(): Promise<Tag[]> {
    return request<Tag[]>("/api/meetings/tags");
  },

  listParticipants(): Promise<Participant[]> {
    return request<Participant[]>("/api/meetings/participants");
  },

  globalSearch(q: string): Promise<GlobalSearchHit[]> {
    return request<GlobalSearchHit[]>(`/api/meetings/search/global?q=${encodeURIComponent(q)}`);
  },

  getMeeting(id: number): Promise<MeetingDetail> {
    return request<MeetingDetail>(`/api/meetings/${id}`);
  },

  createMeeting(payload: {
    title: string;
    platform: PlatformType;
    meeting_date?: string;
    participants: string[];
    tags: string[];
    raw_transcript?: string;
    segments?: Array<{ speaker_name: string; start_time: number; end_time: number; text: string }>;
  }): Promise<MeetingDetail> {
    return request<MeetingDetail>("/api/meetings", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  uploadMeetingTranscript(formData: FormData): Promise<MeetingDetail> {
    return request<MeetingDetail>("/api/meetings/upload", {
      method: "POST",
      body: formData,
    });
  },

  updateMeeting(
    id: number,
    payload: {
      title?: string;
      platform?: PlatformType;
      meeting_date?: string;
      participants?: string[];
      tags?: string[];
      summary_overview?: string;
      summary_bullets?: string[];
    }
  ): Promise<MeetingDetail> {
    return request<MeetingDetail>(`/api/meetings/${id}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    });
  },

  deleteMeeting(id: number): Promise<void> {
    return request<void>(`/api/meetings/${id}`, { method: "DELETE" });
  },

  regenerateSummary(id: number): Promise<MeetingDetail> {
    return request<MeetingDetail>(`/api/meetings/${id}/regenerate-summary`, { method: "POST" });
  },

  askFred(id: number, question: string): Promise<AskFredResponse> {
    return request<AskFredResponse>(`/api/meetings/${id}/ask`, {
      method: "POST",
      body: JSON.stringify({ question }),
    });
  },

  getExportUrl(id: number, format: "md" | "txt" | "json"): string {
    return `${API_BASE}/api/meetings/${id}/export?format=${format}`;
  },

  listAllActionItems(completed?: boolean): Promise<ActionItem[]> {
    const qs = completed === undefined ? "" : `?completed=${completed}`;
    return request<ActionItem[]>(`/api/action-items${qs}`);
  },

  createActionItem(
    meetingId: number,
    payload: {
      title: string;
      assignee?: string;
      due_date?: string | null;
      priority?: PriorityType;
      source_timestamp?: number | null;
    }
  ): Promise<ActionItem> {
    return request<ActionItem>(`/api/meetings/${meetingId}/action-items`, {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  updateActionItem(
    itemId: number,
    payload: {
      title?: string;
      assignee?: string;
      due_date?: string | null;
      priority?: PriorityType;
      completed?: boolean;
    }
  ): Promise<ActionItem> {
    return request<ActionItem>(`/api/action-items/${itemId}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    });
  },

  deleteActionItem(itemId: number): Promise<void> {
    return request<void>(`/api/action-items/${itemId}`, { method: "DELETE" });
  },

  toggleSoundbite(segmentId: number, isSoundbite: boolean): Promise<TranscriptSegment> {
    return request<TranscriptSegment>(`/api/segments/${segmentId}`, {
      method: "PATCH",
      body: JSON.stringify({ is_soundbite: isSoundbite }),
    });
  },

  updateSegment(
    segmentId: number,
    payload: { is_soundbite?: boolean; speaker_name?: string; text?: string }
  ): Promise<TranscriptSegment> {
    return request<TranscriptSegment>(`/api/segments/${segmentId}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    });
  },

  addSegmentComment(
    segmentId: number,
    content: string,
    authorName = "Alex Morgan"
  ): Promise<SegmentComment> {
    return request<SegmentComment>(`/api/segments/${segmentId}/comments`, {
      method: "POST",
      body: JSON.stringify({ content, author_name: authorName }),
    });
  },

  deleteComment(commentId: number): Promise<void> {
    return request<void>(`/api/comments/${commentId}`, { method: "DELETE" });
  },

  createLiveSession(payload: {
    title: string;
    meeting_url: string;
    bot_name: string;
    mode: LiveCaptureMode;
    participants?: string[];
    tags?: string[];
    notify_email?: string | null;
    auto_send_email?: boolean;
  }): Promise<LiveSession> {
    return request<LiveSession>("/api/live/sessions", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  getLiveSession(sessionId: string): Promise<LiveSession> {
    return request<LiveSession>(`/api/live/sessions/${sessionId}`);
  },

  admitLiveAgent(sessionId: string): Promise<LiveSession> {
    return request<LiveSession>(`/api/live/sessions/${sessionId}/admit`, {
      method: "POST",
    });
  },

  denyLiveAgent(sessionId: string): Promise<LiveSession> {
    return request<LiveSession>(`/api/live/sessions/${sessionId}/deny`, {
      method: "POST",
    });
  },

  postLiveUtterance(sessionId: string, segment: LiveSegmentInput): Promise<LiveSegmentInput> {
    return request<LiveSegmentInput>(`/api/live/sessions/${sessionId}/utterance`, {
      method: "POST",
      body: JSON.stringify(segment),
    });
  },

  uploadLiveAudio(sessionId: string, blob: Blob): Promise<{ audio_url: string }> {
    const fd = new FormData();
    fd.append("file", blob, `${sessionId}.webm`);
    return request<{ audio_url: string }>(`/api/live/sessions/${sessionId}/audio`, {
      method: "POST",
      body: fd,
    });
  },

  transcribeLiveChunk(
    sessionId: string,
    blob: Blob,
    speakerName: string,
    offsetSeconds: number,
    remoteCandidates: string[] = []
  ): Promise<{ segments: LiveSegmentInput[] }> {
    const fd = new FormData();
    fd.append("speaker_name", speakerName);
    fd.append("offset_seconds", String(offsetSeconds));
    if (remoteCandidates.length > 0) {
      fd.append("remote_candidates", remoteCandidates.join(","));
    }
    fd.append("file", blob, "chunk.wav");
    return request<{ segments: LiveSegmentInput[] }>(`/api/live/sessions/${sessionId}/transcribe-chunk`, {
      method: "POST",
      body: fd,
    });
  },

  renameLiveSpeaker(sessionId: string, oldName: string, newName: string): Promise<LiveSession> {
    const fd = new FormData();
    fd.append("old_name", oldName);
    fd.append("new_name", newName);
    return request<LiveSession>(`/api/live/sessions/${sessionId}/rename-speaker`, {
      method: "POST",
      body: fd,
    });
  },

  finishLiveSession(
    sessionId: string,
    payload: {
      title?: string;
      duration_seconds?: number;
      participants?: string[];
      tags?: string[];
      segments: LiveSegmentInput[];
      audio_url?: string | null;
      notes?: string | null;
      notify_email?: string | null;
      auto_send_email?: boolean;
    }
  ): Promise<MeetingDetail> {
    return request<MeetingDetail>(`/api/live/sessions/${sessionId}/finish`, {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  sendMeetingSummaryEmail(
    meetingId: number,
    payload: {
      recipient_email: string;
      include_transcript?: boolean;
      include_action_items?: boolean;
    }
  ): Promise<SentEmail> {
    return request<SentEmail>(`/api/meetings/${meetingId}/email-summary`, {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  listMeetingEmails(meetingId: number): Promise<SentEmail[]> {
    return request<SentEmail[]>(`/api/meetings/${meetingId}/emails`);
  },

  getLiveWsUrl(sessionId: string): string {
    if (API_BASE) {
      return `${API_BASE.replace(/^http/, "ws")}/api/live/ws/${sessionId}`;
    }
    if (typeof window !== "undefined") {
      const proto = window.location.protocol === "https:" ? "wss:" : "ws:";
      return `${proto}//${window.location.hostname}:8001/api/live/ws/${sessionId}`;
    }
    return `ws://127.0.0.1:8001/api/live/ws/${sessionId}`;
  },

  resolveMediaUrl(audioUrl: string | null | undefined): string | null {
    if (!audioUrl) return null;
    if (audioUrl.startsWith("http")) return audioUrl;
    return `${API_BASE}${audioUrl}`;
  },

  register(payload: { name: string; email: string; password: string }): Promise<AuthResponse> {
    return request<AuthResponse>("/api/auth/register", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  login(payload: { email: string; password: string }): Promise<AuthResponse> {
    return request<AuthResponse>("/api/auth/login", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  me(): Promise<AuthUser> {
    return request<AuthUser>("/api/auth/me");
  },

  aiChat(payload: {
    message: string;
    thread_id?: number | null;
    tool_key?: string;
    meeting_id?: number | null;
  }): Promise<AiChatResponse> {
    return request<AiChatResponse>("/api/ai/chat", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  listAiThreads(): Promise<AiChatThread[]> {
    return request<AiChatThread[]>("/api/ai/threads");
  },

  getAiThread(threadId: number): Promise<AiChatThread> {
    return request<AiChatThread>(`/api/ai/threads/${threadId}`);
  },

  deleteAiThread(threadId: number): Promise<void> {
    return request<void>(`/api/ai/threads/${threadId}`, { method: "DELETE" });
  },
};
