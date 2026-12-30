"use client";

import { FormEvent, useState } from "react";
import { AccessTable } from "@/components/AccessTable";
import { Field, Dialog, FormError, PageHeader, PageState } from "@/components/ui";
import { api } from "@/lib/api";
import { roleLabel } from "@/lib/format";
import { useI18n } from "@/lib/i18n";
import { useCanManage } from "@/lib/session";
import type { Role, UserRow } from "@/lib/types";
import { useAction, useApi } from "@/lib/useApi";

const roles: Role[] = ["OWNER", "ADMIN", "OPERATOR", "VIEWER"];

export default function UsersPage() {
  const { t, locale } = useI18n();
  const canManage = useCanManage();
  const [inviting, setInviting] = useState(false);
  const { data: rows, loading, error, reload } = useApi<UserRow[]>("/api/users", t("error"));

  return (
    <>
      <PageHeader title={t("users")}>
        {canManage && <button className="btn btn-primary" onClick={() => setInviting(true)}>{t("invite")}</button>}
      </PageHeader>
      <div className="grid items-start gap-x-16 gap-y-14 xl:grid-cols-[1.2fr_1fr]">
        <PageState loading={loading} error={error} onRetry={reload}>
          <div className="table-wrap">
            <table className="ledger">
              <thead><tr><th>{t("name")}</th><th>{t("role")}</th><th className="max-sm:hidden">{t("status")}</th></tr></thead>
              <tbody>
                {rows?.map((row) => (
                  <tr key={row.id}>
                    <td><span className="font-medium">{row.name}</span><span className="block text-soft">{row.email}</span></td>
                    <td>{roleLabel(row.role, locale)}</td>
                    <td className="max-sm:hidden">{row.active ? t("active") : t("inactive")}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </PageState>
        <section>
          <h2 className="mb-3">{t("whatRoleCan")}</h2>
          <AccessTable />
        </section>
      </div>
      {inviting && (
        <Dialog title={t("inviteTitle")} onClose={() => setInviting(false)}>
          <InviteForm onDone={() => { setInviting(false); reload(); }} />
        </Dialog>
      )}
    </>
  );
}

function InviteForm({ onDone }: { onDone: () => void }) {
  const { t, locale } = useI18n();
  const { run, pending, error } = useAction(t("inviteFailed"));

  async function invite(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const body = JSON.stringify(Object.fromEntries(new FormData(event.currentTarget)));
    if (await run(() => api("/api/users", { method: "POST", body }))) onDone();
  }

  return (
    <form onSubmit={invite} className="grid gap-4">
      <Field label={t("name")}><input name="name" autoComplete="off" required /></Field>
      <Field label={t("email")}><input name="email" type="email" autoComplete="off" required /></Field>
      <Field label={t("password")}><input name="password" type="password" minLength={8} autoComplete="new-password" required /></Field>
      <Field label={t("role")}>
        <select name="role" defaultValue="OPERATOR">
          {roles.filter((role) => role !== "OWNER").map((role) => <option key={role} value={role}>{roleLabel(role, locale)}</option>)}
        </select>
      </Field>
      <FormError>{error}</FormError>
      <button className="btn btn-primary" disabled={pending}>{pending ? t("saving") : t("invite")}</button>
    </form>
  );
}
