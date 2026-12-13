"""Speech-to-text transcription & lightweight remote speaker clustering service.

Decodes .wav directly via stdlib wave and .webm/.ogg/.mp3 via PyAV without passing
deprecated metadata_errors flags to av.open (fixing av>=19 + faster-whisper),
and passes float32 16kHz PCM numpy arrays directly into faster-whisper.
"""

from __future__ import annotations

import io
import logging
import math
import os
import tempfile
import threading
import wave
from pathlib import Path
from typing import Any

import av
import httpx
import numpy as np

logger = logging.getLogger(__name__)

_MODEL_LOCK = threading.Lock()
_WHISPER_MODEL: Any = None

_ARTIFACT_PHRASES = {
    "",
    ".",
    "..",
    "...",
    "thank you.",
    "thank you",
    "thanks.",
    "thanks for watching.",
    "thanks for watching!",
    "you",
    "subtitles by the amara.org community",
}


def _get_whisper_model():
    global _WHISPER_MODEL
    if _WHISPER_MODEL is not None:
        return _WHISPER_MODEL
    with _MODEL_LOCK:
        if _WHISPER_MODEL is None:
            from faster_whisper import WhisperModel

            model_size = os.getenv("WHISPER_MODEL", "base").strip() or "base"
            _WHISPER_MODEL = WhisperModel(model_size, device="cpu", compute_type="int8")
    return _WHISPER_MODEL


def _is_hallucination(text: str, no_speech_prob: float = 0.0) -> bool:
    clean = " ".join(text.strip().split())
    lower = clean.lower()
    if len(clean) < 2:
        return True
    if lower in _ARTIFACT_PHRASES and no_speech_prob > 0.45:
        return True
    if no_speech_prob > 0.78 and len(clean.split()) <= 3:
        return True
    return False


def decode_to_16k_float32(audio_bytes: bytes, ext: str = ".wav") -> np.ndarray | None:
    """Decode WAV or compressed media (.webm/.ogg/.mp3) into a 1D 16kHz float32 numpy array."""
    if ext == ".wav":
        try:
            with wave.open(io.BytesIO(audio_bytes), "rb") as wf:
                sr = wf.getframerate()
                channels = wf.getnchannels()
                n_frames = wf.getnframes()
                if n_frames <= 0 or sr <= 0:
                    return None
                raw = wf.readframes(n_frames)
            pcm = np.frombuffer(raw, dtype=np.int16).astype(np.float32) / 32768.0
            if channels > 1:
                pcm = pcm.reshape(-1, channels).mean(axis=1)
            if sr != 16000 and len(pcm) > 0:
                target_len = max(1, int(len(pcm) * 16000 / sr))
                x_old = np.linspace(0, 1, len(pcm), endpoint=False)
                x_new = np.linspace(0, 1, target_len, endpoint=False)
                pcm = np.interp(x_new, x_old, pcm).astype(np.float32)
            return pcm
        except Exception:
            pass

    tmp_file = tempfile.NamedTemporaryFile(suffix=ext, delete=False)
    tmp_path = Path(tmp_file.name)
    try:
        tmp_file.write(audio_bytes)
        tmp_file.close()
        with av.open(str(tmp_path), mode="r") as container:
            audio_streams = [s for s in container.streams if s.type == "audio"]
            if not audio_streams:
                return None
            resampler = av.AudioResampler(format="flt", layout="mono", rate=16000)
            chunks: list[np.ndarray] = []
            for packet in container.demux(audio_streams[0]):
                for frame in packet.decode():
                    for out_frame in resampler.resample(frame):
                        chunks.append(out_frame.to_ndarray().reshape(-1))
            for out_frame in resampler.resample(None):
                chunks.append(out_frame.to_ndarray().reshape(-1))
        if not chunks:
            return None
        return np.concatenate(chunks).astype(np.float32)
    except Exception as exc:
        logger.warning("Audio decode failed (%s): %s", ext, exc)
        return None
    finally:
        try:
            tmp_path.unlink(missing_ok=True)
        except Exception:
            pass


