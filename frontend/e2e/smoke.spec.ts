import { expect, test } from "@playwright/test";

test("demo login reaches dashboard and inventory", async ({ page }) => {
  await page.goto("/login");
  await page.getByRole("button", { name: "Entrar" }).click();
  await expect(page.getByRole("heading", { name: "Painel" })).toBeVisible();
  await expect(page.getByText("Receita 30 dias")).toBeVisible();
  await page.getByRole("link", { name: "Estoque" }).click();
  await expect(page.getByRole("heading", { name: "Estoque" })).toBeVisible();
  await expect(page.getByText("Café torrado 500g")).toBeVisible();
});
