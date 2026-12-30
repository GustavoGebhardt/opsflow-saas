/**
 * Reads a typed price into cents. The last separator followed by one or two digits is the
 * decimal mark; any other separator groups thousands. So "1.234,56", "1,234.56" and "10.5" all work.
 * Returns null when the text is not a price.
 */
export function parseCents(input: string): number | null {
  const text = input.replace(/[R$\s]/g, "");
  if (!/^\d[\d.,]*$/.test(text)) return null;
  const decimal = text.match(/[.,](\d{1,2})$/);
  const whole = (decimal ? text.slice(0, -decimal[0].length) : text).replace(/[.,]/g, "");
  return Number(whole) * 100 + Number((decimal?.[1] ?? "").padEnd(2, "0"));
}
