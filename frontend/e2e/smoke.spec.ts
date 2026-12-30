import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.goto("/login");
  await page.getByRole("button", { name: "Entrar" }).click();
  await expect(page.getByRole("heading", { name: /para expedir/ })).toBeVisible();
});

test("demo login reaches dashboard and inventory", async ({ page }) => {
  await expect(page.getByText("Receita 7 dias", { exact: true })).toBeVisible();
  await page.getByRole("link", { name: "Estoque", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Estoque" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Café torrado 500g" })).toBeVisible();
});

test("an order goes from draft to shipped", async ({ page }) => {
  await page.getByRole("link", { name: "Novo pedido" }).click();
  await page.getByRole("button", { name: /Café torrado 500g/ }).first().dblclick();
  await expect(page.getByRole("spinbutton", { name: "Quantidade Café torrado 500g" })).toHaveValue("2");
  await page.getByLabel("Cliente").selectOption({ label: "Padaria Aurora" });
  await page.getByRole("button", { name: "Salvar rascunho" }).click();

  const step = page.locator('[aria-current="step"]');
  await expect(step).toHaveText("Para confirmar");
  await page.getByRole("button", { name: /^Confirmar/ }).click();
  await expect(step).toHaveText("Para expedir");
  await page.getByRole("button", { name: /^Expedir/ }).click();
  await expect(step).toHaveText("Expedido");
});

test("shipping from the grid moves on to the next order", async ({ page }) => {
  const grid = page.getByRole("group", { name: /um quadrado por pedido/ });
  const selected = grid.locator('[aria-pressed="true"]');
  const waiting = grid.getByRole("button", { name: /Para expedir/ });
  const before = await waiting.count();
  const first = await selected.getAttribute("data-order");

  await page.getByRole("button", { name: /^Expedir/ }).first().click();
  await expect(waiting).toHaveCount(before - 1);
  await expect(grid.locator(`[data-order="${first}"]`)).toHaveAccessibleName(/Expedido/);
  await expect(selected).not.toHaveAttribute("data-order", first!);
});

test("the command menu opens a product by name", async ({ page }) => {
  await page.keyboard.press("ControlOrMeta+k");
  await page.getByRole("combobox").fill("leite");
  await expect(page.getByRole("option", { name: /Leite integral 1L/ })).toBeVisible();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("heading", { name: "Leite integral 1L" })).toBeVisible();
});
