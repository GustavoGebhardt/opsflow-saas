"use client";

import { Search } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { money, statusLabel } from "@/lib/format";
import { useI18n } from "@/lib/i18n";
import { screens } from "@/lib/screens";
import type { Customer, Order, Page, Product } from "@/lib/types";
import { useApi } from "@/lib/useApi";
import { useDebounced } from "@/lib/useDebounced";

type Entry = { id: string; href: string; group: string; title: string; detail?: string };

export function CommandMenu({ onClose }: { onClose: () => void }) {
  const { t, locale } = useI18n();
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const [term, setTerm] = useState("");
  const [cursor, setCursor] = useState(0);

  const query = useDebounced(term.trim(), 200);
  const search = query.length >= 2 ? `?q=${encodeURIComponent(query)}&size=5` : null;
  const orders = useApi<Page<Order>>(search && `/api/orders${search}`, t("error"));
  const products = useApi<Page<Product>>(search && `/api/products${search}`, t("error"));
  const customers = useApi<Page<Customer>>(search && `/api/customers${search}`, t("error"));

  useEffect(() => {
    dialog.current?.showModal();
  }, []);

  const entries: Entry[] = screens
    .filter((screen) => t(screen.key).toLowerCase().includes(term.trim().toLowerCase()))
    .map((screen) => ({ id: screen.href, href: screen.href, group: t("goTo"), title: t(screen.key) }));

  if (search) {
    orders.data?.content.forEach((order) =>
      entries.push({
        id: order.id,
        href: `/orders/${order.id}`,
        group: t("orders"),
        title: `${order.number}, ${order.customerName}`,
        detail: `${statusLabel(order.status, locale)}, ${money(order.totalCents, locale)}`,
      }),
    );
    products.data?.content.forEach((product) =>
      entries.push({
        id: product.id,
        href: `/inventory/${product.id}`,
        group: t("products"),
        title: product.name,
        detail: `${product.sku}, ${product.stockQuantity} ${t("inStock")}`,
      }),
    );
    customers.data?.content.forEach((customer) =>
      entries.push({
        id: customer.id,
        href: `/customers?q=${encodeURIComponent(customer.name)}`,
        group: t("customers"),
        title: customer.name,
        detail: customer.city,
      }),
    );
  }

  const selected = Math.min(cursor, entries.length - 1);

  function open(entry: Entry | undefined) {
    if (!entry) return;
    dialog.current?.close();
    router.push(entry.href);
  }

  function onKeyDown(event: React.KeyboardEvent) {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const step = event.key === "ArrowDown" ? 1 : -1;
      setCursor((selected + step + entries.length) % Math.max(entries.length, 1));
    } else if (event.key === "Enter") {
      event.preventDefault();
      open(entries[selected]);
    }
  }

  return (
    <dialog
      ref={dialog}
      className="dialog mt-[12vh]"
      aria-label={t("searchHint")}
      onClose={onClose}
      onClick={(event) => event.target === dialog.current && dialog.current?.close()}
    >
      <div className="flex items-center gap-3 border-b border-line px-5">
        <Search size={20} aria-hidden className="text-soft" />
        <input
          role="combobox"
          aria-expanded="true"
          aria-controls="command-results"
          aria-activedescendant={entries[selected] ? `command-${entries[selected].id}` : undefined}
          aria-label={t("searchPlaceholder")}
          placeholder={t("searchPlaceholder")}
          value={term}
          onChange={(event) => {
            setTerm(event.target.value);
            setCursor(0);
          }}
          onKeyDown={onKeyDown}
          className="min-h-14 w-full bg-transparent text-lg outline-none "
        />
      </div>
      <ul id="command-results" role="listbox" aria-label={t("searchHint")} className="max-h-[50vh] overflow-y-auto p-2">
        {entries.map((entry, index) => (
          <li key={entry.id} role="presentation">
            {entry.group !== entries[index - 1]?.group && (
              <p className="px-3 pt-2 pb-1 text-[0.8125rem] text-soft">{entry.group}</p>
            )}
            <div
              id={`command-${entry.id}`}
              role="option"
              aria-selected={index === selected}
              onMouseMove={() => setCursor(index)}
              onClick={() => open(entry)}
              className={`flex items-baseline justify-between gap-4 rounded-lg px-3 py-2.5 ${index === selected ? "bg-ink text-paper" : ""}`}
            >
              <span className="truncate font-medium">{entry.title}</span>
              <span className={`shrink-0 text-sm ${index === selected ? "text-paper/75" : "text-soft"}`}>{entry.detail}</span>
            </div>
          </li>
        ))}
        {entries.length === 0 && <li className="px-3 py-6 text-soft">{t("searchEmpty")}</li>}
      </ul>
    </dialog>
  );
}
