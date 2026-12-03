import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Lock } from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import { SocialButtons } from "@/components/social-buttons";
import { Wordmark } from "@/components/store-layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/hooks/use-auth";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/admin/login")({
  head: () => ({
    meta: [
      { title: "Owner login | Glamoré" },
      { name: "description", content: "Private sign-in for the Glamoré boutique owner." },
      { property: "og:title", content: "Owner login | Glamoré" },
      { property: "og:description", content: "Private sign-in for the boutique owner." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AdminLogin,
});

function AdminLogin() {
  const navigate = useNavigate();
  const { user, ready, signOut } = useAuth();
  const [creating, setCreating] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const role = useQuery({
    queryKey: ["admin", "role", user?.id],
    enabled: Boolean(user),
    queryFn: async () => {
      const { data, error } = await supabase.rpc("has_role", { _user_id: user?.id ?? "", _role: "admin" });
      if (error) throw new Error("Could not check access");
      return data;
    },
  });

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setNotice(null);
    try {
      if (creating) {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: { emailRedirectTo: `${window.location.origin}/admin/login` },
        });
        if (error) {
          toast.error(error.message);
          return;
        }
        if (!data.session) {
          setNotice("We've sent a confirmation link to that email. Open it, then sign in here.");
          setCreating(false);
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) {
          toast.error(
            error.message.toLowerCase().includes("confirm")
              ? "Please confirm your email first. Check your inbox for the link."
              : "That email and password don't match. Please try again.",
          );
        }
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="grid min-h-screen place-items-center bg-gradient-blush px-4 py-10">
      <div className="w-full max-w-md rounded-3xl border border-border bg-card p-6 shadow-soft sm:p-8">
        <div className="text-center">
          <Wordmark />
          <div className="mx-auto mt-4 grid size-11 place-items-center rounded-full bg-secondary text-primary">
            <Lock className="size-5" />
          </div>
          <h1 className="mt-3 text-3xl font-semibold">Owner login</h1>
          <p className="mt-1 text-sm text-muted-foreground">This area is private to the boutique owner.</p>
        </div>

        {!ready || (user && role.isPending) ? (
          <p className="mt-6 text-center text-muted-foreground">Checking your access…</p>
        ) : user && role.data === true ? (
          <div className="mt-6 grid gap-2 text-center">
            <p className="break-all text-sm text-muted-foreground">Signed in as {user.email}</p>
            <Button className="rounded-full" onClick={() => void navigate({ to: "/admin" })}>
              Open the dashboard
            </Button>
            <Button variant="ghost" onClick={() => void signOut()}>
              Sign out
            </Button>
          </div>
        ) : user ? (
          <div className="mt-6 grid gap-3 text-center">
            <p role="alert" className="rounded-xl bg-warning px-4 py-3 text-sm text-warning-foreground">
              {user.email} doesn't have owner access. Sign out and use the owner's email address.
            </p>
            <Button variant="outline" className="rounded-full" onClick={() => void signOut()}>
              Sign out
            </Button>
          </div>
        ) : (
          <>
            {notice && (
              <p role="status" className="mt-5 rounded-xl bg-success px-4 py-3 text-sm text-success-foreground">
                {notice}
              </p>
            )}
            <form onSubmit={(e) => void submit(e)} className="mt-6 grid gap-4">
              <div className="grid gap-1.5">
                <Label htmlFor="owner-email">Owner email</Label>
                <Input
                  id="owner-email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="owner-password">Password</Label>
                <Input
                  id="owner-password"
                  type="password"
                  autoComplete={creating ? "new-password" : "current-password"}
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>
              <Button type="submit" disabled={busy} className="h-10 rounded-full">
                {creating ? "Create owner account" : "Sign in to dashboard"}
              </Button>
            </form>
            <button
              type="button"
              className="mt-3 w-full text-center text-sm text-primary hover:underline"
              onClick={() => setCreating((c) => !c)}
            >
              {creating ? "Already set up? Sign in" : "First time here? Set a password for the owner email"}
            </button>
            <div className="my-5 flex items-center gap-3 text-xs text-muted-foreground">
              <span className="h-px flex-1 bg-border" /> or <span className="h-px flex-1 bg-border" />
            </div>
            <SocialButtons returnPath="/admin/login" onSignedIn={() => undefined} />
          </>
        )}

        <p className="mt-6 text-center text-sm">
          <Link to="/" className="text-muted-foreground hover:text-primary">
            ← Back to the shop
          </Link>
        </p>
      </div>
    </div>
  );
}
