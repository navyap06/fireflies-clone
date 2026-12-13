"use client";

import React, { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Bot,
  Mic,
  MicOff,
  MonitorSpeaker,
  Radio,
  Square,
  Star,
  Send,
  Sparkles,
  UserPlus,
  Clock,
  CheckCircle2,
  AlertCircle,
  UserCheck,
  UserX,
  Mail,
  ListChecks,
  Volume2,
  ShieldCheck,
  Pencil,
  Copy,
  Puzzle,
} from "lucide-react";
import { api } from "@/lib/api";
import { LiveCaptureMode, LiveSegmentInput, LiveSession } from "@/types/meeting";
import { formatTimestamp, getInitials, getPlatformMeta, getSpeakerColor } from "@/lib/format";
import { useAuth } from "@/components/ui/AuthContext";
import { useToast } from "@/components/ui/ToastContext";

interface BrowserSpeechRecognitionEvent {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: {
      isFinal: boolean;
      [altIndex: number]: { transcript: string };
    };
  };
}

interface BrowserSpeechRecognition {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((ev: BrowserSpeechRecognitionEvent) => void) | null;
  onerror: ((ev: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort?: () => void;
}

const ACTION_HINT_RE = /\b(will|i'll|we'll|need to|should|must|send|review|share|schedule|update|create|deploy|follow up|action)\b/i;
const EXTENSION_FOLDER = "samples/chrome-extension";

function computeRms(samples: Float32Array): number {
  if (samples.length === 0) return 0;
  let sum = 0;
  for (let i = 0; i < samples.length; i += 1) {
    sum += samples[i] * samples[i];
  }
  return Math.sqrt(sum / samples.length);
}

function encodeWav16k(chunks: Float32Array[], inputSampleRate: number): Blob {
  let totalLen = 0;
  for (const c of chunks) totalLen += c.length;
  const merged = new Float32Array(totalLen);
  let offset = 0;
  for (const c of chunks) {
    merged.set(c, offset);
    offset += c.length;
  }

  const targetRate = 16000;
  let pcmFloat = merged;
  if (inputSampleRate !== targetRate && totalLen > 0) {
    const ratio = inputSampleRate / targetRate;
    const outLen = Math.max(1, Math.floor(totalLen / ratio));
    const resampled = new Float32Array(outLen);
    for (let i = 0; i < outLen; i += 1) {
      const idx = i * ratio;
      const idxLow = Math.floor(idx);
      const idxHigh = Math.min(totalLen - 1, idxLow + 1);
      const frac = idx - idxLow;
      resampled[i] = merged[idxLow] * (1 - frac) + merged[idxHigh] * frac;
    }
    pcmFloat = resampled;
  }

  const buffer = new ArrayBuffer(44 + pcmFloat.length * 2);
  const view = new DataView(buffer);
  const writeStr = (pos: number, str: string) => {
    for (let i = 0; i < str.length; i += 1) {
      view.setUint8(pos + i, str.charCodeAt(i));
    }
  };

  writeStr(0, "RIFF");
  view.setUint32(4, 36 + pcmFloat.length * 2, true);
  writeStr(8, "WAVE");
  writeStr(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, targetRate, true);
  view.setUint32(28, targetRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeStr(36, "data");
  view.setUint32(40, pcmFloat.length * 2, true);

  let byteOffset = 44;
  for (let i = 0; i < pcmFloat.length; i += 1) {
    const clamped = Math.max(-1, Math.min(1, pcmFloat[i]));
    view.setInt16(byteOffset, clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff, true);
    byteOffset += 2;
  }

  return new Blob([buffer], { type: "audio/wav" });
}

function createHighQualityRecorder(stream: MediaStream): MediaRecorder {
  if (typeof MediaRecorder !== "undefined" && MediaRecorder.isTypeSupported("audio/webm;codecs=opus")) {
    return new MediaRecorder(stream, {
      mimeType: "audio/webm;codecs=opus",
      audioBitsPerSecond: 128000,
    });
  }
  return new MediaRecorder(stream);
}

function mergeSegments(prev: LiveSegmentInput[], incoming: LiveSegmentInput[]): LiveSegmentInput[] {
  const next = [...prev];
  for (const seg of incoming) {
    const exists = next.some(
      (s) =>
        Math.abs(s.start_time - seg.start_time) < 0.25 &&
        s.text === seg.text &&
        s.speaker_name === seg.speaker_name
    );
    if (!exists) next.push(seg);
  }
  return next;
}

function LiveStudioContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user } = useAuth();
  const { showToast } = useToast();

  const sessionIdParam = searchParams.get("session");
  const autostartParam = searchParams.get("autostart") === "1";

  const [session, setSession] = useState<LiveSession | null>(null);
  const [loading, setLoading] = useState(false);

  // Quick-launch state when navigating directly to /live
  const [launchTitle, setLaunchTitle] = useState("Live Product & Engineering Sync");
  const [launchUrl, setLaunchUrl] = useState("https://meet.google.com/live-fred-sync");
  const [launchMode, setLaunchMode] = useState<LiveCaptureMode>("tab");
  const [launchOtherSpeakers, setLaunchOtherSpeakers] = useState("");
  const [notifyEmail, setNotifyEmail] = useState(user?.email || "navya@fireflies.ai");
  const [autoSendEmail, setAutoSendEmail] = useState(true);

  // Live capture & Google Meet sync state
  const [admitted, setAdmitted] = useState(false);
  const [botStatus, setBotStatus] = useState("waiting_room");
  const [statusMessage, setStatusMessage] = useState(
    "Fred (Fireflies Notetaker) is in the waiting room requesting to join."
  );
  const [isCapturing, setIsCapturing] = useState(false);
  const [hasTabAudio, setHasTabAudio] = useState(false);
  const [meetConnected, setMeetConnected] = useState(false);
  const [meetCaptionsActive, setMeetCaptionsActive] = useState(false);
  const [isMuted, setIsMuted] = useState(true);
  const [ignoreRoomNoise, setIgnoreRoomNoise] = useState(true);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [segments, setSegments] = useState<LiveSegmentInput[]>([]);
  const [interimText, setInterimText] = useState("");
  const [interimSpeaker, setInterimSpeaker] = useState("Speaker 1");

  const [speakers, setSpeakers] = useState<string[]>([user?.name || "NAVYA"]);
  const [activeSpeaker, setActiveSpeaker] = useState(user?.name || "NAVYA");
  const [remoteSpeaker, setRemoteSpeaker] = useState("auto");
  const [newSpeaker, setNewSpeaker] = useState("");
  const [manualText, setManualText] = useState("");
  const [liveNotes, setLiveNotes] = useState("");
  const [speechSupported, setSpeechSupported] = useState(true);
  const [transcribingRemote, setTranscribingRemote] = useState(false);
  const [renamingOld, setRenamingOld] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState("");
  const [finishing, setFinishing] = useState(false);
  const [audioLevels, setAudioLevels] = useState<number[]>(() => Array(28).fill(12));

  const wsRef = useRef<WebSocket | null>(null);
  const intentionalCloseRef = useRef(false);
  const emailEditedRef = useRef(false);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const tabStreamRef = useRef<MediaStream | null>(null);
  const micStreamRef = useRef<MediaStream | null>(null);
  const mixDestinationRef = useRef<MediaStreamAudioDestinationNode | null>(null);
  const micMixSourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const tabAudioCtxRef = useRef<AudioContext | null>(null);
  const tabProcessorRef = useRef<ScriptProcessorNode | null>(null);
  const micProcessorRef = useRef<ScriptProcessorNode | null>(null);
  const rafRef = useRef<number | null>(null);

  const elapsedRef = useRef(0);
  const isCapturingRef = useRef(false);
  const isMutedRef = useRef(true);
  const hasTabAudioRef = useRef(false);
  const meetCaptionsActiveRef = useRef(false);
  const ignoreRoomNoiseRef = useRef(true);
  const activeSpeakerRef = useRef(activeSpeaker);
  const remoteSpeakerRef = useRef(remoteSpeaker);
  const remoteCandidatesRef = useRef<string[]>([]);
  const autostartDoneRef = useRef(false);
  const sessionRef = useRef<LiveSession | null>(null);

  const selfName = user?.name || "NAVYA";

  const remoteCandidates = useMemo(
    () =>
      speakers.filter(
        (s) => s.trim() && s.trim().toLowerCase() !== selfName.trim().toLowerCase()
      ),
    [speakers, selfName]
  );

  useEffect(() => {
    remoteCandidatesRef.current = remoteCandidates;
  }, [remoteCandidates]);

  useEffect(() => {
    sessionRef.current = session;
  }, [session]);

  useEffect(() => {
    if (!sessionIdParam && !emailEditedRef.current && user?.email) {
      setNotifyEmail(user.email);
    }
    if (user?.name) {
      setActiveSpeaker((prev) => (prev === "NAVYA" ? user.name : prev));
      setSpeakers((prev) => (prev.includes(user.name) ? prev : [user.name, ...prev]));
    }
  }, [user, sessionIdParam]);

  useEffect(() => {
    elapsedRef.current = elapsedSeconds;
  }, [elapsedSeconds]);

  useEffect(() => {
    activeSpeakerRef.current = activeSpeaker;
  }, [activeSpeaker]);

  useEffect(() => {
    remoteSpeakerRef.current = remoteSpeaker;
  }, [remoteSpeaker]);

  useEffect(() => {
    isCapturingRef.current = isCapturing;
  }, [isCapturing]);

  useEffect(() => {
    meetCaptionsActiveRef.current = meetCaptionsActive;
  }, [meetCaptionsActive]);

  useEffect(() => {
    ignoreRoomNoiseRef.current = ignoreRoomNoise;
  }, [ignoreRoomNoise]);

  const liveInsights = useMemo(() => {
    const tasks: string[] = [];
    for (const seg of segments) {
      if (ACTION_HINT_RE.test(seg.text)) {
        tasks.push(`${seg.speaker_name}: ${seg.text}`);
      }
    }
    for (const line of liveNotes.split("\n")) {
      const clean = line.trim();
      if (clean && ACTION_HINT_RE.test(clean)) {
        tasks.push(clean);
      }
    }
    return {
      bullets: segments.slice(-4).map((s) => `${s.speaker_name}: ${s.text}`),
      tasks: tasks.slice(0, 6),
    };
  }, [segments, liveNotes]);

  const abortRecognition = useCallback(() => {
    const rec = recognitionRef.current;
    if (rec) {
      try {
        rec.onresult = null;
        rec.onerror = null;
        rec.onend = null;
        if (rec.abort) {
          rec.abort();
        } else {
          rec.stop();
        }
      } catch {
        // ignore
      }
      recognitionRef.current = null;
    }
    setInterimText("");
  }, []);

  const stopLocalMicStream = useCallback(() => {
    abortRecognition();
    if (micMixSourceRef.current) {
      try {
        micMixSourceRef.current.disconnect();
      } catch {
        // ignore
      }
      micMixSourceRef.current = null;
    }
    if (micProcessorRef.current) {
      try {
        micProcessorRef.current.disconnect();
      } catch {
        // ignore
      }
      micProcessorRef.current = null;
    }
    if (micStreamRef.current) {
      micStreamRef.current.getTracks().forEach((t) => t.stop());
      micStreamRef.current = null;
    }
  }, [abortRecognition]);

  const stopMediaAndRecognition = useCallback(() => {
    isCapturingRef.current = false;
    hasTabAudioRef.current = false;
    setHasTabAudio(false);
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    stopLocalMicStream();

    if (tabProcessorRef.current) {
      try {
        tabProcessorRef.current.disconnect();
      } catch {
        // ignore
      }
      tabProcessorRef.current = null;
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
      try {
        mediaRecorderRef.current.stop();
      } catch {
        // ignore
      }
    }
    if (tabStreamRef.current) {
      tabStreamRef.current.getTracks().forEach((t) => t.stop());
      tabStreamRef.current = null;
    }
    if (tabAudioCtxRef.current) {
      tabAudioCtxRef.current.close().catch(() => {});
      tabAudioCtxRef.current = null;
    }
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    mixDestinationRef.current = null;
    setAudioLevels(Array(28).fill(12));
  }, [stopLocalMicStream]);

  const sendUtteranceToServer = useCallback(
    async (text: string, speaker: string, startTime: number, endTime: number) => {
      const clean = text.trim();
      if (!clean) return;
      const seg: LiveSegmentInput = {
        speaker_name: speaker,
        start_time: Math.max(0, Number(startTime.toFixed(1))),
        end_time: Math.max(Number((startTime + 2).toFixed(1)), Number(endTime.toFixed(1))),
        text: clean,
        is_soundbite: false,
      };
      if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
        wsRef.current.send(JSON.stringify({ type: "utterance", ...seg }));
      } else if (sessionRef.current) {
        setSegments((prev) => mergeSegments(prev, [seg]));
        api.postLiveUtterance(sessionRef.current.id, seg).catch(() => {});
      }
    },
    []
  );

