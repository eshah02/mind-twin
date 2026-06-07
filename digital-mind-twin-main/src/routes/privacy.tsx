import { createFileRoute, Link } from "@tanstack/react-router";

export const Route = createFileRoute("/privacy")({
  head: () => ({
    meta: [
      { title: "Privacy Policy — Mind" },
      { name: "description", content: "How Mind collects, uses, and protects your data, including microphone, location, photos, and AI processing." },
    ],
  }),
  component: PrivacyPage,
});

function PrivacyPage() {
  const updated = "May 31, 2026";
  return (
    <div className="min-h-screen bg-warm-gradient px-5 py-12">
      <article className="prose prose-stone mx-auto max-w-2xl rounded-3xl border border-border bg-card p-8 shadow-soft">
        <h1 className="font-display text-3xl font-semibold">Privacy Policy</h1>
        <p className="text-sm text-muted-foreground">Last updated: {updated}</p>

        <p>Mind ("we", "us", "the app") is a personal memory assistant that helps you capture tasks, notes, pinned places, and chat with an AI assistant. This policy explains what we collect, why, and your rights.</p>

        <h2>1. Data we collect</h2>
        <ul>
          <li><strong>Account data:</strong> email address (and Google profile name if you sign in with Google).</li>
          <li><strong>Content you create:</strong> tasks, notes, pinned places, photos you attach.</li>
          <li><strong>Location:</strong> only when you tap "use my location" to pin a place. We store latitude/longitude with that pin. Location is never tracked in the background.</li>
          <li><strong>Microphone audio:</strong> only while you are actively recording voice input. Audio is sent to our transcription provider and then discarded — we do not store raw audio.</li>
          <li><strong>Photos:</strong> images you choose to attach to notes or pins are stored in our private file storage and only accessible to you.</li>
          <li><strong>Basic technical data:</strong> standard server logs (IP, user agent, timestamps) for security and abuse prevention.</li>
        </ul>

        <h2>2. Microphone use</h2>
        <p>Mind requests microphone access only when you tap the microphone button. Recording stops as soon as you stop or after 60 seconds. Audio is uploaded over HTTPS to <strong>ElevenLabs</strong> for speech-to-text transcription. The returned text is inserted into your input field; the audio is not retained by Mind. See the <a href="https://elevenlabs.io/privacy" target="_blank" rel="noreferrer">ElevenLabs Privacy Policy</a>.</p>

        <h2>3. Location use</h2>
        <p>Location is requested only when you explicitly tap to capture your current coordinates for a place pin. Mind does <strong>not</strong> run background location tracking, does <strong>not</strong> derive advertising profiles from location, and does <strong>not</strong> share location with third parties.</p>

        <h2>4. AI assistant ("Ask Mind")</h2>
        <p>When you chat with the AI assistant, your messages are sent to third-party large language model providers (including Google Gemini and OpenAI models, via the Lovable AI Gateway) so they can generate responses. Do not enter information you would not be comfortable sharing with those providers. We do not use your content to train AI models.</p>

        <h2>5. How we store your data</h2>
        <p>All content is stored in our managed Supabase (Lovable Cloud) backend with Row Level Security so only you can read or modify your own records. Photos are kept in a private storage bucket and served via short-lived signed URLs.</p>

        <h2>6. Sharing</h2>
        <p>We do not sell your personal data. We share data only with the processors strictly required to run the service: Supabase / Lovable Cloud (hosting & database), ElevenLabs (speech-to-text), and the AI model providers listed above. Each processes data on our behalf under their respective agreements.</p>

        <h2>7. Notifications</h2>
        <p>If you grant notification permission, Mind shows local reminders in your browser or device when a task's due date arrives. No data is sent to a push server.</p>

        <h2>8. Your rights</h2>
        <p>You can delete any task, note, pin, or photo from within the app at any time. To delete your account and all associated data, contact us at the address below.</p>

        <h2>9. Children</h2>
        <p>Mind is not directed to children under 13. We do not knowingly collect data from children.</p>

        <h2>10. Security</h2>
        <p>Connections are encrypted in transit (HTTPS). Authentication uses industry-standard tokens. No system is perfectly secure; please report concerns to us.</p>

        <h2>11. Changes</h2>
        <p>We may update this policy. Material changes will be reflected by updating the date above.</p>

        <h2>12. Contact</h2>
        <p>Questions or deletion requests: <a href="mailto:privacy@mind.app">privacy@mind.app</a></p>

        <p className="mt-8"><Link to="/" className="text-primary underline">Back to home</Link></p>
      </article>
    </div>
  );
}
