"use client";

import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { PageState, StatusBadge } from "@/components/ui";
import { api, RequestError } from "@/lib/api";
import { money } from "@/lib/format";
import { useSession } from "@/lib/session";
import type { Order } from "@/lib/types";

export default function OrderDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useSession();
  const [order, setOrder] = useState<Order | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  async function load() {
    setLoading(true);
    try {
      setOrder(await api<Order>(`/api/orders/${id}`));
    } catch (err) {
      setError(err instanceof RequestError ? err.message : "Não foi possível carregar.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, [id]);

  async function act(action: string) {
    await api(`/api/orders/${id}/${action}`, { method: "POST" });
    await load();
  }

  return (
    <PageState loading={loading} error={error} onRetry={load}>
      {order && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-sm text-[var(--ink-soft)]">{order.customerName}</p>
              <h1 className="display text-4xl">{order.number}</h1>
            </div>
            <StatusBadge status={order.status} />
          </div>
          <div className="card overflow-hidden">
            <table className="table">
              <thead><tr><th>Item</th><th>Qtde</th><th>Unitário</th><th>Total</th></tr></thead>
              <tbody>
                {order.items.map((item) => (
                  <tr key={item.id}>
                    <td>{item.productName}<div className="text-xs text-[var(--ink-soft)]">{item.sku}</div></td>
                    <td>{item.quantity}</td>
                    <td>{money(item.unitPriceCents)}</td>
                    <td>{money(item.lineTotalCents)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="px-5 py-4 text-right display text-2xl">{money(order.totalCents)}</div>
          </div>
          {user?.role !== "VIEWER" && (
            <div className="flex flex-wrap gap-2">
              {order.status === "DRAFT" && <button className="btn btn-primary" onClick={() => act("confirm")}>Confirmar</button>}
              {order.status === "CONFIRMED" && <button className="btn btn-primary" onClick={() => act("fulfill")}>Expedir</button>}
              {(order.status === "DRAFT" || order.status === "CONFIRMED") && (
                <button className="btn btn-ghost" onClick={() => act("cancel")}>Cancelar</button>
              )}
            </div>
          )}
        </div>
      )}
    </PageState>
  );
}
