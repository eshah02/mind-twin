import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { supabase } from "@/integrations/supabase/client";
import { getAppSettings } from "@/lib/app-settings.functions";

/**
 * If the admin has flipped `require_email_verification` ON and the
 * current user hasn't confirmed their email, sign them out and return
 * `blocked: true` so the caller can render a "please verify" screen.
 */
export function useEmailVerificationGate() {
  const getSettings = useServerFn(getAppSettings);
  const [state, setState] = useState<{ blocked: boolean; email: string | null }>({
    blocked: false,
    email: null,
  });

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const [{ data: u }, settings] = await Promise.all([
        supabase.auth.getUser(),
        getSettings({}).catch(() => ({ requireEmailVerification: false })),
      ]);
      if (cancelled) return;
      if (!u.user) return;
      if (settings.requireEmailVerification && !u.user.email_confirmed_at) {
        await supabase.auth.signOut();
        setState({ blocked: true, email: u.user.email ?? null });
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [getSettings]);

  return state;
}
