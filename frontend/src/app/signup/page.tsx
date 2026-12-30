"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent } from "react";
import { AuthLayout } from "@/components/AuthLayout";
import { Field, FormError } from "@/components/ui";
import { useI18n } from "@/lib/i18n";
import { useSession } from "@/lib/session";
import { useAction } from "@/lib/useApi";

export default function SignupPage() {
  const { t } = useI18n();
  const { signup } = useSession();
  const router = useRouter();
  const { run, pending, error } = useAction(t("signupFailed"));

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const payload = Object.fromEntries(new FormData(event.currentTarget)) as Record<string, string>;
    if (await run(() => signup(payload))) router.replace("/dashboard");
  }

  return (
    <AuthLayout>
      <form className="grid gap-5 sm:grid-cols-2" onSubmit={onSubmit}>
        <div className="mb-2 sm:col-span-2">
          <h1>{t("signup")}</h1>
          <p className="mt-2 text-soft">{t("signupLead")}</p>
        </div>
        <Field label={t("company")} className="sm:col-span-2"><input name="companyName" autoComplete="organization" required /></Field>
        <Field label={t("yourName")}><input name="name" autoComplete="name" required /></Field>
        <Field label={t("documentOptional")}><input name="document" /></Field>
        <Field label={t("email")}><input name="email" type="email" autoComplete="username" required /></Field>
        <Field label={t("password")}><input name="password" type="password" minLength={8} autoComplete="new-password" required /></Field>
        <div className="grid gap-5 sm:col-span-2">
          <FormError>{error}</FormError>
          <button className="btn btn-primary !min-h-11" disabled={pending}>{pending ? t("creating") : t("start")}</button>
          <p className="text-soft">{t("haveAccount")} <Link href="/login" className="link">{t("login")}</Link></p>
        </div>
      </form>
    </AuthLayout>
  );
}
