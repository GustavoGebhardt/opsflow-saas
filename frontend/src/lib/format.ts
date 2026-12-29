export function money(cents: number, locale = "pt-BR"): string {
  return new Intl.NumberFormat(locale, { style: "currency", currency: "BRL" }).format(cents / 100);
}

export function shortDate(value: string, locale = "pt-BR"): string {
  return new Intl.DateTimeFormat(locale, { day: "2-digit", month: "short" }).format(new Date(value));
}

export function dateTime(value: string, locale = "pt-BR"): string {
  return new Intl.DateTimeFormat(locale, {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(value));
}

export function statusLabel(status: string, locale: "pt-BR" | "en"): string {
  const map: Record<string, { "pt-BR": string; en: string }> = {
    DRAFT: { "pt-BR": "Rascunho", en: "Draft" },
    CONFIRMED: { "pt-BR": "Confirmado", en: "Confirmed" },
    FULFILLED: { "pt-BR": "Expedido", en: "Fulfilled" },
    CANCELLED: { "pt-BR": "Cancelado", en: "Cancelled" },
    ACTIVE: { "pt-BR": "Ativo", en: "Active" },
    PENDING: { "pt-BR": "Pendente", en: "Pending" },
    PAID: { "pt-BR": "Pago", en: "Paid" },
  };
  return map[status]?.[locale] ?? status;
}