  const attachWhisperVadPipeline = useCallback(
    (stream: MediaStream, sourceMode: "remote" | "mic", sessionId: string) => {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;

      const ctx = new AudioCtx({ sampleRate: 16000 });
      const source = ctx.createMediaStreamSource(stream);
      const processor = ctx.createScriptProcessor(4096, 1, 1);
      const silentGain = ctx.createGain();
      silentGain.gain.value = 0;

      let speechChunks: Float32Array[] = [];
      let speechStartSec = elapsedRef.current;
      let lastVoiceMs = 0;
      let totalSamples = 0;
      const sampleRate = ctx.sampleRate || 16000;
      const rmsThreshold = sourceMode === "remote" ? 0.004 : 0.015;
      const silenceFlushMs = 950;
      const maxSpeechSec = 7.0;

      const flushChunk = async () => {
        if (speechChunks.length === 0 || totalSamples < sampleRate * 0.55) {
          speechChunks = [];
          totalSamples = 0;
          return;
        }
        // When Google Meet live captions are streaming directly with exact names,
        // skip duplicate Whisper chunk transcription (keep full .webm recording running!)
        if (sourceMode === "remote" && meetCaptionsActiveRef.current) {
          speechChunks = [];
          totalSamples = 0;
          return;
        }

        const wavBlob = encodeWav16k(speechChunks, sampleRate);
        const offsetSec = speechStartSec;
        speechChunks = [];
        totalSamples = 0;
        const speaker =
          sourceMode === "remote" ? remoteSpeakerRef.current : activeSpeakerRef.current;
        const candidates = sourceMode === "remote" ? remoteCandidatesRef.current : [];

        if (sourceMode === "remote") {
          setTranscribingRemote(true);
          setInterimSpeaker(speaker === "auto" ? "Detecting speaker" : speaker);
          setInterimText("Transcribing meeting speaker...");
        }
        try {
          const res = await api.transcribeLiveChunk(
            sessionId,
            wavBlob,
            speaker,
            offsetSec,
            candidates
          );
          if (res.segments && res.segments.length > 0) {
            setSegments((prev) => mergeSegments(prev, res.segments));
            for (const s of res.segments) {
              setSpeakers((prev) =>
                prev.includes(s.speaker_name) ? prev : [...prev, s.speaker_name]
              );
            }
          }
        } catch {
          // ignore transient chunk error
        } finally {
          if (sourceMode === "remote") {
            setTranscribingRemote(false);
            setInterimText("");
          }
        }
      };

      processor.onaudioprocess = (ev) => {
        if (!isCapturingRef.current) return;
        if (sourceMode === "mic" && isMutedRef.current) {
          speechChunks = [];
          totalSamples = 0;
          return;
        }
        const input = ev.inputBuffer.getChannelData(0);
        const rms = computeRms(input);
        const nowMs = Date.now();

        if (sourceMode === "remote") {
          const level = Math.max(10, Math.min(96, Math.round(rms * 700)));
          setAudioLevels((prev) => [...prev.slice(1), level]);
        }

        const effectiveThreshold =
          sourceMode === "mic" && !ignoreRoomNoiseRef.current ? 0.004 : rmsThreshold;

        if (rms >= effectiveThreshold) {
          if (speechChunks.length === 0) {
            speechStartSec = elapsedRef.current;
          }
          speechChunks.push(new Float32Array(input));
          totalSamples += input.length;
          lastVoiceMs = nowMs;

          if (totalSamples >= sampleRate * maxSpeechSec) {
            void flushChunk();
          }
        } else if (speechChunks.length > 0) {
          if (nowMs - lastVoiceMs <= silenceFlushMs) {
            speechChunks.push(new Float32Array(input));
            totalSamples += input.length;
          } else {
            void flushChunk();
          }
        }
      };

      source.connect(processor);
      processor.connect(silentGain);
      silentGain.connect(ctx.destination);

      return { ctx, processor };
    },
    []
  );

