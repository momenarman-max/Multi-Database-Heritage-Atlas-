// Run against a preview of hosted-site or the deployed main site. Only reads public pages.
// ATLAS_TEST_URL sets the origin. The browser settings match frontend.cjs.
const assert = require("node:assert/strict");
const { chromium } = require(process.env.ATLAS_PLAYWRIGHT || "playwright");

async function main() {
  assert.ok(process.env.ATLAS_TEST_URL, "Set ATLAS_TEST_URL to the original Atlas site or its preview");
  const browser = await chromium.launch({ executablePath: process.env.ATLAS_BROWSER });
  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 900 }, reducedMotion: "reduce" });
    await page.goto(process.env.ATLAS_TEST_URL);
    const city = page.locator("#city");
    const tag = page.locator("#tag");
    const market = "سوق القزازين";
    const results = async () => {
      await page.locator("#cards > *").first().waitFor({ state: "attached" });
      return page.locator("#cards .heritage-piece").evaluateAll((cards) => cards.map((card) => ({
        name: card.querySelector("h3").textContent,
        city: card.querySelector(".piece-meta span:first-child").textContent,
        tag: card.querySelector(".piece-meta span:last-child").textContent,
      })));
    };

    for (const [label, query] of [
      ["بالاسم أو التهجئة", "سوق القزازن"],
      ["بمعنى الوصف", "بدي أتفرّج على شغل الزجاج اليدوي"],
    ]) {
      await city.selectOption("");
      await tag.selectOption("");
      await page.getByRole("radio", { name: label }).check();
      await page.locator("#search").fill(query);
      const matches = await results();
      assert.equal(matches[0]?.name, market);
      console.log(label, query, "→", matches.map((row) => row.name).join("، "));

      if (label === "بمعنى الوصف" && process.env.ATLAS_SEARCH_SCREENSHOT) {
        await page.locator('[data-act="gallery-view"][data-mode="index"]').click();
        await results();
        await page.evaluate(async () => {
          await document.fonts.ready;
          window.scrollBy({ top: document.querySelector(".filters").getBoundingClientRect().top - 100, behavior: "instant" });
        });
        await page.mouse.move(1, 1);
        await page.screenshot({ path: process.env.ATLAS_SEARCH_SCREENSHOT, animations: "disabled" });
      }

      await city.selectOption({ label: "الخليل" });
      await tag.selectOption({ label: "حرف" });
      const included = await results();
      assert.equal(included[0]?.name, market);
      assert.ok(included.every((row) => row.city === "الخليل" && row.tag.includes("حرف")));

      await city.selectOption({ label: "بيت لحم" });
      assert.ok((await results()).every((row) => row.name !== market && row.city === "بيت لحم"));
      await city.selectOption("");
      await tag.selectOption({ label: "عمارة" });
      assert.ok((await results()).every((row) => row.name !== market && row.tag.includes("عمارة")));
      console.log("PASS city and heritage filters:", label);
    }

    await page.setViewportSize({ width: 390, height: 844 });
    await tag.selectOption("");
    await page.getByRole("radio", { name: "بالاسم أو التهجئة" }).check();
    await page.locator("#search").fill("سوق القزازن");
    assert.equal((await results())[0]?.name, market);
    await page.getByRole("radio", { name: "بمعنى الوصف" }).check();
    await page.locator("#search").fill("بدي أتفرّج على شغل الزجاج اليدوي");
    assert.equal((await results())[0]?.name, market);
    assert.ok(await page.locator(".filters").evaluate((el) => el.scrollWidth <= el.clientWidth));
    console.log("PASS both searches at 390px");
  } finally {
    await browser.close();
  }
}

main().catch((error) => { console.error(error); process.exitCode = 1; });
