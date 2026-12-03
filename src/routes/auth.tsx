import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import { SocialButtons } from "@/components/social-buttons";
import { StoreLayout } from "@/components/store-layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { safeReturnPath, useAuth } from "@/hooks/use-auth";
import { supabase } from "@/integrations/supabase/client";

type Mode = "signin" | "signup" | "forgot";

export const Route = createFileRoute("/auth")({
  validateSearch: (s: Record<string, unknown>): { redirect?: string } => {
    const r = safeReturnPath(s["redirect"]);
    return r ? { redirect: r } : {};
  },
  head: () => ({
    meta: [
      { title: "Sign in or register | Glamoré" },
      { name: "description", content: "Sign in or create your Glamoré account to check out and track your orders." },
      { property: "og:title", content: "Sign in or register | Glamoré" },
      { property: "og:description", content: "Create an account to check out and track your orders." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AuthPage,
});

function AuthPage() {
  const search = Route.useSearch();
  const navigate = useNavigate();
  const { user, ready, signOut } = useAuth();
  const [mode, setMode] = useState<Mode>("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const returnPath = search.redirect ?? "/";

  const goOn = () => void navigate({ href: returnPath });

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setNotice(null);
    try {
      if (mode === "signin") {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) {
          toast.error(
            error.message.toLowerCase().includes("confirm")
              ? "Please confirm your email first. Check your inbox for the link."
              : "That email and password don't match. Please try again.",
          );
          return;
        }
        goOn();
      } else if (mode === "signup") {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: { emailRedirectTo: window.location.origin },
        });
        if (error) {
          toast.error(error.message);
          return;
        }
        if (data.session) goOn();
        else setNotice("Almost there! We've sent a confirmation link to your email. Open it, then sign in here.");
      } else {
        const { error } = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: `${window.location.origin}/reset-password`,
        });
        if (error) {
          toast.error(error.message);
          return;
        }
        setNotice("If an account exists for that email, a password reset link is on its way.");
      }
    } finally {
      setBusy(false);
    }
  };

  const title = mode === "signin" ? "Welcome back" : mode === "signup" ? "Create your account" : "Reset your password";

  return (
    <StoreLayout>
      <div className="mx-auto max-w-md px-4 py-14">
        <div className="rounded-3xl border border-border bg-card p-6 shadow-soft sm:p-8">
          {ready && user ? (
            <div className="text-center">
              <h1 className="text-3xl font-semibold">You're signed in</h1>
              <p className="mt-2 break-all text-muted-foreground">{user.email}</p>
              <div className="mt-6 grid gap-2">
                <Button asChild className="rounded-full">
                  <Link to="/shop">Continue shopping</Link>
                </Button>
                <Button asChild variant="outline" className="rounded-full">
                  <Link to="/orders">My orders</Link>
                </Button>
                <Button variant="ghost" onClick={() => void signOut()}>
                  Sign out
                </Button>
              </div>
            </div>
          ) : (
            <>
              <h1 className="text-center text-3xl font-semibold">{title}</h1>
              <p className="mt-1 text-center text-sm text-muted-foreground">
                {mode === "forgot"
                  ? "Enter your email and we'll send you a reset link."
                  : "Sign in to check out and see your orders."}
              </p>

              {mode !== "forgot" && (
                <div className="mt-6 grid grid-cols-2 rounded-full bg-muted p-1 text-sm" role="tablist">
                  {(["signin", "signup"] as const).map((m) => (
                    <button
                      key={m}
                      type="button"
                      role="tab"
                      aria-selected={mode === m}
                      onClick={() => {
                        setMode(m);
                        setNotice(null);
                      }}
                      className={`rounded-full py-2 transition-colors ${mode === m ? "bg-card font-medium shadow-xs" : "text-muted-foreground"}`}
                    >
                      {m === "signin" ? "Sign in" : "Register"}
                    </button>
                  ))}
                </div>
              )}

              {notice && (
                <p role="status" className="mt-5 rounded-xl bg-success px-4 py-3 text-sm text-success-foreground">
                  {notice}
                </p>
              )}

              <form onSubmit={(e) => void submit(e)} className="mt-5 grid gap-4">
                <div className="grid gap-1.5">
                  <Label htmlFor="email">Email</Label>
                  <Input
                    id="email"
                    type="email"
                    autoComplete="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>
                {mode !== "forgot" && (
                  <div className="grid gap-1.5">
                    <div className="flex items-center justify-between">
                      <Label htmlFor="password">Password</Label>
                      {mode === "signin" && (
                        <button
                          type="button"
                          className="text-xs text-primary hover:underline"
                          onClick={() => {
                            setMode("forgot");
                            setNotice(null);
                          }}
                        >
                          Forgot password?
                        </button>
                      )}
                    </div>
                    <Input
                      id="password"
                      type="password"
                      autoComplete={mode === "signin" ? "current-password" : "new-password"}
                      required
                      minLength={6}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                    />
                  </div>
                )}
                <Button type="submit" disabled={busy} className="h-10 rounded-full">
                  {mode === "signin" ? "Sign in" : mode === "signup" ? "Create account" : "Send reset link"}
                </Button>
                {mode === "forgot" && (
                  <Button type="button" variant="ghost" onClick={() => setMode("signin")}>
                    Back to sign in
                  </Button>
                )}
              </form>

              {mode !== "forgot" && (
                <>
                  <div className="my-5 flex items-center gap-3 text-xs text-muted-foreground">
                    <span className="h-px flex-1 bg-border" /> or <span className="h-px flex-1 bg-border" />
                  </div>
                  <SocialButtons returnPath={returnPath} onSignedIn={goOn} />
                </>
              )}
            </>
          )}
        </div>
      </div>
    </StoreLayout>
  );
}
