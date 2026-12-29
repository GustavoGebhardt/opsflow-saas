import { describe, expect, it } from "vitest";
import { dateTime, money, providerLabel, quantityWithUnit, roleLabel, statusLabel, unitLabel } from "./format";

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

  it("translates catalog units", () => {
    expect(unitLabel("Pacote", "en")).toBe("pack");
    expect(unitLabel("Unidade", "pt-BR")).toBe("unidade");
  });

  it("formats billing timestamps in Sao Paulo", () => {
    expect(dateTime("2026-11-07T03:55:00Z", "pt-BR")).toContain("00:55");
    expect(dateTime("2026-11-07T03:55:00Z", "en")).toMatch(/12:55/);
  });
});
