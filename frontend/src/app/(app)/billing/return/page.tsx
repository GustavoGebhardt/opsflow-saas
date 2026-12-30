"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { api } from "@/lib/api";
import { useI18n } from "@/lib/i18n";

export default function BillingReturnPage() {
  return (
    <Suspense>
      <CheckoutReturn />
    </Suspense>
  );
}

function CheckoutReturn() {
  const { t } = useI18n();
  const session = useSearchParams().get("session");
  const [result, setResult] = useState<"confirming" | "confirmed" | "failed">(session ? "confirming" : "failed");

  useEffect(() => {
    if (!session) return;
    api(`/api/billing/checkout/${encodeURIComponent(session)}/confirm`, { method: "POST" })
      .then(() => setResult("confirmed"))
      .catch(() => setResult("failed"));
  }, [session]);

  const message = { confirming: t("confirmingPayment"), confirmed: t("paymentConfirmed"), failed: t("paymentNotConfirmed") }[result];

  return (
    <div className="grid max-w-xl justify-items-start gap-5 pt-10">
      <h1>{t("checkoutReturn")}</h1>
      <p role="status" className="text-lg text-soft">{message}</p>
      <Link href="/billing" className="btn btn-primary">{t("backToPlans")}</Link>
    </div>
  );
}
