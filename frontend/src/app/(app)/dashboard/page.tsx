"use client";

import { Plus } from "lucide-react";
import Link from "next/link";
import { FormEvent, useMemo, useState } from "react";
import { OrderActions } from "@/components/OrderActions";
import { OrderGrid, OrderTip } from "@/components/OrderGrid";
import { RevenueSquares } from "@/components/RevenueSquares";
import { StockLevel } from "@/components/StockLevel";
import { FormError, PageState } from "@/components/ui";
import { api } from "@/lib/api";
import { money, shortDate, statusLabel } from "@/lib/format";
import { useI18n } from "@/lib/i18n";
import type { MessageKey } from "@/lib/messages";
import { gridDays, type GridOrder } from "@/lib/orderGrid";
import { useCanWrite } from "@/lib/session";
import type { Dashboard, Order, Page, Product } from "@/lib/types";
import { useAction, useApi } from "@/lib/useApi";

const QUEUE = 5;

export default function TodayPage() {
  const { t, locale } = useI18n();
  const recent = useApi<Page<Order>>("/api/orders?size=100", t("error"));
  const waiting = useApi<Page<Order>>("/api/orders?status=CONFIRMED&size=100", t("error"));
  const drafts = useApi<Page<Order>>("/api/orders?status=DRAFT&size=1", t("error"));
  const summary = useApi<Dashboard>("/api/dashboard", t("error"));
  const [picked, setPicked] = useState<string | null>(null);

  const days = useMemo(
    () => (recent.data ? gridDays(recent.data.content, recent.data.totalElements > recent.data.content.length) : []),
    [recent.data],
  );
  const inGrid = days.flatMap((day) => day.orders);
  const queue = waiting.data?.content.toReversed() ?? [];
  const selected =
    inGrid.find((order) => order.id === picked) ??
    inGrid.find((order) => order.status === "CONFIRMED") ??
    inGrid.find((order) => order.status === "DRAFT") ??
    inGrid.at(-1);

  /** Letting go of the pick moves the selection to the next order in line. */
  function refresh() {
    setPicked(null);
    recent.reload();
    waiting.reload();
    drafts.reload();
    summary.reload();
  }

  const error = recent.error ?? waiting.error ?? drafts.error ?? summary.error;
  const loading = !recent.data || !waiting.data || !drafts.data || !summary.data;

  return (
    <PageState loading={loading && !error} error={loading ? error : null} onRetry={refresh}>
      {waiting.data && drafts.data && summary.data && (
        <>
          <Headline toShip={waiting.data.totalElements} toConfirm={drafts.data.totalElements} runningOut={summary.data.lowStockCount} />

          {selected ? (
            <div className="mt-8 md:mt-5">
              <OrderGrid
                days={days}
                selected={selected}
                onSelect={(order) => setPicked(order.id)}
                aside={<>{t("gridNote")} {t("revenue30")}: <strong className="font-semibold text-ink">{money(summary.data.revenue30dCents, locale)}</strong></>}
              >
                <OrderTip order={selected} note={`${selected.number}, ${statusLabel(selected.status, locale).toLowerCase()}, ${shortDate(selected.createdAt, locale)}`}>
                  <TipAction order={selected} onDone={refresh} />
                </OrderTip>
              </OrderGrid>
            </div>
          ) : (
            <p className="mt-10 border-t border-line py-6 text-soft">{t("empty")}</p>
          )}

          <div className="mt-10 grid items-start gap-x-16 gap-y-12 lg:grid-cols-[1.1fr_1fr]">
            <section aria-labelledby="queue">
              <div className="mb-3 flex items-baseline justify-between gap-4">
                <h2 id="queue">{t("shipFirst")}</h2>
                {waiting.data.totalElements > QUEUE && (
                  <Link href="/orders?status=CONFIRMED" className="link text-soft">{t("viewAllCount")} {waiting.data.totalElements}</Link>
                )}
              </div>
              {queue.length === 0 && <p className="border-t border-line py-4 text-soft">{t("nothingWaiting")}</p>}
              <ul>
                {queue.slice(0, QUEUE).map((order) => (
                  <li key={order.id} className="grid min-h-12 grid-cols-[1fr_auto_auto] items-center gap-x-4 border-t border-line py-1.5 sm:grid-cols-[1fr_4.5rem_7rem_auto]">
                    <span className="min-w-0">
                      <Link href={`/orders/${order.id}`} className="block truncate font-medium hover:underline">{order.customerName}</Link>
                      <span className="text-sm text-soft sm:hidden">{t("since")} {shortDate(order.createdAt, locale)}</span>
                    </span>
                    <span className="text-soft max-sm:hidden">{shortDate(order.createdAt, locale)}</span>
                    <span className="text-right font-medium">{money(order.totalCents, locale)}</span>
                    <OrderActions order={order} onDone={refresh} small quiet />
                  </li>
                ))}
              </ul>
            </section>

            <section aria-labelledby="restock">
              <h2 id="restock" className="mb-3">{t("belowMinimum")}</h2>
              {summary.data.lowStock.length === 0 && <p className="border-t border-line py-4 text-soft">{t("noAlerts")}</p>}
              <ul>
                {summary.data.lowStock.map((product) => <Restock key={product.id} product={product} onDone={summary.reload} />)}
              </ul>
            </section>
          </div>

          <section aria-labelledby="sales" className="mt-16">
            <h2 id="sales" className="mb-3">{t("salesFigures")}</h2>
            <div className="grid gap-x-16 gap-y-10 border-t border-line pt-6 lg:grid-cols-[1fr_1.6fr]">
              <dl className="grid content-start gap-3">
                <Figure label={t("revenue7")} value={money(summary.data.revenue7dCents, locale)} />
                <Figure label={t("orders30")} value={String(summary.data.orders30d)} />
                <Figure label={t("averageTicket")} value={money(summary.data.orders30d ? summary.data.revenue30dCents / summary.data.orders30d : 0, locale)} />
              </dl>
              <RevenueSquares trend={summary.data.trend} />
            </div>
          </section>
        </>
      )}
    </PageState>
  );
}

