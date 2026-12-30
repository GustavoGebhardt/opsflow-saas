"use client";

import { useState } from "react";
import { money, shortDate } from "@/lib/format";
import { useI18n } from "@/lib/i18n";
import type { Dashboard } from "@/lib/types";

const UNITS = [100_00, 250_00, 500_00, 1_000_00, 2_500_00, 5_000_00, 10_000_00, 25_000_00, 50_000_00, 100_000_00];
const MAX_ROWS = 10;

/** Daily revenue in squares of a stated value. Smaller than an order's square, so the two are never confused. */
export function RevenueSquares({ trend }: { trend: Dashboard["trend"] }) {
  const { t, locale } = useI18n();
  const peak = Math.max(0, ...trend.map((day) => day.revenueCents));
  const unit = UNITS.find((value) => peak / value <= MAX_ROWS) ?? Math.ceil(peak / MAX_ROWS);
  const [hovered, setHovered] = useState<number | null>(null);
  const shown = trend[hovered ?? trend.findIndex((day) => day.revenueCents === peak)];

  return (
    <figure>
      <figcaption className="flex flex-wrap justify-between gap-x-6 text-soft">
        <span>{t("trendTitle")}. {t("squareWorth")} {money(unit, locale).replace(/[.,]00$/, "")}.</span>
        {shown && <span className="text-ink" aria-hidden>{hovered === null && `${t("bestDay")}: `}{shortDate(shown.date, locale)}, {money(shown.revenueCents, locale)}</span>}
      </figcaption>
      <div className="mt-5 grid auto-cols-fr grid-flow-col border-b border-ink" aria-hidden onPointerLeave={() => setHovered(null)}>
        {trend.map((day, index) => (
          <div
            key={day.date}
            onPointerEnter={() => setHovered(index)}
            className={`flex h-44 flex-col-reverse items-start gap-[3px] pb-1 transition-opacity ${hovered !== null && hovered !== index ? "opacity-35" : ""}`}
          >
            {Array.from({ length: day.revenueCents > 0 ? Math.max(1, Math.round(day.revenueCents / unit)) : 0 }, (_, square) => (
              <span key={square} className="square size-3.5 shrink-0 !rounded-[2px]" />
            ))}
          </div>
        ))}
      </div>
      <div className="mt-2 grid auto-cols-fr grid-flow-col text-xs whitespace-nowrap text-soft" aria-hidden>
        {trend.map((day, index) => <span key={day.date} className="w-0">{index % 4 === 0 && shortDate(day.date, locale)}</span>)}
      </div>
      <div className="sr-only">
        <table>
          <thead><tr><th>{t("day")}</th><th>{t("revenue")}</th></tr></thead>
          <tbody>
            {trend.map((day) => (
              <tr key={day.date}><td>{shortDate(day.date, locale)}</td><td>{money(day.revenueCents, locale)}</td></tr>
            ))}
          </tbody>
        </table>
      </div>
    </figure>
  );
}
