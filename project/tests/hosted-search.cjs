// Read-only checks for the local gallery, the main site and the older bonus site.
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
    await page.locator("#search").waitFor();
    const dropdown = page.locator("select#search-mode");
    const bonusLayout = (await dropdown.count()) > 0;
    const chooseMode = (label) => bonusLayout
      ? dropdown.selectOption({ label })
      : page.getByRole("radio", { name: label }).check();
    const cards = page.locator(bonusLayout ? "#cards > a.card" : "#cards .heritage-piece");
    const results = async () => {
      // The bonus page renders an empty result as plain text without a child element.
      const empty = page.locator("#count").filter({ hasText: /^(?:لا وجهات مطابقة|[٠0] وجهات مطابقة)/ });
      await cards.first().or(empty).first().waitFor({ state: "attached" });
      return cards.evaluateAll((items, bonus) => items.map((card) => {
        const [city, tag] = bonus
          ? card.querySelector("small").textContent.split("·")
          : [...card.querySelectorAll(".piece-meta span")].map((el) => el.textContent);
        return { name: card.querySelector("h3").textContent.trim(), city: city.trim(), tag: tag.trim() };
      }), bonusLayout);
    };

    for (const [label, query] of [
      ["بالاسم أو التهجئة", "سوق القزازن"],
      ["بمعنى الوصف", "بدي أتفرّج على شغل الزجاج اليدوي"],
    ]) {
      await city.selectOption("");
      await tag.selectOption("");
      await chooseMode(label);
      await page.locator("#search").fill(query);
      const matches = await results();
      assert.equal(matches[0]?.name, market);
      console.log(label, query, "→", matches.map((row) => row.name).join("، "));

      if (label === "بمعنى الوصف") {
        const walk = page.locator("#discovery-walk ol a");
        await walk.nth(1).waitFor();
        assert.deepEqual(await walk.allTextContents(), [market, "البلدة القديمة في الخليل"]);
      }
      if (label === "بمعنى الوصف" && process.env.ATLAS_SEARCH_SCREENSHOT) {
        if (!bonusLayout) await page.locator('[data-act="gallery-view"][data-mode="index"]').click();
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

    if (!bonusLayout) {
      await tag.selectOption("");
      const search = page.locator("#search");
      for (const query of ["غير زجاج", "بدون الزجاج", "حرف غير الزجاج", "الخليل بدون زجاج"]) {
        await search.fill(query);
        const places = await results();
        assert.ok(places.length > 0 && places.every(row => row.name !== market), query);
        const stops = await page.locator("#discovery-walk ol a").allTextContents();
        assert.ok(!stops.includes(market), query);
        if (query.startsWith("الخليل")) assert.ok(places.every(row => row.city === "الخليل"));
        if (query.startsWith("حرف")) assert.ok(places.every(row => row.tag.includes("حرف")));
      }
      await search.fill("زجاج");
      assert.equal((await results())[0]?.name, market);
    }

    await page.setViewportSize({ width: 390, height: 844 });
    await tag.selectOption("");
    await chooseMode("بالاسم أو التهجئة");
    await page.locator("#search").fill("سوق القزازن");
    assert.equal((await results())[0]?.name, market);
    await chooseMode("بمعنى الوصف");
    await page.locator("#search").fill("بدي أتفرّج على شغل الزجاج اليدوي");
    assert.equal((await results())[0]?.name, market);
    assert.ok(await page.locator(".filters").evaluate((el) => el.scrollWidth <= el.clientWidth));
    console.log("PASS both searches at 390px");
  } finally {
    await browser.close();
  }
}

main().catch((error) => { console.error(error); process.exitCode = 1; });
