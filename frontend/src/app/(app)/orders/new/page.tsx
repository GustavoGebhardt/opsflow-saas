"use client";

import { useRouter } from "next/navigation";
import { FormEvent, useEffect, useState } from "react";
import { api, RequestError } from "@/lib/api";
import type { Customer, Page, Product } from "@/lib/types";

export default function NewOrderPage() {
  const router = useRouter();
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [customerId, setCustomerId] = useState("");
  const [productId, setProductId] = useState("");
  const [quantity, setQuantity] = useState("1");
  const [items, setItems] = useState<{ productId: string; name: string; quantity: number }[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void Promise.all([
      api<Page<Customer>>("/api/customers?size=100"),
      api<Page<Product>>("/api/products?size=100"),
    ]).then(([customerPage, productPage]) => {
      setCustomers(customerPage.content);
      setProducts(productPage.content);
      setCustomerId(customerPage.content[0]?.id ?? "");
      setProductId(productPage.content[0]?.id ?? "");
    });
  }, []);

  function addItem() {
    const product = products.find((item) => item.id === productId);
    if (!product) return;
    setItems((current) => [...current, { productId, name: product.name, quantity: Number(quantity) }]);
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    try {
      const order = await api<{ id: string }>("/api/orders", {
        method: "POST",
        body: JSON.stringify({ customerId, items: items.map(({ productId, quantity }) => ({ productId, quantity })) }),
      });
      router.push(`/orders/${order.id}`);
    } catch (err) {
      setError(err instanceof RequestError ? err.message : "Não foi possível criar o pedido.");
    }
  }

  return (
    <form className="card mx-auto max-w-3xl space-y-5 p-6" onSubmit={submit}>
      <h1 className="display text-4xl">Novo pedido</h1>
      <label className="field">Cliente
        <select value={customerId} onChange={(e) => setCustomerId(e.target.value)}>
          {customers.map((customer) => <option key={customer.id} value={customer.id}>{customer.name}</option>)}
        </select>
      </label>
      <div className="grid gap-3 md:grid-cols-[1fr_120px_auto]">
        <label className="field">Produto
          <select value={productId} onChange={(e) => setProductId(e.target.value)}>
            {products.map((product) => <option key={product.id} value={product.id}>{product.name}</option>)}
          </select>
        </label>
        <label className="field">Qtde<input value={quantity} onChange={(e) => setQuantity(e.target.value)} /></label>
        <button type="button" className="btn btn-ghost self-end" onClick={addItem}>Adicionar</button>
      </div>
      <ul className="space-y-2">
        {items.map((item, index) => (
          <li key={`${item.productId}-${index}`} className="flex justify-between rounded-xl bg-[#f7f1e6] px-3 py-2">
            <span>{item.name}</span>
            <span>{item.quantity}</span>
          </li>
        ))}
      </ul>
      {error && <p className="text-sm text-[var(--danger)]">{error}</p>}
      <button className="btn btn-primary" disabled={items.length === 0}>Salvar rascunho</button>
    </form>
  );
}
