export function money(cents: number, locale = "pt-BR"): string {
  return new Intl.NumberFormat(locale, { style: "currency", currency: "BRL" }).format(cents / 100);
}

export function count(value: number, locale = "pt-BR"): string {
  return new Intl.NumberFormat(locale, { useGrouping: "always" }).format(value);
}

const TIME_ZONE = "America/Sao_Paulo";

/** Accepts an instant or a plain day ("2026-12-16"). A plain day is pinned to noon so it never slips to the day before. */
function toDate(value: string): Date {
  return new Date(value.length === 10 ? `${value}T12:00:00-03:00` : value);
}

export function shortDate(value: string, locale = "pt-BR"): string {
  return new Intl.DateTimeFormat(locale, { timeZone: TIME_ZONE, day: "numeric", month: "short" })
    .format(toDate(value))
    .replace(" de ", " ")
    .replace(".", "");
}

export function dateTime(value: string, locale = "pt-BR"): string {
  const time = new Intl.DateTimeFormat(locale, { timeZone: TIME_ZONE, hour: "2-digit", minute: "2-digit" });
  return `${shortDate(value, locale)}, ${time.format(new Date(value))}`;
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
  return `${count(quantity, locale)} ${label}`;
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

export function movementLabel(type: string, locale: "pt-BR" | "en"): string {
  const map: Record<string, { "pt-BR": string; en: string }> = {
    IN: { "pt-BR": "Entrada", en: "In" },
    OUT: { "pt-BR": "Saída", en: "Out" },
    ADJUST: { "pt-BR": "Ajuste", en: "Adjustment" },
  };
  return map[type]?.[locale] ?? type;
}

export function statusLabel(status: string, locale: "pt-BR" | "en"): string {
  const map: Record<string, { "pt-BR": string; en: string }> = {
    DRAFT: { "pt-BR": "Para confirmar", en: "To confirm" },
    CONFIRMED: { "pt-BR": "Para expedir", en: "To ship" },
    FULFILLED: { "pt-BR": "Expedido", en: "Shipped" },
    CANCELLED: { "pt-BR": "Cancelado", en: "Cancelled" },
    ACTIVE: { "pt-BR": "Ativo", en: "Active" },
    PENDING: { "pt-BR": "Pendente", en: "Pending" },
    PAID: { "pt-BR": "Pago", en: "Paid" },
  };
  return map[status]?.[locale] ?? status;
}
