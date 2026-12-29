import { describe, expect, it } from "vitest";
import { money, statusLabel } from "./format";

describe("format helpers", () => {
  it("formats BRL from cents", () => {
    expect(money(14900)).toContain("149");
  });

  it("translates order status", () => {
    expect(statusLabel("CONFIRMED", "pt-BR")).toBe("Confirmado");
    expect(statusLabel("CONFIRMED", "en")).toBe("Confirmed");
  });
});
