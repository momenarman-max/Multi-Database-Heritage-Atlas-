/* Browser regression checks against the real static server, with isolated API fixtures.
 * Run the normal Python web server first. These checks do NOT validate live databases.
 * Install Playwright in a separate tooling directory; set ATLAS_PLAYWRIGHT to its module.
 */
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { execFileSync } = require("node:child_process");
const { chromium } = require(process.env.ATLAS_PLAYWRIGHT || "playwright");
const repo = path.resolve(__dirname, "../..");
const origin = process.env.ATLAS_TEST_URL || "http://127.0.0.1:8765";
const catalogue = JSON.parse(
  execFileSync(
    process.env.ATLAS_PYTHON || "python",
    [
      "-c",
      "import json,sys; sys.path.insert(0,'project/app'); import sample; d={k:[] for k in ['sites','guides','tours','guesthouses']}; [(d[k].append(v)) for k,v in sample.catalog()]; d['cities']=[{'id':sample.uid('city',i),'name':n} for i,n in enumerate(sample.CITIES,1)]; print(json.dumps(d))",
    ],
    { cwd: repo, encoding: "utf8" },
  ),
);
const activeSites = catalogue.sites.filter(site => !site.archived);
const screenshots = process.env.ATLAS_QA_OUTPUT;
let passed = 0;
async function check(name, run) {
  await run();
  passed++;
  console.log("PASS " + name);
}

