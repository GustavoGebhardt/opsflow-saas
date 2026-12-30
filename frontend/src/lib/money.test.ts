import { describe, expect, it } from "vitest";
import { parseCents } from "./money";

describe("parseCents", () => {
  it.each([
    ["10", 1000],
    ["10,5", 1050],
    ["10.50", 1050],
    ["1.234,56", 123456],
    ["1,234.56", 123456],
    ["1.234", 123400],
    ["R$ 7,90", 790],
  ])("reads %s", (input, cents) => {
    expect(parseCents(input)).toBe(cents);
  });

  it.each(["", "abc", "-5", ",50"])("rejects %j", (input) => {
    expect(parseCents(input)).toBeNull();
  });
});
