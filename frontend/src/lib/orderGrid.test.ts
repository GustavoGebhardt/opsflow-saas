import { describe, expect, it } from "vitest";
import { gridDays, type GridOrder } from "./orderGrid";

const order = (id: string, createdAt: string): GridOrder => ({
  id, createdAt, number: id, status: "DRAFT", customerName: "Cliente", totalCents: 100,
});
const now = new Date("2026-12-29T15:00:00Z");

describe("gridDays", () => {
  it("ends today and keeps empty days", () => {
    const days = gridDays([order("a", "2026-12-28T15:00:00Z")], false, now);
    expect(days).toHaveLength(30);
    expect(days[0].date).toBe("2026-11-30");
    expect(days.at(-1)).toEqual({ date: "2026-12-29", orders: [] });
  });

  it("uses the São Paulo day and stacks from oldest to newest", () => {
    const days = gridDays([order("late", "2026-12-30T01:00:00Z"), order("early", "2026-12-29T12:00:00Z")], false, now);
    expect(days.at(-1)?.orders.map((item) => item.id)).toEqual(["early", "late"]);
  });

  it("puts settled orders under the ones still waiting", () => {
    const shipped = { ...order("shipped", "2026-12-29T14:00:00Z"), status: "FULFILLED" as const };
    const days = gridDays([order("draft", "2026-12-29T12:00:00Z"), shipped], false, now);
    expect(days.at(-1)?.orders.map((item) => item.id)).toEqual(["shipped", "draft"]);
  });

  it("shows fewer days when one of them is too busy to stack", () => {
    const busy = Array.from({ length: 12 }, (_, index) => order(`o${index}`, "2026-12-29T12:00:00Z"));
    const days = gridDays(busy, false, now);
    expect(days).toHaveLength(15);
    expect(days.at(-1)?.orders).toHaveLength(12);
  });

  it("drops the oldest loaded day when more orders exist before it", () => {
    const days = gridDays([order("a", "2026-12-29T12:00:00Z"), order("b", "2026-12-27T12:00:00Z")], true, now);
    expect(days.map((day) => day.date)).toEqual(["2026-12-28", "2026-12-29"]);
  });
});
