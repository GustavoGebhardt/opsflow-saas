"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent } from "react";
import { AuthLayout } from "@/components/AuthLayout";
import { Field, FormError } from "@/components/ui";
import { useI18n } from "@/lib/i18n";
import { useSession } from "@/lib/session";
import { useAction } from "@/lib/useApi";

export default function LoginPage() {
  const { t } = useI18n();
  const { login } = useSession();
  const router = useRouter();
  const { run, pending, error } = useAction(t("loginFailed"));

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    if (await run(() => login(String(form.get("email")), String(form.get("password"))))) router.replace("/dashboard");
  }

  return (
    <AuthLayout>
      <form className="grid gap-5" onSubmit={onSubmit}>
        <h1>{t("login")}</h1>
        <p className="mb-2 text-soft">{t("loginLead")}</p>
        <Field label={t("email")}>
          <input name="email" type="email" autoComplete="username" defaultValue="ana.souza@casanorte.demo" required />
        </Field>
        <Field label={t("password")}>
          <input name="password" type="password" autoComplete="current-password" defaultValue="Demo@OpsFlow1" required />
        </Field>
        <FormError>{error}</FormError>
        <button className="btn btn-primary !min-h-11" disabled={pending}>{pending ? t("signingIn") : t("login")}</button>
        <p className="text-soft">{t("noCompany")} <Link href="/signup" className="link">{t("createNow")}</Link></p>
      </form>
    </AuthLayout>
  );
}
