import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { ADMIN_EMAIL } from "@/components/sweet-bloom/availability";

export const Route = createFileRoute("/admin/login")({
  head: () => ({ meta: [{ title: "Admin Sign In — Selam Cake & Arts" }] }),
  component: AdminLogin,
});

function AdminLogin() {
  const nav = useNavigate();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState(ADMIN_EMAIL);
  const [pw, setPw] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) nav({ to: "/admin" });
    });
  }, [nav]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setErr("");
    setBusy(true);
    try {
      if (mode === "signup") {
        if (email.trim().toLowerCase() !== ADMIN_EMAIL) {
          setErr(`Only the manager email (${ADMIN_EMAIL}) can be registered.`);
          return;
        }
        const { error } = await supabase.auth.signUp({
          email: email.trim(),
          password: pw,
          options: { emailRedirectTo: `${window.location.origin}/admin` },
        });
        if (error) {
          setErr(error.message);
          return;
        }
      }
      const { error: signInErr } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password: pw,
      });
      if (signInErr) {
        setErr(signInErr.message);
        return;
      }
      nav({ to: "/admin" });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="admin-wrap">
      <form className="admin-card" onSubmit={submit}>
        <h1>Manager Sign In</h1>
        <p className="sub">Selam Cake &amp; Arts · Admin Dashboard</p>
        <label>Email</label>
        <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        <label>Password</label>
        <input type="password" value={pw} onChange={(e) => setPw(e.target.value)} required minLength={6} />
        {err && <div className="admin-err">{err}</div>}
        <button type="submit" className="primary" disabled={busy}>
          {busy ? "Please wait…" : mode === "signin" ? "Sign In" : "Create Account & Sign In"}
        </button>
        <p className="sub" style={{ marginTop: 14, fontSize: 12 }}>
          {mode === "signin" ? (
            <>First time?{" "}
              <button type="button" onClick={() => setMode("signup")} style={{ background: "none", border: 0, color: "#c98a5d", cursor: "pointer", textDecoration: "underline" }}>
                Create the manager account
              </button>
            </>
          ) : (
            <>Already registered?{" "}
              <button type="button" onClick={() => setMode("signin")} style={{ background: "none", border: 0, color: "#c98a5d", cursor: "pointer", textDecoration: "underline" }}>
                Sign in
              </button>
            </>
          )}
        </p>
        <p className="sub" style={{ marginTop: 8, fontSize: 12 }}>
          <Link to="/">← Back to shop</Link>
        </p>
      </form>
    </div>
  );
}