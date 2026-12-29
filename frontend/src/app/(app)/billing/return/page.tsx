"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { api } from "@/lib/api";

function ReturnInner() {
  const params = useSearchParams();
  const session = params.get("session");
  const [status, setStatus] = useState("Confirmando…");

  useEffect(() => {
    if (!session) return;
    void api(`/api/billing/checkout/${session}/confirm`, { method: "POST" })
      .then(() => setStatus("Pagamento simulado confirmado."))
      .catch(() => setStatus("Não foi possível confirmar este checkout."));
  }, [session]);

  return (
    <div className="card mx-auto max-w-lg p-8">
      <h1 className="display text-3xl">Retorno do checkout</h1>
      <p className="mt-3 text-[var(--ink-soft)]">{status}</p>
      <Link href="/billing" className="btn btn-primary mt-6">Voltar aos planos</Link>
    </div>
  );
}

export default function BillingReturnPage() {
  return (
    <Suspense fallback={<div>Carregando…</div>}>
      <ReturnInner />
    </Suspense>
  );
}
