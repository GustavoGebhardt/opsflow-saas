"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import { RequestError } from "@/lib/api";
import { useI18n } from "@/lib/i18n";
import { useSession } from "@/lib/session";

export default function LoginPage() {
  const { t, locale, toggle } = useI18n();
  const { login } = useSession();
  const router = useRouter();
  const [email, setEmail] = useState("ana.souza@casanorte.demo");
  const [password, setPassword] = useState("Demo@OpsFlow1");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setPending(true);
    setError(null);
    try {
      await login(email, password);
      router.replace("/dashboard");
    } catch (err) {
      setError(err instanceof RequestError ? err.message : t("loginFailed"));
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <section className="hidden bg-[var(--sidebar)] p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <div className="flex items-start justify-between gap-4">
          <div className="display text-3xl">OpsFlow</div>
          <button className="btn btn-on-dark" onClick={toggle}>
            {locale === "pt-BR" ? "English" : "Português"}
          </button>
        </div>
        <div>
          <h1 className="display text-5xl leading-tight">{t("loginHeadline")}</h1>
          <p className="mt-4 max-w-md text-white/70">{t("loginLead")}</p>
        </div>
        <p className="text-sm text-white/50">ana.souza@casanorte.demo · Demo@OpsFlow1</p>
      </section>
      <section className="grid place-items-center p-6">
        <form className="card w-full max-w-md p-8" onSubmit={onSubmit}>
          <div className="mb-4 flex justify-end lg:hidden">
            <button type="button" className="btn btn-ghost" onClick={toggle}>
              {locale === "pt-BR" ? "English" : "Português"}
            </button>
          </div>
          <h2 className="display text-3xl">{t("login")}</h2>
          <p className="mt-2 text-sm text-[var(--ink-soft)]">{t("loginHint")}</p>
          <div className="mt-6 space-y-4">
            <label className="field">
              {t("email")}
              <input value={email} onChange={(e) => setEmail(e.target.value)} type="email" required />
            </label>
            <label className="field">
              {t("password")}
              <input value={password} onChange={(e) => setPassword(e.target.value)} type="password" required />
            </label>
          </div>
          {error && <p className="mt-4 text-sm text-[var(--danger)]">{error}</p>}
          <button className="btn btn-primary mt-6 w-full" disabled={pending}>
            {pending ? t("signingIn") : t("login")}
          </button>
          <p className="mt-4 text-sm text-[var(--ink-soft)]">
            {t("noCompany")} <Link href="/signup" className="text-[var(--copper)]">{t("createNow")}</Link>
          </p>
        </form>
      </section>
    </div>
  );
}
