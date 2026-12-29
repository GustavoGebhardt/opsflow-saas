export function money(cents: number, locale = "pt-BR"): string {
  return new Intl.NumberFormat(locale, { style: "currency", currency: "BRL" }).format(cents / 100);
}

export function shortDate(value: string, locale = "pt-BR"): string {
  return new Intl.DateTimeFormat(locale, { day: "2-digit", month: "short" }).format(new Date(value));
}

export function dateTime(value: string, locale = "pt-BR"): string {
  return new Intl.DateTimeFormat(locale, {
    timeZone: "America/Sao_Paulo",
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(value));
}

export function quantityWithUnit(quantity: number, unit: string, locale: "pt-BR" | "en" = "pt-BR"): string {
  const normalized = unit.trim();
  const plurals: Record<string, { one: string; many: string }> = {
    unidade: { one: locale === "en" ? "unit" : "unidade", many: locale === "en" ? "units" : "unidades" },
    unit: { one: "unit", many: "units" },
    pacote: { one: locale === "en" ? "pack" : "pacote", many: locale === "en" ? "packs" : "pacotes" },
    pack: { one: "pack", many: "packs" },
    fardo: { one: locale === "en" ? "bale" : "fardo", many: locale === "en" ? "bales" : "fardos" },
    caixa: { one: locale === "en" ? "box" : "caixa", many: locale === "en" ? "boxes" : "caixas" },
    box: { one: "box", many: "boxes" },
  };
  const forms = plurals[normalized.toLowerCase()];
  const label = forms ? (quantity === 1 ? forms.one : forms.many) : normalized;
  return `${quantity} ${label}`;
}

export function unitLabel(unit: string, locale: "pt-BR" | "en" = "pt-BR"): string {
  return quantityWithUnit(1, unit, locale).replace(/^1\s/, "");
}

export function roleLabel(role: string, locale: "pt-BR" | "en"): string {
  const map: Record<string, { "pt-BR": string; en: string }> = {
    OWNER: { "pt-BR": "Proprietário", en: "Owner" },
    ADMIN: { "pt-BR": "Administrador", en: "Admin" },
    OPERATOR: { "pt-BR": "Operador", en: "Operator" },
    VIEWER: { "pt-BR": "Leitor", en: "Viewer" },
  };
  return map[role]?.[locale] ?? role;
}

export function providerLabel(provider: string, locale: "pt-BR" | "en"): string {
  const map: Record<string, { "pt-BR": string; en: string }> = {
    simulated: { "pt-BR": "Simulado", en: "Simulated" },
    stripe: { "pt-BR": "Stripe", en: "Stripe" },
    internal: { "pt-BR": "Interno", en: "Internal" },
  };
  return map[provider]?.[locale] ?? provider;
}

export function methodLabel(method: string, locale: "pt-BR" | "en"): string {
  const map: Record<string, { "pt-BR": string; en: string }> = {
    CARD: { "pt-BR": "Cartão", en: "Card" },
    PIX: { "pt-BR": "Pix", en: "Pix" },
  };
  return map[method]?.[locale] ?? method;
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
