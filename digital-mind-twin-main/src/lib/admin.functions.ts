import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { supabaseAdmin } from "@/integrations/supabase/client.server";

async function assertAdmin(userId: string) {
  const { data, error } = await supabaseAdmin
    .from("user_roles")
    .select("role")
    .eq("user_id", userId)
    .eq("role", "admin");
  if (error) throw new Error(error.message);
  if (!data || data.length === 0) throw new Error("Forbidden");
}

export const checkIsAdmin = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data } = await supabaseAdmin
      .from("user_roles")
      .select("role")
      .eq("user_id", context.userId)
      .eq("role", "admin");
    return { isAdmin: !!data && data.length > 0 };
  });

export const getAdminOverview = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context.userId);

    const [tasksRes, notesRes, placesRes, profilesRes, rolesRes] = await Promise.all([
      supabaseAdmin.from("tasks").select("id,completed,due_date", { count: "exact" }),
      supabaseAdmin.from("notes").select("id", { count: "exact", head: true }),
      supabaseAdmin.from("pinned_items").select("id", { count: "exact", head: true }),
      supabaseAdmin.from("profiles").select("id,display_name,created_at"),
      supabaseAdmin.from("user_roles").select("user_id,role"),
    ]);

    const tasks = tasksRes.data ?? [];
    const pendingReminders = tasks.filter(
      (t) => !t.completed && t.due_date && new Date(t.due_date) > new Date(),
    ).length;
    const overdue = tasks.filter(
      (t) => !t.completed && t.due_date && new Date(t.due_date) <= new Date(),
    ).length;

    return {
      counts: {
        users: profilesRes.data?.length ?? 0,
        tasks: tasksRes.count ?? 0,
        notes: notesRes.count ?? 0,
        places: placesRes.count ?? 0,
        admins: (rolesRes.data ?? []).filter((r) => r.role === "admin").length,
      },
      reminders: {
        pending: pendingReminders,
        overdue,
        // Push delivery stats land here once FCM ships (Phase 1).
        sent24h: 0,
        failed24h: 0,
      },
      devices: {
        // Populated once device_tokens table is created in Phase 1.
        activeWeb: 0,
        activeAndroid: 0,
      },
    };
  });
