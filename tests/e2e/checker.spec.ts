import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { readFile } from "node:fs/promises";

const MIXED_IDENTIFIERS = [
  '1. "L17110MH1973PLC019786"',
  "- 'AAA-0001'",
  "AAA-0001",
  "L17110XX1973PLC019786",
  "F01234",
].join("\n");

test("checks a mixed list, filters duplicates, and exports the original register", async ({
  page,
}, testInfo) => {
  await page.goto("/");
  await page.getByRole("textbox", { name: "CIN or LLPIN identifiers" }).fill(MIXED_IDENTIFIERS);
  await page.getByRole("button", { name: "Check identifiers" }).click();

  await expect(page.getByRole("status")).toContainText("5 entries checked");
  await expect(page.locator(".results-section")).toBeInViewport();
  await expect(page.locator(".header-product")).toContainText("Free Tools · CIN / LLPIN Checker");
  if (testInfo.project.name === "mobile-320-chromium") {
    await expect(page.locator(".result-card .result-summary").first()).toContainText(
      "Listed · Public limited · Maharashtra · 1973",
    );
  }
  await page.getByRole("button", { name: /Duplicates/ }).click();
  await expect(page.getByRole("button", { name: /Duplicates/ })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await expect(
    page.locator(".desktop-results:visible .duplicate-tag, .mobile-results:visible .duplicate-tag"),
  ).toHaveText("Duplicate of line 2");

  if (testInfo.project.name === "mobile-320-chromium") {
    const hasHorizontalOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    );
    expect(hasHorizontalOverflow).toBe(false);
    await expect(page.getByRole("button", { name: /Duplicates/ })).toBeInViewport();
    await expect(page.locator(".input-counter")).toBeHidden();
    const checkButton = page.getByRole("button", { name: "Check identifiers" });
    const clearButton = page.getByRole("button", { name: "Clear" });
    await expect(checkButton).toHaveCSS("white-space", "nowrap");
    const checkBounds = await checkButton.boundingBox();
    const clearBounds = await clearButton.boundingBox();
    if (!checkBounds || !clearBounds) throw new Error("The mobile action buttons are not visible.");
    expect(checkBounds.y + checkBounds.height).toBeLessThan(clearBounds.y);
    await expect(page.locator(".hero")).toHaveCSS("padding-top", "20px");
  } else {
    const table = page.locator(".desktop-results:visible .table-scroll");
    const tableHasHorizontalOverflow = await table.evaluate(
      (element) => element.scrollWidth > element.clientWidth,
    );
    expect(tableHasHorizontalOverflow).toBe(false);
    await expect(
      page.locator(".desktop-results:visible .breakdown-cell .expand-control"),
    ).toBeVisible();
  }

  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export CSV" }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toMatch(/^filesure-cin-check-\d{4}-\d{2}-\d{2}\.csv$/);

  const downloadPath = await download.path();
  if (!downloadPath) throw new Error("Playwright did not provide the downloaded CSV path.");
  const csv = await readFile(downloadPath, "utf8");
  expect(csv.charCodeAt(0)).toBe(0xfeff);
  expect(csv).toContain('"Line","Identifier","Kind","Status","Entity"');
  expect(csv).toContain('"1","L17110MH1973PLC019786","CIN","valid","Company"');
  expect(csv).toContain('"2","AAA-0001","LLPIN","valid","LLP"');
  expect(csv).toContain("identifies a foreign company");
});

test("keeps 5,000 entries responsive and paginated", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "desktop-chromium", "Run the list performance check once.");
  test.setTimeout(60_000);

  await page.goto("/");
  const input = page.getByRole("textbox", { name: "CIN or LLPIN identifiers" });
  const startedAt = Date.now();
  await input.fill(Array.from({ length: 5_000 }, () => "AAA-0001").join(","));

  await page.getByRole("button", { name: "Check identifiers" }).click();
  const pagination = page.getByRole("navigation", { name: "Result pages" });
  await expect(pagination).toContainText("Page 1 of 100", { timeout: 15_000 });
  expect(Date.now() - startedAt).toBeLessThan(15_000);

  const visibleResults = page.locator(".desktop-results tbody > .result-row");
  await expect(visibleResults).toHaveCount(50);
  await page.getByRole("button", { name: "Next page" }).click();
  await expect(pagination).toContainText("Page 2 of 100");
});

test("wraps the registration segment label on 320px mobile", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "mobile-320-chromium", "Check the narrow mobile layout.");

  await page.goto("/");
  await page
    .getByRole("textbox", { name: "CIN or LLPIN identifiers" })
    .fill("L17110MH1973PLC019786");
  await page.getByRole("button", { name: "Check identifiers" }).click();
  await page.locator(".mobile-results .expand-control").click();

  const registrationLabel = page
    .locator(".mobile-results .segment-card-top")
    .filter({ hasText: "Registration number" });
  await expect(registrationLabel).toBeVisible();
  const dimensions = await registrationLabel.evaluate((element) => ({
    clientWidth: element.clientWidth,
    scrollWidth: element.scrollWidth,
  }));
  expect(dimensions.scrollWidth).toBeLessThanOrEqual(dimensions.clientWidth);
});

test("has no WCAG 2.1 AA or contrast violations in a real browser", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("textbox", { name: "CIN or LLPIN identifiers" }).fill(MIXED_IDENTIFIERS);
  await page.getByRole("button", { name: "Check identifiers" }).click();
  await expect(page.getByRole("status")).toContainText("5 entries checked");
  await page.locator(".results-section").evaluate(async (element) => {
    await Promise.all(element.getAnimations().map((animation) => animation.finished));
  });

  const accessibility = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();

  expect(accessibility.violations).toEqual([]);
});
