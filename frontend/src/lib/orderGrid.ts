import type { Order, OrderStatus } from "./types";

export type GridOrder = Pick<Order, "id" | "number" | "status" | "customerName" | "totalCents" | "createdAt">;
export type GridDay = { date: string; orders: GridOrder[] };

const dayFormat = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" });

export const GRID_DAYS = 30;
const MAX_ROWS = 8;

/** The grid is always 30 squares wide, so fewer days means more squares side by side in each. */
export function squaresPerRow(dayCount: number): number {
  return Math.max(1, Math.floor(GRID_DAYS / dayCount));
}

/** Bottom to top: what is settled, then what has to ship, then what has to be confirmed. */
const stackOrder: Record<OrderStatus, number> = { CANCELLED: 0, FULFILLED: 1, CONFIRMED: 2, DRAFT: 3 };

/**
 * Groups the newest orders into one column per day, ending today. Within a state the oldest is lowest, so
 * shipping the oldest order recolors its square without moving it.
 * When older orders were left out of the page, the first loaded day may be incomplete, so the
 * window starts on the day after it: every column on screen is a whole day. A very busy day also
 * shortens the window, so it grows sideways instead of into a tower.
 */
export function gridDays(orders: GridOrder[], hasOlder: boolean, now = new Date()): GridDay[] {
  const byDay = new Map<string, GridOrder[]>();
  for (const order of [...orders].sort((a, b) => a.createdAt.localeCompare(b.createdAt))) {
    const day = dayFormat.format(new Date(order.createdAt));
    byDay.set(day, [...(byDay.get(day) ?? []), order]);
  }
  const partialDay = hasOlder ? [...byDay.keys()][0] : "";
  const today = dayFormat.format(now);

  const days = Array.from({ length: GRID_DAYS }, (_, index) => {
    const date = new Date(`${today}T12:00:00Z`);
    date.setUTCDate(date.getUTCDate() - (GRID_DAYS - 1 - index));
    return date.toISOString().slice(0, 10);
  })
    .filter((date) => date > partialDay || date === today)
    .map((date) => ({ date, orders: (byDay.get(date) ?? []).sort((a, b) => stackOrder[a.status] - stackOrder[b.status]) }));

  const fits = (window: GridDay[]) => window.every((day) => day.orders.length <= MAX_ROWS * squaresPerRow(window.length));
  const shorter = [15, 10, 6, 5, 3, 2].filter((size) => size < days.length).map((size) => days.slice(-size));
  return [days, ...shorter].find(fits) ?? days.slice(-1);
}
