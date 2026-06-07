import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport } from "ai";
import { motion, AnimatePresence } from "framer-motion";
import { Brain, ListChecks, StickyNote, MapPin, MessageCircle, Plus, Trash2, Check, LogOut, Loader2, Camera, Crosshair, Send, Pencil } from "lucide-react";
import { TaskEditDialog } from "@/components/task-edit-dialog";
import { NoteEditDialog } from "@/components/note-edit-dialog";
import { PinEditDialog } from "@/components/pin-edit-dialog";
import { scheduleNativeReminder, cancelNativeReminder } from "@/lib/reminders";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { uploadImage, getSignedImageUrl } from "@/lib/upload";
import { VoiceButton } from "@/components/voice-button";
import { useTaskReminders } from "@/hooks/use-task-reminders";
import { NotificationPermissionPrompt } from "@/components/notification-permission-prompt";

function SignedImg({ path, alt, className }: { path: string; alt: string; className?: string }) {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    let active = true;
    getSignedImageUrl(path).then((u) => { if (active) setUrl(u); }).catch(() => {});
    return () => { active = false; };
  }, [path]);
  if (!url) return null;
  return <img src={url} alt={alt} className={className} />;
}

export const Route = createFileRoute("/_authenticated/app")({
  head: () => ({ meta: [{ title: "Your Mind" }, { name: "description", content: "Tasks, notes, pinned places, and AI recall." }] }),
  component: AppPage,
});

type Tab = "tasks" | "notes" | "pins" | "chat";
type Task = { id: string; title: string; description: string | null; due_date: string | null; completed: boolean; created_at: string };
type Note = { id: string; title: string | null; content: string | null; image_url: string | null; created_at: string };
type Pin = { id: string; name: string; description: string | null; image_url: string | null; latitude: number | null; longitude: number | null; address: string | null; created_at: string };

function mapUrlFor(pin: Pick<Pin, "name" | "latitude" | "longitude">) {
  const label = encodeURIComponent(pin.name);
  return `https://maps.apple.com/?ll=${pin.latitude},${pin.longitude}&q=${label}`;
}

function openExternalUrl(url: string, fallbackText: string) {
  if (typeof window === "undefined") return;
  const opened = window.open(url, "_blank", "noopener,noreferrer");
  if (opened) return;

  navigator.clipboard?.writeText(fallbackText).then(
    () => toast.success("Location copied. Paste it into your maps app."),
    () => toast.info(fallbackText),
  );
}

function AppPage() {
  const navigate = useNavigate();
  const [tab, setTab] = useState<Tab>("tasks");
  const [userId, setUserId] = useState<string | null>(null);
  const [email, setEmail] = useState<string>("");

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      setUserId(data.user?.id ?? null);
      setEmail(data.user?.email ?? "");
    });
  }, []);

  useTaskReminders(userId);

  const signOut = async () => { await supabase.auth.signOut(); navigate({ to: "/" }); };

  const tabs: { id: Tab; icon: typeof ListChecks; label: string }[] = [
    { id: "tasks", icon: ListChecks, label: "Tasks" },
    { id: "notes", icon: StickyNote, label: "Notes" },
    { id: "pins", icon: MapPin, label: "Places" },
    { id: "chat", icon: MessageCircle, label: "Ask Mind" },
  ];

  if (!userId) return <div className="flex min-h-screen items-center justify-center bg-warm-gradient"><Loader2 className="h-6 w-6 animate-spin text-primary" /></div>;

  return (
    <div className="min-h-screen bg-warm-gradient pb-32">
      <header className="sticky top-0 z-10 border-b border-border/60 bg-background/80 backdrop-blur-lg">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-5 py-4">
          <Link to="/" className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-clay-gradient text-primary-foreground shadow-soft"><Brain className="h-5 w-5" /></div>
            <span className="font-display text-lg font-semibold">Mind</span>
          </Link>
          <div className="flex items-center gap-3">
            <span className="hidden text-sm text-muted-foreground sm:block">{email}</span>
            <Button onClick={signOut} variant="ghost" size="sm" className="rounded-full"><LogOut className="h-4 w-4" /></Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-5 pt-8">
        <NotificationPermissionPrompt />
        <AnimatePresence mode="wait">
          <motion.div key={tab} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}>
            {tab === "tasks" && <TasksPane userId={userId} />}
            {tab === "notes" && <NotesPane userId={userId} />}
            {tab === "pins" && <PinsPane userId={userId} />}
            {tab === "chat" && <ChatPane />}
          </motion.div>
        </AnimatePresence>
      </main>

      <nav className="fixed bottom-5 left-1/2 z-20 -translate-x-1/2 rounded-full border border-border bg-card/95 p-1.5 shadow-warm backdrop-blur">
        <div className="flex gap-1">
          {tabs.map((t) => (
            <button key={t.id} onClick={() => setTab(t.id)}
              className={`flex items-center gap-2 rounded-full px-4 py-2.5 text-sm font-medium transition ${tab === t.id ? "bg-primary text-primary-foreground shadow-soft" : "text-foreground/70 hover:bg-accent"}`}>
              <t.icon className="h-4 w-4" /><span className="hidden sm:inline">{t.label}</span>
            </button>
          ))}
        </div>
      </nav>
    </div>
  );
}

