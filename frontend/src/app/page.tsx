"use client";

import Link from "next/link";
import { useI18n } from "@/lib/i18n";

export default function HomePage() {
  const { t, toggle, locale } = useI18n();
  return (
    <div className="min-h-screen">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-6 py-6">
        <div className="display text-2xl">OpsFlow</div>
        <div className="flex items-center gap-3">
          <button className="btn btn-ghost" onClick={toggle}>
            {locale === "pt-BR" ? "EN" : "PT"}
          </button>
          <Link className="btn btn-ghost" href="/login">
            {t("login")}
          </Link>
          <Link className="btn btn-primary" href="/signup">
            {t("signup")}
          </Link>
        </div>
      </header>
      <main className="mx-auto grid max-w-6xl gap-10 px-6 py-10 lg:grid-cols-[1.1fr_0.9fr] lg:items-center">
        <section>
          <p className="mb-4 text-sm uppercase tracking-[0.18em] text-[var(--copper)]">SaaS multi-tenant</p>
          <h1 className="display max-w-xl text-5xl leading-tight md:text-6xl">{t("tagline")}</h1>
          <p className="mt-5 max-w-lg text-lg text-[var(--ink-soft)]">
            Estoque, clientes e pedidos no mesmo fluxo, com papéis de acesso, alertas de ruptura e um painel
            calculado a partir dos dados da operação.
          </p>
          <p className="mt-3 text-sm text-[var(--ink-soft)]">{t("demoNote")}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link className="btn btn-primary" href="/login">
              {t("demoLogin")}
            </Link>
            <Link className="btn btn-ghost" href="/signup">
              {t("signup")}
            </Link>
          </div>
        </section>
        <section className="card p-6">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <div className="text-sm text-[var(--ink-soft)]">Casa Norte Distribuidora</div>
              <div className="display text-2xl">Painel da manhã</div>
            </div>
            <span className="badge badge-warn">Alertas de estoque</span>
          </div>
          <div className="grid grid-cols-2 gap-3">
            {[
              ["Receita", "Soma dos pedidos confirmados"],
              ["Pedidos", "Rascunho, confirmação e expedição"],
              ["Clientes", "Carteira da empresa"],
              ["Estoque", "Alertas quando o saldo baixa"],
            ].map(([label, value]) => (
              <div key={label} className="rounded-2xl bg-[#f7f1e6] p-4">
                <div className="text-xs uppercase tracking-wide text-[var(--ink-soft)]">{label}</div>
                <div className="mt-1 text-sm">{value}</div>
              </div>
            ))}
          </div>
          <p className="mt-4 text-xs text-[var(--ink-soft)]">
            O painel autenticado calcula os indicadores a partir dos dados gravados da empresa.
          </p>
        </section>
      </main>
    </div>
  );
}
