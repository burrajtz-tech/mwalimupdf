import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { requestTeacherPasswordReset } from "@/lib/password.functions";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { localPreview } from "@/lib/environment";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Sign in — MwalimuPDF" },
      { name: "description", content: "Sign in to keep your documents and purchase history." },
      { property: "og:title", content: "Sign in — MwalimuPDF" },
      { property: "og:description", content: "Sign in to keep your documents." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AuthPage,
});

const G = () => (
  <svg
    aria-hidden="true"
    width="18"
    height="18"
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 24 24"
  >
    <path
      fill="#4285F4"
      d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
    />
    <path
      fill="#34A853"
      d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
    />
    <path
      fill="#FBBC05"
      d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"
    />
    <path
      fill="#EA4335"
      d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
    />
  </svg>
);

function AuthPage() {
  const navigate = useNavigate();
  const [mode, setMode] = useState<"in" | "up" | "reset">("in");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const resetPassword = useServerFn(requestTeacherPasswordReset);
  const [resetSent, setResetSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    if (mode === "reset") {
      try {
        await resetPassword({ data: { email } });
        setResetSent(true);
      } catch (error) {
        toast.error(error instanceof Error ? error.message : "Could not request recovery.");
      } finally {
        setBusy(false);
      }
      return;
    }
    if (mode === "in") {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      setBusy(false);
      if (error) {
        toast.error(error.message);
        return;
      }
      navigate({ to: "/" });
    } else {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: { emailRedirectTo: window.location.origin, data: { full_name: name } },
      });
      setBusy(false);
      if (error) {
        toast.error(error.message);
        return;
      }
      if (data.session) {
        toast.success("Account created.");
        await navigate({ to: "/" });
      } else toast.success("Check your email to confirm your account.");
    }
  };
  const google = async () => {
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: window.location.origin },
    });
    if (error) toast.error("Google sign-in failed");
  };
  return (
    <main className="mx-auto account-page max-w-md px-5 py-12">
      <h1 className="page-title">
        {mode === "in" ? "Sign in" : mode === "reset" ? "Forgot password" : "Create account"}
      </h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Optional — you can generate and buy documents without an account.
      </p>
      {localPreview && (
        <p className="mt-5 border-l-4 border-primary bg-secondary p-4 text-sm text-muted-foreground">
          This preview uses local accounts. Use a test email and a unique test password. Google
          sign-in and email delivery are off.
        </p>
      )}
      {!localPreview && mode !== "reset" && (
        <Button type="button" variant="outline" onClick={google} className="mt-6 w-full">
          <G /> Continue with Google
        </Button>
      )}
      {resetSent && mode === "reset" && (
        <p
          className="mt-4 rounded-md border bg-secondary p-3 text-sm text-secondary-foreground"
          role="status"
        >
          {localPreview
            ? "For eligible accounts, the recovery link is saved in the local server’s test mailbox."
            : "If this is an eligible teacher account, a recovery link has been sent to your email. Administrator accounts are excluded."}
        </p>
      )}
      <form onSubmit={submit} className="mt-6 grid gap-5">
        {mode === "up" && (
          <div className="grid gap-1.5">
            <Label htmlFor="n">Full name</Label>
            <Input id="n" value={name} onChange={(e) => setName(e.target.value)} />
          </div>
        )}
        <div className="grid gap-1.5">
          <Label htmlFor="e">Email</Label>
          <Input
            id="e"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </div>
        {mode !== "reset" && (
          <div className="grid gap-1.5">
            <Label htmlFor="pw">Password</Label>
            <Input
              id="pw"
              type="password"
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>
        )}
        <Button type="submit" disabled={busy}>
          {mode === "in" ? "Sign in" : mode === "reset" ? "Send recovery link" : "Create account"}
        </Button>
      </form>
      <div className="mt-3 grid justify-items-start gap-1">
        {mode === "in" && (
          <Button
            type="button"
            variant="link"
            className="px-0"
            onClick={() => {
              setMode("reset");
              setResetSent(false);
            }}
          >
            Forgot password?
          </Button>
        )}
        <Button
          type="button"
          variant="link"
          className="px-0"
          onClick={() => setMode(mode === "in" ? "up" : "in")}
        >
          {mode === "in" ? "No account? Create one" : "Back to sign in"}
        </Button>
      </div>
    </main>
  );
}
