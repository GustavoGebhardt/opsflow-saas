"use client";

import { FormEvent, useEffect, useState } from "react";
import { PageState } from "@/components/ui";
import { api, RequestError } from "@/lib/api";
import { useI18n } from "@/lib/i18n";
import { useSession } from "@/lib/session";
import type { Customer, Page } from "@/lib/types";

export default function CustomersPage() {
  const { t } = useI18n();
  const { user } = useSession();
  const canWrite = user?.role !== "VIEWER";
  const [q, setQ] = useState("");
  const [page, setPage] = useState(0);
  const [data, setData] = useState<Page<Customer> | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [form, setForm] = useState({ name: "", email: "", phone: "", city: "", state: "" });

  async function load(nextPage = page) {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({ page: String(nextPage), size: "10" });
      if (q) params.set("q", q);
      setData(await api<Page<Customer>>(`/api/customers?${params}`));
    } catch (err) {
      setError(err instanceof RequestError ? err.message : t("error"));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load(0);
  }, []);

  async function create(event: FormEvent) {
    event.preventDefault();
    setFormError(null);
    try {
      await api("/api/customers", { method: "POST", body: JSON.stringify(form) });
      setOpen(false);
      await load(0);
    } catch (err) {
      setFormError(err instanceof RequestError ? err.message : "Não foi possível salvar o cliente.");
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-sm uppercase tracking-[0.16em] text-[var(--copper)]">{t("wallet")}</p>
          <h1 className="display text-4xl">{t("customers")}</h1>
        </div>
        {canWrite && <button className="btn btn-primary" onClick={() => setOpen(true)}>{t("newCustomer")}</button>}
      </div>
      <div className="flex gap-3">
        <input className="flex-1 rounded-full border border-[var(--line)] bg-white px-4 py-2" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("search")} />
        <button className="btn btn-ghost" onClick={() => load(0)}>{t("search")}</button>
      </div>
      <PageState loading={loading} error={error} empty={data?.content.length === 0} onRetry={() => load()}>
        {data && (
          <div className="card overflow-x-auto">
            <table className="table">
              <thead><tr><th>{t("customer")}</th><th>{t("contact")}</th><th>{t("city")}</th><th>{t("status")}</th></tr></thead>
              <tbody>
                {data.content.map((customer) => (
                  <tr key={customer.id}>
                    <td>
                      <div className="font-medium">{customer.name}</div>
                      <div className="text-xs text-[var(--ink-soft)]">{customer.document}</div>
                    </td>
                    <td>
                      <div>{customer.email}</div>
                      <div className="text-xs text-[var(--ink-soft)]">{customer.phone}</div>
                    </td>
                    <td>{customer.city}{customer.state ? `/${customer.state}` : ""}</td>
                    <td><span className={`badge ${customer.active ? "badge-ok" : "badge-muted"}`}>{customer.active ? t("active") : t("inactive")}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="flex items-center justify-between px-4 py-3 text-sm">
              <span>{data.totalElements} {data.totalElements === 1 ? t("customerCountOne") : t("customersCount")}</span>
              <div className="flex gap-2">
                <button className="btn btn-ghost" disabled={page === 0} onClick={() => { const next = page - 1; setPage(next); void load(next); }}>{t("previous")}</button>
                <button className="btn btn-ghost" disabled={page + 1 >= data.totalPages} onClick={() => { const next = page + 1; setPage(next); void load(next); }}>{t("next")}</button>
              </div>
            </div>
          </div>
        )}
      </PageState>
      {open && (
        <div className="fixed inset-0 z-20 grid place-items-center bg-black/30 p-4">
          <form className="card w-full max-w-lg p-6" onSubmit={create}>
            <h2 className="display text-2xl">{t("newCustomer")}</h2>
            <div className="mt-4 grid gap-3 md:grid-cols-2">
              <label className="field md:col-span-2">Nome<input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required /></label>
              <label className="field">E-mail<input value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></label>
              <label className="field">Telefone<input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></label>
              <label className="field">Cidade<input value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} /></label>
              <label className="field">UF<input maxLength={2} value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} /></label>
            </div>
            {formError && <p className="mt-3 text-sm text-[var(--danger)]">{formError}</p>}
            <div className="mt-5 flex justify-end gap-2">
              <button type="button" className="btn btn-ghost" onClick={() => setOpen(false)}>{t("cancel")}</button>
              <button className="btn btn-primary">{t("save")}</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
