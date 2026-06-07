import { useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { ensureServiceWorker, showLocalNotification, playAlarm, vibrate, scheduleNativeReminder } from "@/lib/reminders";

const NOTIFIED_KEY = "mind.notifiedTaskIds";
const SCHEDULED_KEY = "mind.scheduledTaskIds"; // task.id => due_date (for native re-sync)

function getMap(key: string): Record<string, string> {
  try { return JSON.parse(localStorage.getItem(key) || "{}"); } catch { return {}; }
}
function saveMap(key: string, m: Record<string, string>) {
  localStorage.setItem(key, JSON.stringify(m));
}
function getSet(key: string): Set<string> {
  try { return new Set(JSON.parse(localStorage.getItem(key) || "[]")); } catch { return new Set(); }
}
function saveSet(key: string, s: Set<string>) {
  localStorage.setItem(key, JSON.stringify(Array.from(s).slice(-500)));
}

async function fire(title: string, body: string, tag: string) {
  const shown = await showLocalNotification(title, body, tag);
  playAlarm();
  vibrate();
  toast(title, { description: body, duration: 10000 });
  return shown;
}

/**
 * Polls every 30s for due tasks. Fires a service-worker notification + alarm
 * sound + vibration. On Capacitor (Android), also schedules a native
 * LocalNotification so the alarm fires when the app is closed.
 */
export function useTaskReminders(userId: string | null) {
  useEffect(() => {
    if (!userId) return;
    let cancelled = false;
    ensureServiceWorker();

    const syncNative = async () => {
      const { data } = await supabase
        .from("tasks")
        .select("id,title,due_date,completed")
        .eq("completed", false)
        .not("due_date", "is", null)
        .gte("due_date", new Date().toISOString());
      if (cancelled || !data) return;
      const prev = getMap(SCHEDULED_KEY);
      const next: Record<string, string> = {};
      for (const t of data) {
        if (!t.due_date) continue;
        next[t.id] = t.due_date;
        if (prev[t.id] !== t.due_date) {
          scheduleNativeReminder(t);
        }
      }
      saveMap(SCHEDULED_KEY, next);
    };

    const tick = async () => {
      const now = new Date();
      const since = new Date(now.getTime() - 6 * 60 * 60 * 1000).toISOString();
      const { data } = await supabase
        .from("tasks")
        .select("id,title,due_date,completed")
        .eq("completed", false)
        .not("due_date", "is", null)
        .gte("due_date", since)
        .lte("due_date", now.toISOString());
      if (cancelled || !data) return;
      const notified = getSet(NOTIFIED_KEY);
      let changed = false;
      for (const t of data) {
        if (notified.has(t.id)) continue;
        await fire(
          "Reminder: " + t.title,
          t.due_date ? `Due ${new Date(t.due_date).toLocaleString()}` : "",
          t.id,
        );
        notified.add(t.id);
        changed = true;
      }
      if (changed) saveSet(NOTIFIED_KEY, notified);
    };

    syncNative();
    tick();
    const id = setInterval(() => { tick(); syncNative(); }, 30_000);

    const onVis = () => { if (document.visibilityState === "visible") { tick(); syncNative(); } };
    document.addEventListener("visibilitychange", onVis);

    return () => { cancelled = true; clearInterval(id); document.removeEventListener("visibilitychange", onVis); };
  }, [userId]);
}

/** Clear notified flag so editing a task's due_date re-fires the reminder. */
export function resetNotifiedFor(taskId: string) {
  const s = getSet(NOTIFIED_KEY);
  if (s.delete(taskId)) saveSet(NOTIFIED_KEY, s);
  const m = getMap(SCHEDULED_KEY);
  if (m[taskId]) { delete m[taskId]; saveMap(SCHEDULED_KEY, m); }
}
