import type { OrderStatus } from "./types";

type OrderAction = "confirm" | "fulfill" | "cancel";

/** The one step that moves an order forward from each status. Closed orders have none. */
export const nextAction: Partial<Record<OrderStatus, OrderAction>> = {
  DRAFT: "confirm",
  CONFIRMED: "fulfill",
};

export function canCancel(status: OrderStatus): boolean {
  return status === "DRAFT" || status === "CONFIRMED";
}

export const orderStatuses: OrderStatus[] = ["CONFIRMED", "DRAFT", "FULFILLED", "CANCELLED"];
