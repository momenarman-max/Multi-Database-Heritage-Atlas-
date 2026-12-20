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
    // The current gallery infers the search method from what the visitor types.
    // The older Sites releases expose either radio buttons or a dropdown.
    const automatic = await page.locator("fieldset.search-method[hidden]").count() > 0;
    const modes = automatic ? ["auto"] : ["name", "meaning"];
    const chooseMode = async (label) => {
      if (bonusLayout) await dropdown.selectOption({ label });
      else if (!automatic) await page.getByRole("radio", { name: label }).check();
    };
    const cards = page.locator(bonusLayout ? "#cards > a.card" : "#cards .heritage-piece");
    const results = async () => {
      // The bonus page renders an empty result as plain text without a child element.
      const empty = page.locator("#count").filter({ hasText: /^(?:لا وجهات مطابقة|[٠0] وجهات مطابقة|No matching places)/ });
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
      if (automatic) {
        const method = await page.locator('input[name="search-mode"]:checked').inputValue();
        assert.equal(method, label === "بمعنى الوصف" ? "meaning" : "name");
      }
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

    await tag.selectOption("");
    if (!bonusLayout) {
      const search = page.locator("#search");
      const marketLink = "#/site/00000000-0000-0000-0000-0000001e8482";
      const marketTour = "00000000-0000-0000-0000-0000004c4b43";
      const links = () => cards.evaluateAll(items => items.map(item => item.getAttribute("href")));
      for (const [lang, word, negative, without, region, craft] of [
        ["ar", "زجاج", "ما بدي زجاج", "بدون الزجاج", "الخليل", "حرف"],
        ["en", "glass", "I don't want glass", "without glass", "Hebron", "Crafts"],
        ["fr", "verre", "Je ne veux pas de verre", "sans verre", "Hébron", "Artisanat"],
        ["es", "vidrio", "No quiero vidrio", "sin vidrio", "Hebrón", "Artesanía"],
        ["de", "Glas", "Ich möchte kein Glas", "ohne Glas", "Hebron", "Handwerk"],
      ]) {
        await page.selectOption("#language", lang);
        await search.fill("");
        const others = (await links()).filter(link => link !== marketLink);
        assert.ok(others.length);
        for (const mode of modes) {
          if (!automatic) await page.locator('input[name="search-mode"][value="' + mode + '"]').check();
          for (const query of [negative, without, region + " " + without, craft + " " + without]) {
            await search.fill(query);
            const matches = await links();
            assert.ok(matches.length && !matches.includes(marketLink), query);
            if (query === negative || query === without) assert.deepEqual(matches, others, query);
            if (query.startsWith(region)) assert.ok((await results()).every(row => row.city === region), query);
            if (query.startsWith(craft)) assert.ok((await results()).every(row => row.tag.includes(craft)), query);
            const stops = page.locator("#discovery-walk ol a");
            const stopLinks = await stops.evaluateAll(items => items.map(a => a.hash));
            assert.ok(!stopLinks.includes(marketLink), query);
            assert.equal(await page.locator('#toursPanel [data-id="' + marketTour + '"]').count(), 0, query);
            if (query.startsWith(region) && mode !== "name") assert.equal(await stops.count(), 2, query);
          }
        }
        await search.fill(word);
        await results();
        assert.equal((await links())[0], marketLink, word);
        console.log("PASS exclusions and restored positive search:", lang);
      }
      await page.selectOption("#language", "ar");
      const jerusalem = ["قبة الصخرة", "البلدة القديمة في القدس", "باب العامود", "متحف الآثار الفلسطيني"];
      for (const mode of modes) {
        if (!automatic) await page.locator('input[name="search-mode"][value="' + mode + '"]').check();
        await search.fill("القدس");
        assert.deepEqual((await results()).map(r => r.name).sort(), [...jerusalem].sort());
        for (const landmark of jerusalem) {
          await search.fill(landmark);
          assert.equal((await results())[0]?.name, landmark);
        }
      }
      console.log("PASS Jerusalem and all four landmarks", modes.join("/"));
      const mosques = ["قبة الصخرة", "المسجد الصلاحي الكبير"];
      const churches = ["كنيسة المهد", "بئر يعقوب"];
      const religious = [...mosques, ...churches];
      for (const [query, expected] of [
        ...["ديني", "معلم ديني", "معالم دينية", "مكان مقدس", "دور العبادة",
          "religious sites", "lieux religieux", "lugares religiosos", "religiöse Orte"].map(q => [q, religious]),
        ["كنائس", churches], ["مساجد", mosques], ["ديني بدون كنائس", mosques],
        ["ديني بدون مساجد", churches], ["بدي أزور مكان ديني بالقدس", ["قبة الصخرة"]],
        ["بدي أزور كنيسة المهد", ["كنيسة المهد"]], ["موقع ديني في الخليل", []],
      ]) {
        await search.fill(query);
        assert.deepEqual((await cards.locator("h3").allTextContents()).sort(), [...expected].sort(), query);
      }
      await search.fill("ما بدي معلم ديني");
      const remaining = await results();
      assert.ok(remaining.length && remaining.every(r => !religious.includes(r.name)));
      await search.fill("ديني");
      await city.selectOption({ label: "بيت لحم" });
      assert.deepEqual((await results()).map(r => r.name), ["كنيسة المهد"]);
      await city.selectOption("");
      console.log("PASS religious places, city filters and exclusions");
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
