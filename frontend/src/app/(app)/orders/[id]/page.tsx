"use client";

import { useParams } from "next/navigation";
import { OrderActions } from "@/components/OrderActions";
import { orderSquare } from "@/components/Squares";
import { PageHeader, PageState } from "@/components/ui";
import { dateTime, money, statusLabel } from "@/lib/format";
import { useI18n } from "@/lib/i18n";
import { useSession } from "@/lib/session";
import type { Order, OrderStatus } from "@/lib/types";
import { useApi } from "@/lib/useApi";

const openPath: OrderStatus[] = ["DRAFT", "CONFIRMED", "FULFILLED"];

export default function OrderDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { t, locale } = useI18n();
  const { user } = useSession();
  const { data: order, loading, error, reload } = useApi<Order>(`/api/orders/${id}`, t("error"));

  const steps: OrderStatus[] = order?.status === "CANCELLED" ? ["DRAFT", "CANCELLED"] : openPath;
  const position = order ? steps.indexOf(order.status) : 0;

  return (
    <PageState loading={loading} error={error} onRetry={reload}>
      {order && (
        <div className="max-w-5xl">
          <PageHeader
            title={order.customerName}
            note={`${order.number}, ${t("createdOn").toLowerCase()} ${dateTime(order.createdAt, locale)}`}
            back={{ href: "/orders", label: t("backToOrders") }}
          >
            <OrderActions order={order} onDone={reload} allowCancel />
            <button type="button" className="btn btn-line" onClick={() => window.print()}>{t("print")}</button>
          </PageHeader>

          <ol className="mb-10 flex gap-x-14 max-sm:grid max-sm:grid-cols-3 max-sm:gap-x-4">
            {steps.map((status, index) => (
              <li key={status} aria-current={index === position ? "step" : undefined} className={`flex items-center gap-3 max-sm:flex-col max-sm:items-start max-sm:gap-1.5 ${index === position ? "font-semibold" : "text-soft"}`}>
                <span aria-hidden className={`square size-10 ${index === position ? orderSquare[status] : index < position ? "" : "square-ahead"}`} />
                {index < position ? t(status === "DRAFT" ? "stageDraft" : "stageConfirmed") : statusLabel(status, locale)}
              </li>
            ))}
          </ol>

          <div className="table-wrap">
            <table className="ledger">
              <thead>
                <tr>
                  <th>{t("productName")}</th>
                  <th className="num">{t("quantityShort")}</th>
                  <th className="num max-sm:hidden">{t("unitPrice")}</th>
                  <th className="num">{t("total")}</th>
                </tr>
              </thead>
              <tbody>
                {order.items.map((item) => (
                  <tr key={item.id}>
                    <td><span className="font-medium">{item.productName}</span><span className="block text-sm text-soft">{item.sku}</span></td>
                    <td className="num">{item.quantity}</td>
                    <td className="num text-soft max-sm:hidden">{money(item.unitPriceCents, locale)}</td>
                    <td className="num whitespace-nowrap">{money(item.lineTotalCents, locale)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="flex flex-wrap items-start justify-between gap-x-16 gap-y-6 pt-6">
            <div className="max-w-prose">
              {order.notes && <><p className="text-soft">{t("notes")}</p><p className="mt-1 whitespace-pre-line">{order.notes}</p></>}
            </div>
            <p className="ml-auto text-4xl font-medium tracking-[-0.04em]"><span className="sr-only">{t("total")} </span>{money(order.totalCents, locale)}</p>
          </div>
          <p className="mt-10 hidden print:block">{user?.companyName}</p>
        </div>
      )}
    </PageState>
  );
}
