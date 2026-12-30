"use client";

import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { MovementForm } from "@/components/MovementForm";
import { Meter } from "@/components/Squares";
import { FormError, PageHeader, PageState } from "@/components/ui";
import { api, apiBlob } from "@/lib/api";
import { dateTime, money, movementLabel, quantityWithUnit } from "@/lib/format";
import { useI18n } from "@/lib/i18n";
import { useCanWrite } from "@/lib/session";
import type { Movement, Page, Product } from "@/lib/types";
import { useAction, useApi } from "@/lib/useApi";

export default function ProductDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { t, locale } = useI18n();
  const canWrite = useCanWrite();
  const { data: product, loading, error, reload } = useApi<Product>(`/api/products/${id}`, t("error"));
  const movements = useApi<Page<Movement>>(`/api/products/${id}/movements`, t("error"));

  function refresh() {
    reload();
    movements.reload();
  }

  return (
    <PageState loading={loading} error={error} onRetry={reload}>
      {product && (
        <>
          <PageHeader title={product.name} note={`${product.sku}, ${money(product.priceCents, locale)}`} back={{ href: "/inventory", label: t("backToInventory") }} />
          <div className="mb-12 grid items-end gap-x-16 gap-y-6 border-t border-line pt-6 lg:grid-cols-[22rem_1fr]">
            <p className="text-3xl font-medium tracking-[-0.04em]">{quantityWithUnit(product.stockQuantity, product.unit, locale)}</p>
            <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
              <Meter value={product.stockQuantity} limit={product.lowStockThreshold} alert={product.lowStock} className="w-full max-w-lg" />
              <span className="text-soft">{t("minimum")} {product.lowStockThreshold}</span>
            </div>
          </div>
          <div className="grid items-start gap-x-16 gap-y-12 lg:grid-cols-[22rem_1fr]">
            <div className="grid gap-12">
              {canWrite && (
                <section>
                  <h2 className="mb-4">{t("move")}</h2>
                  <MovementForm product={product} onDone={refresh} />
                </section>
              )}
              <ProductImage product={product} onChange={reload} />
            </div>

            <section>
              <h2 className="mb-3">{t("movements")}</h2>
              <PageState loading={movements.loading} error={movements.error} empty={movements.data?.content.length === 0} onRetry={movements.reload}>
                <div className="table-wrap">
                  <table className="ledger">
                    <thead>
                      <tr>
                        <th>{t("movementType")}</th>
                        <th className="num">{t("quantityShort")}</th>
                        <th className="num">{t("balance")}</th>
                        <th className="max-sm:hidden">{t("reason")}</th>
                        <th>{t("when")}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {movements.data?.content.map((movement) => (
                        <tr key={movement.id}>
                          <td className="font-medium">{movementLabel(movement.type, locale)}</td>
                          <td className={`num font-semibold ${movement.quantity < 0 ? "text-soft" : ""}`}>
                            {movement.quantity > 0 ? "+" : ""}{movement.quantity}
                          </td>
                          <td className="num">{movement.balanceAfter}</td>
                          <td className="max-sm:hidden">{movement.reason}</td>
                          <td className="text-soft">{dateTime(movement.createdAt, locale)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </PageState>
            </section>
          </div>
        </>
      )}
    </PageState>
  );
}

function ProductImage({ product, onChange }: { product: Product; onChange: () => void }) {
  const { t } = useI18n();
  const canWrite = useCanWrite();
  const { run, pending, error } = useAction(t("saveFailed"));
  const [url, setUrl] = useState<string | null>(null);
  const { imageKey } = product;

  useEffect(() => {
    if (!imageKey) return;
    let objectUrl: string | null = null;
    let stale = false;
    apiBlob(`/api/files?key=${encodeURIComponent(imageKey)}`)
      .then((blob) => {
        if (stale) return;
        objectUrl = URL.createObjectURL(blob);
        setUrl(objectUrl);
      })
      .catch(() => setUrl(null));
    return () => {
      stale = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [imageKey]);

  async function upload(file: File | undefined) {
    if (!file) return;
    const body = new FormData();
    body.append("file", file);
    if (await run(() => api(`/api/products/${product.id}/image`, { method: "POST", body }))) onChange();
  }

  return (
    <div className="grid gap-3">
      {url ? (
        // The image comes from an authenticated endpoint as a blob, which next/image cannot load.
        // eslint-disable-next-line @next/next/no-img-element
        <img src={url} alt={product.name} className="h-44 w-full object-contain" />
      ) : (
        <div className="grid h-28 place-items-center rounded-lg bg-line/60 text-soft">{t("noImage")}</div>
      )}
      {canWrite && (
        <label className="btn btn-line cursor-pointer has-focus-visible:ring-2 has-focus-visible:ring-ink" title={t("imageHint")}>
          {pending ? t("saving") : t("productImage")}
          <input type="file" className="sr-only" accept="image/jpeg,image/png,image/webp" disabled={pending} onChange={(event) => void upload(event.target.files?.[0])} />
        </label>
      )}
      <FormError>{error}</FormError>
    </div>
  );
}
