import { useCallback, useEffect, useState } from "react";

/** Permission state across web + Capacitor (Android). */
export type NotifPermission = "granted" | "denied" | "default" | "unsupported";

type CapacitorGlobal = {
  isNativePlatform?: () => boolean;
  getPlatform?: () => string;
};

function getCapacitor(): CapacitorGlobal | null {
  if (typeof window === "undefined") return null;
  const cap = (window as unknown as { Capacitor?: CapacitorGlobal }).Capacitor;
  return cap ?? null;
}

function isNative(): boolean {
  const cap = getCapacitor();
  return !!cap?.isNativePlatform?.();
}

async function loadPushPlugin() {
  if (!isNative()) return null;
  try {
    // Dynamic import so web bundle doesn't choke when the plugin isn't installed.
    const pkg = "@capacitor/push-notifications";
    const mod = (await import(/* @vite-ignore */ pkg)) as { PushNotifications: PushPluginShape };
    return mod.PushNotifications;
  } catch {
    return null;
  }
}

type PermState = "granted" | "denied" | "prompt" | "prompt-with-rationale";
type PushPluginShape = {
  checkPermissions: () => Promise<{ receive: PermState }>;
  requestPermissions: () => Promise<{ receive: PermState }>;
  register: () => Promise<void>;
};

async function readStatus(): Promise<NotifPermission> {
  const Push = await loadPushPlugin();
  if (Push) {
    try {
      const { receive } = await Push.checkPermissions();
      if (receive === "granted") return "granted";
      if (receive === "denied") return "denied";
      return "default";
    } catch {
      return "default";
    }
  }
  if (typeof Notification === "undefined") return "unsupported";
  return Notification.permission as NotifPermission;
}

/**
 * Asks for OS-level notification permission. On Android 13+ this surfaces
 * the POST_NOTIFICATIONS prompt via the Capacitor Push plugin; on the web /
 * PWA it falls back to the Notification API. Gracefully degrades to
 * "unsupported" when neither is available (older iOS Safari, etc.).
 */
export function useNotificationPermission() {
  const [permission, setPermission] = useState<NotifPermission>("default");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let cancelled = false;
    readStatus().then((p) => { if (!cancelled) setPermission(p); });
    return () => { cancelled = true; };
  }, []);

  const request = useCallback(async (): Promise<NotifPermission> => {
    setLoading(true);
    try {
      const Push = await loadPushPlugin();
      if (Push) {
        const { receive } = await Push.requestPermissions();
        const next: NotifPermission =
          receive === "granted" ? "granted" : receive === "denied" ? "denied" : "default";
        setPermission(next);
        if (next === "granted") {
          try { await Push.register(); } catch { /* token wiring happens once FCM ships */ }
        }
        return next;
      }
      if (typeof Notification === "undefined") {
        setPermission("unsupported");
        return "unsupported";
      }
      const res = await Notification.requestPermission();
      const next = res as NotifPermission;
      setPermission(next);
      return next;
    } finally {
      setLoading(false);
    }
  }, []);

  return { permission, request, loading, isNative: isNative() };
}
