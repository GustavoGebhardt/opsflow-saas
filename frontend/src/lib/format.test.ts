import { describe, expect, it } from "vitest";
import { money, providerLabel, quantityWithUnit, roleLabel, statusLabel } from "./format";

describe("format helpers", () => {
  it("formats BRL from cents", () => {
    expect(money(14900)).toContain("149");
  });

  it("translates order status", () => {
    expect(statusLabel("CONFIRMED", "pt-BR")).toBe("Confirmado");
    expect(statusLabel("CONFIRMED", "en")).toBe("Confirmed");
  });

  it("pluralizes stock units", () => {
    expect(quantityWithUnit(8, "Unidade")).toBe("8 unidades");
    expect(quantityWithUnit(9, "Pacote")).toBe("9 pacotes");
    expect(quantityWithUnit(1, "Unidade")).toBe("1 unidade");
  });

  it("translates roles and providers", () => {
    expect(roleLabel("OWNER", "pt-BR")).toBe("Proprietário");
    expect(providerLabel("simulated", "pt-BR")).toBe("Simulado");
  });
});
