import { createFileRoute } from "@tanstack/react-router";

type TranscriptionErrorCode =
  | "UNAUTHORIZED"
  | "MISSING_API_KEY"
  | "MISSING_AUDIO"
  | "AUDIO_TOO_LARGE"
  | "BAD_AUDIO"
  | "PROVIDER_AUTH"
  | "PROVIDER_QUOTA"
  | "PROVIDER_UNAVAILABLE"
  | "TRANSCRIPTION_FAILED";

function jsonError(code: TranscriptionErrorCode, message: string, status: number, fallback = false) {
  return Response.json({ error: code, message, fallback }, { status });
}

function fileNameForAudio(type: string) {
  if (type.includes("mp4") || type.includes("m4a")) return "voice.m4a";
  if (type.includes("ogg")) return "voice.ogg";
  if (type.includes("wav")) return "voice.wav";
  if (type.includes("mpeg") || type.includes("mp3")) return "voice.mp3";
  return "voice.webm";
}

export const Route = createFileRoute("/api/transcribe")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const auth = request.headers.get("authorization") || "";
        const token = auth.startsWith("Bearer ") ? auth.slice(7) : "";
        if (!token) return jsonError("UNAUTHORIZED", "Please sign in again.", 401);

        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const { data: userData, error: userErr } = await supabaseAdmin.auth.getUser(token);
        if (userErr || !userData.user) return jsonError("UNAUTHORIZED", "Please sign in again.", 401);

        const apiKey = process.env.ELEVENLABS_API_KEY;
        if (!apiKey) return jsonError("MISSING_API_KEY", "Voice transcription is not configured yet.", 500, true);

        let incoming: FormData;
        try {
          incoming = await request.formData();
        } catch (error) {
          console.error("Failed to read transcription form data", error);
          return jsonError("BAD_AUDIO", "Could not read the recording. Please try again.", 400, true);
        }
        const audio = incoming.get("audio");
        if (!(audio instanceof Blob)) return jsonError("MISSING_AUDIO", "No recording was received.", 400, true);
        if (audio.size > 15 * 1024 * 1024) return jsonError("AUDIO_TOO_LARGE", "Recording is too large. Please keep it under one minute.", 413);

        const fd = new FormData();
        fd.append("file", audio, fileNameForAudio(audio.type));
        fd.append("model_id", "scribe_v2");
        fd.append("tag_audio_events", "false");
        fd.append("diarize", "false");

        let res: Response;
        try {
          res = await fetch("https://api.elevenlabs.io/v1/speech-to-text", {
            method: "POST",
            headers: { "xi-api-key": apiKey },
            body: fd,
          });
        } catch (error) {
          console.error("ElevenLabs transcription request failed", error);
          return jsonError("PROVIDER_UNAVAILABLE", "Voice transcription is temporarily unavailable.", 503, true);
        }

        if (!res.ok) {
          const body = await res.text().catch(() => "");
          console.error("ElevenLabs transcription error", { status: res.status, body: body.slice(0, 500), audioType: audio.type, audioSize: audio.size });
          if (res.status === 401 || res.status === 403) {
            return jsonError("PROVIDER_AUTH", "The voice API key needs Speech to Text access enabled.", 502, true);
          }
          if (res.status === 429) {
            return jsonError("PROVIDER_QUOTA", "Voice transcription quota or rate limit was reached.", 429, true);
          }
          if (res.status >= 500) {
            return jsonError("PROVIDER_UNAVAILABLE", "Voice transcription is temporarily unavailable.", 503, true);
          }
          return jsonError("TRANSCRIPTION_FAILED", "That recording could not be transcribed. Please try again.", 502, true);
        }

        const json = (await res.json()) as { text?: string };
        return Response.json({ text: json.text ?? "" });
      },
    },
  },
});
