import { Bell, BellOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { useNotificationPermission } from "@/hooks/use-notification-permission";

const DISMISSED_KEY = "mind.notifPromptDismissed";

/**
 * Inline prompt asking the user to enable reminders. Shown only when the
 * OS exposes a permission UI and the user hasn't decided yet. Silently
 * hides when notifications aren't supported or already granted.
 */
export function NotificationPermissionPrompt() {
  const { permission, request, loading } = useNotificationPermission();
  const dismissed = typeof window !== "undefined" && localStorage.getItem(DISMISSED_KEY) === "1";

  if (permission === "granted" || permission === "unsupported" || dismissed) return null;

  if (permission === "denied") {
    return (
      <div className="mb-4 flex items-start gap-3 rounded-2xl border border-border/60 bg-muted/50 px-4 py-3 text-sm">
        <BellOff className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
        <div className="flex-1">
          <p className="font-medium">Reminders are off</p>
          <p className="text-muted-foreground">
            Enable notifications in your device settings so Mind can ping you when tasks are due.
            Until then, you'll see in-app toasts while the app is open.
          </p>
        </div>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => { localStorage.setItem(DISMISSED_KEY, "1"); location.reload(); }}
        >
          Dismiss
        </Button>
      </div>
    );
  }

  return (
    <div className="mb-4 flex items-start gap-3 rounded-2xl border border-primary/30 bg-primary/5 px-4 py-3 text-sm">
      <Bell className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
      <div className="flex-1">
        <p className="font-medium">Turn on reminders</p>
        <p className="text-muted-foreground">
          Let Mind notify you when a task is due — even when the app isn't focused.
        </p>
      </div>
      <div className="flex gap-2">
        <Button
          size="sm"
          disabled={loading}
          onClick={async () => {
            const next = await request();
            if (next === "granted") toast.success("Reminders enabled");
            else if (next === "denied") toast.error("Notifications blocked. Enable them in settings.");
          }}
        >
          {loading ? "Asking…" : "Enable"}
        </Button>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => { localStorage.setItem(DISMISSED_KEY, "1"); location.reload(); }}
        >
          Not now
        </Button>
      </div>
    </div>
  );
}
