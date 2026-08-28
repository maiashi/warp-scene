import { expect, test, type Page } from "@playwright/test";

const flashOpacity = (page: Page) =>
  page.evaluate(() =>
    Number(
      document.querySelector<HTMLElement>("#flash-overlay")?.style.opacity || "0",
    ),
  );

const buttonState = (page: Page) =>
  page.evaluate(() => ({
    out: document.querySelector<HTMLButtonElement>("#btn-warp-out")!.disabled,
    enter: document.querySelector<HTMLButtonElement>("#btn-warp-in")!.disabled,
  }));

test.beforeEach(async ({ page }) => {
  await page.goto("/");
});

test("IDLE 初期状態の HUD マトリクス (FR-006)", async ({ page }) => {
  await expect(page.locator("#btn-warp-out")).toBeEnabled();
  await expect(page.locator("#btn-warp-in")).toBeDisabled();
});

test("WARP OUT → AT_WARP → WARP IN → IDLE の一連サイクル (US1/US2, SC-001)", async ({
  page,
}) => {
  await page.locator("#btn-warp-out").click();

  // WARP_OUT 遷移中は全トリガー無効(排他)
  await expect(page.locator("#btn-warp-out")).toBeDisabled();
  await expect(page.locator("#btn-warp-in")).toBeDisabled();

  // ワープアウト終端でフラッシュが立ち上がる
  await page.waitForFunction(
    () =>
      Number(
        document.querySelector<HTMLElement>("#flash-overlay")!.style.opacity ||
          "0",
      ) > 0.3,
    undefined,
    { timeout: 7000 },
  );

  // AT_WARP 到達(2.5s): WARP IN のみ有効
  await expect(page.locator("#btn-warp-in")).toBeEnabled({ timeout: 10000 });
  await expect(page.locator("#btn-warp-out")).toBeDisabled();

  // WARP IN: フラッシュピーク→減衰
  await page.locator("#btn-warp-in").click();
  await page.waitForFunction(
    () =>
      Number(
        document.querySelector<HTMLElement>("#flash-overlay")!.style.opacity ||
          "0",
      ) > 0.3,
    undefined,
    { timeout: 6000 },
  );
  await page.waitForFunction(
    () =>
      Number(
        document.querySelector<HTMLElement>("#flash-overlay")!.style.opacity ||
          "0",
      ) === 0,
    undefined,
    { timeout: 6000 },
  );

  // IDLE 復帰
  await expect(page.locator("#btn-warp-out")).toBeEnabled({ timeout: 10000 });
  await expect(page.locator("#btn-warp-in")).toBeDisabled();
});

test("AT_WARP での WARP IN 以外の操作は無視される (FR-005)", async ({ page }) => {
  await page.locator("#btn-warp-out").click();
  await expect(page.locator("#btn-warp-in")).toBeEnabled({ timeout: 10000 });

  // AT_WARP で WARP OUT は無効ボタンであり、押しても状態は変わらない
  await page.locator("#btn-warp-out").click({ force: true });
  await expect(page.locator("#btn-warp-in")).toBeEnabled();
  await expect(page.locator("#btn-warp-out")).toBeDisabled();
});

test("Space キーでトグルでき、演出中の連打は無視される (US3, SC-002)", async ({
  page,
}) => {
  await page.keyboard.press("Space");
  await expect(page.locator("#btn-warp-out")).toBeDisabled({ timeout: 7000 });

  // WARP_OUT 中の連打 6 回
  for (let i = 0; i < 6; i++) await page.keyboard.press("Space");

  await expect(page.locator("#btn-warp-in")).toBeEnabled({ timeout: 10000 });
  await page.keyboard.press("Space");

  // WARP_IN 中の連打 6 回
  for (let i = 0; i < 6; i++) await page.keyboard.press("Space");

  await expect(page.locator("#btn-warp-out")).toBeEnabled({ timeout: 10000 });
  await expect(page.locator("#btn-warp-in")).toBeDisabled();
  expect(await flashOpacity(page)).toBe(0);
});

test("ドラッグ後もワープサイクルが正常に完結する (US4)", async ({ page }) => {
  await page.locator("#scene").dragTo(page.locator("#scene"), {
    sourcePosition: { x: 640, y: 320 },
    targetPosition: { x: 400, y: 260 },
  });

  await page.locator("#btn-warp-out").click();
  await expect(page.locator("#btn-warp-in")).toBeEnabled({ timeout: 10000 });
  await page.locator("#btn-warp-in").click();
  await expect(page.locator("#btn-warp-out")).toBeEnabled({ timeout: 10000 });
  await expect(page.locator("#btn-warp-in")).toBeDisabled();
});

test("フルサイクル中にコンソールエラーが出ない", async ({ page }) => {
  const errors: string[] = [];
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  page.on("pageerror", (e) => errors.push(String(e)));

  await page.locator("#btn-warp-out").click();
  await expect(page.locator("#btn-warp-in")).toBeEnabled({ timeout: 10000 });
  await page.locator("#btn-warp-in").click();
  await expect(page.locator("#btn-warp-out")).toBeEnabled({ timeout: 10000 });

  expect(errors).toEqual([]);
});
