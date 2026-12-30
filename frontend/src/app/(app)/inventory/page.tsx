"use client";

import { ArrowDownUp } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { FormEvent, Suspense, useState } from "react";
import { MovementForm } from "@/components/MovementForm";
import { StockLevel } from "@/components/StockLevel";
import { Field, Dialog, FormError, PageHeader, PageState, Pagination, SearchField } from "@/components/ui";
import { api, apiBlob } from "@/lib/api";
import { money, unitLabel } from "@/lib/format";
import { useI18n } from "@/lib/i18n";
import { parseCents } from "@/lib/money";
import { useCanWrite } from "@/lib/session";
import type { Page, Product } from "@/lib/types";
import { useAction, useApi } from "@/lib/useApi";
import { useDebounced } from "@/lib/useDebounced";

export default function InventoryPage() {
  return (
    <Suspense>
      <Inventory />
    </Suspense>
  );
}

function Inventory() {
  const { t, locale } = useI18n();
  const canWrite = useCanWrite();
  const [q, setQ] = useState("");
  const [lowStock, setLowStock] = useState(useSearchParams().get("low") === "1");
  const [page, setPage] = useState(0);
  const [creating, setCreating] = useState(false);
  const [moving, setMoving] = useState<Product | null>(null);
  const exporting = useAction(t("exportFailed"));

  const params = new URLSearchParams({ page: String(page), size: "12", lowStock: String(lowStock) });
  const term = useDebounced(q.trim());
  if (term) params.set("q", term);
  const { data, loading, error, reload } = useApi<Page<Product>>(`/api/products?${params}`, t("error"));

  const exportCsv = () =>
    exporting.run(async () => {
      const file = await api<{ key: string }>("/api/products/export", { method: "POST" });
      const url = URL.createObjectURL(await apiBlob(`/api/files?key=${encodeURIComponent(file.key)}`));
      const link = document.createElement("a");
      link.href = url;
      link.download = "estoque.csv";
      link.click();
      URL.revokeObjectURL(url);
    });

  return (
    <>
      <PageHeader title={t("inventory")}>
        {canWrite && (
          <>
            <button className="btn btn-line" onClick={exportCsv} disabled={exporting.pending}>
              {exporting.pending ? t("exporting") : t("exportCsv")}
            </button>
            <button className="btn btn-primary" onClick={() => setCreating(true)}>{t("newProduct")}</button>
          </>
        )}
      </PageHeader>
      <FormError>{exporting.error}</FormError>

      <div className="mb-6 flex flex-wrap items-center justify-between gap-x-8 gap-y-4">
        <SearchField className="!w-full sm:!w-80" label={t("findProduct")} value={q} onChange={(value) => { setQ(value); setPage(0); }} />
        <label className="flex min-h-10 cursor-pointer items-center gap-2.5">
          <input type="checkbox" className="size-4" checked={lowStock} onChange={(event) => { setLowStock(event.target.checked); setPage(0); }} />
          {t("onlyLow")}
        </label>
      </div>

      <PageState loading={loading} error={error} empty={data?.content.length === 0} onRetry={reload}>
        {data && (
          <div className="table-wrap">
            <table className="ledger">
              <thead>
                <tr>
                  <th>{t("productName")}</th>
                  <th className="max-md:hidden">SKU</th>
                  <th className="num max-sm:hidden">{t("price")}</th>
                  <th className="num sm:w-[38%] sm:text-left">{t("stock")} / {t("lowStockLimit").toLowerCase()}</th>
                  {canWrite && <th className="w-0"><span className="sr-only">{t("move")}</span></th>}
                </tr>
              </thead>
              <tbody>
                {data.content.map((product) => (
                  <tr key={product.id}>
                    <td>
                      <Link href={`/inventory/${product.id}`} className="font-medium hover:underline">{product.name}</Link>
                      <span className="block text-sm text-soft">{unitLabel(product.unit, locale)}</span>
                    </td>
                    <td className="whitespace-nowrap text-soft max-md:hidden">{product.sku}</td>
                    <td className="num whitespace-nowrap max-sm:hidden">{money(product.priceCents, locale)}</td>
                    <td><StockLevel product={product} /></td>
                    {canWrite && (
                      <td>
                        <button className="btn btn-line btn-small max-sm:!px-2.5" onClick={() => setMoving(product)}>
                          <ArrowDownUp size={17} aria-hidden className="sm:hidden" />
                          <span className="max-sm:sr-only">{t("move")}</span><span className="sr-only"> {product.name}</span>
                        </button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
            <Pagination data={data} countLabel={t(data.totalElements === 1 ? "item" : "items")} onPage={setPage} />
          </div>
        )}
      </PageState>

      {moving && (
        <Dialog title={moving.name} onClose={() => setMoving(null)}>
          <div className="mb-6"><StockLevel product={moving} /></div>
          <MovementForm product={moving} onDone={() => { setMoving(null); reload(); }} />
        </Dialog>
      )}
      {creating && (
        <Dialog title={t("newProduct")} onClose={() => setCreating(false)}>
          <ProductForm onDone={() => { setCreating(false); setPage(0); reload(); }} />
        </Dialog>
      )}
    </>
  );
}

function ProductForm({ onDone }: { onDone: () => void }) {
  const { t } = useI18n();
  const { run, pending, error } = useAction(t("saveFailed"));
  const [invalidPrice, setInvalidPrice] = useState(false);

  async function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const priceCents = parseCents(String(form.get("price")));
    setInvalidPrice(priceCents === null);
    if (priceCents === null) return;
    const saved = await run(() =>
      api("/api/products", {
        method: "POST",
        body: JSON.stringify({
          sku: form.get("sku"),
          name: form.get("name"),
          unit: form.get("unit"),
          priceCents,
          lowStockThreshold: Number(form.get("threshold")),
          initialStock: Number(form.get("initialStock")),
        }),
      }),
    );
    if (saved) onDone();
  }

  return (
    <form onSubmit={create} className="grid gap-4 sm:grid-cols-2">
      <Field label={t("name")} className="sm:col-span-2"><input name="name" maxLength={180} required /></Field>
      <Field label="SKU"><input name="sku" maxLength={64} required /></Field>
      <Field label={t("unit")}><input name="unit" maxLength={20} defaultValue={t("unit")} required /></Field>
      <Field label={t("price")} className="sm:col-span-2"><input name="price" inputMode="decimal" placeholder="0,00" required /></Field>
      <Field label={t("initialStock")}><input name="initialStock" type="number" inputMode="numeric" min={0} defaultValue={0} required /></Field>
      <Field label={t("lowStockLimit")}><input name="threshold" type="number" inputMode="numeric" min={0} defaultValue={5} required /></Field>
      <div className="grid gap-3 sm:col-span-2">
        <FormError>{invalidPrice ? t("invalidPrice") : error}</FormError>
        <button className="btn btn-primary" disabled={pending}>{pending ? t("saving") : t("save")}</button>
      </div>
    </form>
  );
}