(async () => {
  const browser = await chromium.launch({
    headless: true,
    ...(process.env.ATLAS_BROWSER
      ? { executablePath: process.env.ATLAS_BROWSER }
      : {}),
  });
  try {
    const context = await browser.newContext({
      viewport: { width: 1440, height: 1000 },
    });
    const page = await context.newPage();
    async function capture(name) {
      if (!screenshots) return;
      fs.mkdirSync(screenshots, { recursive: true });
      await page.evaluate(() =>
        window.scrollTo({ top: 0, behavior: "instant" }),
      );
      await page.waitForFunction(() => window.scrollY === 0);
      await page.evaluate(async () => {
        await document.fonts.ready;
        await Promise.all(
          document.getAnimations().map((a) => a.finished.catch(() => {})),
        );
      });
      await page.screenshot({ path: path.join(screenshots, name) });
    }
    let visitor = null,
      bookings = [],
      sequence = 0,
      failCatalogue = false,
      failSession = false,
      expireSession = false;
    const cachedSites = new Set();
    const errors = [],
      cspErrors = [],
      payloads = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (msg) => {
      if (/Content Security Policy|Refused to/.test(msg.text()))
        cspErrors.push(msg.text());
    });
    await page.route("**/api/**", async (route) => {
      const req = route.request(),
        url = new URL(req.url()).pathname.slice(5);
      const body = req.method() === "POST" ? req.postDataJSON() : null;
      if (url === "catalog" && failCatalogue)
        return route.fulfill({
          status: 503,
          json: { error: "تعذّر تحميل البيانات. تحقق من اتصال الخدمات." },
        });
      if (body) payloads.push({ url, body });
      let data;
      if (url === "catalog") data = catalogue;
      else if (url === "me" && failSession)
        return route.fulfill({
          status: 503,
          json: { error: "تعذّر تحميل البيانات. تحقق من اتصال الخدمات." },
        });
      else if (expireSession && ["bookings", "recommendations"].includes(url))
        return route.fulfill({
          status: 401,
          json: { error: "سجّل الدخول أولًا." },
        });
      else if (url === "recommendations")
        data = [
          {
            id: catalogue.sites[1]._id,
            name: catalogue.sites[1].name_ar,
            peers: 1,
          },
        ];
      else if (url === "me") data = visitor;
      else if (url === "login" || url === "register")
        data = visitor = {
          id: "test-visitor",
          name: body.name || "زائر التحقق",
          interests: body.interests || ["عمارة"],
          languages: [body.language || "ar"],
        };
      else if (url === "logout") {
        visitor = null;
        data = {};
      } else if (url === "bookings" && body) {
        const offer = catalogue[body.kind].find((o) => o._id === body.offering);
        const row = {
          id: "booking-" + ++sequence,
          offering_type: body.kind,
          offering_id: body.offering,
          site_id: offer.site_id || offer.site_ids[0],
          status: "requested",
          service_at: body.at || new Date(Date.now() - 60000).toISOString(),
          departure_at: body.departure || null,
        };
        bookings.unshift(row);
        data = { id: row.id };
      } else if (url === "bookings") data = bookings;
      else if (url.startsWith("bookings/")) {
        const [, id, action] = url.split("/"),
          row = bookings.find((b) => b.id === id);
        assert.ok(row, "Unknown fixture booking");
        if (action === "review") {
          row.rating = body.rating;
          row.body = body.body;
        } else
          row.status = {
            confirm: "confirmed",
            complete: "completed",
            cancel: "cancelled",
          }[action];
        data = row;
      } else if (url.startsWith("sites/")) {
        const site = catalogue.sites.find((s) => s._id === url.split("/")[1]);
        const cached = cachedSites.has(site._id);
        cachedSites.add(site._id);
        data = {
          cache_status: cached ? "hit" : "miss",
          MongoDB: {
            site,
            tours: catalogue.tours.filter((t) => t.site_ids.includes(site._id)),
            guesthouses: catalogue.guesthouses.filter(
              (h) => h.site_id === site._id,
            ),
          },
          PostgreSQL: {
            stats: { visits: 3, mean_rating: 4.5 },
            reviews: [{ rating: 5, body: "حرف وعمارة — رأي الزائر كما كُتب" }],
          },
          Neo4j: {
            nearby: catalogue.sites
              .filter((s) => s.city_id === site.city_id && s._id !== site._id)
              .map((s) => ({ id: s._id, name: s.name_ar })),
            guides: catalogue.guides.map((g) => ({
              id: g._id,
              name: g.name_ar,
            })),
          },
        };
      } else if (url === "analytics")
        data = {
          satisfaction: { total: 4, positive: 3, mean: 4.25 },
          monthly: [
            {
              site_id: catalogue.sites[0]._id,
              month: "2026-03",
              visits: 2,
              mean_rating: "4.50",
              lead_days: "3.00",
            },
            {
              site_id: catalogue.sites[1]._id,
              month: "2026-04",
              visits: 1,
              mean_rating: "5.00",
              lead_days: "3.00",
            },
          ],
          busiest_weekdays: [{ weekday: "4", visits: 3 }],
          most_visited: catalogue.sites
            .slice(0, 3)
            .map((s, i) => ({ site_id: s._id, visits: 3 - i })),
          peak_quarters: [{ quarter: 1, visits: 3 }],
          guide_ratings: catalogue.guides.map((g) => ({
            guide_id: g._id,
            rating: 4.5,
          })),
          site_ratings: catalogue.sites
            .slice(0, 3)
            .map((s) => ({ site_id: s._id, rating: 4.5 })),
        };
      else throw Error("Unexpected API route " + url);
      await route.fulfill({ json: data });
    });
    await page.goto(origin);
    await page.locator(".heritage-piece").first().waitFor();
    await check(
      "six home sections use the seeded site catalogue",
      async () => {
        assert.equal(await page.locator(".heritage-piece").count(), activeSites.length);
        for (const selector of [
          ".cinema-hero",
          "#introduction",
          "#explore",
          ".destinations-section",
          "#experiences",
          ".closing-section",
        ])
          assert.equal(await page.locator(selector).count(), 1);
      },
    );
    await check(
      "all gallery photographs decode from local assets",
      async () => {
        const images = await page
          .locator(".heritage-piece img")
          .evaluateAll(async (images) => {
            for (const image of images) image.loading = "eager";
            await Promise.all(images.map((image) => image.decode()));
            return images.map((image) => image.naturalWidth > 0);
          });
        assert.equal(images.length, activeSites.length);
        assert.ok(images.every(Boolean));
      },
    );
    await check(
      "local fonts and production CSP load successfully",
      async () => {
        await page.evaluate(() => document.fonts.ready);
        for (const asset of [
          "oy-mandisa.ttf",
          "madinet-al-bat.ttf",
          "palestine.ttf",
          "tatreez.js",
          "journey.js",
          "motion.js",
          "finder.js",
          "atlas-arabic.woff2",
          "atlas-arabic-medium.woff2",
          "atlas-sans.woff2",
          "atlas-editorial.woff2",
          "design.js",
        ])
          assert.equal(
            (await page.request.get(origin + "/" + asset)).status(),
            200,
          );
        const typography = await page.evaluate(() => ({
          body: getComputedStyle(document.body).fontFamily,
          title: getComputedStyle(document.querySelector(".hero-title"))
            .fontFamily,
          mandisa: document.fonts.check('16px "OY Mandisa"', "فلسطين"),
          palestine: document.fonts.check('16px "Palestine"', "فلسطين"),
          tracking: getComputedStyle(document.querySelector(".hero-title"))
            .letterSpacing,
        }));
        assert.ok(typography.body.startsWith('"OY Mandisa"'));
        assert.ok(/^"?Palestine"?,/.test(typography.title));
        assert.ok(typography.mandisa);
        assert.ok(typography.palestine);
        // Tracking would pull joined Arabic letters apart.
        assert.ok(["normal", "0px"].includes(typography.tracking));
        assert.equal(cspErrors.length, 0, cspErrors.join("\n"));
      },
    );
    await capture("heritage-home-ar.png");
    await check(
      "the hero photograph and its caption name the same place",
      async () => {
        const image = page.locator('.hero-visual .is-active[src="/aqaba.jpg"]');
        await image.waitFor();
        const caption = await page.locator(".hero-caption").textContent();
        assert.ok(caption.includes("العقابة"));
        assert.ok((await image.getAttribute("alt")).includes("العقابة"));
      },
    );
    await check(
      "quick find opens with Ctrl+K and takes the visitor to a place",
      async () => {
        await page.keyboard.press("Control+k");
        const field = page.locator(".finder input");
        await field.waitFor();
        await field.fill("سبسطيه");
        const options = page.locator(".finder [role=option]");
        assert.equal(await options.count(), 1);
        assert.equal(await options.first().getAttribute("aria-selected"), "true");
        await page.keyboard.press("Enter");
        await page.waitForFunction(() => location.hash.startsWith("#/site/"));
        assert.equal(await page.locator(".finder").evaluate((d) => d.open), false);
        await page.goBack();
        await page.locator('[data-act="interest-focus"]').first().waitFor();
      },
    );
    await check(
      "the stitched ring appears further down the page and returns to the top",
      async () => {
        const ring = page.locator("#topRing");
        assert.equal(await ring.getAttribute("aria-hidden"), "true");
        await page.evaluate(() =>
          window.scrollTo({ top: document.documentElement.scrollHeight / 2, behavior: "instant" }),
        );
        await page.waitForFunction(() =>
          document.getElementById("topRing").classList.contains("is-shown"),
        );
        assert.equal(await ring.getAttribute("aria-hidden"), null);
        await ring.click();
        await page.waitForFunction(() => window.scrollY < 10);
      },
    );
    await check(
      "a link that leads nowhere opens the lost page with three real places",
      async () => {
        await page.evaluate(() => (location.hash = "/no-such-lane"));
        await page.locator(".lost-page").waitFor();
        assert.equal(page.url().endsWith("#/no-such-lane"), true);
        assert.equal(await page.locator(".lost-places .place-card").count(), 3);
        assert.ok((await page.title()).includes("ضعت بين الحارات"));
        await page.goBack();
        await page.locator('[data-act="interest-focus"]').first().waitFor();
      },
    );
    await check(
      "story entrances filter the existing catalogue by canonical interest",
      async () => {
        await page
          .locator('[data-act="interest-focus"][data-tag="حرف"]')
          .click();
        assert.equal(await page.locator("#tag").inputValue(), "حرف");
        assert.equal(
          await page.locator(".heritage-piece").count(),
          activeSites.filter((s) => s.tags.includes("حرف")).length,
        );
        await page.locator("#tag").selectOption("");
      },
    );
    await check(
      "Arabic city and interest filters preserve canonical values",
      async () => {
        await page.locator("#city").selectOption(catalogue.cities[1].id);
        assert.equal(await page.locator(".heritage-piece").count(), 3);
        await page.locator("#tag").selectOption("حرف");
        assert.equal(await page.locator(".heritage-piece").count(), 1);
        await page.locator("#city").selectOption("");
        await page.locator("#tag").selectOption("");
      },
    );
    await check(
      "a suggested description recovers after a failed model download",
      async () => {
        const idea = page.locator('[data-suggest="شغل الزجاج اليدوي"]');
        await page.route("**/semantic-model.bin", route => route.abort(), { times: 1 });
        await idea.click();
        await page.locator("#count").filter({ hasText: "تعذّر تحميل البحث" }).waitFor();
        assert.match(await page.locator("#count").innerText(), /اضغط على اقتراح/);
        await idea.click();
        await page.locator("#cards .heritage-piece h3").first().waitFor();
        assert.equal(await page.locator("#cards .heritage-piece h3").first().innerText(), "سوق القزازين");
        await page.locator("#search").fill("");
      },
    );
    await check(
      "empty search can recover without losing catalogue navigation",
      async () => {
        for (const query of ["!!!", "موقع ديني في الخليل"]) {
          await page.locator("#search").fill(query);
          await page.locator("#cards .gallery-empty").waitFor();
          assert.equal(await page.locator(".heritage-piece").count(), 0);
          assert.equal(await page.locator("#discovery-walk a").count(), 0);
        }
        await page.locator("#search").fill("");
        assert.equal(await page.locator(".heritage-piece").count(), activeSites.length);
      },
    );
    await check(
      "field notes preserve filters, destinations and layout across navigation",
      async () => {
        const notes = page.locator(
          '[data-act="gallery-view"][data-mode="notebook"]',
        );
        await notes.focus();
        await page.keyboard.press("Enter");
        assert.equal(await notes.getAttribute("aria-pressed"), "true");
        assert.equal(
          await page.locator("#cards").getAttribute("data-layout"),
          "notebook",
        );
        await page.locator("#city").selectOption(catalogue.cities[1].id);
        assert.equal(await page.locator(".heritage-piece").count(), 3);
        const target = await page
          .locator(".heritage-piece")
          .first()
          .getAttribute("href");
        await page.locator(".heritage-piece").first().click();
        await page.locator(".facts").waitFor();
        assert.ok(page.url().endsWith(target));
        await page.locator(".brand").click();
        await page.locator("#cards").waitFor();
        assert.equal(
          await page.locator("#cards").getAttribute("data-layout"),
          "notebook",
        );
        await page
          .locator('[data-act="gallery-view"][data-mode="gallery"]')
          .click();
        assert.equal(await page.locator(".heritage-piece").count(), activeSites.length);
      },
    );
    await check(
      "scroll chapters update the pinned city photograph and filter actual sites",
      async () => {
        const chapter = page.locator("[data-city-chapter]").nth(1),
          id = await chapter.getAttribute("data-city-chapter");
        await chapter.scrollIntoViewIfNeeded();
        await page.waitForFunction(
          (id) =>
            document.querySelector("[data-city-image].is-active").dataset
              .cityImage === id,
          id,
        );
        await chapter.locator('[data-act="city-focus"]').click();
        assert.equal(await page.locator("#city").inputValue(), id);
        assert.equal(
          await page.locator(".heritage-piece").count(),
          activeSites.filter((s) => s.city_id === id).length,
        );
      },
    );
    await check("French, Spanish and German keep the selected language and find translated names", async () => {
      for (const [language, name] of [
        ["fr", "Basilique de la Nativité"],
        ["es", "Iglesia de la Natividad"],
        ["de", "Geburtskirche"],
      ]) {
        await page.locator("#language").selectOption(language);
        await page.reload();
        await page.locator(".heritage-piece").first().waitFor();
        assert.equal(await page.locator("#language").inputValue(), language);
        assert.equal(await page.locator("html").getAttribute("lang"), language);
        assert.equal(await page.locator("html").getAttribute("dir"), "ltr");
        await page.locator("#search").fill(name);
        await page.locator("#cards").getByRole("heading", { name, exact: true }).waitFor();
        assert.equal(await page.locator("#cards .heritage-piece h3").first().textContent(), name);
      }
    });
    await check(
      "English switch persists and allows English searches",
      async () => {
        await page.locator("#language").selectOption("en");
        await page.getByRole("searchbox", { name: "Find a place" }).fill("Nativity");
        await page.locator("#cards").getByRole("heading", { name: "Church of the Nativity", exact: true }).waitFor();
        assert.equal(await page.locator(".heritage-piece").count(), 1);
        assert.equal(await page.locator("html").getAttribute("dir"), "ltr");
        await page.reload();
        await page.locator(".heritage-piece").first().waitFor();
        assert.equal(await page.locator("html").getAttribute("lang"), "en");
      },
    );
    await capture("heritage-home-en.png");
    await check(
      "gallery opens existing site detail route and preserves visitor review text",
      async () => {
        await page.locator(".heritage-piece").first().click();
        await page.locator(".facts").waitFor();
        assert.ok(page.url().includes("#/site/"));
        assert.equal(
          await page.locator(".review p").textContent(),
          "حرف وعمارة — رأي الزائر كما كُتب",
        );
      },
    );
    await check(
      "place page shows a miss, then a hit after reading again in place",
      async () => {
        const id = catalogue.sites[7]._id;
        await page.goto(origin + "#/site/" + id);
        await page.waitForFunction(
          (id) =>
            document.querySelector('[data-act="reread"]')?.dataset.id === id,
          id,
        );
        assert.equal(
          await page.locator(".cache-state").getAttribute("data-status"),
          "miss",
        );
        await page.locator('[data-act="reread"]').click();
        await page.locator('.cache-state[data-status="hit"]').waitFor();
        assert.deepEqual(
          await page.locator(".read-log code").allTextContents(),
          ["miss", "hit"],
        );
        assert.equal(
          await page.evaluate(() => document.activeElement.dataset.act),
          "reread",
        );
        const home = catalogue.sites[0]._id;
        await page.goto(origin + "#/site/" + home);
        await page.waitForFunction(
          (id) =>
            document.querySelector('[data-act="reread"]')?.dataset.id === id,
          home,
        );
      },
    );
    await check(
      "booking survives sign-up and carries selected language and interests",
      async () => {
        await page
          .locator('[data-act="book"][data-kind="tours"]')
          .first()
          .click();
        await page.locator('[data-act="register"]').click();
        await page.locator('[name="name"]').fill("زائر التحقق");
        await page
          .locator('[name="email"]')
          .fill("interface-qa@example.invalid");
        await page.locator('[name="password"]').fill("Local-QA-Only-2026");
        await page.locator('[name="interest"][value="عمارة"]').check();
        await page.locator("#auth .primary").click();
        await page.locator("#booking").waitFor();
        const request = payloads.find((p) => p.url === "register").body;
        assert.equal(request.language, "en");
        assert.deepEqual(request.interests, ["عمارة"]);
        await page.locator("#booking .primary").click();
        await page.locator('[data-act="confirm"]').waitFor();
        assert.equal(bookings[0].status, "requested");
      },
    );
    await check(
      "requested → confirmed → completed → reviewed flow remains usable",
      async () => {
        await page.locator('[data-act="confirm"]').click();
        await page.locator('[data-act="complete"]').waitFor();
        await page.locator('[data-act="complete"]').click();
        await page.locator('[data-act="review"]').waitFor();
        await page.locator('[data-act="review"]').click();
        await page.locator("textarea").fill("حرف وعمارة — نص الزائر الأصلي");
        await page.locator("#rating .primary").click();
        await page.locator("dialog").waitFor({ state: "hidden" });
        assert.equal(bookings[0].status, "completed");
        assert.equal(bookings[0].rating, 5);
        // The passport also names its holder as visitor text; the review is the span.
        assert.equal(
          await page.locator("span[data-user-content]").textContent(),
          "حرف وعمارة — نص الزائر الأصلي",
        );
      },
    );
    await check(
      "visitor profile retains personal name and stored interests",
      async () => {
        await page.locator("#account").click();
        assert.equal(
          await page.locator(".profile-name").textContent(),
          "زائر التحقق",
        );
        assert.ok(
          (await page.locator(".profile-details").textContent()).includes(
            "Architecture",
          ),
        );
        await page.locator("#close").click();
      },
    );
    await check(
      "guesthouse tab supports keyboard selection and scheduled stays",
      async () => {
        await page.locator('[data-section="experiences"]').click();
        await page.locator("#toursTab").focus();
        await page.keyboard.press("End");
        assert.equal(
          await page.locator("#staysTab").getAttribute("aria-selected"),
          "true",
        );
        await page.locator('#staysPanel [data-act="book"]').first().click();
        await page.locator('[name="mode"]').selectOption("scheduled");
        assert.equal(
          await page.locator('[name="at"]').getAttribute("required"),
          "",
        );
        await page.locator('[name="at"]').fill("2027-12-01T10:00");
        await page.locator('[name="departure"]').fill("2027-12-03T10:00");
        await page.locator("#booking .primary").click();
        await page.locator('[data-act="cancel"]').first().waitFor();
        const sent = payloads.filter((p) => p.url === "bookings").at(-1).body;
        assert.equal(sent.kind, "guesthouses");
        assert.ok(new Date(sent.departure) > new Date(sent.at));
        await page.locator('[data-act="cancel"]').first().click();
        await page.locator('[data-act="keep"]').click();
        await page.locator("dialog").waitFor({ state: "hidden" });
        assert.equal(bookings[0].status, "requested");
        await page.locator('[data-act="cancel"]').first().click();
        await page.locator('[data-act="cancel-now"]').click();
        await page.waitForFunction(
          () => !document.querySelector('[data-act="cancel"]'),
        );
        assert.equal(bookings[0].status, "cancelled");
      },
    );
    await check(
      "booking filters, progress and recommendations match the records",
      async () => {
        assert.equal(await page.locator(".booking-card:visible").count(), 2);
        await page
          .locator('[data-act="booking-filter"][data-id="cancelled"]')
          .click();
        assert.equal(await page.locator(".booking-card:visible").count(), 1);
        assert.equal(await page.locator(".cancel-line:visible").count(), 1);
        await page.locator('[data-act="booking-filter"][data-id=""]').click();
        assert.equal(await page.locator(".steps .is-done").count(), 4);
        assert.equal(await page.locator(".place-card").count(), 1);
      },
    );
    const setLanguage = async (lang) => {
      if ((await page.locator("html").getAttribute("lang")) !== lang) {
        await page.locator("#language").selectOption(lang);
        await page.waitForFunction(
          () =>
            document.getElementById("view").getAttribute("aria-busy") ===
            "false",
        );
      }
    };
    const go = async (hash) => {
      await page.goto(origin + hash);
      await page.waitForFunction(
        () =>
          document.getElementById("view").getAttribute("aria-busy") === "false",
      );
    };
    for (const lang of ["en", "ar"])
      for (const width of [320, 390, 768, 1440]) {
        await check(
          "responsive " +
            lang +
            " at " +
            width +
            "px on home, site, bookings and analytics",
          async () => {
            await page.setViewportSize({ width, height: 900 });
            await setLanguage(lang);
            for (const hash of [
              "#/",
              "#/site/" + catalogue.sites[0]._id,
              "#/bookings",
              "#/analytics",
              "#/plan",
              "#/compare",
            ]) {
              await go(hash);
              const size = await page.evaluate(() => ({
                scroll: document.documentElement.scrollWidth,
                client: document.documentElement.clientWidth,
              }));
              assert.ok(
                size.scroll <= size.client + 1,
                hash + " overflows " + JSON.stringify(size),
              );
              if (hash === "#/") {
                await page
                  .locator('[data-act="gallery-view"][data-mode="notebook"]')
                  .click();
                assert.ok(
                  await page.evaluate(
                    () =>
                      document.documentElement.scrollWidth <= innerWidth + 1,
                  ),
                  "Field notes overflow at " + width + "px " + lang,
                );
                await page
                  .locator('[data-act="gallery-view"][data-mode="gallery"]')
                  .click();
                const gap = await page.evaluate(
                  () =>
                    document
                      .querySelector(".hero-bottom")
                      .getBoundingClientRect().top -
                    document
                      .querySelector(".hero-content .button-light")
                      .getBoundingClientRect().bottom,
                );
                assert.ok(
                  gap >= 10,
                  "Hero action overlaps its caption at " + width + "px " + lang,
                );
              }
            }
          },
        );
      }
    const scrollTo = (top) =>
      page.evaluate(
        (y) => window.scrollTo({ top: y, behavior: "instant" }),
        top,
      );
    await check(
      "the opening photograph pulls back into a card as it is scrolled away",
      async () => {
        await page.setViewportSize({ width: 1440, height: 900 });
        await setLanguage("ar");
        await go("#/");
        const progress = () =>
          page
            .locator(".cinema-hero")
            .evaluate((el) => Number(el.style.getPropertyValue("--hp")));
        assert.equal(await progress(), 0);
        await scrollTo(
          await page.locator(".cinema-hero").evaluate((el) => el.offsetHeight),
        );
        await page.waitForFunction(() =>
          document.querySelector(".cinema-hero.is-arch"),
        );
        assert.equal(await progress(), 1);
        await scrollTo(0);
        await page.waitForFunction(
          () => !document.querySelector(".cinema-hero.is-arch"),
        );
        assert.equal(
          (await page.locator(".hero-title").textContent()).replace(/\s/g, ""),
          "هنا،تستمرّالحكاية.",
        );
      },
    );
    await check(
      "the manifesto lights with the reader's scrolling and keeps its text",
      async () => {
        const section = page.locator(".manifesto"),
          top = await section.evaluate(
            (el) => el.getBoundingClientRect().top + scrollY,
          );
        await scrollTo(top - 300);
        await page.waitForTimeout(150);
        assert.equal(await page.locator(".manifesto .is-lit").count(), 0);
        await scrollTo(top + 900);
        await page.waitForFunction(
          () => !document.querySelector(".manifesto p span:not(.is-lit)"),
        );
        assert.ok(
          (await section.locator(".manifesto-lead").textContent()).startsWith(
            "على هذه الأرض ما يستحق الحياة",
          ),
        );
        // Headings are split between lines only; every word stays whole.
        assert.ok(
          (await page.locator("#cities .section-title").textContent()).includes(
            "عوالم من الحكايات.",
          ),
        );
      },
    );
    await check(
      "back returns to the reader's place and links start at the top",
      async () => {
        await scrollTo(2600);
        await page.evaluate(() => (location.hash = "/plan"));
        await page.locator(".plan-page").waitFor();
        assert.equal(await page.evaluate(() => window.scrollY), 0);
        await page.goBack();
        await page.locator(".hero-stage").waitFor();
        await page.waitForFunction(() => Math.abs(window.scrollY - 2600) < 3);
        await page.evaluate(() => (location.hash = "/analytics"));
        await page.locator(".panel").first().waitFor();
        assert.equal(await page.evaluate(() => window.scrollY), 0);
      },
    );
    await check(
      "place relations draw the graph links returned with the page",
      async () => {
        await go("#/site/" + catalogue.sites[0]._id);
        const same = catalogue.sites.filter(
          (s) => s.city_id === catalogue.sites[0].city_id,
        ).length;
        assert.equal(
          await page.locator(".relations .tie-near").count(),
          same - 1,
        );
        assert.equal(
          await page.locator(".relations .tie-guide").count(),
          catalogue.guides.length,
        );
      },
    );
    await check(
      "mobile navigation opens, follows a route and closes",
      async () => {
        await page.setViewportSize({ width: 390, height: 900 });
        await go("#/");
        await page.locator("#menuToggle").click();
        assert.equal(
          await page.locator("#menuToggle").getAttribute("aria-expanded"),
          "true",
        );
        await page.locator('#mainNav a[href="#/analytics"]').click();
        await page.locator(".rank").first().waitFor();
        assert.equal(
          await page.locator("#menuToggle").getAttribute("aria-expanded"),
          "false",
        );
      },
    );
    await check(
      "reduced motion reveals content and disables animation and parallax",
      async () => {
        await page.emulateMedia({ reducedMotion: "reduce" });
        await go("#/");
        assert.equal(
          await page
            .locator("body")
            .evaluate((el) => el.classList.contains("motion-ready")),
          false,
        );
        assert.equal(
          await page
            .locator(".hero-title")
            .evaluate((el) => getComputedStyle(el).animationName),
          "none",
        );
        assert.equal(
          await page
            .locator(".hero-stage")
            .evaluate(
              (el) => el.offsetHeight === el.firstElementChild.offsetHeight,
            ),
          true,
        );
        assert.equal(
          await page
            .locator(".manifesto-lead")
            .evaluate((el) => getComputedStyle(el).color),
          "rgb(25, 25, 25)",
        );
        await page.locator("#explore").scrollIntoViewIfNeeded();
        assert.equal(
          await page
            .locator(".hero-visual img.is-active")
            .evaluate((el) => getComputedStyle(el).transform),
          "none",
        );
      },
    );
    await check(
      "photography credits open without changing the route",
      async () => {
        const before = page.url();
        await page.locator('a[href="#photoCredits"]').click();
        assert.equal(
          await page.locator("#photoCredits").getAttribute("open"),
          "",
        );
        assert.equal(page.url(), before);
      },
    );
    await check(
      "reading cue follows scrolling and back-to-top returns to the beginning",
      async () => {
        await page.locator('[data-act="top"]').click();
        await page.waitForFunction(() => window.scrollY === 0);
        await page.waitForFunction(
          () =>
            document.getElementById("readingProgress").getBoundingClientRect()
              .width < 1,
        );
        await page.locator("#experiences").scrollIntoViewIfNeeded();
        await page.waitForFunction(
          () =>
            document.getElementById("readingProgress").getBoundingClientRect()
              .width > 1,
        );
      },
    );
    await check(
      "active filter chips clear one filter or all of them",
      async () => {
        await go("#/");
        await page.locator("#city").selectOption(catalogue.cities[1].id);
        await page.locator("#search").fill("no-such-place");
        assert.equal(await page.locator("#activeFilters button").count(), 3);
        await page
          .locator('#activeFilters [data-act="clear-filter"][data-id="search"]')
          .click();
        assert.equal(await page.locator(".heritage-piece").count(), 3);
        await page.locator("#activeFilters .clear-all").click();
        assert.equal(await page.locator(".heritage-piece").count(), activeSites.length);
        assert.equal(await page.locator("#activeFilters").isHidden(), true);
      },
    );
    await check(
      "insight figures use a face with numerals and expose a data table",
      async () => {
        await go("#/analytics");
        const figure = page.locator(".satisfaction .figure");
        assert.equal((await figure.textContent()).trim(), "٧٥٪");
        // Madinet Al Bat has blank numerals; a figure set in it is invisible.
        assert.ok(
          !(await figure.evaluate((el) => getComputedStyle(el).fontFamily))
            .split(",")[0]
            .includes("Madinet"),
        );
        assert.equal(await page.locator(".column").count(), 2);
        await page.locator(".chart-table summary").click();
        assert.equal(await page.locator(".chart-table tbody tr").count(), 2);
      },
    );
    await check(
      "an expired session returns to the sign-in gate, not a dead end",
      async () => {
        expireSession = true;
        await go("#/bookings");
        await page.locator('#view [data-act="login"]').waitFor();
        expireSession = false;
        await page.reload();
        await page.locator(".booking-card").first().waitFor();
      },
    );
    await check(
      "losing the session store keeps the catalogue and recovers in place",
      async () => {
        failSession = true;
        await go("#/");
        await page.reload();
        await page.locator(".heritage-piece").first().waitFor();
        assert.equal(await page.locator(".heritage-piece").count(), activeSites.length);
        assert.equal(await page.locator("#notice").isVisible(), true);
        failSession = false;
        await page.locator('#notice [data-act="retry-session"]').click();
        await page.locator("#notice").waitFor({ state: "hidden" });
        assert.ok(
          (await page.locator("#account").textContent()).includes(
            "زائر التحقق",
          ),
        );
      },
    );
    await check(
      "the register dates only places with a completed booking",
      async () => {
        await go("#/bookings");
        // The register is a passport: one stamp slot per place, inked only by a completed booking.
        assert.equal(await page.locator(".stamp-slot").count(), catalogue.sites.length);
        const visited = new Set(
          bookings.filter((b) => b.status === "completed").map((b) => b.site_id),
        );
        assert.equal(
          await page.locator(".stamp-slot.is-stamped").count(),
          visited.size,
        );
      },
    );
    await check(
      "the network links catalogue records and opens a place",
      async () => {
        await go("#/analytics");
        assert.equal(
          await page.locator("#network .link").count(),
          catalogue.sites.length + catalogue.tours.length,
        );
        const guide = catalogue.guides[1]._id;
        await page.locator(`#network [data-node="${guide}"]`).focus();
        assert.equal(
          await page.locator("#network .link.is-lit").count(),
          catalogue.tours.filter((o) => o.guide_id === guide).length,
        );
        await page
          .locator(`#network [data-node="${catalogue.sites[2]._id}"]`)
          .focus();
        await page.keyboard.press("Enter");
        await page.locator(".facts").waitFor();
        assert.ok(page.url().includes(catalogue.sites[2]._id));
      },
    );
    await check(
      "the index layout lists every place and opens one by keyboard",
      async () => {
        await go("#/");
        await page
          .locator('[data-act="gallery-view"][data-mode="index"]')
          .click();
        assert.equal(
          await page.locator("#cards").getAttribute("data-layout"),
          "index",
        );
        assert.equal(await page.locator(".heritage-piece:visible").count(), activeSites.length);
        await page.locator(".heritage-piece").nth(4).focus();
        await page.keyboard.press("Enter");
        await page.locator(".facts").waitFor();
        assert.ok(page.url().includes(catalogue.sites[4]._id));
        await go("#/");
        await page
          .locator('[data-act="gallery-view"][data-mode="gallery"]')
          .click();
      },
    );
    await check(
      "the route sheet orders stops, totals chosen tours and survives a reload",
      async () => {
        const [first, second] = [catalogue.sites[0]._id, catalogue.sites[3]._id];
        await go("#/site/" + first);
        await page.locator('.place-tools [data-journey="toggle"]').click();
        await go("#/plan");
        assert.equal(await page.locator(".route-stop").count(), 1);
        const step = page.locator("[data-walk-step]");
        assert.equal(await step.isDisabled(), true);
        await page.locator('[data-endpoint="origin"]').fill("مدخل السوق");
        await page.locator('[data-endpoint="destination"]').fill("ساحة السوق");
        const mapUrl = async () => new URL(await page.locator(".walk-map-links a").getAttribute("href"));
        const directions = await mapUrl();
        assert.equal(directions.hostname, "www.google.com");
        assert.equal(directions.searchParams.get("travelmode"), "walking");
        assert.ok(directions.searchParams.get("origin").startsWith("مدخل السوق"));
        assert.ok(directions.searchParams.get("destination").startsWith("ساحة السوق"));
        await step.click();
        await page.reload();
        await page.locator(".walk-checkpoints").waitFor();
        assert.equal(await step.textContent(), "وصلت إلى النهاية");
        await step.click();
        assert.equal(await page.locator(".walk-progress [role=status]").textContent(), "اكتمل المسار");

        await page.locator(`[data-journey="pick"][data-id="${second}"]`).check();
        assert.equal(await page.locator(".route-stop").count(), 2);
        assert.equal(await page.locator(".route-transfer").count(), 1);
        assert.equal(await page.locator(".walk-progress [role=status]").textContent(), "");
        // The Old City of Hebron and the Church of the Nativity have explicit walking pins.
        const pinned = (await mapUrl()).searchParams;
        assert.equal(pinned.get("origin"), "31.5246969,35.108797");
        assert.equal(pinned.get("destination"), "31.7043034,35.2075288");

        const offer = catalogue.tours.find((o) => o.site_ids.includes(second));
        await page
          .locator(`select[data-journey="tour"][data-id="${second}"]`)
          .selectOption(offer._id);
        const stored = () =>
          page.evaluate(() => JSON.parse(localStorage.getItem("atlas-plan")));
        assert.equal((await stored()).stops[1].tour, offer._id);
        await page
          .locator(`button[data-journey="up"][data-id="${second}"]`)
          .click();
        assert.deepEqual(
          (await stored()).stops.map((x) => x.id),
          [second, first],
        );
        await page.reload();
        await page.locator(".route-stop").first().waitFor();
        assert.equal(await page.locator(".route-stop").count(), 2);
        const reordered = (await mapUrl()).searchParams;
        assert.equal(reordered.get("origin"), pinned.get("destination"));
        assert.equal(reordered.get("destination"), pinned.get("origin"));
        assert.equal(
          (await page.locator('#mainNav a[href="#/plan"]').getAttribute(
            "data-count",
          )),
          "٢",
        );
        await page.locator('[data-journey="empty"]').click();
        assert.equal(await page.locator(".route-stop").count(), 0);
        // A plan never becomes a booking request.
        assert.ok(!payloads.some((p) => p.body.stops));
      },
    );
    await check(
      "comparison reads two distinct places and keeps the choice in the address",
      async () => {
        await go("#/compare");
        assert.equal(await page.locator(".compare tbody tr").count(), 11);
        const side = page.locator('[data-journey="compare"][data-side="1"]');
        assert.equal(
          await side.locator("option").count(),
          catalogue.sites.length - 1,
        );
        await side.selectOption(catalogue.sites[7]._id);
        await page.waitForFunction(
          (id) =>
            document.querySelector('[data-journey="compare"][data-side="1"]')
              ?.value === id && location.hash.endsWith(id),
          catalogue.sites[7]._id,
        );
        await page.waitForFunction(
          () => document.activeElement.dataset.side === "1",
        );
      },
    );
    await check(
      "every photograph record names its photographer, licence and source",
      async () => {
        await go("#/site/" + catalogue.sites[0]._id);
        await page.locator(".photo-open").click();
        const seen = new Set();
        for (let i = 0; i < catalogue.sites.length; i++) {
          seen.add(await page.locator(".photo-record strong").textContent());
          assert.ok(
            (await page.locator(".photo-record bdi").textContent()).trim(),
          );
          assert.ok(
            await page
              .locator('.photo-record a[href^="https://commons.wikimedia.org"]')
              .count(),
          );
          await page.keyboard.press("ArrowLeft");
        }
        assert.equal(seen.size, catalogue.sites.length);
        await page.locator("#close").click();
        await page.locator("#account").click();
        assert.equal(
          await page
            .locator("dialog")
            .evaluate((el) => el.classList.contains("is-wide")),
          false,
        );
        await page.locator("#close").click();
      },
    );
    await check("the footer indexes every catalogue place", async () => {
      assert.equal(
        await page.locator('.footer-index a[href^="#/site/"]').count(),
        catalogue.sites.length,
      );
    });
    await check("logout restores the bookings sign-in gate", async () => {
      await page.locator("#account").click();
      await page.locator('[data-act="logout"]').click();
      await page.locator("dialog").waitFor({ state: "hidden" });
      await go("#/bookings");
      assert.equal(await page.locator('[data-act="login"]').count(), 1);
    });
    await check("no runtime or content-security errors", async () => {
      assert.deepEqual(errors, []);
      assert.deepEqual(cspErrors, []);
    });
    await check(
      "catalogue outage provides a working retry without fabricated fallback data",
      async () => {
        await go("#/");
        failCatalogue = true;
        await page.reload();
        await page.locator(".page-error").waitFor();
        assert.equal(await page.locator(".heritage-piece").count(), 0);
        failCatalogue = false;
        await page.locator('[data-act="retry"]').click();
        await page.locator(".heritage-piece").first().waitFor();
        assert.equal(await page.locator(".heritage-piece").count(), activeSites.length);
      },
    );
    if (screenshots) {
      await page.setViewportSize({ width: 390, height: 900 });
      await setLanguage("ar");
      await go("#/");
      await capture("heritage-mobile-ar.png");
      await page.setViewportSize({ width: 1440, height: 1000 });
      await go("#/");
      await page.locator(".heritage-piece").first().scrollIntoViewIfNeeded();
      await page
        .locator(".heritage-piece img")
        .first()
        .evaluate((image) => image.decode());
      await page.evaluate(async () => {
        await Promise.all(
          document.getAnimations().map((a) => a.finished.catch(() => {})),
        );
      });
      await page.screenshot({
        path: path.join(screenshots, "heritage-gallery-ar.png"),
      });
    }
    console.log(
      JSON.stringify({
        passed,
        mode: "isolated API fixtures; real static server and CSP",
        screenshots: screenshots || null,
      }),
    );
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
