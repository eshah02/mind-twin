import { createLovableAiGatewayProvider } from "@/lib/ai-gateway.server";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { createFileRoute } from "@tanstack/react-router";
import { convertToModelMessages, streamText, type UIMessage } from "ai";

type ChatRequestBody = {
  messages?: unknown;
};

function textFromMessage(message: UIMessage) {
  return message.parts
    .map((part) => (part.type === "text" ? part.text : ""))
    .join("")
    .trim();
}

export const Route = createFileRoute("/api/chat")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const auth = request.headers.get("authorization") || "";
        const token = auth.startsWith("Bearer ") ? auth.slice(7) : "";
        if (!token) return new Response("Please sign in again.", { status: 401 });

        const { data: userData, error: userError } = await supabaseAdmin.auth.getUser(token);
        if (userError || !userData.user) return new Response("Please sign in again.", { status: 401 });

        const { messages } = (await request.json()) as ChatRequestBody;
        if (!Array.isArray(messages)) return new Response("Messages are required.", { status: 400 });

        const typedMessages = messages as UIMessage[];
        const lastText = textFromMessage(typedMessages[typedMessages.length - 1]);
        if (!lastText) return new Response("Message text is required.", { status: 400 });

        const key = process.env.LOVABLE_API_KEY;
        if (!key) return new Response("AI chat is not configured yet.", { status: 500 });

        const userId = userData.user.id;
        const [{ data: tasks }, { data: notes }, { data: pins }] = await Promise.all([
          supabaseAdmin
            .from("tasks")
            .select("title, description, due_date, completed, created_at")
            .eq("user_id", userId)
            .order("completed", { ascending: true })
            .order("due_date", { ascending: true, nullsFirst: false })
            .limit(30),
          supabaseAdmin
            .from("notes")
            .select("title, content, created_at")
            .eq("user_id", userId)
            .order("created_at", { ascending: false })
            .limit(20),
          supabaseAdmin
            .from("pinned_items")
            .select("name, description, address, latitude, longitude, created_at")
            .eq("user_id", userId)
            .order("created_at", { ascending: false })
            .limit(20),
        ]);

        const gateway = createLovableAiGatewayProvider(key);
        const result = streamText({
          model: gateway("google/gemini-3-flash-preview"),
          system: `You are Mind, a concise personal memory assistant. Answer using only the user's saved tasks, notes, and places when the question asks about them. If the saved data does not contain the answer, say so clearly. Current time: ${new Date().toISOString()}.

Saved tasks: ${JSON.stringify(tasks ?? [])}
Saved notes: ${JSON.stringify(notes ?? [])}
Saved places: ${JSON.stringify(pins ?? [])}`,
          messages: await convertToModelMessages(typedMessages),
          maxOutputTokens: 800,
        });

        return result.toUIMessageStreamResponse({
          originalMessages: typedMessages,
          onError: (error) => {
            console.error("Chat stream failed", error);
            return "The assistant could not respond right now. Please try again.";
          },
        });
      },
    },
  },
});