/** The page title is the state of the day. Each part leads to where it gets resolved. */
function Headline({ toShip, toConfirm, runningOut }: { toShip: number; toConfirm: number; runningOut: number }) {
  const { t } = useI18n();
  const say = (n: number, one: MessageKey, many: MessageKey) => (n === 1 ? t(one) : t(many).replace("{n}", String(n)));
  const rest = [
    toConfirm > 0 && { href: "/orders?status=DRAFT", text: say(toConfirm, "draftOne", "draftMany") },
    runningOut > 0 && { href: "/inventory?low=1", text: say(runningOut, "lowOne", "lowMany") },
  ].filter((item) => item !== false);

  return (
    <h1>
      <span className="block">{toShip === 0 ? t("shipNone") : say(toShip, "shipOne", "shipMany")}</span>
      <span className="block text-faint">
        {rest.length === 0 && t("allClear")}
        {rest.map((item, index) => (
          <span key={item.href}>
            <Link href={item.href} className="transition-colors hover:text-ink">{item.text}</Link>
            {index < rest.length - 1 ? ", " : "."}
          </span>
        ))}
      </span>
    </h1>
  );
}

function TipAction({ order, onDone }: { order: GridOrder; onDone: () => void }) {
  const { t } = useI18n();
  const canWrite = useCanWrite();
  if (canWrite && (order.status === "DRAFT" || order.status === "CONFIRMED")) {
    return <OrderActions order={order} onDone={onDone} small />;
  }
  return <Link href={`/orders/${order.id}`} className="btn btn-line btn-small">{t("openOrder")}</Link>;
}

function Restock({ product, onDone }: { product: Product; onDone: () => void }) {
  const { t } = useI18n();
  const canWrite = useCanWrite();
  const { run, pending, error } = useAction(t("saveFailed"));
  const [open, setOpen] = useState(false);

  async function receive(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const quantity = Number(new FormData(event.currentTarget).get("quantity"));
    const saved = await run(() =>
      api(`/api/products/${product.id}/movements`, { method: "POST", body: JSON.stringify({ type: "IN", quantity }) }),
    );
    if (saved) {
      setOpen(false);
      onDone();
    }
  }

  return (
    <li className="border-t border-line py-1.5">
      <div className="grid min-h-9 grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-x-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)_auto]">
        <Link href={`/inventory/${product.id}`} className="hover:underline">{product.name}</Link>
        <StockLevel product={product} />
        {canWrite && (
          <button
            type="button"
            aria-expanded={open}
            aria-label={`${t("receive")}: ${product.name}`}
            title={t("receive")}
            onClick={() => setOpen(!open)}
            className="grid size-9 place-items-center rounded-md text-soft hover:bg-line hover:text-ink pointer-coarse:size-10"
          >
            <Plus size={18} aria-hidden className={`transition-transform ${open ? "rotate-45" : ""}`} />
          </button>
        )}
      </div>
      {open && (
        <form onSubmit={receive} className="flex flex-wrap items-center gap-2 pt-2 pb-1">
          <input autoFocus name="quantity" type="number" inputMode="numeric" min={1} required aria-label={`${t("receiveQty")} ${product.name}`} placeholder={t("quantity")} className="input !min-h-10 !w-36" />
          <button className="btn btn-primary" disabled={pending}>{t("receive")}</button>
          <FormError>{error}</FormError>
        </form>
      )}
    </li>
  );
}

function Figure({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between gap-6">
      <dt className="text-soft">{label}</dt>
      <dd className="text-xl font-medium tracking-[-0.03em]">{value}</dd>
    </div>
  );
}
