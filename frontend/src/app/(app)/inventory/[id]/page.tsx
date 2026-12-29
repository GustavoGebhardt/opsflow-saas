"use client";

import { useParams } from "next/navigation";
import { FormEvent, useEffect, useState } from "react";
import { PageState } from "@/components/ui";
import { api, apiBlob, RequestError } from "@/lib/api";
import { dateTime, money } from "@/lib/format";
import type { Page, Product } from "@/lib/types";

type Movement = { id: string; type: string; quantity: number; balanceAfter: number; reason?: string; createdAt: string };

export default function ProductDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [product, setProduct] = useState<Product | null>(null);
  const [movements, setMovements] = useState<Movement[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [type, setType] = useState("IN");
  const [quantity, setQuantity] = useState("1");
  const [reason, setReason] = useState("");
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const next = await api<Product>(`/api/products/${id}`);
      setProduct(next);
      const page = await api<Page<Movement>>(`/api/products/${id}/movements`);
      setMovements(page.content);
      if (next.imageKey) {
        const blob = await apiBlob(`/api/files?key=${encodeURIComponent(next.imageKey)}`);
        setImageUrl((current) => {
          if (current) URL.revokeObjectURL(current);
          return URL.createObjectURL(blob);
        });
      } else {
        setImageUrl(null);
      }
    } catch (err) {
      setError(err instanceof RequestError ? err.message : "Não foi possível carregar.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, [id]);

  async function move(event: FormEvent) {
    event.preventDefault();
    setActionError(null);
    try {
      await api(`/api/products/${id}/movements`, {
        method: "POST",
        body: JSON.stringify({ type, quantity: Number(quantity), reason }),
      });
      await load();
    } catch (err) {
      setActionError(err instanceof RequestError ? err.message : "Não foi possível registrar o movimento.");
    }
  }

  async function uploadImage(file: File | undefined) {
    if (!file) return;
    setActionError(null);
    const body = new FormData();
    body.append("file", file);
    try {
      await api(`/api/products/${id}/image`, { method: "POST", body });
      await load();
    } catch (err) {
      setActionError(err instanceof RequestError ? err.message : "Não foi possível enviar a imagem.");
    }
  }

  return (
    <PageState loading={loading} error={error} onRetry={load}>
      {product && (
        <div className="space-y-6">
          <div>
            <p className="text-sm text-[var(--ink-soft)]">{product.sku}</p>
            <h1 className="display text-4xl">{product.name}</h1>
          </div>
          <div className="grid gap-4 md:grid-cols-[180px_1fr]">
            <div className="card grid min-h-40 place-items-center overflow-hidden p-3">
              {imageUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={imageUrl} alt={product.name} className="max-h-40 w-full object-contain" />
              ) : (
                <span className="text-sm text-[var(--ink-soft)]">Sem imagem</span>
              )}
            </div>
            <div className="grid gap-4 md:grid-cols-3">
              <div className="card p-5"><div className="text-sm text-[var(--ink-soft)]">Preço</div><div className="display text-3xl">{money(product.priceCents)}</div></div>
              <div className="card p-5"><div className="text-sm text-[var(--ink-soft)]">Estoque</div><div className="display text-3xl">{product.stockQuantity}</div></div>
              <div className="card p-5"><div className="text-sm text-[var(--ink-soft)]">Limite</div><div className="display text-3xl">{product.lowStockThreshold}</div></div>
            </div>
          </div>
          <label className="card flex flex-wrap items-center justify-between gap-3 p-5 text-sm">
            Imagem do produto (JPEG, PNG ou WebP)
            <input type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => void uploadImage(e.target.files?.[0])} />
          </label>
          {actionError && <p className="text-sm text-[var(--danger)]">{actionError}</p>}
          <form className="card grid gap-3 p-5 md:grid-cols-4" onSubmit={move}>
            <label className="field">Tipo
              <select value={type} onChange={(e) => setType(e.target.value)}>
                <option value="IN">Entrada</option>
                <option value="OUT">Saída</option>
                <option value="ADJUST">Ajuste</option>
              </select>
            </label>
            <label className="field">Quantidade<input value={quantity} onChange={(e) => setQuantity(e.target.value)} /></label>
            <label className="field">Motivo<input value={reason} onChange={(e) => setReason(e.target.value)} /></label>
            <button className="btn btn-primary self-end">Registrar movimento</button>
          </form>
          <div className="card overflow-hidden">
            <table className="table">
              <thead><tr><th>Tipo</th><th>Qtde</th><th>Saldo</th><th>Motivo</th><th>Quando</th></tr></thead>
              <tbody>
                {movements.map((movement) => (
                  <tr key={movement.id}>
                    <td>{movement.type}</td>
                    <td>{movement.quantity}</td>
                    <td>{movement.balanceAfter}</td>
                    <td>{movement.reason}</td>
                    <td>{dateTime(movement.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </PageState>
  );
}
