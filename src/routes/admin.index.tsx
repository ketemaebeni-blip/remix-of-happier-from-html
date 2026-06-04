import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
// @ts-ignore - plain JS data module
import { CATEGORIES, DISHES } from "@/components/sweet-bloom/data.js";
import { useUnavailable, useCakeOverrides, useAvailabilityLog } from "@/components/sweet-bloom/availability";
import { supabase } from "@/integrations/supabase/client";
import { Switch } from "@/components/ui/switch";
import { Checkbox } from "@/components/ui/checkbox";
import "@/components/sweet-bloom/styles.css";

export const Route = createFileRoute("/admin/")({
  head: () => ({ meta: [{ title: "Admin Dashboard — Selam Cake & Arts" }] }),
  component: AdminDashboard,
});

function AdminDashboard() {
  const nav = useNavigate();
  const [ready, setReady] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const { isAvailable, setAvailable, unavailableIds } = useUnavailable();
  const { applyOverride, saveOverride } = useCakeOverrides();
  const { entries: auditEntries } = useAvailabilityLog(50);
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [bulkBusy, setBulkBusy] = useState(false);
  const [showLog, setShowLog] = useState(false);
  const [editing, setEditing] = useState<any | null>(null);
  const [form, setForm] = useState<{ name: string; category: string; price: string; image_url: string }>({
    name: "", category: "", price: "", image_url: "",
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    (async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        nav({ to: "/admin/login" });
        return;
      }
      const { data: roles } = await supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", session.user.id);
      const admin = !!roles?.some((r: any) => r.role === "admin");
      setIsAdmin(admin);
      setReady(true);
    })();
    const { data: sub } = supabase.auth.onAuthStateChange((_e, session) => {
      if (!session) nav({ to: "/admin/login" });
    });
    return () => sub.subscription.unsubscribe();
  }, [nav]);

  if (!ready) return null;

  async function logout() {
    await supabase.auth.signOut();
    nav({ to: "/admin/login" });
  }

  if (!isAdmin) {
    return (
      <div className="admin-wrap">
        <div className="admin-card">
          <h1>Access denied</h1>
          <p className="sub">This account is read-only. Only the owner / manager can edit cakes.</p>
          <button className="primary" onClick={logout}>Sign out</button>
        </div>
      </div>
    );
  }

  const cats = CATEGORIES.filter((c: any) => c.id !== "all");
  const editableCats = cats.map((c: any) => c.id);

  const outOfStockCount = unavailableIds.length;
  const totalCount = (DISHES as any[]).length;

  function toggleSelected(id: number) {
    setSelected((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id); else n.add(id);
      return n;
    });
  }

  async function bulkSet(available: boolean) {
    if (!selected.size) return;
    setBulkBusy(true);
    try {
      await Promise.all(Array.from(selected).map((id) => setAvailable(id, available)));
      setSelected(new Set());
    } catch (e: any) {
      alert("Bulk update failed: " + (e?.message ?? "unknown"));
    } finally {
      setBulkBusy(false);
    }
  }

  function selectAllVisible() {
    setSelected(new Set((DISHES as any[]).map((d: any) => d.id)));
  }

  function openEdit(d: any) {
    const merged = applyOverride(d);
    setEditing(d);
    setForm({
      name: merged.nameEN,
      category: merged.cat,
      price: String(merged.price),
      image_url: merged.img,
    });
  }

  async function submitEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    try {
      await saveOverride(editing.id, {
        name: form.name.trim(),
        category: form.category,
        price: Number(form.price),
        image_url: form.image_url.trim(),
      });
      setEditing(null);
    } catch (err: any) {
      alert("Save failed: " + (err?.message ?? "unknown error"));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="admin-wrap">
      <div className="admin-head">
        <div>
          <h1>Admin Dashboard</h1>
          <div className="admin-stats">
            <span className="stat-pill stat-out">
              <strong>{outOfStockCount}</strong> out of stock
            </span>
            <span className="stat-pill stat-in">
              <strong>{totalCount - outOfStockCount}</strong> available
            </span>
            <span className="stat-pill">
              <strong>{totalCount}</strong> total
            </span>
          </div>
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          <button onClick={() => setShowLog((v) => !v)}>
            {showLog ? "Hide audit log" : "Audit log"}
          </button>
          <Link to="/"><button>View Shop</button></Link>
          <button onClick={logout}>Sign Out</button>
        </div>
      </div>

      <div className="bulk-bar">
        <span className="bulk-count">
          {selected.size > 0 ? `${selected.size} selected` : "Select cakes for bulk actions"}
        </span>
        <div className="bulk-actions">
          <button onClick={selectAllVisible} disabled={bulkBusy}>Select all</button>
          <button onClick={() => setSelected(new Set())} disabled={bulkBusy || !selected.size}>Clear</button>
          <button
            className="primary"
            disabled={bulkBusy || !selected.size}
            onClick={() => bulkSet(true)}
          >
            Mark available
          </button>
          <button
            className="danger"
            disabled={bulkBusy || !selected.size}
            onClick={() => bulkSet(false)}
          >
            Mark out of stock
          </button>
        </div>
      </div>

      {showLog && (
        <div className="admin-cat">
          <h2>Availability audit log</h2>
          <div className="audit-log">
            {auditEntries.length === 0 ? (
              <div className="audit-empty">No changes recorded yet.</div>
            ) : (
              auditEntries.map((e) => {
                const cake = (DISHES as any[]).find((d: any) => d.id === e.cake_id);
                const name = cake ? applyOverride(cake).nameEN : `Cake #${e.cake_id}`;
                return (
                  <div key={e.id} className="audit-row">
                    <span className={"audit-dot " + (e.available ? "on" : "off")} />
                    <div className="audit-main">
                      <div className="audit-title">
                        <strong>{name}</strong> marked{" "}
                        {e.available ? "available" : "out of stock"}
                      </div>
                      <div className="audit-meta">
                        by {e.changed_by_email ?? "system"} ·{" "}
                        {new Date(e.changed_at).toLocaleString()}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {cats.map((cat: any) => {
        const items = (DISHES as any[])
          .map((d: any) => ({ raw: d, merged: applyOverride(d) }))
          .filter((x) => x.merged.cat === cat.id);
        if (!items.length) return null;
        return (
          <div className="admin-cat" key={cat.id}>
            <h2>{cat.id}</h2>
            <div className="admin-grid">
              {items.map(({ raw, merged }: any) => {
                const d = merged;
                const on = isAvailable(d.id);
                const checked = selected.has(d.id);
                return (
                  <div key={d.id} className={"admin-item" + (on ? "" : " off")}>
                    <div className="admin-select">
                      <Checkbox
                        checked={checked}
                        onCheckedChange={() => toggleSelected(d.id)}
                        aria-label={`Select ${d.nameEN}`}
                      />
                    </div>
                    <div className="a-img">
                      <img src={d.img} alt={d.nameEN} loading="lazy" />
                    </div>
                    <div className="a-body">
                      <h3>{d.nameEN}</h3>
                      <div className="a-price">ETB {d.price}</div>
                      <div className="admin-switch-row">
                        <Switch
                          checked={on}
                          onCheckedChange={(v) => setAvailable(d.id, v)}
                          aria-label={`Toggle availability for ${d.nameEN}`}
                        />
                        <span className={"switch-label " + (on ? "on" : "off")}>
                          {on ? "Available" : "Out of stock"}
                        </span>
                      </div>
                      <button
                        className="primary"
                        style={{ marginTop: 8, width: "100%" }}
                        onClick={() => openEdit(raw)}
                      >
                        Edit
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        );
      })}

      {editing && (
        <div
          onClick={() => !saving && setEditing(null)}
          style={{
            position: "fixed", inset: 0, background: "rgba(0,0,0,.55)",
            display: "flex", alignItems: "center", justifyContent: "center", padding: 16, zIndex: 1000,
          }}
        >
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={submitEdit}
            className="admin-card"
            style={{ maxWidth: 460, width: "100%" }}
          >
            <h2 style={{ marginTop: 0 }}>Edit cake</h2>

            <label style={{ display: "block", marginBottom: 10 }}>
              <div className="sub">Name</div>
              <input
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                style={{ width: "100%", padding: 10, borderRadius: 8, border: "1px solid #ccc" }}
              />
            </label>

            <label style={{ display: "block", marginBottom: 10 }}>
              <div className="sub">Category</div>
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                style={{ width: "100%", padding: 10, borderRadius: 8, border: "1px solid #ccc" }}
              >
                {editableCats.map((c: string) => <option key={c} value={c}>{c}</option>)}
              </select>
            </label>

            <label style={{ display: "block", marginBottom: 10 }}>
              <div className="sub">Price (ETB)</div>
              <input
                required type="number" min="0" step="1"
                value={form.price}
                onChange={(e) => setForm({ ...form, price: e.target.value })}
                style={{ width: "100%", padding: 10, borderRadius: 8, border: "1px solid #ccc" }}
              />
            </label>

            <label style={{ display: "block", marginBottom: 10 }}>
              <div className="sub">Image URL</div>
              <input
                required type="url"
                value={form.image_url}
                onChange={(e) => setForm({ ...form, image_url: e.target.value })}
                style={{ width: "100%", padding: 10, borderRadius: 8, border: "1px solid #ccc" }}
              />
              {form.image_url && (
                <img src={form.image_url} alt="preview" style={{ marginTop: 8, width: "100%", maxHeight: 160, objectFit: "cover", borderRadius: 8 }} />
              )}
            </label>

            <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
              <button type="button" onClick={() => setEditing(null)} disabled={saving} style={{ flex: 1 }}>
                Cancel
              </button>
              <button type="submit" className="primary" disabled={saving} style={{ flex: 1 }}>
                {saving ? "Saving…" : "Save"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}