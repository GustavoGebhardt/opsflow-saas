"use client";

import { useEffect, useState } from "react";
import { PageState } from "@/components/ui";
import { api, RequestError } from "@/lib/api";
import { money } from "@/lib/format";
import { useI18n } from "@/lib/i18n";
import { useSession } from "@/lib/session";
import type { Plan } from "@/lib/types";

type Overview = {
  plan: Plan;
  status: string;
  activeProvider: string;
  plans: Plan[];
};

type Checkout = {
  id: string;
  method: string;
  status: string;
  pixCopyPaste?: string;
  checkoutUrl?: string;
};

export default function BillingPage() {
  const { user } = useSession();
  const { t } = useI18n();
  const [data, setData] = useState<Overview | null>(null);
  const [checkout, setCheckout] = useState<Checkout | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const canBill = user?.role === "OWNER" || user?.role === "ADMIN";

  async function load() {
    setLoading(true);
    try {
      setData(await api<Overview>("/api/billing"));
    } catch (err) {
      setError(err instanceof RequestError ? err.message : "Não foi possível carregar.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  async function start(planCode: string, method: "CARD" | "PIX") {
    const session = await api<Checkout>("/api/billing/checkout", {
      method: "POST",
      body: JSON.stringify({ planCode, method }),
    });
    setCheckout(session);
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
            <div className="card p-5">
              <div className="text-sm text-[var(--ink-soft)]">{t("currentPlan")}</div>
              <div className="display text-3xl">{data.plan.name}</div>
              <p className="mt-2 text-sm text-[var(--ink-soft)]">
                Provedor ativo: {data.activeProvider}. No modo demo o pagamento é simulado e não cobra ninguém.
              </p>
            </div>
            <div className="grid gap-4 lg:grid-cols-3">
              {data.plans.map((plan) => (
                <div key={plan.code} className={`card p-5 ${plan.code === data.plan.code ? "ring-2 ring-[var(--copper)]" : ""}`}>
                  <div className="flex items-center justify-between gap-2">
                    <div className="display text-2xl">{plan.name}</div>
                    {plan.code === data.plan.code && <span className="badge badge-ok">{t("current")}</span>}
                  </div>
                  <div className="mt-2 text-3xl">{plan.priceCents === 0 ? "Grátis" : money(plan.priceCents)}</div>
                  <p className="mt-2 text-sm text-[var(--ink-soft)]">{plan.summary}</p>
                  <ul className="mt-4 space-y-1 text-sm">
                    <li>{plan.maxProducts} produtos</li>
                    <li>{plan.maxCustomers} clientes</li>
                    <li>{plan.maxOrdersPerMonth} pedidos/mês</li>
                    <li>{plan.maxUsers} usuários</li>
                  </ul>
                  {canBill && plan.priceCents > 0 && plan.code !== data.plan.code && (
                    <div className="mt-4 flex gap-2">
                      <button className="btn btn-primary" onClick={() => start(plan.code, "CARD")}>Cartão sandbox</button>
                      <button className="btn btn-ghost" onClick={() => start(plan.code, "PIX")}>Pix</button>
                    </div>
                  )}
                </div>
              ))}
            </div>
            {checkout && (
              <div className="card p-5">
                <h2 className="display text-2xl">Checkout {checkout.method}</h2>
                {checkout.pixCopyPaste && (
                  <p className="mt-3 break-all rounded-xl bg-[#f7f1e6] p-3 font-mono text-sm">{checkout.pixCopyPaste}</p>
                )}
                <p className="mt-3 text-sm text-[var(--ink-soft)]">
                  No sandbox, confirme o pagamento para ativar o plano. Nenhum valor real é cobrado.
                </p>
                <button className="btn btn-primary mt-4" onClick={confirm}>Simular pagamento</button>
              </div>
            )}
          </>
        )}
      </PageState>
    </div>
  );
}
