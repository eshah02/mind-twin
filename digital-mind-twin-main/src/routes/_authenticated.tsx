import { createFileRoute, redirect, Outlet, Link } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { useEmailVerificationGate } from "@/hooks/use-email-verification-gate";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated")({
  beforeLoad: async () => {
    const { data } = await supabase.auth.getUser();
    if (!data.user) throw redirect({ to: "/auth" });
  },
  component: AuthLayout,
});

function AuthLayout() {
  const gate = useEmailVerificationGate();

  if (gate.blocked) {
    return (
      <div className="mx-auto flex min-h-screen max-w-md flex-col items-center justify-center px-6 text-center">
        <h1 className="font-serif text-3xl">Verify your email</h1>
        <p className="mt-3 text-sm text-muted-foreground">
          The admin requires email verification before you can use Mind. We sent a confirmation link to{" "}
          <strong>{gate.email}</strong>.
        </p>
        <div className="mt-6 flex gap-2">
          <Button
            variant="outline"
            onClick={async () => {
              if (!gate.email) return;
              const { error } = await supabase.auth.resend({ type: "signup", email: gate.email });
              if (error) toast.error(error.message);
              else toast.success("Verification email sent");
            }}
          >
            Resend email
          </Button>
          <Link to="/auth"><Button>Back to sign in</Button></Link>
        </div>
      </div>
    );
  }

  return <Outlet />;
}
