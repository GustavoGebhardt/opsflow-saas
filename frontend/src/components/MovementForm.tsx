"use client";

import { FormEvent, useState } from "react";
import { api } from "@/lib/api";
import { movementLabel } from "@/lib/format";
import { useI18n } from "@/lib/i18n";
import type { MovementType, Product } from "@/lib/types";
import { useAction } from "@/lib/useApi";
import { Field, FormError } from "./ui";

const types: MovementType[] = ["IN", "OUT", "ADJUST"];

export function MovementForm({ product, onDone }: { product: Pick<Product, "id">; onDone: () => void }) {
  const { t, locale } = useI18n();
  const { run, pending, error } = useAction(t("saveFailed"));
  const [type, setType] = useState<MovementType>("IN");
  const [quantity, setQuantity] = useState("");
  const [reason, setReason] = useState("");

  async function submit(event: FormEvent) {
    event.preventDefault();
    const saved = await run(() =>
      api(`/api/products/${product.id}/movements`, {
        method: "POST",
        body: JSON.stringify({ type, quantity: Number(quantity), reason }),
      }),
    );
    if (saved) {
      setQuantity("");
      setReason("");
      onDone();
    }
  }

  return (
    <form onSubmit={submit} className="grid gap-4">
      <fieldset className="grid grid-cols-3 gap-1 rounded-[9px] bg-line p-1">
        <legend className="sr-only">{t("movementType")}</legend>
        {types.map((option) => (
          <label key={option} className="cursor-pointer rounded-md py-1.5 text-center font-medium has-checked:bg-paper has-checked:shadow-sm has-focus-visible:ring-2 has-focus-visible:ring-ink">
            <input type="radio" name="type" className="sr-only" checked={type === option} onChange={() => setType(option)} />
            {movementLabel(option, locale)}
          </label>
        ))}
      </fieldset>
      <div className="grid gap-3 sm:grid-cols-[9rem_1fr]">
        <Field label={type === "ADJUST" ? t("newCount") : t("quantity")}>
          <input type="number" inputMode="numeric" min={type === "ADJUST" ? 0 : 1} step={1} required value={quantity} onChange={(e) => setQuantity(e.target.value)} />
        </Field>
        <Field label={t("reasonOptional")}>
          <input maxLength={240} value={reason} onChange={(e) => setReason(e.target.value)} />
        </Field>
      </div>
      <FormError>{error}</FormError>
      <button className="btn btn-primary" disabled={pending}>{pending ? t("saving") : t("recordMovement")}</button>
    </form>
  );
}
