"use client";

import { useEffect, useRef, useState } from "react";
import { PageState, StatusBadge } from "@/components/ui";
import { api, RequestError } from "@/lib/api";
import { dateTime, methodLabel, money, providerLabel } from "@/lib/format";
import { useI18n } from "@/lib/i18n";
import { useSession } from "@/lib/session";
import type { BillingHistoryItem, BillingUsage, Plan } from "@/lib/types";

type Overview = {
  plan: Plan;
  status: string;
  activeProvider: string;
  plans: Plan[];
  usage: BillingUsage;
  history: BillingHistoryItem[];
};

type Checkout = {
  id: string;
  method: string;
  status: string;
  pixCopyPaste?: string;
  checkoutUrl?: string;
};

function planName(code: string): string {
  if (code === "STARTER") return "Starter";
  if (code === "GROWTH") return "Growth";
  if (code === "SCALE") return "Scale";
  return code;
}

function planSummary(code: string, t: (key: "planSummarySTARTER" | "planSummaryGROWTH" | "planSummarySCALE") => string, fallback: string): string {
  if (code === "STARTER" || code === "GROWTH" || code === "SCALE") {
    return t(`planSummary${code}`);
  }
  return fallback;
}

function UsageBar({ label, used, max }: { label: string; used: number; max: number }) {
  const pct = Math.min(100, Math.round((used / Math.max(max, 1)) * 100));
  return (
    <div>
      <div className="mb-1 flex items-center justify-between text-sm">
        <span>{label}</span>
        <span className="text-[var(--ink-soft)]">{used} / {max}</span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-[#efe8da]">
        <div className="h-full rounded-full bg-[var(--copper)]" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

export default function BillingPage() {
  const { user } = useSession();
  const { t, locale } = useI18n();
  const [data, setData] = useState<Overview | null>(null);
  const [checkout, setCheckout] = useState<Checkout | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const canBill = user?.role === "OWNER" || user?.role === "ADMIN";
  const checkoutRef = useRef<HTMLDivElement>(null);

  async function load() {
    setLoading(true);
    try {
      setData(await api<Overview>("/api/billing"));
    } catch (err) {
      setError(err instanceof RequestError ? err.message : t("error"));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  useEffect(() => {
    if (checkout) checkoutRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [checkout]);

  async function start(planCode: string, method: "CARD" | "PIX") {
    const session = await api<Checkout>("/api/billing/checkout", {
      method: "POST",
      body: JSON.stringify({ planCode, method }),
    });
    setCheckout(session);
    await load();
    if (session.checkoutUrl && method === "CARD") {
      window.location.href = session.checkoutUrl;
    }
  }

  async function confirm() {
    if (!checkout) return;
    await api(`/api/billing/checkout/${checkout.id}/confirm`, { method: "POST" });
    setCheckout(null);
    await load();
  }

  return (
    <div className="space-y-6">
      <div>
        <p className="text-sm uppercase tracking-[0.16em] text-[var(--copper)]">{t("subscription")}</p>
        <h1 className="display text-4xl">{t("billing")}</h1>
      </div>
      <PageState loading={loading} error={error} onRetry={load}>
        {data && (
          <>
            <div className="grid gap-4 xl:grid-cols-[1.1fr_0.9fr]">
              <div className="card p-5">
                <div className="text-sm text-[var(--ink-soft)]">{t("currentPlan")}</div>
                <div className="display text-3xl">{data.plan.name}</div>
                <p className="mt-2 text-sm text-[var(--ink-soft)]">
                  {t("activeProvider")}: {providerLabel(data.activeProvider, locale)}. {t("demoBillingNote")}
                </p>
              </div>
              <div className="card space-y-4 p-5">
                <h2 className="display text-2xl">{t("planUsage")}</h2>
                <UsageBar label={t("products")} used={data.usage.products} max={data.usage.maxProducts} />
                <UsageBar label={t("customers")} used={data.usage.customers} max={data.usage.maxCustomers} />
                <UsageBar label={t("ordersMonth")} used={data.usage.ordersThisMonth} max={data.usage.maxOrdersPerMonth} />
                <UsageBar label={t("usersCount")} used={data.usage.users} max={data.usage.maxUsers} />
              </div>
            </div>
            <div className="grid gap-4 lg:grid-cols-3">
              {data.plans.map((plan) => (
                <div key={plan.code} className={`card p-5 ${plan.code === data.plan.code ? "ring-2 ring-[var(--copper)]" : ""}`}>
                  <div className="flex items-center justify-between gap-2">
                    <div className="display text-2xl">{plan.name}</div>
                    {plan.code === data.plan.code && <span className="badge badge-ok">{t("current")}</span>}
                  </div>
                  <div className="mt-2 text-3xl">{plan.priceCents === 0 ? t("free") : money(plan.priceCents, locale)}</div>
                  <p className="mt-2 text-sm text-[var(--ink-soft)]">{planSummary(plan.code, t, plan.summary)}</p>
                  <ul className="mt-4 space-y-1 text-sm">
                    <li>{plan.maxProducts} {t("productsLimit")}</li>
                    <li>{plan.maxCustomers} {t("customers").toLowerCase()}</li>
                    <li>{plan.maxOrdersPerMonth} {t("ordersMonth").toLowerCase()}</li>
                    <li>{plan.maxUsers} {t("usersLimit")}</li>
                  </ul>
                  {canBill && plan.priceCents > 0 && plan.code !== data.plan.code && (
                    <div className="mt-4 flex gap-2">
                      <button className="btn btn-primary" onClick={() => start(plan.code, "CARD")}>{t("cardSandbox")}</button>
                      <button className="btn btn-ghost" onClick={() => start(plan.code, "PIX")}>Pix</button>
                    </div>
                  )}
                </div>
              ))}
            </div>
            {checkout && (
              <div className="card p-5" ref={checkoutRef}>
                <h2 className="display text-2xl">{t("checkout")} {methodLabel(checkout.method, locale)}</h2>
                {checkout.pixCopyPaste && (
                  <p className="mt-3 break-all rounded-xl bg-[#f7f1e6] p-3 font-mono text-sm">{checkout.pixCopyPaste}</p>
                )}
                <p className="mt-3 text-sm text-[var(--ink-soft)]">{t("sandboxConfirm")}</p>
                <button className="btn btn-primary mt-4" onClick={confirm}>{t("simulatePayment")}</button>
              </div>
            )}
            <div className="card overflow-hidden">
              <div className="px-5 py-4">
                <h2 className="display text-2xl">{t("billingHistory")}</h2>
              </div>
              {data.history.length === 0 ? (
                <p className="px-5 pb-5 text-sm text-[var(--ink-soft)]">{t("noBillingHistory")}</p>
              ) : (
                <table className="table">
                  <thead>
                    <tr>
                      <th>{t("when")}</th>
                      <th>{t("plan")}</th>
                      <th>{t("paymentMethod")}</th>
                      <th>{t("status")}</th>
                      <th>{t("total")}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.history.map((item) => (
                      <tr key={item.id}>
                        <td>{dateTime(item.createdAt, locale)}</td>
                        <td>{planName(item.planCode)}</td>
                        <td>{methodLabel(item.method, locale)}</td>
                        <td><StatusBadge status={item.status} /></td>
                        <td>{money(item.amountCents, locale)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </>
        )}
      </PageState>
    </div>
  );
}
