import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/reset-password")({
  head: () => ({
    meta: [
      { title: "Reset your password — MwalimuPDF" },
      { name: "description", content: "Securely reset your MwalimuPDF teacher account password." },
      { property: "og:title", content: "Reset your password — MwalimuPDF" },
      {
        property: "og:description",
        content: "Reset your teacher account password with your email recovery link.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: ResetPassword,
});
function ResetPassword() {
  const navigate = useNavigate();
  const [eligible, setEligible] = useState(false);
  const [checking, setChecking] = useState(true);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    let cancelled = false;
    const check = async () => {
      // Capture the recovery marker before the auth client clears the hash.
      const hash = new URLSearchParams(window.location.hash.slice(1));
      const recoveryStamp = Number(window.sessionStorage.getItem("md-password-recovery") || 0);
      const recovery =
        hash.get("type") === "recovery" ||
        (recoveryStamp > 0 && Date.now() - recoveryStamp < 10 * 60 * 1000);
      const { data, error } = await supabase.auth.getUser();
      if (!data.user || error) {
        if (!cancelled) setChecking(false);
        return;
      }
      const { data: role, error: roleError } = await supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", data.user.id)
        .eq("role", "admin")
        .maybeSingle();
      if (!cancelled) {
        setEligible(recovery && !role && !roleError);
        setChecking(false);
      }
    };
    void check();
    return () => {
      cancelled = true;
    };
  }, []);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!eligible || password !== confirm) {
      toast.error("Passwords must match.");
      return;
    }
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    window.sessionStorage.removeItem("md-password-recovery");
    toast.success("Password updated.");
    await navigate({ to: "/" });
  };
  return (
    <main className="mx-auto account-page max-w-md px-5 py-12">
      <h1 className="page-title">Reset password</h1>
      {checking ? (
        <p className="mt-4 text-muted-foreground" role="status">
          Checking recovery link…
        </p>
      ) : eligible ? (
        <form onSubmit={submit} className="mt-6 grid gap-4">
          <div className="grid gap-1.5">
            <Label htmlFor="new-password">New password</Label>
            <Input
              id="new-password"
              type="password"
              autoComplete="new-password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="confirm-password">Confirm password</Label>
            <Input
              id="confirm-password"
              type="password"
              autoComplete="new-password"
              required
              minLength={8}
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
            />
          </div>
          <Button type="submit" disabled={busy || password !== confirm}>
            {busy ? "Updating…" : "Save password"}
          </Button>
        </form>
      ) : (
        <div className="mt-6 space-y-4">
          <p className="text-muted-foreground">
            Open a valid teacher password-recovery link from your email. Administrator accounts
            cannot reset passwords here.
          </p>
          <Button asChild variant="outline">
            <Link to="/auth">Back to sign in</Link>
          </Button>
        </div>
      )}
    </main>
  );
}
