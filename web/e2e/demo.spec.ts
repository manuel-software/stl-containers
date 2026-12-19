import { expect, test } from "@playwright/test";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

// The playground's tree is a port of inc/tree/Tree.hpp. tests/trace/*.out are
// recorded from the C++ by tests/tree_trace.cpp; the port must print the same.
type RB = { trace(ops: string): string; show(): string; check(): string; keys(): number[]; run(op: "i" | "e", k: number): void };
const tests = fileURLToPath(new URL("../../tests", import.meta.url));

test.beforeEach(async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  (page as unknown as { errors: string[] }).errors = errors;
});
test.afterEach(async ({ page }) => { expect((page as unknown as { errors: string[] }).errors).toEqual([]); });

test("the TypeScript tree prints exactly what the C++ tree prints", async ({ page }) => {
  await page.goto("demo/");
  const files = readdirSync(tests).filter((f) => f.endsWith(".ops"));
  expect(files.length).toBeGreaterThanOrEqual(5);
  for (const f of files) {
    const ops = readFileSync(join(tests, f), "utf8");
    const want = readFileSync(join(tests, "trace", f.replace(/\.ops$/, ".out")), "utf8");
    const got = await page.evaluate((o) => (globalThis as unknown as { rb: RB }).rb.trace(o), ops);
    expect(got, f).toBe(want);
  }
});

test("inserting 1 to 9 draws a valid tree and animates the steps @mobile", async ({ page }) => {
  await page.goto("demo/");
  await expect(page.locator("#tree g.node")).toHaveCount(9);
  await expect(page.locator("#size")).toHaveText("9");
  await expect(page.locator("#rules")).toHaveClass("ok");
  await page.locator("#key").fill("10");
  await page.getByRole("button", { name: "Insert", exact: true }).click();
  await expect(page.locator("html")).toHaveAttribute("data-idle", "yes", { timeout: 10_000 });
  await expect(page.locator("#tree g.node")).toHaveCount(10);
  await expect(page.locator("#log")).toContainText("insert 10");
  expect(page.url()).toContain("i10");
  expect(await page.evaluate(() => (globalThis as unknown as { rb: RB }).rb.check())).toBe("ok");
});

test("erasing a black leaf rebalances and the rules still hold", async ({ page }) => {
  await page.goto("demo/");
  await page.getByRole("button", { name: "erase a black leaf" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-idle", "yes", { timeout: 10_000 });
  await expect(page.locator("#size")).toHaveText("7");
  await expect(page.locator("#rules")).toHaveClass("ok");
  await expect(page.locator("#log")).toContainText("erase 1");
});

test("tapping a node erases it; duplicates and missing keys are refused", async ({ page }) => {
  await page.goto("demo/#i5,i3,i8");
  await expect(page.locator("#tree g.node")).toHaveCount(3);
  await page.locator('#tree g.node[data-key="3"]').click();
  await expect(page.locator("#tree g.node")).toHaveCount(2);
  await page.locator("#key").fill("5");
  await page.getByRole("button", { name: "Insert", exact: true }).click();
  await expect(page.locator("#log")).toContainText("insert 5 (already there)");
  await page.locator("#key").fill("42");
  await page.getByRole("button", { name: "Erase", exact: true }).click();
  await expect(page.locator("#log")).toContainText("erase 42 (not found)");
  expect(await page.evaluate(() => (globalThis as unknown as { rb: RB }).rb.keys())).toEqual([5, 8]);
});

test("a shared link rebuilds the same tree", async ({ page }) => {
  await page.goto("demo/#i8,i4,i12,i2,i6,i10,i14,i1,e8");
  expect(await page.evaluate(() => (globalThis as unknown as { rb: RB }).rb.show())).toBe("10B(4R(2B(1R,.),6B),12B(.,14R))");
});

test("version stamp", async ({ request }) => {
  const v = await (await request.get("demo/version.json")).json();
  expect(v.sha).toMatch(/^[0-9a-f]{7,40}$/);
  if (process.env.EXPECT_SHA) expect(v.sha).toBe(process.env.EXPECT_SHA);
});
