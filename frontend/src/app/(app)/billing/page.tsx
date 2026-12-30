"use client";

import { useState } from "react";
import { Meter } from "@/components/Squares";
import { Dialog, FormError, PageHeader, PageState, StatusBadge } from "@/components/ui";
import { api } from "@/lib/api";
import { count, dateTime, methodLabel, money, providerLabel } from "@/lib/format";
import { useI18n } from "@/lib/i18n";
import { useCanManage } from "@/lib/session";
import type { BillingOverview, Checkout, Plan } from "@/lib/types";
import { useAction, useApi } from "@/lib/useApi";

export default function BillingPage() {
  const { t, locale } = useI18n();
  const canBill = useCanManage();
  const [checkout, setCheckout] = useState<Checkout | null>(null);
  const { data, loading, error, reload } = useApi<BillingOverview>("/api/billing", t("error"));
  const { run, pending, error: actionError } = useAction(t("saveFailed"));

  const start = (planCode: string, method: "CARD" | "PIX") =>
    run(async () => {
      const session = await api<Checkout>("/api/billing/checkout", {
        method: "POST",
        body: JSON.stringify({ planCode, method }),
      });
      if (session.checkoutUrl && method === "CARD") {
        window.location.assign(session.checkoutUrl);
        return;
      }
      setCheckout(session);
      reload();
    });

  const confirm = (session: Checkout) =>
    run(async () => {
      await api(`/api/billing/checkout/${session.id}/confirm`, { method: "POST" });
      setCheckout(null);
      reload();
    });

  return (
    <>
      <PageHeader title={t("billing")} />
      <PageState loading={loading} error={error} onRetry={reload}>
        {data && (
          <div className="grid gap-14 *:min-w-0">
            {!checkout && <FormError>{actionError}</FormError>}

            <section className="grid gap-x-16 gap-y-8 border-t border-line pt-6 lg:grid-cols-[1fr_1.6fr]">
              <div>
                <h2 className="text-3xl font-medium tracking-[-0.04em]">{t("plan")} {data.plan.name}</h2>
                <p className="mt-3 max-w-sm text-soft">{t("activeProvider")}: {providerLabel(data.activeProvider, locale)}. {t("demoBillingNote")}</p>
              </div>
              <div>
                <h2 className="mb-5">{t("planUsage")}</h2>
                <div className="grid gap-x-12 gap-y-6 sm:grid-cols-2">
                  <Usage label={t("products")} used={data.usage.products} max={data.usage.maxProducts} />
                  <Usage label={t("customers")} used={data.usage.customers} max={data.usage.maxCustomers} />
                  <Usage label={t("ordersMonth")} used={data.usage.ordersThisMonth} max={data.usage.maxOrdersPerMonth} />
                  <Usage label={t("usersCount")} used={data.usage.users} max={data.usage.maxUsers} />
                </div>
              </div>
            </section>

            <section aria-labelledby="plans">
              <h2 id="plans" className="sr-only">{t("billing")}</h2>
              <div className="table-wrap">
                <table className="ledger">
                  <thead>
                    <tr>
                      <th>{t("plan")}</th>
                      <th className="num">{t("products")}</th>
                      <th className="num">{t("customers")}</th>
                      <th className="num">{t("ordersMonth")}</th>
                      <th className="num">{t("usersCount")}</th>
                      <th className="num">{t("price")}</th>
                      <th><span className="sr-only">{t("checkout")}</span></th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.plans.map((plan) => {
                      const current = plan.code === data.plan.code;
                      return (
                        <tr key={plan.code}>
                          <td className="min-w-56">
                            <span className="text-[1.0625rem] font-semibold">{plan.name}</span>
                            <span className="block text-soft">{planSummary(plan, t)}</span>
                          </td>
                          <td className="num">{count(plan.maxProducts, locale)}</td>
                          <td className="num">{count(plan.maxCustomers, locale)}</td>
                          <td className="num">{count(plan.maxOrdersPerMonth, locale)}</td>
                          <td className="num">{count(plan.maxUsers, locale)}</td>
                          <td className="num font-medium whitespace-nowrap">{plan.priceCents === 0 ? t("free") : money(plan.priceCents, locale)}</td>
                          <td className="w-0">
                            {current && <span className="whitespace-nowrap text-soft">{t("currentPlan")}</span>}
                            {!current && canBill && plan.priceCents > 0 && (
                              <div className="flex gap-2">
                                <button className="btn btn-line btn-small" disabled={pending} onClick={() => start(plan.code, "CARD")}>{t("payCard")}</button>
                                <button className="btn btn-line btn-small" disabled={pending} onClick={() => start(plan.code, "PIX")}>{t("payPix")}</button>
                              </div>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>

            <section aria-labelledby="history">
              <h2 id="history" className="mb-3">{t("billingHistory")}</h2>
              <div className="table-wrap">
                {data.history.length === 0 ? (
                  <p className="border-t border-line py-4 text-soft">{t("noBillingHistory")}</p>
                ) : (
                  <table className="ledger">
                    <thead><tr><th>{t("when")}</th><th>{t("plan")}</th><th>{t("paymentMethod")}</th><th>{t("status")}</th><th className="num">{t("total")}</th></tr></thead>
                    <tbody>
                      {data.history.map((item) => (
                        <tr key={item.id}>
                          <td className="whitespace-nowrap">{dateTime(item.createdAt, locale)}</td>
                          <td>{data.plans.find((plan) => plan.code === item.planCode)?.name ?? item.planCode}</td>
                          <td>{methodLabel(item.method, locale)}</td>
                          <td><StatusBadge status={item.status} /></td>
                          <td className="num whitespace-nowrap">{money(item.amountCents, locale)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </section>
          </div>
        )}
      </PageState>

      {checkout && (
        <Dialog title={`${t("checkout")} ${methodLabel(checkout.method, locale)}`} onClose={() => setCheckout(null)}>
          <div className="grid gap-4">
            {checkout.pixCopyPaste && <PixCode code={checkout.pixCopyPaste} />}
            <p className="text-soft">{t("sandboxConfirm")}</p>
            <FormError>{actionError}</FormError>
            <button className="btn btn-primary" disabled={pending} onClick={() => confirm(checkout)}>{t("simulatePayment")}</button>
          </div>
        </Dialog>
      )}
    </>
  );
}

function planSummary(plan: Plan, t: ReturnType<typeof useI18n>["t"]): string {
  switch (plan.code) {
    case "STARTER":
    case "GROWTH":
    case "SCALE":
      return t(`planSummary${plan.code}`);
    default:
      return plan.summary;
  }
}

function PixCode({ code }: { code: string }) {
  const { t } = useI18n();
  const [copied, setCopied] = useState(false);
  return (
    <div className="grid gap-2">
      <p className="rounded-lg bg-ground p-3 text-sm break-all">{code}</p>
      <button type="button" className="btn btn-line" onClick={() => void navigator.clipboard.writeText(code).then(() => setCopied(true))}>
        {copied ? t("copied") : t("pixCopy")}
      </button>
    </div>
  );
}

function Usage({ label, used, max }: { label: string; used: number; max: number }) {
  const { locale } = useI18n();
  return (
    <div>
      <div className="mb-2 flex justify-between">
        <span>{label}</span>
        <span className="text-soft"><strong className="font-semibold text-ink">{count(used, locale)}</strong> / {count(max, locale)}</span>
      </div>
      <Meter value={used} limit={max} alert={used >= max * 0.9} />
    </div>
  );
}
