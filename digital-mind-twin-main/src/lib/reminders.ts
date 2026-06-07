// Cross-platform reminder helpers: web (service worker / Notification) and
// Capacitor native (LocalNotifications). Plays an alarm tone + vibrates on web.

type CapacitorGlobal = { isNativePlatform?: () => boolean };
function isNative(): boolean {
  if (typeof window === "undefined") return false;
  const cap = (window as unknown as { Capacitor?: CapacitorGlobal }).Capacitor;
  return !!cap?.isNativePlatform?.();
}

const SW_PATH = "/sw.js";

function inPreviewIframe(): boolean {
  if (typeof window === "undefined") return true;
  try {
    const host = window.location.hostname;
    if (host.startsWith("id-preview--") || host.startsWith("preview--")) return true;
    if (host.endsWith("lovableproject.com")) return true;
    if (window.top !== window.self) return true;
  } catch { return true; }
  return false;
}

let swReg: ServiceWorkerRegistration | null = null;
export async function ensureServiceWorker(): Promise<ServiceWorkerRegistration | null> {
  if (typeof navigator === "undefined" || !("serviceWorker" in navigator)) return null;
  if (inPreviewIframe()) return null;
  if (swReg) return swReg;
  try {
    swReg = await navigator.serviceWorker.register(SW_PATH);
    return swReg;
  } catch { return null; }
}

/** Play a short alarm tone via WebAudio. No external asset needed. */
export function playAlarm() {
  try {
    const AC = (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext);
    const ctx = new AC();
    const now = ctx.currentTime;
    // 3 quick beeps
    [0, 0.35, 0.7].forEach((t) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(880, now + t);
      gain.gain.setValueAtTime(0, now + t);
      gain.gain.linearRampToValueAtTime(0.4, now + t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + t + 0.25);
      osc.connect(gain).connect(ctx.destination);
      osc.start(now + t);
      osc.stop(now + t + 0.3);
    });
    setTimeout(() => ctx.close().catch(() => {}), 1500);
  } catch { /* autoplay blocked — silent */ }
}

export function vibrate() {
  try { navigator.vibrate?.([300, 150, 300, 150, 300]); } catch { /* unsupported */ }
}

export async function showLocalNotification(title: string, body: string, tag?: string) {
  if (typeof Notification === "undefined" || Notification.permission !== "granted") return false;
  const reg = await ensureServiceWorker();
  const opts: NotificationOptions & { vibrate?: number[] } = {
    body,
    icon: "/icon-192.png",
    badge: "/icon-192.png",
    tag: tag || title,
    requireInteraction: true,
    vibrate: [300, 150, 300, 150, 300],
    data: { url: "/app" },
  };
  try {
    if (reg) await reg.showNotification(title, opts);
    else new Notification(title, opts);
    return true;
  } catch { return false; }
}

/* ---------------- Capacitor native (Android) ---------------- */
type LocalPluginShape = {
  schedule: (opts: { notifications: Array<{ id: number; title: string; body: string; schedule?: { at: Date }; channelId?: string; sound?: string; smallIcon?: string }> }) => Promise<unknown>;
  cancel: (opts: { notifications: Array<{ id: number }> }) => Promise<unknown>;
  createChannel?: (opts: { id: string; name: string; importance: number; vibration: boolean; sound?: string }) => Promise<unknown>;
  requestPermissions?: () => Promise<{ display: string }>;
};

async function loadLocalNotifPlugin(): Promise<LocalPluginShape | null> {
  if (!isNative()) return null;
  try {
    const pkg = "@capacitor/local-notifications";
    const mod = (await import(/* @vite-ignore */ pkg)) as { LocalNotifications: LocalPluginShape };
    return mod.LocalNotifications;
  } catch { return null; }
}

let channelEnsured = false;
async function ensureAndroidChannel(L: LocalPluginShape) {
  if (channelEnsured || !L.createChannel) return;
  try {
    await L.createChannel({ id: "mind-reminders", name: "Task reminders", importance: 5, vibration: true });
    channelEnsured = true;
  } catch { /* iOS — no channels */ }
}

/** Hash UUID → 31-bit int for native notification id. */
function idFromUuid(uuid: string): number {
  let h = 0;
  for (let i = 0; i < uuid.length; i++) h = ((h << 5) - h + uuid.charCodeAt(i)) | 0;
  return Math.abs(h) % 2_000_000_000;
}

export async function scheduleNativeReminder(task: { id: string; title: string; due_date: string | null }) {
  if (!task.due_date) return;
  const L = await loadLocalNotifPlugin();
  if (!L) return;
  try { await L.requestPermissions?.(); } catch { /* ignore */ }
  await ensureAndroidChannel(L);
  const id = idFromUuid(task.id);
  try { await L.cancel({ notifications: [{ id }] }); } catch { /* ignore */ }
  const at = new Date(task.due_date);
  if (at.getTime() <= Date.now()) return;
  try {
    await L.schedule({
      notifications: [{
        id,
        title: "Reminder: " + task.title,
        body: `Due ${at.toLocaleString()}`,
        schedule: { at },
        channelId: "mind-reminders",
        smallIcon: "ic_stat_icon_config_sample",
      }],
    });
  } catch { /* ignore */ }
}

export async function cancelNativeReminder(taskId: string) {
  const L = await loadLocalNotifPlugin();
  if (!L) return;
  try { await L.cancel({ notifications: [{ id: idFromUuid(taskId) }] }); } catch { /* ignore */ }
}
