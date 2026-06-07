import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useState, useEffect } from "react";
import { Card } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { checkIsAdmin, getAdminOverview } from "@/lib/admin.functions";
import { getAppSettings, setAppSetting } from "@/lib/app-settings.functions";

export const Route = createFileRoute("/_authenticated/admin")({
  head: () => ({ meta: [{ title: "Admin — Mind" }] }),
  component: AdminPage,
});

function StatCard({ label, value, hint }: { label: string; value: number | string; hint?: string }) {
  return (
    <Card className="p-5">
      <div className="text-xs uppercase tracking-wide text-muted-foreground">{label}</div>
      <div className="mt-2 text-3xl font-semibold">{value}</div>
      {hint && <div className="mt-1 text-xs text-muted-foreground">{hint}</div>}
    </Card>
  );
}

function AdminPage() {
  const check = useServerFn(checkIsAdmin);
  const overview = useServerFn(getAdminOverview);
  const settingsFn = useServerFn(getAppSettings);
  const writeSetting = useServerFn(setAppSetting);
  const qc = useQueryClient();

  const adminQ = useQuery({ queryKey: ["isAdmin"], queryFn: () => check({}) });

  const overviewQ = useQuery({
    queryKey: ["adminOverview"],
    queryFn: () => overview({}),
    enabled: adminQ.data?.isAdmin === true,
  });

  const settingsQ = useQuery({
    queryKey: ["appSettings"],
    queryFn: () => settingsFn({}),
  });

  const [requireVerify, setRequireVerify] = useState(false);
  useEffect(() => {
    if (settingsQ.data) setRequireVerify(settingsQ.data.requireEmailVerification);
  }, [settingsQ.data]);

  const toggleMut = useMutation({
    mutationFn: (next: boolean) =>
      writeSetting({ data: { key: "require_email_verification", value: next } }),
    onSuccess: () => {
      toast.success("Setting saved");
      qc.invalidateQueries({ queryKey: ["appSettings"] });
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Failed to save"),
  });

  if (adminQ.isLoading) {
    return <div className="p-8 text-muted-foreground">Loading…</div>;
  }
  if (!adminQ.data?.isAdmin) {
    return (
      <div className="mx-auto max-w-md p-8 text-center">
        <h1 className="font-serif text-2xl">Admins only</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          You don't have admin access. Ask the project owner to grant your account the{" "}
          <code className="rounded bg-muted px-1">admin</code> role.
        </p>
      </div>
    );
  }

  const o = overviewQ.data;

  return (
    <div className="mx-auto max-w-5xl space-y-8 p-6">
      <header>
        <h1 className="font-serif text-3xl">Admin</h1>
        <p className="text-sm text-muted-foreground">
          Operational dashboard for Mind. Push & OTP stats activate once those phases ship.
        </p>
      </header>

      <section>
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted-foreground">
          Overview
        </h2>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          <StatCard label="Users" value={o?.counts.users ?? "—"} />
          <StatCard label="Tasks" value={o?.counts.tasks ?? "—"} />
          <StatCard label="Notes" value={o?.counts.notes ?? "—"} />
          <StatCard label="Places" value={o?.counts.places ?? "—"} />
        </div>
      </section>

      <section>
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted-foreground">
          Reminders
        </h2>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          <StatCard label="Pending" value={o?.reminders.pending ?? "—"} />
          <StatCard label="Overdue" value={o?.reminders.overdue ?? "—"} />
          <StatCard label="Sent (24h)" value={o?.reminders.sent24h ?? 0} hint="FCM — Phase 1" />
          <StatCard label="Failed (24h)" value={o?.reminders.failed24h ?? 0} hint="FCM — Phase 1" />
        </div>
      </section>

      <section>
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted-foreground">
          Active devices
        </h2>
        <div className="grid grid-cols-2 gap-3">
          <StatCard label="Web (PWA)" value={o?.devices.activeWeb ?? 0} hint="Last 30 days" />
          <StatCard label="Android" value={o?.devices.activeAndroid ?? 0} hint="Last 30 days" />
        </div>
      </section>

      <section>
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted-foreground">
          Auth settings
        </h2>
        <Card className="space-y-4 p-5">
          <div className="flex items-start justify-between gap-4">
            <div>
              <Label htmlFor="verify" className="text-base">Require email verification before login</Label>
              <p className="mt-1 text-xs text-muted-foreground">
                When on, users must confirm their email before they can use the app. They'll see a "verify your email" screen with a resend button.
              </p>
            </div>
            <Switch
              id="verify"
              checked={requireVerify}
              disabled={toggleMut.isPending}
              onCheckedChange={(v) => {
                setRequireVerify(v);
                toggleMut.mutate(v);
              }}
            />
          </div>
          <div className="rounded-md border border-dashed border-border p-3 text-xs text-muted-foreground">
            <strong>Phone OTP login:</strong> ships in Phase 2 once an SMS provider (Twilio / MessageBird / Vonage) is connected.
          </div>
        </Card>
      </section>

      <section>
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted-foreground">
          Push notifications
        </h2>
        <Card className="p-5 text-sm text-muted-foreground">
          Firebase Cloud Messaging delivery logs appear here once Phase 1 ships. See{" "}
          <a className="underline" href="/docs/firebase-setup">docs/firebase-setup.md</a> for the credentials needed.
        </Card>
      </section>
    </div>
  );
}
