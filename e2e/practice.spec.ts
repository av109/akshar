import { test, expect } from "@playwright/test";

test("custom passage finishes and appears under Progress", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Custom" }).click();
  await page.getByLabel("Custom Hindi passage").fill("जल घर");
  await page.getByRole("button", { name: "Start practice" }).click();

  const field = page.locator("#field");
  await field.fill("जल घर");
  await expect(
    page.getByRole("heading", { name: "Session review" }),
  ).toBeVisible();

  await page.getByRole("button", { name: "Close" }).click();
  await page.getByRole("button", { name: "Progress" }).click();
  await expect(
    page.getByRole("heading", { name: "Your progress" }),
  ).toBeVisible();
  await expect(page.locator(".historyRow")).toHaveCount(1);
});

test("settings persist across reload", async ({ page }) => {
  await page.goto("/");
  await page.locator("details summary").click();
  await page.getByLabel("Keyboard input").selectOption("guided");
  await page.reload();
  await page.locator("details summary").click();
  await expect(page.getByLabel("Keyboard input")).toHaveValue("guided");
});

test("history opens only on demand and migrates once", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem(
      "akshar",
      JSON.stringify([
        { date: "6/12/2026", w: "9", a: "96%", t: 60, j: 10, e: [] },
      ]),
    );
    const open = indexedDB.open.bind(indexedDB);
    indexedDB.open = (...args) => {
      if (args[0] === "akshar-practice")
        sessionStorage.opens = String(Number(sessionStorage.opens || 0) + 1);
      return open(...args);
    };
  });
  await page.goto("/");
  const progress = page.getByRole("button", { name: "Progress" });
  await expect(progress).toBeVisible();
  expect(await page.evaluate(() => sessionStorage.opens)).toBeUndefined();
  await progress.click();
  await expect(page.locator(".historyRow")).toHaveCount(1);
  await page.getByRole("button", { name: "Close" }).click();
  await progress.click();
  expect(await page.evaluate(() => sessionStorage.opens)).toBe("1");
});
