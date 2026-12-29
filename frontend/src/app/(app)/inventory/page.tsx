"use client";

import Link from "next/link";
import { FormEvent, useEffect, useState } from "react";
import { PageState } from "@/components/ui";
import { api, apiBlob, RequestError } from "@/lib/api";
import { money, unitLabel } from "@/lib/format";
import { useI18n } from "@/lib/i18n";
import { useSession } from "@/lib/session";
import type { Page, Product } from "@/lib/types";

export default function InventoryPage() {
  const { t, locale } = useI18n();
  const { user } = useSession();
  const canWrite = user?.role !== "VIEWER";
  const [q, setQ] = useState("");
  const [lowStock, setLowStock] = useState(false);
  const [page, setPage] = useState(0);
  const [data, setData] = useState<Page<Product> | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);
  const [form, setForm] = useState({
    sku: "",
    name: "",
    unit: "Unidade",
    price: "0,00",
    threshold: "5",
    initialStock: "0",
  });

  async function load(nextPage = page) {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({ page: String(nextPage), size: "10", lowStock: String(lowStock) });
      if (q) params.set("q", q);
      setData(await api<Page<Product>>(`/api/products?${params}`));
    } catch (err) {
      setError(err instanceof RequestError ? err.message : t("error"));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load(0);
    setPage(0);
  }, [lowStock]);

  async function create(event: FormEvent) {
    event.preventDefault();
    setFormError(null);
    const priceCents = Math.round(Number(form.price.replace(",", ".")) * 100);
    try {
      await api("/api/products", {
        method: "POST",
        body: JSON.stringify({
          sku: form.sku,
          name: form.name,
          unit: form.unit,
          priceCents,
          lowStockThreshold: Number(form.threshold),
          initialStock: Number(form.initialStock),
        }),
      });
      setOpen(false);
      await load(0);
    } catch (err) {
      setFormError(err instanceof RequestError ? err.message : t("saveFailed"));
    }
  }

  async function exportCsv() {
    setExporting(true);
    setError(null);
    try {
      const file = await api<{ key: string }>("/api/products/export", { method: "POST" });
      const blob = await apiBlob(`/api/files?key=${encodeURIComponent(file.key)}`);
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = "estoque.csv";
      link.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(err instanceof RequestError ? err.message : t("exportFailed"));
    } finally {
      setExporting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-sm uppercase tracking-[0.16em] text-[var(--copper)]">{t("catalog")}</p>
          <h1 className="display text-4xl">{t("inventory")}</h1>
        </div>
        <div className="flex flex-wrap gap-2">
          {canWrite && (
            <button className="btn btn-ghost" onClick={() => void exportCsv()} disabled={exporting}>
              {exporting ? t("exporting") : t("exportCsv")}
            </button>
          )}
          {canWrite && (
            <button className="btn btn-primary" onClick={() => setOpen(true)}>
              {t("newProduct")}
            </button>
          )}
        </div>
      </div>
      <div className="flex flex-wrap gap-3">
        <input
          className="min-w-64 flex-1 rounded-full border border-[var(--line)] bg-white px-4 py-2"
          placeholder={t("search")}
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && load(0)}
        />
        <button className="btn btn-ghost" onClick={() => load(0)}>{t("search")}</button>
        <button className={`btn ${lowStock ? "btn-primary" : "btn-ghost"}`} onClick={() => setLowStock((v) => !v)}>
          {t("lowStock")}
        </button>
      </div>
      <PageState loading={loading} error={error} empty={data?.content.length === 0} onRetry={() => load()}>
        {data && (
          <div className="card overflow-x-auto">
            <table className="table">
              <thead>
                <tr>
                  <th>SKU</th>
                  <th>{t("productName")}</th>
                  <th>{t("price")}</th>
                  <th>{t("stock")}</th>
                  <th className="hidden md:table-cell"></th>
                </tr>
              </thead>
              <tbody>
                {data.content.map((product) => (
                  <tr key={product.id}>
                    <td className="font-mono text-sm">{product.sku}</td>
                    <td>
                      <Link href={`/inventory/${product.id}`} className="font-medium">{product.name}</Link>
                      <div className="text-xs text-[var(--ink-soft)]">{unitLabel(product.unit, locale)}</div>
                    </td>
                    <td>{money(product.priceCents, locale)}</td>
                    <td>
                      <span className={`badge ${product.lowStock ? "badge-warn" : "badge-ok"}`}>
                        {product.stockQuantity}
                      </span>
                    </td>
                    <td className="hidden md:table-cell"><Link href={`/inventory/${product.id}`} className="text-sm text-[var(--copper)]">{t("open")}</Link></td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="flex items-center justify-between px-4 py-3 text-sm">
              <span>{data.totalElements} {data.totalElements === 1 ? t("item") : t("items")}</span>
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
            <h2 className="display text-2xl">{t("newProduct")}</h2>
            <div className="mt-4 grid gap-3 md:grid-cols-2">
              <label className="field">SKU<input value={form.sku} onChange={(e) => setForm({ ...form, sku: e.target.value })} required /></label>
              <label className="field">{t("unit")}<input value={form.unit} onChange={(e) => setForm({ ...form, unit: e.target.value })} required /></label>
              <label className="field md:col-span-2">{t("name")}<input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required /></label>
              <label className="field">{t("price")}<input value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} required /></label>
              <label className="field">{t("lowStockLimit")}<input value={form.threshold} onChange={(e) => setForm({ ...form, threshold: e.target.value })} required /></label>
              <label className="field">{t("initialStock")}<input value={form.initialStock} onChange={(e) => setForm({ ...form, initialStock: e.target.value })} /></label>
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
