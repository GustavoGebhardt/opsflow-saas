import type { GridDay } from "./orderGrid";
import type { OrderStatus } from "./types";

const customers = [
  "Padaria Aurora", "Mercado São Bento", "Empório Vila Clara", "Quitanda Central", "Hotel Serra Azul",
  "Rede Bom Preço", "Mercearia do Porto", "Casa de Carnes União", "Minimercado da Praça", "Padaria Trigo Novo",
];
const perDay = [2, 3, 1, 4, 2, 3, 2, 1, 3, 4, 2, 2, 3, 1, 2, 4, 3, 2, 3, 2, 1, 3, 2, 4, 3, 2, 3, 4, 2, 3];

/** The fictional month on the home page. Fixed dates, so the server and the browser render the same thing. */
export const sampleDays: GridDay[] = perDay.map((count, index) => {
  const date = new Date(Date.UTC(2026, 10, 30 + index, 15)).toISOString();
  const before = perDay.slice(0, index).reduce((sum, value) => sum + value, 0);
  return {
    date: date.slice(0, 10),
    orders: Array.from({ length: count }, (_, position) => {
      const sequence = before + position;
      return {
        id: `sample-${sequence}`,
        number: `PED-${String(sequence + 1).padStart(4, "0")}`,
        status: sampleStatus(index, position),
        customerName: customers[(sequence * 7) % customers.length],
        totalCents: 18_900 + ((sequence * 7_919) % 241) * 1_000,
        createdAt: date,
      };
    }),
  };
});

function sampleStatus(day: number, position: number): OrderStatus {
  if (day === 11 && position === 0) return "CANCELLED";
  if (day >= 28 && position > 0) return "DRAFT";
  if (day >= 26 || (day === 24 && position === 2)) return "CONFIRMED";
  return "FULFILLED";
}
