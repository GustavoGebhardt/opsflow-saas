"use client";

import { useSearchParams } from "next/navigation";
import { FormEvent, Suspense, useState } from "react";
import { Field, Dialog, FormError, PageHeader, PageState, Pagination, SearchField } from "@/components/ui";
import { api } from "@/lib/api";
import { useI18n } from "@/lib/i18n";
import { useCanWrite } from "@/lib/session";
import type { Customer, Page } from "@/lib/types";
import { useAction, useApi } from "@/lib/useApi";
import { useDebounced } from "@/lib/useDebounced";

export default function CustomersPage() {
  return (
    <Suspense>
      <CustomersFromUrl />
    </Suspense>
  );
}

/** Remounts when the command menu sends a new ?q=, so the field always starts from the link. */
function CustomersFromUrl() {
  const initial = useSearchParams().get("q") ?? "";
  return <Customers key={initial} initialSearch={initial} />;
}

function Customers({ initialSearch }: { initialSearch: string }) {
  const { t } = useI18n();
  const canWrite = useCanWrite();
  const [q, setQ] = useState(initialSearch);
  const [page, setPage] = useState(0);
  const [creating, setCreating] = useState(false);

  const params = new URLSearchParams({ page: String(page), size: "12" });
  const term = useDebounced(q.trim());
  if (term) params.set("q", term);
  const { data, loading, error, reload } = useApi<Page<Customer>>(`/api/customers?${params}`, t("error"));

  return (
    <>
      <PageHeader title={t("customers")}>
        {canWrite && <button className="btn btn-primary" onClick={() => setCreating(true)}>{t("newCustomer")}</button>}
      </PageHeader>
      <SearchField className="mb-6 sm:!w-80" label={t("search")} value={q} onChange={(value) => { setQ(value); setPage(0); }} />
      <PageState loading={loading} error={error} empty={data?.content.length === 0} onRetry={reload}>
        {data && (
          <div className="table-wrap">
            <table className="ledger">
              <thead>
                <tr>
                  <th>{t("customer")}</th>
                  <th>{t("contact")}</th>
                  <th className="max-md:hidden">{t("city")}</th>
                  <th className="max-md:hidden">{t("status")}</th>
                </tr>
              </thead>
              <tbody>
                {data.content.map((customer) => (
                  <tr key={customer.id}>
                    <td>
                      <span className="font-medium">{customer.name}</span>
                      <span className="block text-sm text-soft">{customer.document}</span>
                    </td>
                    <td>
                      {customer.phone && <a className="link block whitespace-nowrap" href={`tel:${customer.phone.replace(/[^\d+]/g, "")}`}>{customer.phone}</a>}
                      {customer.email && <a className="block max-w-56 truncate text-soft hover:underline max-sm:max-w-36" href={`mailto:${customer.email}`}>{customer.email}</a>}
                    </td>
                    <td className="max-md:hidden">{[customer.city, customer.state].filter(Boolean).join("/")}</td>
                    <td className="max-md:hidden">{customer.active ? t("active") : t("inactive")}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <Pagination data={data} countLabel={t(data.totalElements === 1 ? "customerCountOne" : "customersCount")} onPage={setPage} />
          </div>
        )}
      </PageState>
      {creating && (
        <Dialog title={t("newCustomer")} onClose={() => setCreating(false)}>
          <CustomerForm onDone={() => { setCreating(false); setPage(0); reload(); }} />
        </Dialog>
      )}
    </>
  );
}

function CustomerForm({ onDone }: { onDone: () => void }) {
  const { t } = useI18n();
  const { run, pending, error } = useAction(t("saveFailed"));

  async function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const body = JSON.stringify(Object.fromEntries(new FormData(event.currentTarget)));
    if (await run(() => api("/api/customers", { method: "POST", body }))) onDone();
  }

  return (
    <form onSubmit={create} className="grid gap-4 sm:grid-cols-6">
      <Field label={t("name")} className="sm:col-span-6"><input name="name" autoComplete="off" required /></Field>
      <Field label={t("email")} className="sm:col-span-3"><input name="email" type="email" autoComplete="off" /></Field>
      <Field label={t("phone")} className="sm:col-span-3"><input name="phone" type="tel" autoComplete="off" /></Field>
      <Field label={t("city")} className="sm:col-span-4"><input name="city" autoComplete="off" /></Field>
      <Field label={t("stateCode")} className="sm:col-span-2"><input name="state" maxLength={2} autoComplete="off" className="uppercase" /></Field>
      <div className="grid gap-3 sm:col-span-6">
        <FormError>{error}</FormError>
        <button className="btn btn-primary" disabled={pending}>{pending ? t("saving") : t("save")}</button>
      </div>
    </form>
  );
}
