const { chromium } = require("playwright");
const fs = require("node:fs");
const path = require("node:path");

const base = process.env.APP_URL || "http://127.0.0.1:4173/";
const argv = Array.isArray(process.argv) ? process.argv : [];
const writeArtifacts = argv.includes("--write-artifacts") || process.env.WRITE_ARTIFACTS === "1";
const qaDir = path.resolve(__dirname, "../qa");
if (writeArtifacts) fs.mkdirSync(qaDir, { recursive: true });

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

const ALL_ROUTES = ["home", "flow", "tone", "talk", "fixbook", "sentence", "hanzi", "bridge", "cards", "next", "proof"];

let browser;
(async () => {
  const launchOptions = { headless: true };
  const chromePath = process.env.CHROMIUM_EXECUTABLE || process.env.CHROME_PATH;
  if (chromePath) launchOptions.executablePath = chromePath;
  browser = await chromium.launch(launchOptions);
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 }, deviceScaleFactor: 1 });
  page.setDefaultTimeout(8000);
  const step = (name) => console.log(`PASS ${name}`);
  const consoleProblems = [];
  const pageErrors = [];
  const failedRequests = [];
  page.on("console", (message) => {
    if (["error", "warning"].includes(message.type())) consoleProblems.push(`${message.type()}: ${message.text()}`);
  });
  page.on("pageerror", (error) => pageErrors.push(error.message || String(error)));
  page.on("requestfailed", (request) => failedRequests.push(`${request.url()} ${request.failure()?.errorText || "failed"}`));

  await page.goto(base, { waitUntil: "networkidle" });
  assert((await page.title()) === "中文起飞台 · Mandarin Field Lab", "Unexpected page title");
  assert((await page.locator(".product-row").count()) === 10, "Home must list ten products");

  // SEO/GEO metadata & external link security attributes
  const seoCheck = await page.evaluate(() => {
    const canonical = document.querySelector('link[rel="canonical"]')?.getAttribute("href") || "";
    const ogTitle = document.querySelector('meta[property="og:title"]')?.getAttribute("content") || "";
    const ldBlocks = [...document.querySelectorAll('script[type="application/ld+json"]')].map((s) => JSON.parse(s.textContent));
    const badExternal = [...document.querySelectorAll('a[target="_blank"]')].filter((a) => a.getAttribute("rel") !== "noopener noreferrer").length;
    return { canonical, ogTitle, types: ldBlocks.map((b) => b["@type"]), badExternal };
  });
  assert(seoCheck.canonical.includes("zturnsgo.com"), "Missing canonical URL");
  assert(seoCheck.ogTitle.length > 0, "Missing Open Graph title");
  assert(seoCheck.types.includes("WebApplication") && seoCheck.types.includes("FAQPage"), "Missing WebApplication/FAQPage JSON-LD");
  assert(seoCheck.badExternal === 0, "Found target=_blank link without rel='noopener noreferrer'");

  if (writeArtifacts) await page.screenshot({ path: path.join(qaDir, "desktop-home.png"), fullPage: true });

  // Accessible Evidence <dialog>: open, Esc close, focus return
  await page.locator("#open-evidence").click();
  await page.locator("#evidence-dialog[open]").waitFor();
  await page.keyboard.press("Escape");
  assert((await page.locator("#evidence-dialog[open]").count()) === 0, "Evidence dialog did not close on Escape");
  const focusedId = await page.evaluate(() => document.activeElement?.id || "");
  assert(focusedId === "open-evidence", `Expected focus return to open-evidence, got ${focusedId}`);

  step("home+seo+dialog");

  await page.goto(`${base}#flow`);
  assert(await page.locator("#chunk-map").isHidden(), "Flow answer map must start hidden");
  await page.locator("#reveal-flow").click();
  assert(await page.locator("#chunk-map").isVisible(), "Flow chunk map did not reveal");
  assert(await page.locator(".chunk-pinyin").first().isHidden(), "Flow pinyin should remain hidden on first reveal");
  // IME guard check: compositionstart + Enter must NOT trigger hearing check
  await page.locator("#dictation").fill("你最近工作忙不忙？");
  await page.locator("#dictation").evaluate((el) => {
    el.dispatchEvent(new Event("compositionstart"));
    el.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", keyCode: 229, bubbles: true, cancelable: true }));
  });
  assert((await page.locator("#flow-result").textContent()).trim() === "", "IME Enter prematurely triggered hearing check");
  await page.locator("#dictation").evaluate((el) => { el.dispatchEvent(new Event("compositionend")); });
  await page.locator("#check-flow").click();
  await page.getByText("Exact match").waitFor();
  await page.locator(".skip-link").focus();
  await page.keyboard.press("Enter");
  assert(await page.locator("h1").filter({ hasText: "Flow Decoder" }).isVisible(), "Skip link changed the active product");
  step("flow");

  await page.goto(`${base}#tone`);
  assert(await page.locator("#play-recording").isDisabled(), "Play back must start disabled until recorded");
  await page.locator('[data-tone-choice="a"]').click();
  await page.getByText(/Yes: mǎi/).waitFor();
  step("tone");

  await page.goto(`${base}#talk`);
  await page.waitForTimeout(1400);
  assert(await page.locator("h1").filter({ hasText: "Talk Rehearsal" }).isVisible(), "Tone advance timer stomped the new route");
  await page.locator('[data-talk-score="done"]').click();
  step("talk");

  await page.goto(`${base}#fixbook`);
  await page.locator("#fix-original").fill("我很喜欢喝咖啡很多");
  await page.locator("#fix-corrected").fill("我很喜欢喝咖啡");
  await page.locator("#fix-reason").fill("   ");
  await page.locator("#fix-form").evaluate((form) => form.requestSubmit());
  await page.getByText("1 corrections kept").waitFor();
  assert(await page.locator("#error-banner").isVisible(), "Error alert banner did not appear on invalid submit");
  assert((await page.locator("#fix-reason").inputValue()) === "   ", "Rejected correction input was lost");
  // Verify session draft survives reload & can be cancelled
  await page.reload({ waitUntil: "networkidle" });
  assert(await page.locator("#draft-banner").isVisible(), "Interrupted session draft banner did not appear after reload");
  assert((await page.locator("#fix-original").inputValue()) === "我很喜欢喝咖啡很多", "Draft value was not restored");
  await page.locator("#fix-reason").fill("很多 is redundant here.");
  await page.locator("#fix-form").evaluate((form) => form.requestSubmit());
  await page.getByText("2 corrections kept").waitFor();
  // Verify paginated search input retains multi-keystroke value & focus (does not destroy itself)
  await page.locator("#fix-search").click();
  await page.keyboard.type("ab");
  assert((await page.locator("#fix-search").inputValue()) === "ab", "Search input lost characters during typing");
  const searchActiveId = await page.evaluate(() => document.activeElement?.id || "");
  assert(searchActiveId === "fix-search", `Expected focus to stay on fix-search, got ${searchActiveId}`);
  await page.locator("#fix-list-host .empty-state button").click();
  assert((await page.locator("#fix-search").inputValue()) === "", "Clear search did not reset input");
  assert((await page.evaluate(() => document.activeElement?.id || "")) === "fix-search", "Clear search did not return focus to fix-search");
  step("fixbook+draft-recovery+search-focus");

  await page.goto(`${base}#sentence`);
  assert(await page.locator("#undo-sentence").isDisabled(), "Undo must start disabled when no chunks selected");
  for (const chunk of ["我", "去年", "坐火车", "去了", "海边"]) {
    await page.locator(`[data-chunk="${chunk}"]`).click();
  }
  await page.locator("#check-sentence").click();
  await page.getByText("Correct: 我去年坐火车去了海边").waitFor();
  await page.evaluate(() => { location.hash = "home"; });
  await page.locator(".product-row").first().waitFor();
  await page.evaluate(() => { location.hash = "sentence"; });
  await page.locator("#sentence-bank").waitFor();
  await page.waitForTimeout(1900);
  await page.getByRole("heading", { name: "I went to the coast by train last year.", exact: true }).waitFor();
  step("sentence");

  await page.goto(`${base}#hanzi`);
  const char = (await page.locator(".panel.accent .hanzi-display").textContent()).trim();
  const meanings = { "晴": "sunny", "请": "please", "喝": "drink", "休": "rest", "准": "prepare", "议": "meeting", "改": "revise" };
  assert(meanings[char], `Unknown Hanzi sample: ${char}`);
  await page.locator("#hanzi-meaning").fill(meanings[char].slice(0, 1));
  await page.locator("#check-hanzi").click();
  await page.locator("#hanzi-result.bad").waitFor();
  const falseMeanings = { "晴": "unsunny", "请": "displeased", "喝": "drinking", "休": "forest", "准": "inaccurate", "议": "discussing", "改": "unchanged" };
  await page.locator("#hanzi-meaning").fill(falseMeanings[char]);
  await page.locator("#check-hanzi").click();
  await page.locator("#hanzi-result.bad").waitFor();
  await page.locator("#hanzi-meaning").fill(meanings[char]);
  await page.locator("#check-hanzi").click();
  await page.locator("#hanzi-result.ok").waitFor();
  step("hanzi");

  await page.goto(`${base}#bridge`);
  await page.locator("#bridge-input").fill("This is not Chinese.");
  await page.locator("#analyze-bridge").click();
  assert((await page.locator(".sentence-line").count()) === 0, "Content Bridge accepted non-Chinese text");
  await page.locator("#bridge-input").fill("我今天坐地铁上班。路上听了中文播客。");
  await page.locator("#analyze-bridge").click();
  assert((await page.locator(".sentence-line").count()) >= 2, "Content Bridge did not segment text");
  step("bridge");

  await page.goto(`${base}#cards`);
  await page.locator("#card-sentence").fill("我今天需要认真复习中文。");
  await page.locator("#card-target").fill("   ");
  await page.locator("#card-meaning").fill("review");
  const cardCount = await page.evaluate(() => JSON.parse(localStorage.getItem("mandarin-field-lab-v1")).cards.length);
  await page.locator("#card-form").evaluate((form) => form.requestSubmit());
  assert((await page.evaluate(() => JSON.parse(localStorage.getItem("mandarin-field-lab-v1")).cards.length)) === cardCount, "Whitespace target created an invalid card");
  await page.locator("#card-target").fill("复习");
  await page.locator("#card-meaning").fill("review");
  await page.locator("#card-form").evaluate((form) => form.requestSubmit());
  await page.getByText(/Due now/).waitFor();
  for (let i = 0; i < 3 && (await page.locator('[data-card-rating="good"]').count()); i += 1) {
    await page.locator('[data-card-rating="good"]').click();
  }
  await page.getByText("Nothing is due.").waitFor();
  step("cards");

  await page.goto(`${base}#next`);
  await page.locator('[data-area="speaking"]').click();
  const ctaLinks = await page.locator('#bottleneck-cta a[href^="https://zturnsgo.com/"]').evaluateAll((els) =>
    els.map((el) => ({ href: el.getAttribute("href"), rel: el.getAttribute("rel") }))
  );
  assert(ctaLinks.length >= 4, "Next 15 must display 3 commercial offers + Waffo pack CTA");
  assert(ctaLinks.every((l) => l.href.includes("utm_source=mandarin-mvps") && l.rel === "noopener noreferrer"), "CTA links missing UTM or rel=noopener noreferrer");
  await page.locator("#plan-context").fill("Friday team lunch");
  await page.locator("#make-plan").click();
  await page.getByText("Friday team lunch").waitFor();
  step("next+cta");

  await page.goto(`${base}#proof`);
  await page.locator("#proof-action").fill("   ");
  await page.locator("#proof-context").fill("Practice test");
  await page.locator("#proof-form").evaluate((form) => form.requestSubmit());
  await page.getByText("Ability ledger · 0").waitFor();
  await page.locator("#proof-action").fill("I understood a short voice message without opening the transcript.");
  await page.locator("#proof-context").fill("Voice message from a colleague");
  await page.locator("#proof-form").evaluate((form) => form.requestSubmit());
  await page.getByText("Ability ledger · 1").waitFor();
  assert(await page.locator("#plan-card-preview").isVisible(), "Study plan card preview missing in Proof of Progress");
  assert(await page.locator("#download-plan-svg").isVisible(), "Download SVG card button missing");
  // Verify offline state banner toggles cleanly
  await page.evaluate(() => {
    Object.defineProperty(navigator, "onLine", { configurable: true, get: () => false });
    window.dispatchEvent(new Event("offline"));
  });
  assert(await page.locator("#offline-banner").isVisible(), "Offline banner did not appear when offline");
  await page.evaluate(() => {
    Object.defineProperty(navigator, "onLine", { configurable: true, get: () => true });
    window.dispatchEvent(new Event("online"));
  });
  assert(await page.locator("#offline-banner").isHidden(), "Offline banner did not hide when back online");
  await page.reload({ waitUntil: "networkidle" });
  await page.getByText("Ability ledger · 1").waitFor();
  step("proof+export+offline");

  const completed = await page.evaluate(() => {
    const data = JSON.parse(localStorage.getItem("mandarin-field-lab-v1"));
    return Object.values(data.completed).filter(Boolean).length;
  });
  assert(completed === 10, `Expected 10 completed products, got ${completed}`);

  async function assertZeroOverflow(viewportLabel, width, routesToCheck) {
    for (const r of routesToCheck) {
      await page.goto(`${base}#${r}`, { waitUntil: "networkidle" });
      if (r === "flow") {
        // Reveal full 9-char phrase to stress-test CJK wrapping at narrow width
        await page.locator("#reveal-flow").click();
        await page.locator("#reveal-flow").click();
      }
      const dims = await page.evaluate(() => ({
        docWidth: document.documentElement.scrollWidth,
        bodyWidth: document.body.scrollWidth
      }));
      assert(
        dims.docWidth <= width && dims.bodyWidth <= width,
        `${viewportLabel} horizontal overflow on #${r}: doc=${dims.docWidth}px body=${dims.bodyWidth}px (limit ${width}px)`
      );
    }
  }

  // Desktop overflow check (1440x1000)
  await assertZeroOverflow("1440x1000", 1440, ["home", "flow", "next", "proof"]);
  step("viewport-1440x1000");

  // Mobile overflow check (390x844)
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(base, { waitUntil: "networkidle" });
  if (writeArtifacts) await page.screenshot({ path: path.join(qaDir, "mobile-home.png"), fullPage: true });
  await assertZeroOverflow("390x844", 390, ["home", "flow", "tone", "sentence", "next", "proof"]);
  if (writeArtifacts) {
    await page.goto(`${base}#flow`, { waitUntil: "networkidle" });
    await page.locator("#reveal-flow").click();
    await page.locator("#reveal-flow").click();
    await page.screenshot({ path: path.join(qaDir, "mobile-flow.png"), fullPage: true });
  }
  step("viewport-390x844");

  // Compact mobile overflow check (320x568) across ALL 11 routes
  await page.setViewportSize({ width: 320, height: 568 });
  await assertZeroOverflow("320x568", 320, ALL_ROUTES);
  step("viewport-320x568-all-11-routes");

  assert(consoleProblems.length === 0, `Console problems:\n${consoleProblems.join("\n")}`);
  assert(pageErrors.length === 0, `Page errors:\n${pageErrors.join("\n")}`);
  assert(failedRequests.length === 0, `Failed requests:\n${failedRequests.join("\n")}`);

  const result = {
    status: "PASS",
    routes: ALL_ROUTES.length,
    productsCompleted: completed,
    consoleProblems,
    pageErrors,
    failedRequests,
    viewports: ["1440x1000", "390x844", "320x568"],
    artifactsWritten: writeArtifacts,
    screenshots: writeArtifacts ? ["qa/desktop-home.png", "qa/mobile-home.png", "qa/mobile-flow.png"] : []
  };
  if (writeArtifacts) {
    fs.writeFileSync(path.join(qaDir, "smoke-results.json"), `${JSON.stringify(result, null, 2)}\n`);
  }
  console.log(JSON.stringify(result, null, 2));
})().finally(async () => {
  if (browser) await browser.close();
}).catch((error) => {
  console.error(error.stack || error);
  process.exitCode = 1;
});
