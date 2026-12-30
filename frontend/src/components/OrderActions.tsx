"use client";

import { api } from "@/lib/api";
import { useI18n } from "@/lib/i18n";
import { canCancel, nextAction } from "@/lib/orders";
import { useCanWrite } from "@/lib/session";
import type { Order } from "@/lib/types";
import { useAction } from "@/lib/useApi";
import { FormError } from "./ui";

/** The button that moves an order to its next copy, wherever the order appears. */
export function OrderActions({
  order,
  onDone,
  allowCancel = false,
  small = false,
  quiet = false,
}: {
  order: Pick<Order, "id" | "status" | "number">;
  onDone: () => void;
  allowCancel?: boolean;
  small?: boolean;
  /** For repeated rows, where one solid button per line would shout. */
  quiet?: boolean;
}) {
  const { t } = useI18n();
  const canWrite = useCanWrite();
  const { run, pending, error } = useAction(t("saveFailed"));
  const next = nextAction[order.status];

  if (!canWrite || (!next && !canCancel(order.status))) return null;

  async function act(action: string) {
    if (await run(() => api(`/api/orders/${order.id}/${action}`, { method: "POST" }))) onDone();
  }

  return (
    <div className="no-print grid gap-2">
      <div className="flex flex-wrap gap-2">
        {next && (
          <button className={`btn ${quiet ? "btn-line" : "btn-primary"} ${small ? "btn-small" : ""}`} disabled={pending} onClick={() => act(next)}>
            {t(next === "confirm" ? "confirm" : "fulfill")}
            <span className="sr-only"> {order.number}</span>
          </button>
        )}
        {allowCancel && canCancel(order.status) && (
          <button className="btn btn-line" disabled={pending} onClick={() => window.confirm(t("confirmCancel")) && act("cancel")}>
            {t("cancelOrder")}
          </button>
        )}
      </div>
      <FormError>{error}</FormError>
    </div>
  );
}
