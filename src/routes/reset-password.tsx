import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";

import { StoreLayout } from "@/components/store-layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/hooks/use-auth";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/reset-password")({
  head: () => ({
    meta: [
      { title: "Choose a new password | Glamoré" },
      { name: "description", content: "Set a new password for your Glamoré account." },
      { property: "og:title", content: "Choose a new password | Glamoré" },
      { property: "og:description", content: "Set a new password for your Glamoré account." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: ResetPassword,
});

function ResetPassword() {
  const navigate = useNavigate();
  const { user, ready } = useAuth();
  const [isRecovery, setIsRecovery] = useState(false);
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);

  // The emailed link carries type=recovery in the address.
  useEffect(() => {
    if (window.location.hash.includes("type=recovery")) setIsRecovery(true);
  }, []);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (error) {
      toast.error("We couldn't update your password. The link may have expired, so please request a new one.");
      return;
    }
    toast.success("Your password has been updated.");
    void navigate({ to: "/" });
  };

  const canReset = ready && (isRecovery || Boolean(user));

  return (
    <StoreLayout>
      <div className="mx-auto max-w-md px-4 py-14">
        <div className="rounded-3xl border border-border bg-card p-6 shadow-soft sm:p-8">
          <h1 className="text-center text-3xl font-semibold">Choose a new password</h1>
          {!ready ? (
            <p className="mt-4 text-center text-muted-foreground">Checking your link…</p>
          ) : canReset && user ? (
            <form onSubmit={(e) => void submit(e)} className="mt-6 grid gap-4">
              <div className="grid gap-1.5">
                <Label htmlFor="new-password">New password</Label>
                <Input
                  id="new-password"
                  type="password"
                  autoComplete="new-password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>
              <Button type="submit" disabled={busy} className="h-10 rounded-full">
                Save new password
              </Button>
            </form>
          ) : (
            <div className="mt-4 text-center">
              <p className="text-muted-foreground">
                This reset link is no longer valid. Please request a new one from the sign-in page.
              </p>
              <Button asChild className="mt-5 rounded-full">
                <Link to="/auth">Go to sign in</Link>
              </Button>
            </div>
          )}
        </div>
      </div>
    </StoreLayout>
  );
}