  const startSpeechRecognition = useCallback(() => {
    const win = window as unknown as {
      SpeechRecognition?: new () => BrowserSpeechRecognition;
      webkitSpeechRecognition?: new () => BrowserSpeechRecognition;
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SpeechRec) {
      setSpeechSupported(false);
      return false;
    }

    abortRecognition();
    const rec = new SpeechRec();
    rec.continuous = true;
    rec.interimResults = true;
    rec.lang = "en-US";
    let utteranceStart = elapsedRef.current;

    rec.onresult = (event) => {
      if (isMutedRef.current || !isCapturingRef.current) {
        setInterimText("");
        return;
      }
      let interim = "";
      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        const res = event.results[i];
        const transcript = res[0]?.transcript || "";
        if (res.isFinal) {
          const nowSec = Math.max(utteranceStart + 2, elapsedRef.current);
          sendUtteranceToServer(
            transcript,
            activeSpeakerRef.current,
            utteranceStart,
            nowSec
          );
          utteranceStart = nowSec + 0.5;
          setInterimText("");
        } else {
          interim += transcript;
        }
      }
      if (interim && !isMutedRef.current && isCapturingRef.current) {
        setInterimSpeaker(activeSpeakerRef.current);
        setInterimText(interim);
      }
    };

    rec.onerror = (ev) => {
      if (ev.error === "not-allowed" || ev.error === "service-not-allowed") {
        setSpeechSupported(false);
      }
    };

    rec.onend = () => {
      if (isCapturingRef.current && !isMutedRef.current && recognitionRef.current === rec) {
        try {
          rec.start();
        } catch {
          // ignore
        }
      }
    };

    recognitionRef.current = rec;
    try {
      rec.start();
      setSpeechSupported(true);
      return true;
    } catch {
      return false;
    }
  }, [abortRecognition, sendUtteranceToServer]);

  const startLocalMicIntoMixer = useCallback(
    async (sessionId: string) => {
      if (micStreamRef.current) return;
      const micStream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });
      if (isMutedRef.current || !isCapturingRef.current) {
        micStream.getTracks().forEach((t) => t.stop());
        return;
      }
      micStreamRef.current = micStream;

      if (audioCtxRef.current && mixDestinationRef.current) {
        const micSrc = audioCtxRef.current.createMediaStreamSource(micStream);
        micSrc.connect(mixDestinationRef.current);
        micMixSourceRef.current = micSrc;
      }

      const ok = startSpeechRecognition();
      if (!ok) {
        const vad = attachWhisperVadPipeline(micStream, "mic", sessionId);
        if (vad) micProcessorRef.current = vad.processor;
      }
    },
    [attachWhisperVadPipeline, startSpeechRecognition]
  );

  // Automatically apply Google Meet mute/unmute state & active remote speaker name
  const applyMeetSyncState = useCallback(
    (state: {
      meet_connected?: boolean;
      host_meet_muted?: boolean;
      meet_captions_active?: boolean;
      active_remote_speaker?: string | null;
      meet_participants?: string[];
    }) => {
      if (state.meet_connected) {
        setMeetConnected(true);
      }
      if (state.meet_captions_active !== undefined) {
        setMeetCaptionsActive(Boolean(state.meet_captions_active));
      }
      if (state.meet_participants && state.meet_participants.length > 0) {
        setSpeakers((prev) => Array.from(new Set([...prev, ...state.meet_participants!])));
      }
      if (state.active_remote_speaker) {
        setRemoteSpeaker(state.active_remote_speaker);
      }
      if (typeof state.host_meet_muted === "boolean" && isCapturingRef.current) {
        const prevMuted = isMutedRef.current;
        if (prevMuted !== state.host_meet_muted) {
          isMutedRef.current = state.host_meet_muted;
          setIsMuted(state.host_meet_muted);

          if (state.host_meet_muted) {
            stopLocalMicStream();
            setStatusMessage(
              "Google Meet Mic MUTED — laptop voice stopped; other speakers keep recording & transcribing."
            );
          } else if (sessionRef.current) {
            void startLocalMicIntoMixer(sessionRef.current.id).catch(() => {});
            setStatusMessage(
              `Google Meet Mic UNMUTED — recording your voice (${selfName}) + other Meet speakers.`
            );
          }
        }
      }
    },
    [selfName, startLocalMicIntoMixer, stopLocalMicStream]
  );

  useEffect(() => {
    if (!sessionIdParam) return;
    let active = true;
    setLoading(true);
    api
      .getLiveSession(sessionIdParam)
      .then((data) => {
        if (!active) return;
        setSession(data);
        setSegments(data.segments || []);
        setBotStatus(data.status);
        setAdmitted(data.admitted);
        if (data.notify_email) {
          setNotifyEmail(data.notify_email);
          emailEditedRef.current = true;
        }
        setAutoSendEmail(data.auto_send_email);

        const merged = Array.from(
          new Set([
            user?.name || "NAVYA",
            ...(data.meet_participants || []),
            ...(data.segments || []).map((s) => s.speaker_name),
          ])
        );
        setSpeakers((prev) => Array.from(new Set([...prev, ...merged])));

        const initialMuted =
          typeof data.host_meet_muted === "boolean"
            ? data.host_meet_muted
            : data.mode === "tab";
        isMutedRef.current = initialMuted;
        setIsMuted(initialMuted);
        if (data.meet_connected) setMeetConnected(true);
        if (data.meet_captions_active) setMeetCaptionsActive(true);
        if (data.active_remote_speaker) setRemoteSpeaker(data.active_remote_speaker);

        if (data.admitted) {
          setStatusMessage(`${data.bot_name} is admitted and capturing notes.`);
        } else {
          setStatusMessage(
            `${data.bot_name} is in the waiting room. Click Admit Meeting Agent to let Fred join.`
          );
        }
      })
      .catch((err) => {
        if (!active) return;
        showToast(err instanceof Error ? err.message : "Live session not found", "error");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [sessionIdParam, showToast, user?.name]);

  useEffect(() => {
    if (!isCapturing) return;
    const timer = window.setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isCapturing]);

  // Connect WebSocket whenever session is active
  useEffect(() => {
    if (!session) return;
    intentionalCloseRef.current = false;
    const ws = new WebSocket(api.getLiveWsUrl(session.id));
    wsRef.current = ws;

    ws.onmessage = (event) => {
      try {
        const msg = JSON.parse(event.data);
        if (msg.type === "status") {
          setBotStatus(msg.status);
          setStatusMessage(msg.message);
          if (msg.status === "recording") {
            setAdmitted(true);
          }
          if (msg.status === "stream_complete") {
            setInterimText("");
            setIsCapturing(false);
          }
        } else if (msg.type === "meet_state") {
          applyMeetSyncState(msg);
        } else if (msg.type === "interim") {
          setInterimSpeaker(msg.speaker_name || "Speaker");
          setInterimText(msg.text || "");
          setAudioLevels(
            Array.from({ length: 28 }, () => Math.floor(22 + Math.random() * 70))
          );
        } else if (msg.type === "segment" && msg.segment) {
          setInterimText("");
          setSegments((prev) => mergeSegments(prev, [msg.segment]));
          if (msg.segment.speaker_name) {
            setSpeakers((prev) =>
              prev.includes(msg.segment.speaker_name) ? prev : [...prev, msg.segment.speaker_name]
            );
          }
        }
      } catch {
        // ignore malformed ws message
      }
    };

    ws.onerror = () => {
      if (!intentionalCloseRef.current) {
        console.warn("Live WebSocket encountered an error; REST fallback active.");
      }
    };

    return () => {
      intentionalCloseRef.current = true;
      ws.close();
      wsRef.current = null;
    };
  }, [session, applyMeetSyncState]);

  // Lightweight fallback sync in case WebSocket missed a Google Meet state event
  useEffect(() => {
    if (!session || !isCapturing) return;
    const poll = window.setInterval(() => {
      api
        .getLiveSession(session.id)
        .then((fresh) => applyMeetSyncState(fresh))
        .catch(() => {});
    }, 1500);
    return () => window.clearInterval(poll);
  }, [session, isCapturing, applyMeetSyncState]);

  useEffect(() => {
    return () => {
      stopMediaAndRecognition();
    };
  }, [stopMediaAndRecognition]);

  const attachTabAudioStream = useCallback(
    async (sessionId: string) => {
      const tabStream = await navigator.mediaDevices.getDisplayMedia({
        video: true,
        audio: {
          echoCancellation: false,
          noiseSuppression: false,
          autoGainControl: false,
        } as MediaTrackConstraints,
      });

      const audioTracks = tabStream.getAudioTracks();
      if (audioTracks.length === 0) {
        showToast(
          "No tab audio track shared! Re-click and check 'Also share tab audio' in the Chrome/Edge popup.",
          "error"
        );
        tabStream.getTracks().forEach((t) => t.stop());
        return false;
      }

      tabStreamRef.current = tabStream;
      hasTabAudioRef.current = true;
      setHasTabAudio(true);

      const tabAudioOnly = new MediaStream(audioTracks);
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;

      if (!audioCtxRef.current || !mixDestinationRef.current) {
        const mixCtx = new AudioCtx();
        const dest = mixCtx.createMediaStreamDestination();
        audioCtxRef.current = mixCtx;
        mixDestinationRef.current = dest;
      }

      const tabSrc = audioCtxRef.current.createMediaStreamSource(tabAudioOnly);
      const tabGain = audioCtxRef.current.createGain();
      tabGain.gain.value = 1.25;
      tabSrc.connect(tabGain);
      tabGain.connect(mixDestinationRef.current);

      if (
        !mediaRecorderRef.current ||
        mediaRecorderRef.current.state === "inactive" ||
        mediaRecorderRef.current.stream !== mixDestinationRef.current.stream
      ) {
        if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
          try {
            mediaRecorderRef.current.stop();
          } catch {
            // ignore
          }
        }
        const recorder = createHighQualityRecorder(mixDestinationRef.current.stream);
        recorder.ondataavailable = (ev) => {
          if (ev.data.size > 0) {
            audioChunksRef.current.push(ev.data);
          }
        };
        recorder.start(1000);
        mediaRecorderRef.current = recorder;
      }

      if (!isMutedRef.current && micStreamRef.current && !micMixSourceRef.current) {
        const micSrc = audioCtxRef.current.createMediaStreamSource(micStreamRef.current);
        micSrc.connect(mixDestinationRef.current);
        micMixSourceRef.current = micSrc;
      }

      const vad = attachWhisperVadPipeline(tabAudioOnly, "remote", sessionId);
      if (vad) {
        tabAudioCtxRef.current = vad.ctx;
        tabProcessorRef.current = vad.processor;
      }

      audioTracks[0].onended = () => {
        hasTabAudioRef.current = false;
        setHasTabAudio(false);
        setStatusMessage("Shared meeting tab closed — click End & Email Summary to save notes.");
      };

      return true;
    },
    [attachWhisperVadPipeline, showToast]
  );

  const startLiveCapture = useCallback(
    async (targetSession: LiveSession) => {
      if (targetSession.mode === "bot_stream") {
        isMutedRef.current = false;
        setIsMuted(false);
        isCapturingRef.current = true;
        setIsCapturing(true);
        setBotStatus("recording");
        setStatusMessage(
          `${targetSession.bot_name} admitted — streaming live conversation & taking notes...`
        );

        const sendStart = () => {
          if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
            wsRef.current.send(JSON.stringify({ type: "admit_agent" }));
          } else {
            window.setTimeout(sendStart, 150);
          }
        };
        sendStart();
        return;
      }

      try {
        if (targetSession.mode === "tab") {
          const mutedFromMeet =
            typeof targetSession.host_meet_muted === "boolean"
              ? targetSession.host_meet_muted
              : true;
          isMutedRef.current = mutedFromMeet;
          setIsMuted(mutedFromMeet);

          // Pre-authorize mic permission on this click gesture, then immediately stop if muted in Meet
          try {
            const probe = await navigator.mediaDevices.getUserMedia({ audio: true });
            probe.getTracks().forEach((t) => t.stop());
          } catch {
            // ignore if mic unavailable; Tab Audio still works
          }

          const ok = await attachTabAudioStream(targetSession.id);
          if (!ok) return;

          isCapturingRef.current = true;
          setIsCapturing(true);
          setBotStatus("recording");

          if (!mutedFromMeet) {
            await startLocalMicIntoMixer(targetSession.id);
            setStatusMessage(
              "Meeting Tab + Your Mic active (synced with Google Meet unmuted state)."
            );
          } else {
            setStatusMessage(
              "Meeting Tab Audio active — capturing Meet speakers; your laptop mic stays OFF while muted in Google Meet."
            );
          }
          return;
        }

        // Mic mode fallback
        isMutedRef.current = false;
        setIsMuted(false);

        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        const mixCtx = new AudioCtx();
        const dest = mixCtx.createMediaStreamDestination();
        audioCtxRef.current = mixCtx;
        mixDestinationRef.current = dest;

        const micStream = await navigator.mediaDevices.getUserMedia({
          audio: {
            echoCancellation: true,
            noiseSuppression: true,
            autoGainControl: true,
          },
        });
        micStreamRef.current = micStream;

        const micSrc = mixCtx.createMediaStreamSource(micStream);
        micSrc.connect(dest);
        micMixSourceRef.current = micSrc;

        const recorder = createHighQualityRecorder(dest.stream);
        recorder.ondataavailable = (ev) => {
          if (ev.data.size > 0 && (hasTabAudioRef.current || !isMutedRef.current)) {
            audioChunksRef.current.push(ev.data);
          }
        };
        recorder.start(1000);
        mediaRecorderRef.current = recorder;

        isCapturingRef.current = true;
        setIsCapturing(true);
        setBotStatus("recording");

        const speechOk = startSpeechRecognition();
        if (!speechOk) {
          const vad = attachWhisperVadPipeline(micStream, "mic", targetSession.id);
          if (vad) micProcessorRef.current = vad.processor;
        }
        setStatusMessage("Mic active — click 'Share Meeting Tab Audio' above to also capture other Meet speakers.");
      } catch (err) {
        showToast(
          err instanceof Error
            ? `Audio capture failed (${err.message}). Check permissions or use Fred Demo.`
            : "Could not access audio.",
          "error"
        );
      }
    },
    [attachTabAudioStream, attachWhisperVadPipeline, showToast, startLocalMicIntoMixer, startSpeechRecognition]
  );

  const handleAttachTabInMicMode = async () => {
    if (!session) return;
    try {
      const ok = await attachTabAudioStream(session.id);
      if (ok) {
        showToast("Meeting Tab Audio connected!");
      }
    } catch (err) {
      showToast(
        err instanceof Error ? `Tab share cancelled (${err.message})` : "Tab share cancelled",
        "error"
      );
    }
  };

  // Fallback toggle ONLY shown while Google Meet extension is not connected yet
  const handleFallbackMicToggle = async () => {
    if (!session || meetConnected) return;
    const nextMuted = !isMuted;
    isMutedRef.current = nextMuted;
    setIsMuted(nextMuted);

    if (nextMuted) {
      stopLocalMicStream();
      setStatusMessage("Your mic is OFF — recording only Google Meet tab speakers.");
      showToast("Mic muted (other speakers keep recording)", "info");
    } else {
      try {
        await startLocalMicIntoMixer(session.id);
        setStatusMessage(`Your mic (${selfName}) + Meeting Tab speakers are both recording.`);
        showToast(`Mic ON — recording your voice as ${selfName}`);
      } catch (err) {
        isMutedRef.current = true;
        setIsMuted(true);
        showToast(
          err instanceof Error ? `Mic unavailable (${err.message})` : "Could not open mic",
          "error"
        );
      }
    }
  };

  const handleAdmitAgent = async () => {
    if (!session) return;
    try {
      const updated = await api.admitLiveAgent(session.id);
      setSession(updated);
      setAdmitted(true);
      setBotStatus("recording");
      showToast(`${session.bot_name} admitted to meeting!`);
      await startLiveCapture(updated);
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to admit agent", "error");
    }
  };

  const handleDenyAgent = async () => {
    if (!session) return;
    try {
      const updated = await api.denyLiveAgent(session.id);
      setSession(updated);
      setAdmitted(false);
      setIsCapturing(false);
      setBotStatus("denied");
      setStatusMessage(`${session.bot_name} was denied from entering the meeting.`);
      stopMediaAndRecognition();
      if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
        wsRef.current.send(JSON.stringify({ type: "deny_agent" }));
      }
      showToast("Fred agent denied entry.", "info");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to deny agent", "error");
    }
  };

  useEffect(() => {
    if (!session || !autostartParam || autostartDoneRef.current) return;
    autostartDoneRef.current = true;
    handleAdmitAgent();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session, autostartParam]);

  const handleQuickStart = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const cleanEmail = notifyEmail.trim();
      const extra = launchOtherSpeakers
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
      const allParticipants = Array.from(new Set([selfName, ...extra]));
      setSpeakers(allParticipants);

      const created = await api.createLiveSession({
        title: launchTitle.trim() || "Live Meeting Recording",
        meeting_url: launchUrl.trim(),
        bot_name: "Fred (Fireflies Notetaker)",
        mode: launchMode,
        participants: allParticipants,
        tags: ["live"],
        notify_email: cleanEmail || null,
        auto_send_email: autoSendEmail,
      });
      setSession(created);
      setAdmitted(created.admitted);
      setSegments([]);
      audioChunksRef.current = [];
      const defaultMuted = created.mode === "tab";
      isMutedRef.current = defaultMuted;
      setIsMuted(defaultMuted);
      if (created.notify_email) {
        setNotifyEmail(created.notify_email);
        emailEditedRef.current = true;
      }
      router.replace(`/live?session=${created.id}`);
      showToast("Fred joined the waiting room — click Admit Meeting Agent to start!");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to start live session", "error");
    }
  };

  const handlePauseOrStop = () => {
    isCapturingRef.current = false;
    setIsCapturing(false);
    stopMediaAndRecognition();
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: "stop_bot_stream" }));
    }
    setBotStatus("paused");
    setStatusMessage("Recording paused — resume or click End & Email Summary.");
  };

  const handleTriggerBotStream = async () => {
    if (!session) return;
    if (!admitted) {
      await api.admitLiveAgent(session.id);
      setAdmitted(true);
    }
    setIsCapturing(true);
    setBotStatus("recording");
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: "admit_agent" }));
      wsRef.current.send(JSON.stringify({ type: "start_bot_stream" }));
    }
  };

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualText.trim()) return;
    const start =
      segments.length > 0
        ? Math.max(elapsedSeconds, segments[segments.length - 1].end_time + 0.5)
        : elapsedSeconds;
    const dur = Math.max(4, Math.round(manualText.trim().split(/\s+/).length * 0.5));
    sendUtteranceToServer(manualText, activeSpeaker, start, start + dur);
    setManualText("");
  };

  const handleRenameSpeakerSubmit = async (oldName: string) => {
    const cleanNew = renameDraft.trim();
    if (!cleanNew || cleanNew === oldName) {
      setRenamingOld(null);
      return;
    }
    setSegments((prev) =>
      prev.map((s) => (s.speaker_name === oldName ? { ...s, speaker_name: cleanNew } : s))
    );
    setSpeakers((prev) =>
      Array.from(new Set(prev.map((sp) => (sp === oldName ? cleanNew : sp)).concat(cleanNew)))
    );
    if (remoteSpeaker === oldName) setRemoteSpeaker(cleanNew);
    if (activeSpeaker === oldName) setActiveSpeaker(cleanNew);
    setRenamingOld(null);
    if (session) {
      await api.renameLiveSpeaker(session.id, oldName, cleanNew).catch(() => {});
    }
    showToast(`Renamed "${oldName}" to "${cleanNew}"`);
  };

  const handleEndAndSave = async () => {
    if (!session) return;
    setFinishing(true);
    setIsCapturing(false);

    const recorder = mediaRecorderRef.current;
    if (recorder && recorder.state !== "inactive") {
      await new Promise<void>((resolve) => {
        recorder.addEventListener("stop", () => resolve(), { once: true });
        stopMediaAndRecognition();
      });
    } else {
      stopMediaAndRecognition();
    }

    try {
      let uploadedAudioUrl: string | null = session.audio_url;
      if (audioChunksRef.current.length > 0) {
        const audioBlob = new Blob(audioChunksRef.current, { type: "audio/webm" });
        if (audioBlob.size > 0) {
          const uploadRes = await api.uploadLiveAudio(session.id, audioBlob);
          uploadedAudioUrl = uploadRes.audio_url;
        }
      }

      const targetEmail = (notifyEmail.trim() || session.notify_email || "").trim();

      const finalSegments =
        segments.length > 0
          ? segments
          : uploadedAudioUrl
          ? []
          : [
              {
                speaker_name: selfName,
                start_time: 0,
                end_time: Math.max(5, elapsedSeconds),
                text: liveNotes.trim() || `Live meeting recorded for "${session.title}".`,
                is_soundbite: false,
              },
            ];

      const maxSegEnd =
        finalSegments.length > 0 ? Math.max(...finalSegments.map((s) => s.end_time)) : 0;
      const computedDuration = Math.max(elapsedSeconds, Math.round(maxSegEnd), 15);

      const savedMeeting = await api.finishLiveSession(session.id, {
        title: session.title,
        duration_seconds: computedDuration,
        participants: Array.from(
          new Set([
            ...speakers,
            ...(session.meet_participants || []),
            ...finalSegments.map((s) => s.speaker_name),
          ])
        ),
        tags: ["live"],
        segments: finalSegments,
        audio_url: uploadedAudioUrl,
        notes: liveNotes.trim() || null,
        notify_email: targetEmail || null,
        auto_send_email: autoSendEmail,
      });

      if (autoSendEmail && targetEmail) {
        const emails = await api.listMeetingEmails(savedMeeting.id).catch(() => []);
        const latest = emails[0];
        if (latest?.delivery_mode === "smtp") {
          showToast(`Meeting saved & AI summary sent to ${targetEmail}!`);
        } else if (latest?.error_message) {
          showToast(`SMTP failed (${latest.error_message}) — saved in Outbox for ${targetEmail}.`, "error");
        } else {
          showToast(`Meeting saved & summary logged for ${targetEmail} (check Sent Mail Outbox).`, "info");
        }
      } else {
        showToast("Live meeting saved with AI summary & action items!");
      }
      router.push(`/meetings/${savedMeeting.id}`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to save live meeting", "error");
      setFinishing(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto h-80 rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#141625] animate-pulse" />
    );
  }

  if (!session) {
    return (
      <div className="max-w-3xl mx-auto space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2.5">
            <Radio className="h-6 w-6 text-[#6D4AFF]" />
            Live Meeting &amp; Google Meet Sync
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Syncs directly with Google Meet to mirror your exact Meet mute state (never records your mic when muted in Meet) and saves individual live transcripts under each speaker&apos;s Google Meet name.
          </p>
        </div>

        <form
          onSubmit={handleQuickStart}
          className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#14151E] p-6 shadow-xs space-y-5"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Meeting Title
              </label>
              <input
                type="text"
                value={launchTitle}
                onChange={(e) => setLaunchTitle(e.target.value)}
                required
                className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#0E0F14] px-3.5 py-2.5 text-sm text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Meeting Link (Zoom / Meet / Teams)
              </label>
              <input
                type="url"
                value={launchUrl}
                onChange={(e) => setLaunchUrl(e.target.value)}
                className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#0E0F14] px-3.5 py-2.5 text-sm text-slate-900 dark:text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {[
              {
                id: "tab" as const,
                title: "Tab + Meet Sync",
                desc: "Recommended for Google Meet — reads Meet mute state & speaker names automatically via extension",
                icon: MonitorSpeaker,
              },
              {
                id: "mic" as const,
                title: "Laptop Mic Only",
                desc: "Records your microphone with room-noise suppression",
                icon: Mic,
              },
              {
                id: "bot_stream" as const,
                title: "Fred Demo Stream",
                desc: "Simulates a multi-speaker call stream with Admit Meeting Agent workflow",
                icon: Bot,
              },
            ].map((opt) => {
              const Icon = opt.icon;
              const active = launchMode === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setLaunchMode(opt.id)}
                  className={`text-left rounded-xl border p-4 transition-all ${
                    active
                      ? "border-[#6D4AFF] bg-[#6D4AFF]/10 ring-1 ring-[#6D4AFF]"
                      : "border-slate-200 dark:border-white/10 hover:border-slate-300 dark:hover:border-white/25"
                  }`}
                >
                  <Icon className={`h-5 w-5 mb-2 ${active ? "text-[#6D4AFF] dark:text-[#A78BFA]" : "text-slate-400"}`} />
                  <div className="text-sm font-semibold text-slate-900 dark:text-white">{opt.title}</div>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{opt.desc}</p>
                </button>
              );
            })}
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Other Speakers in Meeting (optional fallback if extension isn&apos;t loaded yet)
            </label>
            <input
              type="text"
              value={launchOtherSpeakers}
              onChange={(e) => setLaunchOtherSpeakers(e.target.value)}
              placeholder="e.g. Kabir, Riya (auto-fetched from Google Meet when extension is loaded)"
              className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#0E0F14] px-3.5 py-2 text-xs text-slate-900 dark:text-white"
            />
          </div>

          <div className="rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#0E0F14] p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-200 cursor-pointer">
              <input
                type="checkbox"
                checked={autoSendEmail}
                onChange={(e) => setAutoSendEmail(e.target.checked)}
                className="rounded border-slate-300 dark:border-slate-600 text-[#6D4AFF]"
              />
              Automatically send AI summary to my email when meeting ends
            </label>
            {autoSendEmail && (
              <div className="relative sm:w-64">
                <Mail className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="email"
                  value={notifyEmail}
                  onChange={(e) => {
                    emailEditedRef.current = true;
                    setNotifyEmail(e.target.value);
                  }}
                  placeholder="you@company.com"
                  className="w-full rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#151620] pl-8 pr-3 py-1.5 text-xs text-slate-900 dark:text-white"
                />
              </div>
            )}
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              className="inline-flex items-center gap-2 rounded-xl bg-[#6D4AFF] hover:bg-[#5B38EB] px-5 py-2.5 text-sm font-semibold text-white shadow-sm"
            >
              <Sparkles className="h-4 w-4" />
              Enter Meeting Room
            </button>
          </div>
        </form>
      </div>
    );
  }

  const platformMeta = getPlatformMeta(session.platform);

  return (
    <div className="max-w-7xl mx-auto space-y-4">
      {/* Waiting Room / Admit Meeting Agent Banner */}
      {!admitted && (
        <div className="rounded-2xl border border-[#6D4AFF]/50 bg-gradient-to-r from-[#1D173A] via-[#261B4D] to-[#1D173A] p-4 shadow-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#6D4AFF] text-white shadow-lg shadow-[#6D4AFF]/30">
              <Bot className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-sm font-semibold text-white">
                  {session.bot_name} wants to join this meeting
                </span>
                <span className="rounded-full bg-amber-500/20 px-2 py-0.5 text-[10px] font-semibold text-amber-300">
                  Waiting Room
                </span>
              </div>
              <p className="text-xs text-slate-300 mt-0.5">
                {session.mode === "tab"
                  ? "Click Admit Meeting Agent -> choose your Google Meet tab -> check 'Also share tab audio'. Your mute state & speaker names sync directly from Google Meet."
                  : "Admit the Fred meeting agent so it can listen, take real-time notes, extract action items, and email the summary."}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleDenyAgent}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 hover:bg-rose-500/15 hover:text-rose-300 px-3.5 py-2 text-xs font-medium text-slate-200 transition-colors"
            >
              <UserX className="h-3.5 w-3.5" />
              Deny
            </button>
            <button
              type="button"
              onClick={handleAdmitAgent}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 px-4 py-2 text-xs font-semibold text-white shadow-lg shadow-emerald-600/25 transition-colors"
            >
              <UserCheck className="h-4 w-4" />
              Admit Meeting Agent
            </button>
          </div>
        </div>
      )}

      {/* Google Meet Extension Sync Status Bar */}
      {session.mode !== "bot_stream" && (
        <div
          className={`rounded-xl border px-4 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs ${
            meetConnected
              ? "border-emerald-500/35 bg-emerald-500/10 text-emerald-800 dark:text-emerald-200"
              : "border-amber-500/35 bg-amber-500/10 text-amber-900 dark:text-amber-200"
          }`}
        >
          <div className="flex items-center gap-2">
            <Puzzle className="h-4 w-4 shrink-0" />
            {meetConnected ? (
              <span>
                <strong>Google Meet Sync Connected:</strong> Mute/unmute and speaker names (
                {meetCaptionsActive ? "Meet Live Captions + Audio" : "Meet Active Speaker + Whisper"}) sync automatically from your Meet tab.
              </span>
            ) : (
              <span>
                <strong>Google Meet Extension Sync:</strong> Load unpacked extension from{" "}
                <code className="rounded bg-black/15 px-1.5 py-0.5 font-mono text-[11px]">{EXTENSION_FOLDER}</code>{" "}
                in Chrome/Edge (<code className="font-mono">chrome://extensions</code>) so Mute &amp; Speaker Names fetch directly from Google Meet.
              </span>
            )}
          </div>
          {!meetConnected && (
            <button
              type="button"
              onClick={() => {
                navigator.clipboard?.writeText(EXTENSION_FOLDER);
                showToast("Extension path copied! Open chrome://extensions -> Developer mode -> Load unpacked.");
              }}
              className="inline-flex items-center gap-1 rounded-lg border border-current/25 px-2.5 py-1 text-[11px] font-semibold shrink-0 hover:bg-black/10"
            >
              <Copy className="h-3 w-3" />
              Copy Extension Path
            </button>
          )}
        </div>
      )}

      {/* Live Meeting Control Header & Participant Stage */}
      <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#14151E] p-5 shadow-xs space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                  isCapturing
                    ? "bg-rose-500/15 text-rose-600 dark:text-rose-400"
                    : admitted
                    ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400"
                    : "bg-amber-500/15 text-amber-700 dark:text-amber-300"
                }`}
              >
                <span
                  className={`h-2 w-2 rounded-full ${
                    isCapturing
                      ? "bg-rose-500 animate-pulse"
                      : admitted
                      ? "bg-emerald-500 dark:bg-emerald-400"
                      : "bg-amber-400"
                  }`}
                />
                {isCapturing
                  ? hasTabAudio
                    ? isMuted
                      ? "MEET MIC MUTED (RECORDING OTHERS)"
                      : "MEET TAB + YOUR MIC LIVE"
                    : isMuted
                    ? "MIC MUTED"
                    : "LIVE RECORDING"
                  : admitted
                  ? "AGENT ADMITTED"
                  : botStatus.toUpperCase()}
              </span>
              <span
                className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${platformMeta.badgeClass}`}
              >
                {platformMeta.label}
              </span>
              <span className="inline-flex items-center gap-1 text-xs font-mono text-slate-500 dark:text-slate-400">
                <Clock className="h-3.5 w-3.5" />
                {formatTimestamp(elapsedSeconds)}
              </span>
              {transcribingRemote && (
                <span className="inline-flex items-center gap-1 rounded-full bg-[#6D4AFF]/15 px-2.5 py-0.5 text-[11px] font-medium text-[#6D4AFF] dark:text-[#A78BFA]">
                  <Volume2 className="h-3 w-3 animate-pulse" />
                  Transcribing speaker...
                </span>
              )}
            </div>

            <h1 className="text-xl font-bold text-slate-900 dark:text-white">{session.title}</h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
              <Bot className="h-3.5 w-3.5 text-[#6D4AFF] dark:text-[#A78BFA]" />
              {statusMessage}
            </p>
            {session.mode !== "bot_stream" && !meetConnected && (
              <div className="mt-1 inline-flex flex-wrap items-center gap-2 rounded-lg border border-amber-500/35 bg-amber-500/10 px-2.5 py-1 text-[11px] text-amber-800 dark:text-amber-200">
                <Puzzle className="h-3.5 w-3.5 shrink-0" />
                <span>
                  Meet extension not connected yet — load{" "}
                  <code className="font-mono font-semibold">{EXTENSION_FOLDER}</code> in{" "}
                  <code className="font-mono">chrome://extensions</code> for auto Meet speaker names &amp; mute sync.
                </span>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(EXTENSION_FOLDER);
                    showToast("Copied extension path! Open chrome://extensions -> Developer mode -> Load unpacked.");
                  }}
                  className="inline-flex items-center gap-1 rounded bg-amber-500/20 hover:bg-amber-500/30 px-2 py-0.5 font-semibold"
                >
                  <Copy className="h-3 w-3" />
                  Copy Path
                </button>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {!admitted ? (
              <button
                type="button"
                onClick={handleAdmitAgent}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 px-4 py-2 text-xs font-semibold text-white"
              >
                <UserCheck className="h-4 w-4" />
                Admit Agent
              </button>
            ) : !isCapturing ? (
              <button
                type="button"
                onClick={() => startLiveCapture(session)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#6D4AFF] hover:bg-[#5B38EB] px-4 py-2 text-xs font-semibold text-white"
              >
                <Mic className="h-4 w-4" />
                {segments.length > 0 ? "Resume Capture" : "Start Capture"}
              </button>
            ) : (
              <>
                {session.mode !== "bot_stream" && !hasTabAudio && (
                  <button
                    type="button"
                    onClick={handleAttachTabInMicMode}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#6D4AFF] bg-[#6D4AFF]/12 hover:bg-[#6D4AFF]/20 px-3.5 py-2 text-xs font-semibold text-[#6D4AFF] dark:text-[#C4B5FD]"
                  >
                    <MonitorSpeaker className="h-4 w-4" />
                    Share Meeting Tab Audio
                  </button>
                )}

                {session.mode !== "bot_stream" &&
                  (meetConnected ? (
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold ${
                        isMuted
                          ? "border-rose-500/35 bg-rose-500/10 text-rose-600 dark:text-rose-300"
                          : "border-emerald-500/35 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                      }`}
                    >
                      {isMuted ? <MicOff className="h-3.5 w-3.5" /> : <Mic className="h-3.5 w-3.5" />}
                      {isMuted ? "Google Meet: Muted" : "Google Meet: Unmuted"}
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={handleFallbackMicToggle}
                      title="Extension not loaded yet — click to toggle your laptop mic manually"
                      className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors ${
                        isMuted
                          ? "border-rose-500/35 bg-rose-500/10 text-rose-600 dark:text-rose-300 hover:bg-rose-500/20"
                          : "border-emerald-500/35 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/20"
                      }`}
                    >
                      {isMuted ? <MicOff className="h-3.5 w-3.5" /> : <Mic className="h-3.5 w-3.5" />}
                      {isMuted ? "My Mic: OFF (Tap to Enable)" : "My Mic: ON"}
                    </button>
                  ))}

                <button
                  type="button"
                  onClick={handlePauseOrStop}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-2 text-xs font-semibold text-amber-600 dark:text-amber-400"
                >
                  <Square className="h-3.5 w-3.5" />
                  Pause
                </button>
              </>
            )}

            {admitted && session.mode !== "bot_stream" && !isCapturing && (
              <button
                type="button"
                onClick={handleTriggerBotStream}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-white/10 px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-[#6D4AFF]"
              >
                <Radio className="h-3.5 w-3.5 text-[#6D4AFF] dark:text-[#A78BFA]" />
                Stream Demo Call
              </button>
            )}

            <button
              type="button"
              onClick={handleEndAndSave}
              disabled={finishing}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 px-4 py-2 text-xs font-semibold text-white shadow-xs"
            >
              <Square className="h-3.5 w-3.5 fill-current" />
              {finishing
                ? "Saving & Emailing..."
                : autoSendEmail
                ? "End & Email Summary"
                : "End & Save Notes"}
            </button>
          </div>
        </div>

        {/* Participant Stage */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#0F1017] p-4 flex items-center justify-between gap-3.5">
            <div className="flex items-center gap-3.5">
              <div
                className="flex h-11 w-11 items-center justify-center rounded-full text-sm font-bold text-white shrink-0"
                style={{ backgroundColor: user?.avatar_color || "#F43F5E" }}
              >
                {selfName.charAt(0).toUpperCase()}
              </div>
              <div>
                <div className="text-xs font-semibold text-slate-900 dark:text-white">
                  {selfName} <span className="text-slate-500 dark:text-slate-400 font-normal">(Controlled by Google Meet)</span>
                </div>
                <div className={`text-[11px] ${isMuted ? "text-rose-500 dark:text-rose-400 font-medium" : "text-emerald-600 dark:text-emerald-400"}`}>
                  {isMuted
                    ? "Muted in Meet — laptop & surrounding noise NOT recorded"
                    : "Unmuted in Meet — recording your voice as " + selfName}
                </div>
              </div>
            </div>
            {session.mode !== "bot_stream" && (
              <label className="inline-flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400 cursor-pointer">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" />
                <input
                  type="checkbox"
                  checked={ignoreRoomNoise}
                  onChange={(e) => setIgnoreRoomNoise(e.target.checked)}
                  className="rounded border-slate-300 dark:border-slate-600 text-[#6D4AFF]"
                />
                Noise gate
              </label>
            )}
          </div>

          <div
            className={`rounded-xl border p-4 flex items-center justify-between gap-3 transition-colors ${
              admitted
                ? "border-[#6D4AFF]/40 bg-[#6D4AFF]/5 dark:border-[#6D4AFF]/50 dark:bg-[#191632]"
                : "border-dashed border-amber-400 dark:border-amber-500/40 bg-amber-50 dark:bg-[#1B1814]"
            }`}
          >
            <div className="flex items-center gap-3.5">
              <div
                className={`flex h-11 w-11 items-center justify-center rounded-full shrink-0 ${
                  admitted ? "bg-[#6D4AFF] text-white" : "bg-amber-500/20 text-amber-700 dark:text-amber-300"
                }`}
              >
                <Bot className="h-5 w-5" />
              </div>
              <div>
                <div className="text-xs font-semibold text-slate-900 dark:text-white">
                  Meeting Speakers ({hasTabAudio ? "Tab Audio Connected" : session.bot_name})
                </div>
                <div className={`text-[11px] ${admitted ? "text-[#6D4AFF] dark:text-[#C4B5FD]" : "text-amber-700 dark:text-amber-300"}`}>
                  {admitted
                    ? hasTabAudio
                      ? `Always recording & transcribing other speakers (${remoteSpeaker === "auto" ? "Auto-Detecting Voices" : remoteSpeaker}) — even while you are muted`
                      : session.mode === "bot_stream"
                      ? "Streaming multi-speaker call notes"
                      : "Click Share Meeting Tab Audio above so other speakers record clearly"
                    : "Waiting in lobby for admission"}
                </div>
              </div>
            </div>
            {!admitted && (
              <button
                type="button"
                onClick={handleAdmitAgent}
                className="rounded-lg bg-emerald-600 hover:bg-emerald-700 px-3 py-1.5 text-[11px] font-semibold text-white shrink-0"
              >
                Admit
              </button>
            )}
          </div>
        </div>

        {/* Live Audio Waveform Meter */}
        <div className="rounded-xl bg-slate-50 dark:bg-[#0E0F14] border border-slate-200 dark:border-white/10 px-4 py-2.5 flex items-center gap-4">
          <div className="flex items-end gap-1 h-7 flex-1">
            {audioLevels.map((lvl, idx) => (
              <div
                key={idx}
                className={`flex-1 rounded-full transition-all duration-100 ${
                  isCapturing ? "bg-[#6D4AFF]" : "bg-slate-300 dark:bg-slate-700"
                }`}
                style={{ height: `${lvl}%` }}
              />
            ))}
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 shrink-0">{segments.length} lines captured</div>
        </div>

        {!speechSupported && session.mode === "mic" && (
          <div className="flex items-center gap-2 rounded-xl bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/20 px-3.5 py-2 text-xs text-amber-800 dark:text-amber-300">
            <AlertCircle className="h-4 w-4 shrink-0" />
            Browser SpeechRecognition unavailable — Whisper backend is transcribing spoken audio automatically.
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Column: Email + Live AI Notes + Speaker Attribution */}
        <div className="lg:col-span-4 space-y-4">
          <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#14151E] p-4 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-900 dark:text-white flex items-center gap-1.5">
                <Mail className="h-3.5 w-3.5 text-[#6D4AFF] dark:text-[#A78BFA]" />
                Email Summary After Call
              </span>
              <input
                type="checkbox"
                checked={autoSendEmail}
                onChange={(e) => setAutoSendEmail(e.target.checked)}
                className="rounded border-slate-300 dark:border-slate-600 text-[#6D4AFF]"
              />
            </div>
            {autoSendEmail && (
              <input
                type="email"
                value={notifyEmail}
                onChange={(e) => {
                  emailEditedRef.current = true;
                  setNotifyEmail(e.target.value);
                }}
                placeholder="you@company.com"
                className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#0E0F14] px-3 py-1.5 text-xs text-slate-900 dark:text-white focus:border-[#6D4AFF] focus:outline-none"
              />
            )}
          </div>

          <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#14151E] p-4 space-y-3">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-900 dark:text-white">
              <ListChecks className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
              Live AI Notes &amp; Action Items
            </div>
            {liveInsights.tasks.length === 0 && liveInsights.bullets.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Once speakers talk in Google Meet, live notes and action items appear here automatically.
              </p>
            ) : (
              <div className="space-y-2 text-xs">
                {liveInsights.tasks.length > 0 && (
                  <div className="space-y-1">
                    <div className="text-[11px] font-semibold text-[#6D4AFF] dark:text-[#A78BFA]">
                      Detected Action Items
                    </div>
                    {liveInsights.tasks.map((t, i) => (
                      <div key={i} className="rounded-lg bg-[#6D4AFF]/10 dark:bg-[#6D4AFF]/12 px-2.5 py-1.5 text-slate-700 dark:text-slate-200">
                        • {t}
                      </div>
                    ))}
                  </div>
                )}
                {liveInsights.bullets.length > 0 && (
                  <div className="space-y-1 pt-1">
                    <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">Recent Notes</div>
                    {liveInsights.bullets.map((b, i) => (
                      <div key={i} className="text-slate-600 dark:text-slate-300 line-clamp-2">
                        • {b}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Detected Meeting Speakers */}
          <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#14151E] p-4 space-y-3">
            <div className="space-y-2 pb-3 border-b border-slate-200 dark:border-white/10">
              <h2 className="text-xs font-semibold text-slate-900 dark:text-white">
                Detected Meeting Speakers
              </h2>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Synced directly from Google Meet (with extension) + voice clustering. Click any speaker name in the transcript to rename.
              </p>
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => setRemoteSpeaker("auto")}
                  className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium transition-colors ${
                    remoteSpeaker === "auto"
                      ? "bg-emerald-600 text-white"
                      : "bg-slate-100 dark:bg-white/5 text-slate-700 dark:text-slate-300"
                  }`}
                >
                  Auto-Sync Meet Speaker
                </button>
                {remoteCandidates.map((sp) => {
                  const active = remoteSpeaker === sp;
                  return (
                    <button
                      key={`remote-${sp}`}
                      type="button"
                      onClick={() => setRemoteSpeaker(sp)}
                      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium transition-colors ${
                        active
                          ? "bg-emerald-600 text-white"
                          : "bg-slate-100 dark:bg-white/5 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-white/10"
                      }`}
                    >
                      <span
                        className="h-2 w-2 rounded-full"
                        style={{ backgroundColor: active ? "#fff" : getSpeakerColor(sp) }}
                      />
                      {sp}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex gap-2">
              <input
                type="text"
                value={newSpeaker}
                onChange={(e) => setNewSpeaker(e.target.value)}
                placeholder="Add participant name..."
                className="flex-1 rounded-lg border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#0E0F14] px-2.5 py-1.5 text-xs text-slate-900 dark:text-white"
              />
              <button
                type="button"
                onClick={() => {
                  const clean = newSpeaker.trim();
                  if (!clean) return;
                  if (!speakers.includes(clean)) setSpeakers((prev) => [...prev, clean]);
                  setNewSpeaker("");
                  showToast(`Added "${clean}" to speaker list`);
                }}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-white/10 px-2.5 py-1.5 text-xs text-slate-700 dark:text-slate-200 hover:border-[#6D4AFF]"
              >
                <UserPlus className="h-3.5 w-3.5" />
              </button>
            </div>

            <form onSubmit={handleManualSubmit} className="space-y-2 pt-2 border-t border-slate-200 dark:border-white/10">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Manual note speaker:</span>
                <select
                  value={activeSpeaker}
                  onChange={(e) => setActiveSpeaker(e.target.value)}
                  className="rounded-lg border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#0E0F14] px-2 py-1 text-[11px] text-slate-800 dark:text-white"
                >
                  {speakers.map((sp) => (
                    <option key={`manual-${sp}`} value={sp}>
                      {sp}
                    </option>
                  ))}
                </select>
              </div>
              <textarea
                rows={2}
                value={manualText}
                onChange={(e) => setManualText(e.target.value)}
                placeholder={`Add line as ${activeSpeaker}...`}
                className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#0E0F14] p-2.5 text-xs text-slate-900 dark:text-white focus:border-[#6D4AFF] focus:outline-none"
              />
              <button
                type="submit"
                disabled={!manualText.trim()}
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#6D4AFF] hover:bg-[#5B38EB] disabled:opacity-50 py-2 text-xs font-semibold text-white"
              >
                <Send className="h-3.5 w-3.5" />
                Add to Transcript
              </button>
            </form>
          </div>

          <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#14151E] p-4 space-y-2">
            <h2 className="text-xs font-semibold text-slate-900 dark:text-white">Meeting Scratchpad</h2>
            <textarea
              rows={3}
              value={liveNotes}
              onChange={(e) => setLiveNotes(e.target.value)}
              placeholder="Write notes here..."
              className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#0E0F14] p-2.5 text-xs text-slate-900 dark:text-white focus:border-[#6D4AFF] focus:outline-none"
            />
          </div>
        </div>

        {/* Right Column: Live Transcript Feed */}
        <div className="lg:col-span-8 rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#14151E] shadow-xs overflow-hidden flex flex-col min-h-[540px] max-h-[75vh]">
          <div className="border-b border-slate-200 dark:border-white/10 px-4 py-3 flex items-center justify-between bg-slate-50 dark:bg-[#11121A]">
            <span className="text-sm font-semibold text-slate-900 dark:text-white">Live Transcript Feed</span>
            <span className="inline-flex items-center gap-1 text-xs text-emerald-600 dark:text-emerald-400">
              <CheckCircle2 className="h-3.5 w-3.5" />
              {admitted ? "Fred Connected" : "Waiting for Admission"}
            </span>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-3">
            {segments.length === 0 && !interimText ? (
              <div className="py-20 text-center space-y-3">
                <Bot className="h-8 w-8 text-[#6D4AFF] dark:text-[#A78BFA] mx-auto" />
                <div className="text-sm font-semibold text-slate-900 dark:text-white">
                  {admitted
                    ? "Fred is listening..."
                    : "Click 'Admit Meeting Agent' above to let Fred join and start transcribing"}
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
                  {admitted
                    ? hasTabAudio
                      ? "Other speakers in Google Meet are recorded & transcribed under their names here continuously—even while your Meet mic is muted."
                      : "Share your Google Meet tab audio so other callers record clearly under their names."
                    : "Once admitted, Fred captures each speaker individually, builds AI notes, and emails your summary."}
                </p>
              </div>
            ) : (
              segments.map((seg, idx) => (
                <div
                  key={`${seg.start_time}-${idx}`}
                  className="flex items-start justify-between gap-3 rounded-xl border border-slate-200 dark:border-white/8 bg-slate-50 dark:bg-[#171824] p-3"
                >
                  <div className="flex items-start gap-2.5 flex-1 min-w-0">
                    <span
                      className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold text-white mt-0.5"
                      style={{ backgroundColor: getSpeakerColor(seg.speaker_name) }}
                    >
                      {getInitials(seg.speaker_name)}
                    </span>
                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        {renamingOld === seg.speaker_name ? (
                          <span className="inline-flex items-center gap-1">
                            <input
                              type="text"
                              value={renameDraft}
                              onChange={(e) => setRenameDraft(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === "Enter") {
                                  e.preventDefault();
                                  void handleRenameSpeakerSubmit(seg.speaker_name);
                                } else if (e.key === "Escape") {
                                  setRenamingOld(null);
                                }
                              }}
                              autoFocus
                              className="w-32 rounded border border-[#6D4AFF] bg-white dark:bg-[#0E0F14] px-2 py-0.5 text-xs text-slate-900 dark:text-white"
                            />
                            <button
                              type="button"
                              onClick={() => handleRenameSpeakerSubmit(seg.speaker_name)}
                              className="rounded bg-[#6D4AFF] px-2 py-0.5 text-[10px] font-semibold text-white"
                            >
                              Save
                            </button>
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              setRenamingOld(seg.speaker_name);
                              setRenameDraft(seg.speaker_name);
                            }}
                            title="Click to rename this speaker across transcript"
                            className="inline-flex items-center gap-1 text-sm font-semibold text-slate-900 dark:text-white hover:text-[#6D4AFF] dark:hover:text-[#A78BFA]"
                          >
                            {seg.speaker_name}
                            <Pencil className="h-3 w-3 opacity-50" />
                          </button>
                        )}
                        <span className="rounded bg-slate-200/70 dark:bg-white/10 px-1.5 py-0.5 text-[10px] font-mono text-slate-700 dark:text-slate-300">
                          {formatTimestamp(seg.start_time)}
                        </span>
                      </div>
                      <p className="mt-1 text-sm text-slate-700 dark:text-slate-300 leading-relaxed">{seg.text}</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setSegments((prev) =>
                        prev.map((item, i) =>
                          i === idx ? { ...item, is_soundbite: !item.is_soundbite } : item
                        )
                      )
                    }
                    className={`rounded-lg p-1.5 transition-colors shrink-0 ${
                      seg.is_soundbite
                        ? "text-amber-400 bg-amber-500/10"
                        : "text-slate-400 hover:text-amber-400"
                    }`}
                    title="Bookmark Soundbite"
                  >
                    <Star className={`h-4 w-4 ${seg.is_soundbite ? "fill-current" : ""}`} />
                  </button>
                </div>
              ))
            )}

            {interimText && (
              <div className="rounded-xl border border-dashed border-[#6D4AFF]/50 bg-[#6D4AFF]/10 p-3">
                <div className="text-xs font-semibold text-[#A78BFA] mb-1">
                  {interimSpeaker} (transcribing...)
                </div>
                <p className="text-sm text-slate-700 dark:text-slate-200 italic">{interimText}</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function LiveMeetingPage() {
  return (
    <Suspense
      fallback={
        <div className="max-w-5xl mx-auto h-80 rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#141625] animate-pulse" />
      }
    >
      <LiveStudioContent />
    </Suspense>
  );
}
