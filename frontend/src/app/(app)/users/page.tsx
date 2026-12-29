"use client";

import { FormEvent, useEffect, useState } from "react";
import { PageState } from "@/components/ui";
import { api, RequestError } from "@/lib/api";
import { roleLabel } from "@/lib/format";
import { useI18n } from "@/lib/i18n";
import { useSession } from "@/lib/session";
import type { Role, UserRow } from "@/lib/types";

export default function UsersPage() {
  const { user } = useSession();
  const { t, locale } = useI18n();
  const [rows, setRows] = useState<UserRow[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({ name: "", email: "", password: "", role: "OPERATOR" as Role });
  const canManage = user?.role === "OWNER" || user?.role === "ADMIN";

  async function load() {
    setLoading(true);
    try {
      setRows(await api<UserRow[]>("/api/users"));
    } catch (err) {
      setError(err instanceof RequestError ? err.message : "Não foi possível carregar.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  async function invite(event: FormEvent) {
    event.preventDefault();
    setError(null);
    try {
      await api("/api/users", { method: "POST", body: JSON.stringify(form) });
      setForm({ name: "", email: "", password: "", role: "OPERATOR" });
      await load();
    } catch (err) {
      setError(err instanceof RequestError ? err.message : "Não foi possível convidar.");
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <p className="text-sm uppercase tracking-[0.16em] text-[var(--copper)]">{t("access")}</p>
        <h1 className="display text-4xl">{t("users")}</h1>
      </div>
      <PageState loading={loading} error={error} onRetry={load}>
        <div className="card overflow-hidden">
          <table className="table">
            <thead><tr><th>{t("name")}</th><th>{t("email")}</th><th>{t("role")}</th><th>{t("status")}</th></tr></thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.id}>
                  <td>{row.name}</td>
                  <td>{row.email}</td>
                  <td>{roleLabel(row.role, locale)}</td>
                  <td><span className={`badge ${row.active ? "badge-ok" : "badge-muted"}`}>{row.active ? t("active") : t("inactive")}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {canManage && (
          <form className="card grid gap-3 p-5 md:grid-cols-5" onSubmit={invite}>
            <label className="field">{t("name")}<input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required /></label>
            <label className="field">{t("email")}<input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required /></label>
            <label className="field">{t("password")}<input type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required /></label>
            <label className="field">{t("role")}
              <select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value as Role })}>
                <option value="ADMIN">{roleLabel("ADMIN", locale)}</option>
                <option value="OPERATOR">{roleLabel("OPERATOR", locale)}</option>
                <option value="VIEWER">{roleLabel("VIEWER", locale)}</option>
              </select>
            </label>
            <button className="btn btn-primary self-end">{t("invite")}</button>
          </form>
        )}
      </PageState>
    </div>
  );
}
