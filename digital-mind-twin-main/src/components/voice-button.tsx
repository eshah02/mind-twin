import { useEffect, useRef, useState } from "react";
import { Mic, Square, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";

const MAX_RECORDING_MS = 60_000;

type Props = {
  onTranscript: (text: string) => void;
  className?: string;
  title?: string;
};

type BrowserSpeechRecognitionResult = {
  isFinal: boolean;
  0?: { transcript?: string };
};

type BrowserSpeechRecognitionEvent = {
  results: ArrayLike<BrowserSpeechRecognitionResult>;
};

type BrowserSpeechRecognitionError = {
  error?: string;
  message?: string;
};

type BrowserSpeechRecognition = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((event: BrowserSpeechRecognitionEvent) => void) | null;
  onerror: ((event: BrowserSpeechRecognitionError) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
};

type BrowserSpeechRecognitionConstructor = new () => BrowserSpeechRecognition;

type TranscriptionErrorPayload = {
  message?: string;
  error?: string;
  fallback?: boolean;
};

declare global {
  interface Window {
    SpeechRecognition?: BrowserSpeechRecognitionConstructor;
    webkitSpeechRecognition?: BrowserSpeechRecognitionConstructor;
  }
}

function getSpeechRecognitionConstructor() {
  return window.SpeechRecognition ?? window.webkitSpeechRecognition;
}

function getMediaRecorderOptions() {
  if (typeof MediaRecorder === "undefined") return null;

  const mimeType = [
    "audio/webm;codecs=opus",
    "audio/webm",
    "audio/mp4",
    "audio/ogg;codecs=opus",
  ].find((type) => MediaRecorder.isTypeSupported(type));

  return mimeType ? { mimeType } : undefined;
}

function recordingFileName(type: string) {
  if (type.includes("mp4") || type.includes("m4a")) return "voice.m4a";
  if (type.includes("ogg")) return "voice.ogg";
  if (type.includes("wav")) return "voice.wav";
  return "voice.webm";
}

async function readTranscriptionError(res: Response): Promise<TranscriptionErrorPayload> {
  const contentType = res.headers.get("content-type") ?? "";
  if (contentType.includes("application/json")) {
    try {
      return (await res.json()) as TranscriptionErrorPayload;
    } catch {
      return { message: `Transcription failed (${res.status})` };
    }
  }

  const message = await res.text().catch(() => "");
  return { message: message || `Transcription failed (${res.status})` };
}

export function VoiceButton({ onTranscript, className, title = "Tap to record" }: Props) {
  const [state, setState] = useState<"idle" | "recording" | "processing">("idle");
  const mediaRef = useRef<MediaRecorder | null>(null);
  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const streamRef = useRef<MediaStream | null>(null);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const preferBrowserSpeechRef = useRef(false);

  useEffect(() => () => {
    recognitionRef.current?.abort();
    streamRef.current?.getTracks().forEach((track) => track.stop());
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
  }, []);

  const startBrowserSpeech = () => {
    const SpeechRecognition = getSpeechRecognitionConstructor();
    if (!SpeechRecognition) {
      toast.error("Voice transcription is unavailable on this device");
      setState("idle");
      return;
    }

    let finalText = "";
    let failed = false;
    const recognition = new SpeechRecognition();
    recognition.lang = navigator.language || "en-US";
    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.maxAlternatives = 1;
    recognition.onresult = (event) => {
      for (let index = 0; index < event.results.length; index += 1) {
        const result = event.results[index];
        const transcript = result[0]?.transcript ?? "";
        if (result.isFinal) finalText += ` ${transcript}`;
      }
    };
    recognition.onerror = (event) => {
      failed = true;
      const message = event.message || event.error || "Browser speech recognition failed";
      toast.error(/denied|not-allowed/i.test(message) ? "Microphone permission denied" : message);
      setState("idle");
    };
    recognition.onend = () => {
      recognitionRef.current = null;
      if (failed) return;
      const text = finalText.trim();
      if (text) {
        onTranscript(text);
        toast.success("Transcribed");
      } else {
        toast.message("Didn't catch that — try again");
      }
      setState("idle");
    };

    try {
      recognitionRef.current = recognition;
      setState("recording");
      recognition.start();
      toast.message("Listening… speak now");
    } catch (error) {
      recognitionRef.current = null;
      setState("idle");
      toast.error(error instanceof Error ? error.message : "Voice transcription failed");
    }
  };

  const stopRecording = () => {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
  };

  const transcribeBlob = async (blob: Blob) => {
    setState("processing");
    const loadingId = toast.loading("Transcribing…");
    try {
      const { data } = await supabase.auth.getSession();
      if (!data.session) throw new Error("Please sign in again");

      const fd = new FormData();
      fd.append("audio", blob, recordingFileName(blob.type));
      const res = await fetch("/api/transcribe", {
        method: "POST",
        headers: { Authorization: `Bearer ${data.session.access_token}` },
        body: fd,
      });

      if (!res.ok) {
        const details = await readTranscriptionError(res);
        if (details.fallback && getSpeechRecognitionConstructor()) {
          preferBrowserSpeechRef.current = true;
          toast.dismiss(loadingId);
          toast.message("Voice service had trouble — listening with browser speech. Please repeat that.");
          startBrowserSpeech();
          return;
        }
        throw new Error(details.message || details.error || `Transcription failed (${res.status})`);
      }

      const { text } = (await res.json()) as { text?: string };
      toast.dismiss(loadingId);
      if (text?.trim()) {
        onTranscript(text.trim());
        toast.success("Transcribed");
      } else {
        toast.message("Didn't catch that — try again");
      }
      setState("idle");
    } catch (error) {
      toast.dismiss(loadingId);
      toast.error(error instanceof Error ? error.message.slice(0, 140) : "Transcription failed");
      setState("idle");
    }
  };

  const start = async () => {
    if (preferBrowserSpeechRef.current || typeof MediaRecorder === "undefined") {
      startBrowserSpeech();
      return;
    }

    if (!navigator.mediaDevices?.getUserMedia) {
      startBrowserSpeech();
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
      });
      const options = getMediaRecorderOptions();
      if (options === null) {
        stream.getTracks().forEach((track) => track.stop());
        startBrowserSpeech();
        return;
      }

      streamRef.current = stream;
      chunksRef.current = [];
      const mediaRecorder = new MediaRecorder(stream, options);
      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size) chunksRef.current.push(event.data);
      };
      mediaRecorder.onstop = () => {
        stopRecording();
        const type = mediaRecorder.mimeType || options?.mimeType || "audio/webm";
        const blob = new Blob(chunksRef.current, { type });
        if (blob.size < 500) {
          toast.message("Recording too short");
          setState("idle");
          return;
        }
        void transcribeBlob(blob);
      };
      mediaRecorder.start();
      mediaRef.current = mediaRecorder;
      setState("recording");
      timeoutRef.current = setTimeout(() => {
        if (mediaRecorder.state !== "inactive") {
          toast.message("Max length reached (60s)");
          mediaRecorder.stop();
        }
      }, MAX_RECORDING_MS);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Mic unavailable";
      toast.error(/denied|not allowed/i.test(message) ? "Microphone permission denied" : message);
      setState("idle");
    }
  };

  const stop = () => {
    recognitionRef.current?.stop();
    if (mediaRef.current && mediaRef.current.state !== "inactive") mediaRef.current.stop();
  };

  const toggle = () => { state === "idle" ? void start() : state === "recording" ? stop() : null; };

  return (
    <button
      type="button"
      onClick={toggle}
      title={title}
      aria-label={state === "recording" ? "Stop recording" : "Record voice"}
      className={
        className ??
        `flex h-10 w-10 shrink-0 items-center justify-center rounded-full transition ${
          state === "recording"
            ? "bg-destructive text-destructive-foreground animate-pulse"
            : "bg-secondary text-foreground hover:opacity-90"
        }`
      }
      disabled={state === "processing"}
    >
      {state === "processing" ? <Loader2 className="h-4 w-4 animate-spin" /> :
       state === "recording" ? <Square className="h-4 w-4" /> :
       <Mic className="h-4 w-4" />}
    </button>
  );
}
