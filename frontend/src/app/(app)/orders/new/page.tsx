"use client";

import { Minus, Plus, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import { Field, FormError, PageHeader, PageState, SearchField } from "@/components/ui";
import { api } from "@/lib/api";
import { count, money } from "@/lib/format";
import { useI18n } from "@/lib/i18n";
import type { Customer, Page, Product } from "@/lib/types";
import { useAction, useApi } from "@/lib/useApi";
import { useDebounced } from "@/lib/useDebounced";

type Line = { product: Product; quantity: number };

export default function NewOrderPage() {
  const { t, locale } = useI18n();
  const router = useRouter();
  const [q, setQ] = useState("");
  const [customerId, setCustomerId] = useState("");
  const [notes, setNotes] = useState("");
  const [lines, setLines] = useState<Line[]>([]);
  const { run, pending, error } = useAction(t("saveFailed"));

  const term = useDebounced(q.trim());
  const customers = useApi<Page<Customer>>("/api/customers?size=100", t("error"));
  const products = useApi<Page<Product>>(`/api/products?active=true&size=24&q=${encodeURIComponent(term)}`, t("error"));

  const total = lines.reduce((sum, line) => sum + line.product.priceCents * line.quantity, 0);
  const overStock = lines.some((line) => line.quantity > line.product.stockQuantity);

  /** Works from the latest lines, so quick repeated taps all count. Dropping below one removes the line. */
  function changeQuantity(product: Product, next: (quantity: number) => number) {
    setLines((current) => {
      const existing = current.find((line) => line.product.id === product.id);
      const quantity = next(existing?.quantity ?? 0);
      if (quantity < 1) return current.filter((line) => line !== existing);
      if (!existing) return [...current, { product, quantity }];
      return current.map((line) => (line === existing ? { ...line, quantity } : line));
    });
  }

  function quantityOf(product: Product) {
    return lines.find((line) => line.product.id === product.id)?.quantity ?? 0;
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    await run(async () => {
      const order = await api<{ id: string }>("/api/orders", {
        method: "POST",
        body: JSON.stringify({
          customerId,
          notes,
          items: lines.map((line) => ({ productId: line.product.id, quantity: line.quantity })),
        }),
      });
      router.push(`/orders/${order.id}`);
    });
  }

  return (
    <>
      <PageHeader title={t("newOrderTitle")} back={{ href: "/orders", label: t("backToOrders") }} />
      <div className="grid items-start gap-x-16 gap-y-12 lg:grid-cols-[1fr_24rem]">
        <section aria-labelledby="catalog">
          <h2 id="catalog" className="mb-3">{t("chooseProducts")}</h2>
          <SearchField label={t("findProduct")} value={q} onChange={setQ} className="mb-5" />
          <PageState loading={products.loading} error={products.error} empty={products.data?.content.length === 0} onRetry={products.reload}>
            <ul>
              {products.data?.content.map((product) => {
                const added = quantityOf(product);
                return (
                  <li key={product.id} className="border-t border-line last:border-b">
                    <button
                      type="button"
                      onClick={() => changeQuantity(product, (n) => n + 1)}
                      className="group grid min-h-14 w-full grid-cols-[1fr_auto_2.25rem] items-center gap-x-4 py-2 text-left hover:bg-line/40 sm:grid-cols-[1fr_auto_6rem_2.25rem]"
                    >
                      <span>
                        <span className="block font-medium">{product.name}</span>
                        <span className="sm:hidden"><InStock product={product} /></span>
                      </span>
                      <span className="max-sm:hidden"><InStock product={product} /></span>
                      <span className="text-right">{money(product.priceCents, locale)}</span>
                      <span className={`grid size-9 place-items-center rounded-md font-medium ${added ? "bg-ink text-paper" : "text-soft group-hover:text-ink"}`}>
                        {added || <Plus size={18} aria-hidden />}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </PageState>
        </section>

        <form onSubmit={submit} className="grid gap-5 lg:sticky lg:top-20">
          <h2>{t("orderSheet")}</h2>
          <Field label={t("customer")}>
            <select required value={customerId} onChange={(event) => setCustomerId(event.target.value)}>
              <option value="" disabled>{t("chooseCustomer")}</option>
              {customers.data?.content.map((customer) => <option key={customer.id} value={customer.id}>{customer.name}</option>)}
            </select>
          </Field>
          <FormError>{customers.error}</FormError>

          {lines.length === 0 ? (
            <p className="border-y border-line py-5 text-soft">{t("emptyOrder")}</p>
          ) : (
            <ul className="max-h-[42vh] divide-y divide-line overflow-y-auto border-y border-line">
              {lines.map(({ product, quantity }) => (
                <li key={product.id} className="grid grid-cols-[1fr_auto] items-center gap-x-3 gap-y-1 py-2.5">
                  <span>
                        <span className="block font-medium">{product.name}</span>
                        <span className="sm:hidden"><InStock product={product} /></span>
                      </span>
                  <span className="text-right">{money(product.priceCents * quantity, locale)}</span>
                  <span className="flex items-center gap-1">
                    <Step label={`${t("decrease")} ${product.name}`} onClick={() => changeQuantity(product, (n) => n - 1)}><Minus size={16} /></Step>
                    <input
                      type="number"
                      inputMode="numeric"
                      min={1}
                      aria-label={`${t("quantity")} ${product.name}`}
                      value={quantity}
                      onChange={(event) => changeQuantity(product, () => Math.max(1, Math.trunc(Number(event.target.value)) || 1))}
                      className={`h-9 w-16 rounded-md border bg-paper text-center text-base ${quantity > product.stockQuantity ? "border-flame-text text-flame-text" : "border-line-strong"}`}
                    />
                    <Step label={`${t("increase")} ${product.name}`} onClick={() => changeQuantity(product, (n) => n + 1)}><Plus size={16} /></Step>
                  </span>
                  <button type="button" className="justify-self-end p-2 text-soft hover:text-ink" aria-label={`${t("remove")} ${product.name}`} onClick={() => changeQuantity(product, () => 0)}>
                    <X size={18} />
                  </button>
                </li>
              ))}
            </ul>
          )}
          {overStock && <p className="font-medium text-flame-text">{t("overStock")}</p>}

          <Field label={t("notesOptional")}>
            <textarea rows={2} value={notes} onChange={(event) => setNotes(event.target.value)} />
          </Field>
          <div className="flex items-baseline justify-between pt-1">
            <span className="text-soft">{t("total")}</span>
            <span className="text-3xl font-medium tracking-[-0.04em]">{money(total, locale)}</span>
          </div>
          <FormError>{error}</FormError>
          <button className="btn btn-primary" disabled={pending || lines.length === 0}>{pending ? t("saving") : t("saveDraft")}</button>
        </form>
      </div>
    </>
  );
}

function Step({ label, onClick, children }: { label: string; onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" aria-label={label} onClick={onClick} className="grid size-9 place-items-center rounded-md border border-line-strong hover:border-ink">
      {children}
    </button>
  );
}

function InStock({ product }: { product: Product }) {
  const { t, locale } = useI18n();
  return (
    <span className="inline-flex items-center gap-2 text-soft max-sm:text-sm">
      {product.lowStock && <span aria-hidden className="square square-waiting size-[9px] !rounded-[2px]" />}
      {count(product.stockQuantity, locale)} {t("inStock")}{product.lowStock && `, ${t("lowNote")}`}
    </span>
  );
}
