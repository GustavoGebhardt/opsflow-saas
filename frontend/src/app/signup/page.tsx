"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import { RequestError } from "@/lib/api";
import { useSession } from "@/lib/session";

export default function SignupPage() {
  const { signup } = useSession();
  const router = useRouter();
  const [form, setForm] = useState({
    companyName: "",
    document: "",
    name: "",
    email: "",
    password: "",
  });
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setPending(true);
    setError(null);
    try {
      await signup(form);
      router.replace("/dashboard");
    } catch (err) {
      setError(err instanceof RequestError ? err.message : "Não foi possível criar a empresa.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="grid min-h-screen place-items-center p-6">
      <form className="card w-full max-w-lg p-8" onSubmit={onSubmit}>
        <h1 className="display text-3xl">Criar empresa</h1>
        <p className="mt-2 text-sm text-[var(--ink-soft)]">O primeiro usuário entra como owner, no plano Starter.</p>
        <div className="mt-6 grid gap-4 md:grid-cols-2">
          <label className="field md:col-span-2">
            Empresa
            <input value={form.companyName} onChange={(e) => setForm({ ...form, companyName: e.target.value })} required />
          </label>
          <label className="field">
            CNPJ (opcional)
            <input value={form.document} onChange={(e) => setForm({ ...form, document: e.target.value })} />
          </label>
          <label className="field">
            Seu nome
            <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
          </label>
          <label className="field">
            E-mail
            <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required />
          </label>
          <label className="field">
            Senha
            <input type="password" minLength={8} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required />
          </label>
        </div>
        {error && <p className="mt-4 text-sm text-[var(--danger)]">{error}</p>}
        <button className="btn btn-primary mt-6 w-full" disabled={pending}>
          {pending ? "Criando…" : "Começar"}
        </button>
        <p className="mt-4 text-sm text-[var(--ink-soft)]">
          Já tem conta? <Link href="/login" className="text-[var(--copper)]">Entrar</Link>
        </p>
      </form>
    </div>
  );
}
