import type { OrderStatus } from "@/lib/types";

export const orderSquare: Record<OrderStatus, string> = {
  DRAFT: "square-hollow",
  CONFIRMED: "square-waiting",
  FULFILLED: "",
  CANCELLED: "square-empty",
};

/** Charges use the order vocabulary: pending waits, paid is done. */
const statusSquare: Record<string, string> = { ...orderSquare, PENDING: "square-waiting", PAID: "", ACTIVE: "" };

export function StatusSquare({ status }: { status: string }) {
  return <span aria-hidden className={`square inline-block size-[11px] shrink-0 ${statusSquare[status] ?? "square-hollow"}`} />;
}

const STEPS = 20;

/** A value against a limit, in twenty squares. The number next to it carries the exact value. */
export function Meter({ value, limit, alert, className = "" }: { value: number; limit: number; alert: boolean; className?: string }) {
  const filled = value <= 0 ? 0 : Math.min(STEPS, Math.max(1, Math.round((value / Math.max(limit, 1)) * STEPS)));
  return (
    <span aria-hidden className={`grid grid-cols-[repeat(20,minmax(0,1fr))] gap-[2.5px] ${className}`}>
      {Array.from({ length: STEPS }, (_, index) => (
        <span key={index} className={`square aspect-square !rounded-[18%] ${index < filled ? (alert ? "square-waiting" : "") : "square-empty"}`} />
      ))}
    </span>
  );
}