function SectionHeader({ title, sub }: { title: string; sub: string }) {
  return <div className="mb-6"><h1 className="font-display text-3xl font-semibold md:text-4xl">{title}</h1><p className="mt-1 text-muted-foreground">{sub}</p></div>;
}

/* ---------------- TASKS ---------------- */
function TasksPane({ userId }: { userId: string }) {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [title, setTitle] = useState("");
  const [due, setDue] = useState("");
  const [editing, setEditing] = useState<Task | null>(null);

  const load = async () => {
    const { data } = await supabase.from("tasks").select("*").order("completed").order("created_at", { ascending: false });
    setTasks((data ?? []) as Task[]);
  };
  useEffect(() => { load(); }, []);

  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const due_date = due ? new Date(due).toISOString() : null;
    const { data, error } = await supabase
      .from("tasks")
      .insert({ user_id: userId, title: title.trim(), due_date })
      .select()
      .single();
    if (error) return toast.error(error.message);
    if (data && due_date) await scheduleNativeReminder({ id: data.id, title: data.title, due_date });
    setTitle(""); setDue(""); load();
  };
  const toggle = async (t: Task) => { await supabase.from("tasks").update({ completed: !t.completed }).eq("id", t.id); load(); };
  const del = async (id: string) => { await cancelNativeReminder(id); await supabase.from("tasks").delete().eq("id", id); load(); };

  return (
    <div>
      <SectionHeader title="Tasks" sub="What needs doing today?" />
      <form onSubmit={add} className="mb-6 flex flex-col gap-2 rounded-2xl border border-border bg-card p-3 shadow-soft sm:flex-row">
        <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Add a task… or tap mic" className="flex-1 rounded-xl border-0 bg-transparent text-base focus-visible:ring-0" />
        <Input type="datetime-local" value={due} onChange={(e) => setDue(e.target.value)} className="rounded-xl sm:w-56" />
        <VoiceButton onTranscript={(t) => setTitle((p) => (p ? p + " " : "") + t)} />
        <Button type="submit" className="rounded-xl bg-primary text-primary-foreground"><Plus className="h-4 w-4" /></Button>
      </form>
      <div className="space-y-2">
        {tasks.length === 0 && <EmptyState text="No tasks yet. Add your first above." />}
        {tasks.map((t) => (
          <div key={t.id} className={`group flex items-center gap-3 rounded-2xl border border-border bg-card p-4 shadow-soft transition ${t.completed ? "opacity-60" : ""}`}>
            <button onClick={() => toggle(t)} className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 ${t.completed ? "border-primary bg-primary text-primary-foreground" : "border-border"}`}>
              {t.completed && <Check className="h-3.5 w-3.5" />}
            </button>
            <div className="flex-1">
              <p className={`font-medium ${t.completed ? "line-through" : ""}`}>{t.title}</p>
              {t.due_date && <p className="text-xs text-muted-foreground">{new Date(t.due_date).toLocaleString()}</p>}
            </div>
            <button onClick={() => setEditing(t)} className="text-muted-foreground hover:text-foreground" aria-label="Edit task"><Pencil className="h-4 w-4" /></button>
            <button onClick={() => del(t.id)} className="opacity-0 transition group-hover:opacity-100"><Trash2 className="h-4 w-4 text-muted-foreground hover:text-destructive" /></button>
          </div>
        ))}
      </div>
      <TaskEditDialog task={editing} open={!!editing} onOpenChange={(o) => !o && setEditing(null)} onSaved={load} />
    </div>
  );
}

/* ---------------- NOTES ---------------- */
function NotesPane({ userId }: { userId: string }) {
  const [notes, setNotes] = useState<Note[]>([]);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState<Note | null>(null);

  const load = async () => {
    const { data } = await supabase.from("notes").select("*").order("created_at", { ascending: false });
    setNotes((data ?? []) as Note[]);
  };
  useEffect(() => { load(); }, []);

  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!content.trim() && !title.trim() && !file) return;
    setBusy(true);
    try {
      let image_url: string | null = null;
      if (file) image_url = await uploadImage(file, userId);
      const { error } = await supabase.from("notes").insert({ user_id: userId, title: title.trim() || null, content: content.trim() || null, image_url });
      if (error) throw error;
      setTitle(""); setContent(""); setFile(null); load();
    } catch (err) { toast.error(err instanceof Error ? err.message : "Failed"); }
    finally { setBusy(false); }
  };
  const del = async (id: string) => { await supabase.from("notes").delete().eq("id", id); load(); };

  return (
    <div>
      <SectionHeader title="Notes" sub="Quick thoughts, lists, and snapshots." />
      <form onSubmit={add} className="mb-6 space-y-3 rounded-2xl border border-border bg-card p-4 shadow-soft">
        <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Title (optional)" className="rounded-xl border-0 bg-muted/40 font-medium" />
        <Textarea value={content} onChange={(e) => setContent(e.target.value)} placeholder="Write a note… or use voice" className="min-h-[80px] rounded-xl border-0 bg-muted/40" />
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <label className="flex cursor-pointer items-center gap-2 rounded-full bg-secondary px-4 py-2 text-sm font-medium hover:opacity-90">
              <Camera className="h-4 w-4" /> {file ? file.name.slice(0, 18) : "Photo"}
              <input type="file" accept="image/*" className="hidden" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
            </label>
            <VoiceButton onTranscript={(t) => setContent((p) => (p ? p + " " : "") + t)} />
          </div>
          <Button type="submit" disabled={busy} className="rounded-full bg-primary text-primary-foreground">{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : "Save"}</Button>
        </div>
      </form>
      <div className="grid gap-4 sm:grid-cols-2">
        {notes.length === 0 && <div className="sm:col-span-2"><EmptyState text="No notes yet." /></div>}
        {notes.map((n) => (
          <div key={n.id} className="group overflow-hidden rounded-2xl border border-border bg-card shadow-soft">
            {n.image_url && <SignedImg path={n.image_url} alt={n.title ?? "note"} className="aspect-video w-full object-cover" />}
            <div className="p-4">
              {n.title && <h3 className="font-display text-lg font-semibold">{n.title}</h3>}
              {n.content && <p className="mt-1 whitespace-pre-wrap text-sm text-foreground/80">{n.content}</p>}
              <div className="mt-3 flex items-center justify-between">
                <span className="text-xs text-muted-foreground">{new Date(n.created_at).toLocaleDateString()}</span>
                <div className="flex items-center gap-2">
                  <button onClick={() => setEditing(n)} className="text-muted-foreground hover:text-foreground" aria-label="Edit note"><Pencil className="h-4 w-4" /></button>
                  <button onClick={() => del(n.id)} className="text-muted-foreground hover:text-destructive"><Trash2 className="h-4 w-4" /></button>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
      <NoteEditDialog note={editing} open={!!editing} onOpenChange={(o) => !o && setEditing(null)} onSaved={load} />
    </div>
  );
}

/* ---------------- PINS ---------------- */
function PinsPane({ userId }: { userId: string }) {
  const [pins, setPins] = useState<Pin[]>([]);
  const [name, setName] = useState("");
  const [desc, setDesc] = useState("");
  const [address, setAddress] = useState("");
  const [lat, setLat] = useState<number | null>(null);
  const [lng, setLng] = useState<number | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState<Pin | null>(null);

  const load = async () => {
    const { data } = await supabase.from("pinned_items").select("*").order("created_at", { ascending: false });
    setPins((data ?? []) as Pin[]);
  };
  useEffect(() => { load(); }, []);

  const getLocation = () => {
    if (!navigator.geolocation) return toast.error("Location unavailable");
    toast.loading("Capturing location…", { id: "loc" });
    navigator.geolocation.getCurrentPosition(
      (pos) => { setLat(pos.coords.latitude); setLng(pos.coords.longitude); toast.success("Location pinned", { id: "loc" }); },
      (err) => toast.error(err.message, { id: "loc" }),
      { enableHighAccuracy: true, timeout: 10000 },
    );
  };

  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return toast.error("Give it a name");
    setBusy(true);
    try {
      let image_url: string | null = null;
      if (file) image_url = await uploadImage(file, userId);
      const { error } = await supabase.from("pinned_items").insert({
        user_id: userId, name: name.trim(), description: desc.trim() || null,
        address: address.trim() || null, latitude: lat, longitude: lng, image_url,
      });
      if (error) throw error;
      setName(""); setDesc(""); setAddress(""); setLat(null); setLng(null); setFile(null); load();
    } catch (err) { toast.error(err instanceof Error ? err.message : "Failed"); }
    finally { setBusy(false); }
  };
  const del = async (id: string) => { await supabase.from("pinned_items").delete().eq("id", id); load(); };

  return (
    <div>
      <SectionHeader title="Places" sub="Where did you leave it?" />
      <form onSubmit={add} className="mb-6 space-y-3 rounded-2xl border border-border bg-card p-4 shadow-soft">
        <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Car keys, parked car…" className="rounded-xl border-0 bg-muted/40 font-medium" />
        <Textarea value={desc} onChange={(e) => setDesc(e.target.value)} placeholder="Notes — row 4B, near the elevator… (voice ok)" className="min-h-[60px] rounded-xl border-0 bg-muted/40" />
        <div className="flex justify-end"><VoiceButton onTranscript={(t) => setDesc((p) => (p ? p + " " : "") + t)} /></div>
        <Input value={address} onChange={(e) => setAddress(e.target.value)} placeholder="Address or landmark (optional)" className="rounded-xl border-0 bg-muted/40" />
        <div className="flex flex-wrap items-center gap-2">
          <Button type="button" onClick={getLocation} variant="outline" className="rounded-full"><Crosshair className="mr-1 h-4 w-4" />{lat ? `${lat.toFixed(4)}, ${lng?.toFixed(4)}` : "Use my location"}</Button>
          <label className="flex cursor-pointer items-center gap-2 rounded-full bg-secondary px-4 py-2 text-sm font-medium hover:opacity-90">
            <Camera className="h-4 w-4" /> {file ? "Photo ✓" : "Photo"}
            <input type="file" accept="image/*" className="hidden" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
          </label>
          <Button type="submit" disabled={busy} className="ml-auto rounded-full bg-primary text-primary-foreground">{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : "Pin it"}</Button>
        </div>
      </form>
      <div className="grid gap-4 sm:grid-cols-2">
        {pins.length === 0 && <div className="sm:col-span-2"><EmptyState text="No pins yet. Drop your first." /></div>}
        {pins.map((p) => (
          <div key={p.id} className="group overflow-hidden rounded-2xl border border-border bg-card shadow-soft">
            {p.image_url && <SignedImg path={p.image_url} alt={p.name} className="aspect-video w-full object-cover" />}
            <div className="p-4">
              <div className="flex items-start justify-between gap-2">
                <h3 className="font-display text-lg font-semibold">{p.name}</h3>
                <div className="flex items-center gap-2">
                  <button onClick={() => setEditing(p)} className="text-muted-foreground hover:text-foreground" aria-label="Edit place"><Pencil className="h-4 w-4" /></button>
                  <button onClick={() => del(p.id)} className="text-muted-foreground hover:text-destructive"><Trash2 className="h-4 w-4" /></button>
                </div>
              </div>
              {p.description && <p className="mt-1 text-sm text-foreground/80">{p.description}</p>}
              {p.address && <p className="mt-2 text-sm text-muted-foreground">📍 {p.address}</p>}
              {p.latitude != null && p.longitude != null && (
                <div className="mt-2 flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={() => openExternalUrl(mapUrlFor(p), `${p.latitude}, ${p.longitude}`)}
                    className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline">
                    <MapPin className="h-3.5 w-3.5" /> Open in Map
                  </button>
                  <button
                    type="button"
                    onClick={() => openExternalUrl(`geo:${p.latitude},${p.longitude}?q=${p.latitude},${p.longitude}(${encodeURIComponent(p.name)})`, `${p.latitude}, ${p.longitude}`)}
                    className="inline-flex items-center gap-1 text-sm font-medium text-muted-foreground hover:underline">
                    Open in app
                  </button>
                </div>
              )}
              <p className="mt-2 text-xs text-muted-foreground">{new Date(p.created_at).toLocaleString()}</p>
            </div>
          </div>
        ))}
      </div>
      <PinEditDialog pin={editing} open={!!editing} onOpenChange={(o) => !o && setEditing(null)} onSaved={load} />
    </div>
  );
}

/* ---------------- CHAT ---------------- */
function ChatPane() {
  const [input, setInput] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);
  const { messages, sendMessage, status } = useChat({
    transport: new DefaultChatTransport({
      api: "/api/chat",
      fetch: async (url, init) => {
        const { data } = await supabase.auth.getSession();
        const headers = new Headers(init?.headers);
        if (data.session) headers.set("Authorization", `Bearer ${data.session.access_token}`);
        return fetch(url, { ...init, headers });
      },
    }),
    onError: (e) => toast.error(e.message),
  });
  const loading = status === "submitted" || status === "streaming";

  useEffect(() => { scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" }); }, [messages]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || loading) return;
    sendMessage({ text: input.trim() });
    setInput("");
  };

  return (
    <div>
      <SectionHeader title="Ask Mind" sub="Where did I park? What did I write last week?" />
      <div ref={scrollRef} className="mb-4 max-h-[55vh] space-y-3 overflow-y-auto rounded-2xl border border-border bg-card/50 p-4">
        {messages.length === 0 && (
          <div className="py-12 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-clay-gradient text-primary-foreground shadow-warm"><Brain className="h-6 w-6" /></div>
            <p className="mt-4 text-muted-foreground">Try: "Where are my keys?" or "What's on my list today?"</p>
          </div>
        )}
        {messages.map((m) => {
          const text = m.parts.map((p) => (p.type === "text" ? p.text : "")).join("");
          return (
            <div key={m.id} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
              <div className={`max-w-[80%] rounded-2xl px-4 py-2.5 text-sm ${m.role === "user" ? "bg-primary text-primary-foreground" : "bg-card border border-border"}`}>
                <p className="whitespace-pre-wrap">{text}</p>
              </div>
            </div>
          );
        })}
        {loading && <div className="flex justify-start"><div className="rounded-2xl border border-border bg-card px-4 py-2.5"><Loader2 className="h-4 w-4 animate-spin text-primary" /></div></div>}
      </div>
      <form onSubmit={submit} className="flex gap-2">
        <Input value={input} onChange={(e) => setInput(e.target.value)} placeholder="Ask anything… or tap mic" className="rounded-full border-border bg-card py-6" />
        <VoiceButton onTranscript={(t) => setInput((p) => (p ? p + " " : "") + t)} />
        <Button type="submit" disabled={loading} className="rounded-full bg-primary px-5 text-primary-foreground"><Send className="h-4 w-4" /></Button>
      </form>
    </div>
  );
}

function EmptyState({ text }: { text: string }) {
  return <div className="rounded-2xl border border-dashed border-border bg-card/50 p-10 text-center text-sm text-muted-foreground">{text}</div>;
}
