"use client";

import { Plus } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { AccessTable } from "@/components/AccessTable";
import { OrderGrid, OrderTip } from "@/components/OrderGrid";
import { StockLevel } from "@/components/StockLevel";
import { LanguageButton } from "@/components/ui";
import { statusLabel } from "@/lib/format";
import { useI18n } from "@/lib/i18n";
import { nextAction } from "@/lib/orders";
import { sampleDays } from "@/lib/sampleOrders";
import type { OrderStatus } from "@/lib/types";

export default function HomePage() {
  const { t } = useI18n();
  return (
    <div className="mx-auto max-w-[1440px] px-4 md:px-8 xl:px-14">
      <header className="flex h-16 items-center justify-between gap-3">
        <span className="text-[1.0625rem] font-semibold tracking-[-0.03em]">OpsFlow</span>
        <div className="flex items-center gap-1 sm:gap-3">
          <LanguageButton className="min-h-10 px-3 text-soft hover:text-ink" />
          <Link className="btn btn-line" href="/login">{t("login")}</Link>
        </div>
      </header>

      <main>
        <section className="pt-10 md:pt-16">
          <h1 className="!text-[clamp(2.5rem,1.2rem+5.2vw,5.5rem)] !leading-[1]">
            <span className="block">{t("heroTitle")}</span>
            <span className="block text-faint">{t("heroTitle2")}</span>
          </h1>
          <div className="mt-7 flex flex-wrap items-end justify-between gap-x-16 gap-y-7">
            <p className="max-w-[56ch] text-lg text-soft">{t("heroLead")}</p>
            <div className="flex flex-wrap gap-2">
              <Link className="btn btn-primary !min-h-12 !px-5" href="/login">{t("demoLogin")}</Link>
              <Link className="btn btn-line !min-h-12 !px-5" href="/signup">{t("signup")}</Link>
            </div>
          </div>
          <SampleGrid />
        </section>

        <section className="mt-24 grid items-center gap-x-20 gap-y-8 md:mt-36 lg:grid-cols-[1fr_1.3fr]">
          <Pitch title={t("featureStockTitle")} body={t("featureStock")} />
          <SampleStock />
        </section>

        <section className="mt-24 grid items-center gap-x-20 gap-y-8 md:mt-36 lg:grid-cols-[1.3fr_1fr]">
          <div className="max-lg:order-2"><AccessTable /></div>
          <Pitch title={t("featureTeamTitle")} body={t("featureTeam")} />
        </section>

        <section className="mt-24 border-t border-ink pt-8 pb-16 md:mt-36 md:pb-24">
          <h2 className="max-w-[18ch] !text-[clamp(2.125rem,1.2rem+3.6vw,4.25rem)] !leading-[1.02] !font-medium !tracking-[-0.04em]">{t("featureBillingTitle")}</h2>
          <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-4">
            <Link className="btn btn-primary !min-h-12 !px-5" href="/signup">{t("signup")}</Link>
            <p className="text-soft">{t("demoNote")}</p>
          </div>
        </section>
      </main>
    </div>
  );
}

function Pitch({ title, body }: { title: string; body: string }) {
  return (
    <div>
      <h2 className="!text-[clamp(1.75rem,1.2rem+1.8vw,2.75rem)] !leading-[1.08] !font-medium !tracking-[-0.04em] text-balance">{title}</h2>
      <p className="mt-4 max-w-[46ch] text-lg text-pretty text-soft">{body}</p>
    </div>
  );
}

/** The product's main gesture, before any sign-in: pick a square, move the order, get the next one. */
function SampleGrid() {
  const { t, locale } = useI18n();
  const [changed, setChanged] = useState<Record<string, OrderStatus>>({});
  const [picked, setPicked] = useState<string | null>(null);

  const days = sampleDays.map((day) => ({
    ...day,
    orders: day.orders.map((order) => ({ ...order, status: changed[order.id] ?? order.status })),
  }));
  const orders = days.flatMap((day) => day.orders);
  const next = orders.find((order) => order.status === "CONFIRMED") ?? orders.find((order) => order.status === "DRAFT");
  const selected = orders.find((order) => order.id === picked) ?? next ?? orders[orders.length - 1];
  const action = nextAction[selected.status];

  function move() {
    setChanged({ ...changed, [selected.id]: action === "confirm" ? "CONFIRMED" : "FULFILLED" });
    setPicked(null);
  }

  return (
    <div className="mt-12 md:mt-16">
      <OrderGrid days={days} selected={selected} onSelect={(order) => setPicked(order.id)} aside={t("heroSample")}>
        <OrderTip order={selected} note={`${selected.number}, ${statusLabel(selected.status, locale).toLowerCase()}`}>
          {action && <button type="button" className="btn btn-primary btn-small" onClick={move}>{t(action === "confirm" ? "confirm" : "fulfill")}</button>}
          {!action && !next && <button type="button" className="btn btn-line btn-small" onClick={() => { setChanged({}); setPicked(null); }}>{t("heroReset")}</button>}
        </OrderTip>
      </OrderGrid>
    </div>
  );
}

const sampleProducts = [
  { name: "Leite integral 1L", stockQuantity: 48, lowStockThreshold: 160 },
  { name: "Feijão carioca 1kg", stockQuantity: 54, lowStockThreshold: 90 },
  { name: "Açúcar cristal 1kg", stockQuantity: 86, lowStockThreshold: 120 },
];
const DELIVERY = 40;

function SampleStock() {
  const { t } = useI18n();
  const [products, setProducts] = useState(sampleProducts);
  return (
    <ul>
      {products.map((product) => (
        <li key={product.name} className="grid min-h-16 grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-x-4 border-t border-line last:border-b sm:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)_auto]">
          <span className="font-medium">{product.name}</span>
          <StockLevel product={{ ...product, lowStock: product.stockQuantity <= product.lowStockThreshold }} />
          <button
            type="button"
            className="btn btn-line btn-small"
            aria-label={`${t("receive")}: ${DELIVERY}, ${product.name}`}
            onClick={() => setProducts(products.map((item) => (item === product ? { ...item, stockQuantity: item.stockQuantity + DELIVERY } : item)))}
          >
            <Plus size={16} aria-hidden /> {DELIVERY}
          </button>
        </li>
      ))}
    </ul>
  );
}
