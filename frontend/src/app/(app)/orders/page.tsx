"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { PageState, StatusBadge } from "@/components/ui";
import { api, RequestError } from "@/lib/api";
import { money, shortDate } from "@/lib/format";
import { useI18n } from "@/lib/i18n";
import { useSession } from "@/lib/session";
import type { Order, Page } from "@/lib/types";

export default function OrdersPage() {
  const { t, locale } = useI18n();
  const { user } = useSession();
  const [status, setStatus] = useState("");
  const [q, setQ] = useState("");
  const [page, setPage] = useState(0);
  const [data, setData] = useState<Page<Order> | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  async function load(nextPage = page) {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({ page: String(nextPage), size: "10" });
      if (q) params.set("q", q);
      if (status) params.set("status", status);
      setData(await api<Page<Order>>(`/api/orders?${params}`));
    } catch (err) {
      setError(err instanceof RequestError ? err.message : t("error"));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load(0);
    setPage(0);
  }, [status]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-sm uppercase tracking-[0.16em] text-[var(--copper)]">{t("shipping")}</p>
          <h1 className="display text-4xl">{t("orders")}</h1>
        </div>
        {user?.role !== "VIEWER" && <Link className="btn btn-primary" href="/orders/new">{t("newOrder")}</Link>}
      </div>
      <div className="flex flex-wrap gap-3">
        <input className="min-w-56 flex-1 rounded-full border border-[var(--line)] bg-white px-4 py-2" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("orderNumber")} />
        <select className="rounded-full border border-[var(--line)] bg-white px-4 py-2" value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">{t("all")}</option>
          <option value="DRAFT">{t("draft")}</option>
          <option value="CONFIRMED">{t("confirmed")}</option>
          <option value="FULFILLED">{t("fulfilled")}</option>
          <option value="CANCELLED">{t("cancelled")}</option>
        </select>
        <button className="btn btn-ghost" onClick={() => load(0)}>{t("search")}</button>
      </div>
      <PageState loading={loading} error={error} empty={data?.content.length === 0} onRetry={() => load()}>
        {data && (
          <div className="card overflow-x-auto">
            <table className="table">
              <thead><tr><th>{t("order")}</th><th>{t("customer")}</th><th>{t("status")}</th><th>{t("total")}</th><th>{t("when")}</th></tr></thead>
              <tbody>
                {data.content.map((order) => (
                  <tr key={order.id}>
                    <td><Link href={`/orders/${order.id}`}>{order.number}</Link></td>
                    <td>{order.customerName}</td>
                    <td><StatusBadge status={order.status} /></td>
                    <td>{money(order.totalCents, locale)}</td>
                    <td>{shortDate(order.createdAt, locale)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="flex items-center justify-between px-4 py-3 text-sm">
              <span>{data.totalElements} {data.totalElements === 1 ? t("orderCountOne") : t("ordersCount")}</span>
              <div className="flex gap-2">
                <button className="btn btn-ghost" disabled={page === 0} onClick={() => { const next = page - 1; setPage(next); void load(next); }}>{t("previous")}</button>
                <button className="btn btn-ghost" disabled={page + 1 >= data.totalPages} onClick={() => { const next = page + 1; setPage(next); void load(next); }}>{t("next")}</button>
              </div>
            </div>
          </div>
        )}
      </PageState>
    </div>
  );
}
