"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { OrderActions } from "@/components/OrderActions";
import { StatusSquare } from "@/components/Squares";
import { PageHeader, PageState, Pagination, SearchField, StatusBadge } from "@/components/ui";
import { money, shortDate, statusLabel } from "@/lib/format";
import { useI18n } from "@/lib/i18n";
import { orderStatuses } from "@/lib/orders";
import { useCanWrite } from "@/lib/session";
import type { Order, Page } from "@/lib/types";
import { useApi } from "@/lib/useApi";
import { useDebounced } from "@/lib/useDebounced";

export default function OrdersPage() {
  return (
    <Suspense>
      <Orders />
    </Suspense>
  );
}

function Orders() {
  const { t, locale } = useI18n();
  const router = useRouter();
  const status = useSearchParams().get("status") ?? "";
  const canWrite = useCanWrite();
  const [q, setQ] = useState("");
  const [page, setPage] = useState(0);
  const term = useDebounced(q.trim());

  const params = new URLSearchParams({ page: String(page), size: "12" });
  if (term) params.set("q", term);
  if (status) params.set("status", status);
  const { data, loading, error, reload } = useApi<Page<Order>>(`/api/orders?${params}`, t("error"));

  function filter(next: string) {
    setPage(0);
    router.replace(next ? `/orders?status=${next}` : "/orders", { scroll: false });
  }

  return (
    <>
      <PageHeader title={t("orders")}>
      </PageHeader>

      <div className="mb-6 flex flex-wrap items-center justify-between gap-x-8 gap-y-4">
        <SearchField className="!w-full sm:!w-80 sm:order-2" label={t("orderNumber")} value={q} onChange={(value) => { setQ(value); setPage(0); }} />
        <div className="flex flex-wrap" role="group" aria-label={t("status")}>
          {["", ...orderStatuses].map((option) => (
            <button
              key={option || "all"}
              type="button"
              aria-pressed={status === option}
              onClick={() => filter(option)}
              className={`inline-flex min-h-10 items-center gap-2 rounded-md px-3 ${status === option ? "bg-line font-medium" : "text-soft hover:text-ink"}`}
            >
              {option && <StatusSquare status={option} />}
              {option ? statusLabel(option, locale) : t("all")}
            </button>
          ))}
        </div>
      </div>

      <PageState loading={loading} error={error} empty={data?.content.length === 0} onRetry={reload}>
        {data && (
          <div className="table-wrap">
            <table className="ledger">
              <thead>
                <tr>
                  <th>{t("customer")}</th>
                  <th className="w-[14%] max-sm:hidden">{t("order")}</th>
                  <th className="w-[18%] max-sm:hidden">{t("status")}</th>
                  <th className="w-[12%] max-md:hidden">{t("when")}</th>
                  <th className="num">{t("total")}</th>
                  {canWrite && <th><span className="sr-only">{t("confirm")}</span></th>}
                </tr>
              </thead>
              <tbody>
                {data.content.map((order) => (
                  <tr key={order.id} className="h-15">
                    <td>
                      <Link href={`/orders/${order.id}`} className="font-medium hover:underline">{order.customerName}</Link>
                      <span className="block text-sm whitespace-nowrap text-soft sm:hidden">{order.number}, {shortDate(order.createdAt, locale)}</span>
                    </td>
                    <td className="text-soft max-sm:hidden">{order.number}</td>
                    <td className="max-sm:hidden"><StatusBadge status={order.status} /></td>
                    <td className="whitespace-nowrap text-soft max-md:hidden">{shortDate(order.createdAt, locale)}</td>
                    <td className="num font-medium whitespace-nowrap">{money(order.totalCents, locale)}<span className="flex justify-end text-sm font-normal text-soft sm:hidden"><StatusBadge status={order.status} /></span></td>
                    {canWrite && <td className="w-36 max-sm:w-0"><div className="flex justify-end"><OrderActions order={order} onDone={reload} small quiet /></div></td>}
                  </tr>
                ))}
              </tbody>
            </table>
            <Pagination data={data} countLabel={t(data.totalElements === 1 ? "orderCountOne" : "ordersCount")} onPage={setPage} />
          </div>
        )}
      </PageState>
    </>
  );
}