def extract_voice_signature(wav_bytes: bytes) -> tuple[float, float] | None:
    """Compute (median_f0_hz, spectral_centroid_hz) from a 16kHz PCM WAV chunk."""
    try:
        with wave.open(io.BytesIO(wav_bytes), "rb") as wf:
            sr = wf.getframerate()
            channels = wf.getnchannels()
            n_frames = wf.getnframes()
            if n_frames < sr // 5 or sr <= 0:
                return None
            raw = wf.readframes(n_frames)
        samples = np.frombuffer(raw, dtype=np.int16).astype(np.float32) / 32768.0
        if channels > 1:
            samples = samples.reshape(-1, channels).mean(axis=1)
    except Exception:
        return None

    frame_len = max(256, int(sr * 0.04))
    hop = max(128, frame_len // 2)
    min_lag = max(1, int(sr / 320))
    max_lag = min(frame_len - 1, int(sr / 75))
    if max_lag <= min_lag:
        return None

    pitches: list[float] = []
    centroids: list[float] = []
    freqs = np.fft.rfftfreq(frame_len, d=1.0 / sr)
    window = np.hanning(frame_len).astype(np.float32)

    for start in range(0, len(samples) - frame_len + 1, hop):
        frame = samples[start : start + frame_len]
        rms = float(np.sqrt(np.mean(frame * frame)))
        if rms < 0.012:
            continue

        centered = frame - np.mean(frame)
        acf = np.correlate(centered, centered, mode="full")[frame_len - 1 :]
        if acf[0] <= 1e-8:
            continue
        seg = acf[min_lag : max_lag + 1] / acf[0]
        best_idx = int(np.argmax(seg))
        if float(seg[best_idx]) > 0.35:
            lag = min_lag + best_idx
            pitches.append(float(sr) / float(lag))

        mag = np.abs(np.fft.rfft(frame * window))
        mag_sum = float(np.sum(mag))
        if mag_sum > 1e-6:
            centroids.append(float(np.sum(freqs * mag) / mag_sum))

    if not pitches or not centroids:
        return None
    return (float(np.median(pitches)), float(np.median(centroids)))


def assign_remote_speaker(
    wav_bytes: bytes,
    profiles: list[dict[str, Any]],
    candidate_names: list[str],
) -> str:
    """Match a remote voice chunk against existing session voice clusters or allocate a new speaker."""
    sig = extract_voice_signature(wav_bytes)
    if sig is None:
        if profiles:
            return str(profiles[0]["label"])
        return candidate_names[0] if candidate_names else "Speaker 1"

    f0, centroid = sig
    best_idx = -1
    best_dist = float("inf")

    for idx, prof in enumerate(profiles):
        pf0 = float(prof["f0"])
        pcent = float(prof["centroid"])
        pitch_diff = abs(12.0 * math.log2(max(f0, 40.0) / max(pf0, 40.0)))
        cent_diff = abs(centroid - pcent) / 450.0
        dist = pitch_diff * 0.65 + cent_diff * 0.35
        if dist < best_dist:
            best_dist = dist
            best_idx = idx

    if best_idx >= 0 and (best_dist < 2.4 or len(profiles) >= 5):
        prof = profiles[best_idx]
        count = int(prof.get("count", 1))
        prof["f0"] = (float(prof["f0"]) * count + f0) / (count + 1)
        prof["centroid"] = (float(prof["centroid"]) * count + centroid) / (count + 1)
        prof["count"] = count + 1
        return str(prof["label"])

    slot = len(profiles)
    label = (
        candidate_names[slot]
        if slot < len(candidate_names) and candidate_names[slot].strip()
        else f"Speaker {slot + 1}"
    )
    profiles.append({"label": label, "f0": f0, "centroid": centroid, "count": 1})
    return label


def _transcribe_openai(audio_bytes: bytes, filename: str, speaker_name: str, offset_seconds: float) -> list[dict] | None:
    api_key = os.getenv("OPENAI_API_KEY", "").strip()
    if not api_key:
        return None
    try:
        resp = httpx.post(
            "https://api.openai.com/v1/audio/transcriptions",
            headers={"Authorization": f"Bearer {api_key}"},
            files={"file": (filename, audio_bytes, "audio/wav")},
            data={"model": "whisper-1", "response_format": "verbose_json"},
            timeout=30.0,
        )
        resp.raise_for_status()
        payload = resp.json()
    except Exception:
        return None

    segments_out: list[dict] = []
    raw_segs = payload.get("segments") or []
    if raw_segs:
        for seg in raw_segs:
            text = str(seg.get("text", "")).strip()
            if _is_hallucination(text, float(seg.get("no_speech_prob", 0.0))):
                continue
            start = round(offset_seconds + float(seg.get("start", 0.0)), 1)
            end = round(
                offset_seconds
                + max(float(seg.get("end", start + 1.0)), float(seg.get("start", 0.0)) + 0.8),
                1,
            )
            segments_out.append(
                {
                    "speaker_name": speaker_name,
                    "start_time": max(0.0, start),
                    "end_time": max(start + 0.8, end),
                    "text": text,
                    "is_soundbite": False,
                }
            )
    else:
        text = str(payload.get("text", "")).strip()
        if text and not _is_hallucination(text):
            segments_out.append(
                {
                    "speaker_name": speaker_name,
                    "start_time": max(0.0, round(offset_seconds, 1)),
                    "end_time": max(0.8, round(offset_seconds + 3.0, 1)),
                    "text": text,
                    "is_soundbite": False,
                }
            )
    return segments_out


def transcribe_audio_bytes(
    audio_bytes: bytes,
    *,
    filename: str = "chunk.wav",
    speaker_name: str = "Speaker 1",
    offset_seconds: float = 0.0,
) -> list[dict]:
    """Transcribe an audio chunk or recording into speaker-labeled transcript segments."""
    if not audio_bytes or len(audio_bytes) < 64:
        return []

    ext = ".wav"
    if "." in filename:
        candidate = "." + filename.rsplit(".", 1)[-1].lower()
        if candidate in {".wav", ".webm", ".ogg", ".mp3", ".m4a", ".mp4"}:
            ext = candidate

    cloud_result = _transcribe_openai(audio_bytes, filename, speaker_name, offset_seconds)
    if cloud_result is not None:
        return cloud_result

    try:
        audio_np = decode_to_16k_float32(audio_bytes, ext=ext)
        if audio_np is None or len(audio_np) < 3200:
            return []

        # Skip pure silence chunks fast without invoking Whisper
        if float(np.sqrt(np.mean(audio_np * audio_np))) < 0.0025:
            return []

        lang_setting = os.getenv("WHISPER_LANGUAGE", "en").strip() or "en"
        whisper_lang = None if lang_setting.lower() == "auto" else lang_setting

        model = _get_whisper_model()
        raw_segments, _info = model.transcribe(
            audio_np,
            language=whisper_lang,
            task="transcribe",
            initial_prompt="Meeting discussion with English and Hinglish phrases.",
            beam_size=2,
            vad_filter=True,
            vad_parameters={"min_silence_duration_ms": 250, "speech_pad_ms": 180},
            condition_on_previous_text=False,
            no_speech_threshold=0.65,
        )

        out: list[dict] = []
        for seg in raw_segments:
            text = " ".join((seg.text or "").strip().split())
            no_speech_prob = float(getattr(seg, "no_speech_prob", 0.0) or 0.0)
            if _is_hallucination(text, no_speech_prob):
                continue
            start = max(0.0, round(offset_seconds + float(seg.start), 1))
            end = max(start + 0.8, round(offset_seconds + float(seg.end), 1))
            out.append(
                {
                    "speaker_name": speaker_name,
                    "start_time": start,
                    "end_time": end,
                    "text": text,
                    "is_soundbite": False,
                }
            )
        return out
    except Exception as exc:
        logger.exception("Whisper transcription error: %s", exc)
        return []
