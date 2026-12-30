"use client";

import { useRef } from "react";
import { money, shortDate, statusLabel } from "@/lib/format";
import { useI18n } from "@/lib/i18n";
import { squaresPerRow, type GridDay, type GridOrder } from "@/lib/orderGrid";
import { nextAction, orderStatuses } from "@/lib/orders";
import { orderSquare, StatusSquare } from "./Squares";

/**
 * Every order of the month as a square, one column a day. The selected order is described
 * right above its column. One tab stop: arrow keys move between days and within a day.
 */
export function OrderGrid({
  days,
  selected,
  onSelect,
  aside,
  children,
}: {
  days: GridDay[];
  selected: GridOrder | undefined;
  onSelect: (order: GridOrder) => void;
  aside?: React.ReactNode;
  children: React.ReactNode;
}) {
  const { t, locale } = useI18n();
  const grid = useRef<HTMLDivElement>(null);
  const column = days.findIndex((day) => day.orders.some((order) => order.id === selected?.id));
  const stop = selected && column >= 0 ? selected : days.findLast((day) => day.orders.length > 0)?.orders[0];

  // A phone is a third as wide, so it shows the last third of the days with squares three times larger.
  const phoneDays = Math.max(1, Math.round(days.length / 3));
  const tip = tipPlacement(days, Math.max(column, 0));
  // Room for the card over any order still waiting, so clearing them in a row never moves the page.
  const reserved = days.flatMap((day, index) =>
    index === column || day.orders.some((order) => nextAction[order.status]) ? [tipPlacement(days, index)] : [],
  );
  const room = {
    wide: Math.max(0, ...reserved.map((place) => place.wide.rise)),
    narrow: Math.max(0, ...reserved.map((place) => place.narrow.rise)),
  };

  function onKeyDown(event: React.KeyboardEvent) {
    const day = days.findIndex((item) => item.orders.some((order) => order.id === stop?.id));
    if (day < 0) return;
    const row = days[day].orders.findIndex((order) => order.id === stop?.id);
    let next: GridOrder | undefined;
    if (event.key === "ArrowUp") next = days[day].orders[row + 1];
    else if (event.key === "ArrowDown") next = days[day].orders[row - 1];
    else if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      const beside = event.key === "ArrowLeft"
        ? days.slice(0, day).findLast((item) => item.orders.length > 0)
        : days.slice(day + 1).find((item) => item.orders.length > 0);
      next = beside?.orders[Math.min(row, beside.orders.length - 1)];
    } else return;
    event.preventDefault();
    if (!next) return;
    onSelect(next);
    grid.current?.querySelector<HTMLElement>(`[data-order="${next.id}"]`)?.focus();
  }

  return (
    <div
      className="order-grid"
      style={{
        "--days": days.length,
        "--x-wide": tip.wide.edge, "--flip-wide": tip.wide.flip, "--rise-wide": tip.wide.rise, "--room-wide": room.wide,
        "--x-narrow": tip.narrow.edge, "--flip-narrow": tip.narrow.flip, "--rise-narrow": tip.narrow.rise, "--room-narrow": room.narrow,
        "--phone-at": (column - (days.length - phoneDays) + 0.5) / phoneDays,
      } as React.CSSProperties}
    >
      <div className="relative">
        <div className={`order-tip ${column >= days.length - phoneDays ? "order-tip-pointed" : ""}`}>{children}</div>
        <div ref={grid} role="group" aria-label={t("gridLabel")} onKeyDown={onKeyDown} className="order-grid-days">
          {days.map((day, index) => (
            <div key={day.date} className={`order-grid-day ${index < days.length - phoneDays ? "max-sm:hidden" : ""}`}>
              {day.orders.map((order) => (
                <button
                  key={order.id}
                  type="button"
                  data-order={order.id}
                  tabIndex={order.id === stop?.id ? 0 : -1}
                  aria-pressed={order.id === selected?.id}
                  aria-label={`${order.number}, ${order.customerName}, ${statusLabel(order.status, locale)}, ${money(order.totalCents, locale)}, ${shortDate(order.createdAt, locale)}`}
                  onClick={() => onSelect(order)}
                  className={`cell square ${orderSquare[order.status]}`}
                />
              ))}
            </div>
          ))}
        </div>
      </div>
      <div className="mt-2 grid auto-cols-fr grid-flow-col text-xs text-soft" aria-hidden>
        {days.map((day, index) => {
          const fromEnd = days.length - 1 - index;
          return (
            <span key={day.date} className={`flex whitespace-nowrap ${fromEnd === 0 ? "justify-end" : "justify-center"} ${fromEnd >= phoneDays ? "max-sm:hidden" : ""}`}>
              {fromEnd % 5 === 0 && <span className={`flex w-0 ${fromEnd === 0 ? "justify-end" : "justify-center"}`}>{shortDate(day.date, locale)}</span>}
              {fromEnd % 5 !== 0 && (index === 0 || fromEnd === phoneDays - 1) && (
                <span className={`mr-auto w-0 ${index === 0 ? "max-sm:hidden" : "sm:hidden"}`}>{shortDate(day.date, locale)}</span>
              )}
            </span>
          );
        })}
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-2 text-[0.8125rem] text-soft">
        {orderStatuses.map((status) => (
          <span key={status} className="inline-flex items-center gap-2"><StatusSquare status={status} />{statusLabel(status, locale)}</span>
        ))}
        {aside && <span className="sm:ml-auto">{aside}</span>}
      </div>
    </div>
  );
}

/**
 * The card sits in the empty air right beside its column, resting on the tallest day under it,
 * so it never covers a square. It goes to the left, or to the right where the left has no room.
 * How many days the card spans depends on the grid's width: globals.css picks wide or narrow.
 */
function tipPlacement(days: GridDay[], column: number) {
  const perRow = squaresPerRow(days.length);
  const place = (cells: number) => {
    const span = Math.ceil(cells / perRow);
    const flip = column < span && column + span < days.length;
    const covered = flip ? days.slice(column + 1, column + 1 + span) : days.slice(Math.max(0, column - span), column);
    return {
      edge: flip ? column + 1 : column,
      flip: flip ? 1 : 0,
      rise: Math.max(0, ...covered.map((day) => Math.ceil(day.orders.length / perRow))),
    };
  };
  return { wide: place(9), narrow: place(15) };
}

/** The card above the grid. Its action always sits in the same place, so orders can be cleared in a row. */
export function OrderTip({ order, note, children }: { order: GridOrder; note: string; children: React.ReactNode }) {
  const { locale } = useI18n();
  return (
    <div className="raised px-4.5 py-4" aria-live="polite">
      <p className="truncate text-[1.0625rem] font-semibold tracking-[-0.02em]">{order.customerName}</p>
      <p className="truncate text-soft">{note}</p>
      <div className="mt-3 flex min-h-10 items-center justify-between gap-3">
        <span className="text-xl font-medium tracking-[-0.03em]">{money(order.totalCents, locale)}</span>
        {children}
      </div>
    </div>
  );
}
