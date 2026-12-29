"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Area, AreaChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { PageState, StatusBadge } from "@/components/ui";
import { api, RequestError } from "@/lib/api";
import { money, quantityWithUnit, shortDate } from "@/lib/format";
import { useI18n } from "@/lib/i18n";
import type { Dashboard } from "@/lib/types";

export default function DashboardPage() {
  const { t, locale } = useI18n();
  const [data, setData] = useState<Dashboard | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  async function load() {
    setLoading(true);
    setError(null);
    try {
      setData(await api<Dashboard>("/api/dashboard"));
    } catch (err) {
      setError(err instanceof RequestError ? err.message : t("error"));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  const kpis = data
    ? [
        [t("revenue30"), money(data.revenue30dCents, locale)],
        [t("revenue7"), money(data.revenue7dCents, locale)],
        [t("orders30"), String(data.orders30d)],
        [t("lowStock"), String(data.lowStockCount)],
        [t("customerCount"), String(data.customerCount)],
      ]
    : [];

  return (
    <div className="space-y-6">
      <div>
        <p className="text-sm uppercase tracking-[0.16em] text-[var(--copper)]">{t("operation")}</p>
        <h1 className="display text-4xl">{t("dashboard")}</h1>
      </div>
      <PageState loading={loading} error={error} onRetry={load}>
        {data && (
          <>
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
              {kpis.map(([label, value]) => (
                <div key={label} className="card p-5">
                  <div className="text-xs uppercase tracking-wide text-[var(--ink-soft)]">{label}</div>
                  <div className="display mt-2 text-3xl">{value}</div>
                </div>
              ))}
            </div>
            <div className="grid gap-4 xl:grid-cols-[1.4fr_0.8fr]">
              <div className="card p-5">
                <h2 className="display mb-4 text-2xl">{t("trendTitle")}</h2>
                <div className="h-72">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={data.trend}>
                      <XAxis dataKey="date" tickFormatter={(value) => shortDate(value, locale)} />
                      <YAxis tickFormatter={(value) => money(Number(value), locale)} width={90} />
                      <Tooltip formatter={(value) => money(Number(value), locale)} />
                      <Area type="monotone" dataKey="revenueCents" stroke="#c4622d" fill="#f3d2bf" isAnimationActive={false} />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>
              <div className="card p-5">
                <h2 className="display mb-4 text-2xl">{t("alertsTitle")}</h2>
                <div className="space-y-3">
                  {data.lowStock.length === 0 && <p className="text-[var(--ink-soft)]">{t("noAlerts")}</p>}
                  {data.lowStock.map((item) => (
                    <Link key={item.id} href={`/inventory/${item.id}`} className="flex items-center justify-between rounded-xl bg-[#f7f1e6] px-3 py-3">
                      <div>
                        <div className="font-medium">{item.name}</div>
                        <div className="text-xs text-[var(--ink-soft)]">{item.sku}</div>
                      </div>
                      <span className="badge badge-warn">{quantityWithUnit(item.stockQuantity, item.unit, locale)}</span>
                    </Link>
                  ))}
                </div>
              </div>
            </div>
            <div className="card overflow-hidden">
              <div className="flex items-center justify-between px-5 py-4">
                <h2 className="display text-2xl">{t("recentOrders")}</h2>
                <Link href="/orders" className="text-sm text-[var(--copper)]">{t("seeAll")}</Link>
              </div>
              <table className="table">
                <thead>
                  <tr>
                    <th>{t("order")}</th>
                    <th>{t("status")}</th>
                    <th>{t("total")}</th>
                    <th>{t("when")}</th>
                  </tr>
                </thead>
                <tbody>
                  {data.recentOrders.map((order) => (
                    <tr key={order.id}>
                      <td><Link href={`/orders/${order.id}`}>{order.number}</Link></td>
                      <td><StatusBadge status={order.status} /></td>
                      <td>{money(order.totalCents, locale)}</td>
                      <td>{shortDate(order.createdAt, locale)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </PageState>
    </div>
  );
}
