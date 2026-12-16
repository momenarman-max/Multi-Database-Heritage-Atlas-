"use strict";
/* Visitor tools: a route sheet, a side-by-side comparison, photograph records and citations.
 * The route sheet stays in this browser; everything else reads existing records. */
const Journey = (() => {
  const t = (ar, en) => UI.t(ar, en);
  /* Drawn, because the English pass removes arrow characters from text. */
  const glyph = (d) =>
    `<svg viewBox="0 0 20 20" width="20" height="20" aria-hidden="true" focusable="false"><path d="${d}"/></svg>`;

  /* Route sheet */
  const KEY = "atlas-plan",
    LENGTHS = [60, 90, 120];
  let plan = { start: "09:00", minutes: 90, stops: [] };
  try {
    const saved = JSON.parse(localStorage.getItem(KEY));
    if (saved && Array.isArray(saved.stops))
      plan = {
        start: /^([01]\d|2[0-3]):[0-5]\d$/.test(saved.start)
          ? saved.start
          : "09:00",
        minutes: LENGTHS.includes(saved.minutes) ? saved.minutes : 90,
        stops: saved.stops
          .filter((s) => s && typeof s.id === "string")
          .map((s) => ({ id: s.id, tour: String(s.tour || "") })),
      };
  } catch (_) {
    /* A damaged sheet starts empty. */
  }
  function keep() {
    try {
      localStorage.setItem(KEY, JSON.stringify(plan));
    } catch (_) {
      /* The sheet still works for this visit. */
    }
    count();
  }
  function count() {
    const link = document.querySelector('#mainNav a[href="#/plan"]');
    if (!link) return;
    if (plan.stops.length) link.dataset.count = UI.number(plan.stops.length);
    else delete link.dataset.count;
  }
  const planned = (id) => plan.stops.some((s) => s.id === id);
  function toggle(id) {
    if (planned(id)) plan.stops = plan.stops.filter((s) => s.id !== id);
    else plan.stops.push({ id, tour: "" });
    keep();
  }
  function planButton(id) {
    const on = planned(id);
    return `<button type="button" class="plan-toggle" data-journey="toggle" data-id="${esc(id)}" aria-pressed="${on}">${on ? t("في مسارك", "On your route") : t("أضف إلى المسار", "Add to route")}</button>`;
  }

  // Key progress by the ordered stops so changing a route starts a separate walk.
  // Star Street, Bethlehem: OSM way 339905696 and node 6082738485.
  const starStreet = "00000000-0000-0000-0000-0000001e8485";
  const starPoints = new Map([
    ["دوار العمل الكاثوليكي", "31.7091353,35.2044513"],
    ["قوس الزرارة", "31.7055553,35.2041782"],
  ]);
  const walks = new Map();
  function walkState(key) {
    if (!walks.has(key)) {
      let saved = {};
      try { saved = JSON.parse(localStorage.getItem("atlas-walk:" + key)) || {}; } catch (_) {}
      if (key === starStreet && !saved.origin && !saved.destination) {
        [saved.origin, saved.destination] = starPoints.keys();
      }
      walks.set(key, {
        status: ["active", "done"].includes(saved.status) ? saved.status : "ready",
        origin: typeof saved.origin === "string" ? saved.origin : "",
        destination: typeof saved.destination === "string" ? saved.destination : "",
      });
    }
    return walks.get(key);
  }
  // Walking points along Hebron's Qazzazin St (OpenStreetMap way 37159358).
  // Text-only directions can resolve to a mosque and the Old City in Tira.
  const walkPins = new Map([
    ["00000000-0000-0000-0000-0000001e848d", "31.7780,35.2354"], // Dome of the Rock
    ["00000000-0000-0000-0000-0000001e848e", "31.7775,35.2306"], // Old City of Jerusalem
    ["00000000-0000-0000-0000-0000001e848f", "31.781639,35.230500"], // Damascus Gate
    ["00000000-0000-0000-0000-0000001e8490", "31.78417,35.23611"], // Palestine Archaeological Museum
    [starStreet, starPoints.get("دوار العمل الكاثوليكي")],
    ["00000000-0000-0000-0000-0000001e8484", "31.7043034,35.2075288"], // Nativity
    ["00000000-0000-0000-0000-0000001e8482", "31.525172,35.1061831"], // market area
    ["00000000-0000-0000-0000-0000001e8481", "31.5246969,35.108797"], // inside the Old City
  ]);
  function walkControls(sites) {
    if (!sites.length) return "";
    const key = sites.map(s => s._id).join(",");
    const state = walkState(key);
    const names = sites.map(s => s.name_ar + ", " + city(s.city_id));
    const single = sites.length === 1;
    const ready = state.status === "ready";
    const fields = [
      ["origin", t("نقطة البداية", "Start point"), names[0]],
      ["destination", t("نقطة النهاية", "End point"), names.at(-1)],
    ];
    const endpoints = fields.map(([field, label, place]) => {
      if (!single) return `<p><strong>${label}</strong> · ${esc(place)}</p>`;
      return `<label>${label}<input data-endpoint="${field}" maxlength="120" value="${esc(state[field])}" placeholder="${t("اسم المَعلم أو المدخل", "Landmark or entrance")}"${ready ? "" : " readonly"}></label>`;
    }).join("");
    const places = single
      ? [state.origin, state.destination].map(value => {
          const place = value.trim();
          if (key === starStreet && starPoints.has(place)) return starPoints.get(place);
          return place ? place + ", " + names[0] : "";
        })
      : sites.map((site, i) => walkPins.get(site._id) ?? names[i]);
    const valid = !single || (places.every(Boolean) && places[0] !== places[1]);
    const links = [];
    if (valid) {
      // Google Maps on mobile supports three intermediate waypoints per link.
      for (let i = 0; i < places.length - 1; i += 4) {
        const leg = places.slice(i, i + 5);
        const params = new URLSearchParams({api: "1", origin: leg[0], destination: leg.at(-1), travelmode: "walking"});
        if (leg.length > 2) params.set("waypoints", leg.slice(1, -1).join("|"));
        const label = places.length > 5 ? names[i] + " → " + names[i + leg.length - 1] : t("اعرض المسار على خرائط Google", "View route on Google Maps");
        links.push(`<a class="under" target="_blank" rel="noopener noreferrer" href="https://www.google.com/maps/dir/?${esc(params.toString())}">${esc(label)}</a>`);
      }
    }
    const status = state.status === "active" ? t("المسار جارٍ", "Walk in progress") : state.status === "done" ? t("اكتمل المسار", "Walk completed") : "";
    const action = ready ? t("بدأت المسار", "Start walk") : state.status === "active" ? t("وصلت إلى النهاية", "Finish walk") : t("ابدأ من جديد", "Reset walk");
    return `<section class="walk-checkpoints" data-walk="${esc(key)}"><h3>${t("تتبّع المسار", "Track your walk")}</h3>${single ? `<p>${t("حدّد مَعلمَين مختلفين داخل المكان لعرض اتجاهات المشي.", "Enter two different landmarks at this place for walking directions.")}</p>` : ""}<div class="walk-endpoints">${endpoints}</div><div class="walk-map-links">${links.join(" ")}</div><div class="walk-progress"><button type="button" class="button-olive" data-walk-step${valid ? "" : " disabled"}>${action}</button> <span role="status">${status}</span></div></section>`;
  }
  function updateWalk(box, step) {
    const key = box.dataset.walk;
    const state = walkState(key);
    for (const input of box.querySelectorAll("[data-endpoint]")) state[input.dataset.endpoint] = input.value;
    if (step) state.status = {ready: "active", active: "done", done: "ready"}[state.status];
    try { localStorage.setItem("atlas-walk:" + key, JSON.stringify(state)); } catch (_) {}
    const sites = key.split(",").map(id => item("sites", id));
    const next = document.createElement("template");
    next.innerHTML = walkControls(sites);
    const updated = next.content.firstElementChild;
    if (step) {
      UI.translate(updated);
      box.replaceWith(updated);
      updated.querySelector("[data-walk-step]").focus();
    } else {
      box.querySelector(".walk-map-links").replaceChildren(...updated.querySelector(".walk-map-links").childNodes);
      box.querySelector("[data-walk-step]").disabled = updated.querySelector("[data-walk-step]").disabled;
    }
  }
  document.addEventListener("input", event => {
    if (event.target.matches("[data-endpoint]")) updateWalk(event.target.closest("[data-walk]"), false);
  });
  document.addEventListener("click", event => {
    const button = event.target.closest("[data-walk-step]");
    if (button && !button.disabled) updateWalk(button.closest("[data-walk]"), true);
  });

  function clock(offset) {
    const [h, m] = plan.start.split(":").map(Number),
      time = new Date(2026, 0, 1, h, m + offset);
    return time.toLocaleTimeString(UI.locale(), {
      hour: "numeric",
      minute: "2-digit",
    });
  }
  const duration = (minutes) => {
    const hours = Math.floor(minutes / 60),
      rest = minutes % 60;
    const h = hours
      ? counted(
          hours,
          ["ساعة", "ساعتان", "ساعات", "ساعة"],
          ["hour", "hours"],
        )
      : "";
    const m = rest
      ? counted(
          rest,
          ["دقيقة", "دقيقتان", "دقائق", "دقيقة"],
          ["minute", "minutes"],
        )
      : "";
    return [h, m].filter(Boolean).join(t(" و", " "));
  };
  function page() {
    plan.stops = plan.stops.filter((s) => item("sites", s.id));
    const stops = plan.stops.map((s) => ({ ...s, site: item("sites", s.id) })),
      total = stops.reduce(
        (sum, s) => sum + (s.tour ? item("tours", s.tour)?.price_ils || 0 : 0),
        0,
      ),
      cities = new Set(stops.map((s) => s.site.city_id));
    const chooser = catalog.cities
      .map((c) => {
        const places = catalog.sites.filter((s) => s.city_id === c.id);
        return `<fieldset><legend>${esc(c.name)}</legend>${places
          .map(
            (s) =>
              `<label><input type="checkbox" data-journey="pick" data-id="${esc(s._id)}"${planned(s._id) ? " checked" : ""}><span>${esc(s.name_ar)}</span></label>`,
          )
          .join("")}</fieldset>`;
      })
      .join("");
    let previous = null;
    const rows = stops
      .map((s, i) => {
        const photo = destinationPhotos[s.site.name_ar],
          tours = catalog.tours.filter((o) => o.site_ids.includes(s.id)),
          change = previous && previous !== s.site.city_id;
        previous = s.site.city_id;
        const move = (act, label, shape, off) =>
          `<button type="button" data-journey="${act}" data-id="${esc(s.id)}" aria-label="${label}"${off ? " disabled" : ""}>${glyph(shape)}</button>`;
        return (
          (change
            ? `<li class="route-transfer">${t("انتقال إلى ", "Travel to ")}${esc(city(s.site.city_id))}</li>`
            : "") +
          `<li class="route-stop"><time>${clock(i * plan.minutes)}</time>${photo ? `<img src="/${photo[0]}" alt="" width="110" height="110" loading="lazy">` : "<span></span>"}<div><a href="${linkSite(s.id)}"><strong>${esc(s.site.name_ar)}</strong></a><small>${esc(city(s.site.city_id))} · ${esc(s.site.tags.join("، "))}</small>${
            tours.length
              ? `<label class="sr-only" for="tour-${i}">${t("جولة", "Tour")}</label><select id="tour-${i}" data-journey="tour" data-id="${esc(s.id)}"><option value="">${t("زيارة دون مرشد", "Visit without a guide")}</option>${tours
                  .map(
                    (o) =>
                      `<option value="${esc(o._id)}"${o._id === s.tour ? " selected" : ""}>${t("مع ", "With ")}${esc(item("guides", o.guide_id).name_ar)} · ${UI.number(o.price_ils)} شيكل</option>`,
                  )
                  .join("")}</select>`
              : `<small>${t("لا جولات مسجّلة هنا.", "No tours listed here.")}</small>`
          }</div><div class="route-move">${move("up", t("قدّم المحطة", "Move earlier"), "M4 12l6-6 6 6", i === 0)}${move("down", t("أخّر المحطة", "Move later"), "M4 8l6 6 6-6", i === stops.length - 1)}${move("toggle", t("احذف المحطة", "Remove stop"), "M5 5l10 10M15 5L5 15", false)}</div></li>`
        );
      })
      .join("");
    const figure = (label, value) =>
      `<div><dt>${label}</dt><dd>${value}</dd></div>`;
    return `<section class="section plan-page"><h1>${t("خطّط زيارتك", "Plan your visit")}</h1><p>${t("اختر الأماكن ورتّبها في ورقة مسار واحدة. تبقى الورقة في متصفحك، ولا تُنشئ حجزًا.", "Choose places and arrange them on one route sheet. The sheet stays in your browser and makes no booking.")}</p><div class="plan-layout"><form class="plan-choose" aria-label="${t("أماكن الأطلس", "Atlas places")}">${chooser}<a class="under" href="#/compare">${t("قارن بين مكانين", "Compare two places")}</a></form><div class="route-sheet" id="routeSheet"><header><h2>${t("ورقة المسار", "Route sheet")}</h2><div class="route-settings"><label>${t("البداية", "Start")}<input type="time" data-journey="start" value="${plan.start}" required></label><label>${t("لكل مكان", "Per place")}<select data-journey="minutes">${LENGTHS.map(
      (n) =>
        `<option value="${n}"${n === plan.minutes ? " selected" : ""}>${duration(n)}</option>`,
    ).join("")}</select></label></div></header>${
      stops.length
        ? `<ol class="route">${rows}</ol>${walkControls(stops.map(s => s.site))}<dl class="route-total">${figure(t("الأماكن", "Places"), UI.number(stops.length))}${figure(t("المدن", "Cities"), UI.number(cities.size))}${figure(t("وقت الزيارة", "Visit time"), duration(stops.length * plan.minutes))}${figure(t("الجولات المختارة", "Chosen tours"), UI.number(total) + " شيكل")}</dl><footer><small>${t("المواعيد تقديرية ولا تشمل وقت الانتقال بين الأماكن.", "Times are estimates and exclude travel between places.")}</small><div><button type="button" class="button-olive" data-journey="print">${t("اطبع الورقة", "Print the sheet")}</button><button type="button" class="secondary" data-journey="empty">${t("ورقة جديدة", "New sheet")}</button></div></footer>`
        : `<div class="empty-state"><h2>${t("مسارك يبدأ بمكان.", "A route begins with a place.")}</h2><p>${t("اختر مكانًا من القائمة ليظهر هنا.", "Choose a place from the list to see it here.")}</p></div>`
    }</div></div></section>`;
  }
  function redraw(focus) {
    if (location.hash !== "#/plan") return;
    const top = scrollY;
    view.innerHTML = page();
    UI.translate(view);
    scrollTo({ top, behavior: "instant" });
    const target = focus && view.querySelector(focus);
    if (target && !target.disabled) target.focus({ preventScroll: true });
  }

  /* Comparison: both records come from the same site endpoint as the place page. */
  function compareIds(path) {
    const ids = path.split("/").slice(2).map(decodeURIComponent);
    const a = ids[0] && item("sites", ids[0]) ? ids[0] : catalog.sites[0]._id;
    const b =
      ids[1] && item("sites", ids[1]) && ids[1] !== a
        ? ids[1]
        : catalog.sites.find((s) => s._id !== a)._id;
    return [a, b];
  }
  function compare(pair) {
    const [a, b] = pair,
      ids = pair.map((d) => d.MongoDB.site._id);
    const select = (side) =>
      `<label><span class="sr-only">${side ? t("المكان الثاني", "Second place") : t("المكان الأول", "First place")}</span><select data-journey="compare" data-side="${side}">${catalog.sites
        .filter((s) => s._id !== ids[1 - side])
        .map(
          (s) =>
            `<option value="${esc(s._id)}"${s._id === ids[side] ? " selected" : ""}>${esc(s.name_ar)}</option>`,
        )
        .join("")}</select></label>`;
    const column = (d, side) => {
      const s = d.MongoDB.site,
        photo = destinationPhotos[s.name_ar];
      return `<th scope="col">${select(side)}${photo ? `<a href="${linkSite(s._id)}"><img src="/${photo[0]}" alt="${esc(photo[1])}" width="600" height="400"></a>` : ""}</th>`;
    };
    const row = (label, read, measure) => {
      const values = measure ? pair.map(measure) : [],
        max = Math.max(...values, 0);
      return `<tr><th scope="row">${label}</th>${pair
        .map(
          (d, i) =>
            `<td data-label="${label}">${read(d)}${measure && max > 0 ? `<progress aria-hidden="true" max="${max}" value="${values[i]}"></progress>` : ""}</td>`,
        )
        .join("")}</tr>`;
    };
    const lowest = (d) =>
      d.MongoDB.tours.length
        ? Math.min(...d.MongoDB.tours.map((o) => o.price_ils))
        : null;
    const list = (names) =>
      esc(names.join("، ")) || t("لا يوجد", "None listed");
    return `<section class="section compare-page"><nav class="crumbs" aria-label="${t("مسار التنقل", "Breadcrumb")}"><a href="#/plan">${t("خطّط زيارتك", "Plan your visit")}</a></nav><h1>${t("مقارنة بين مكانين", "Two places, side by side")}</h1><p>${t("الأرقام من سجل الزيارات والتقييمات، والعروض من الكتالوج، والقرب من الرسم البياني.", "Figures come from the visit and review ledger, offers from the catalogue, and proximity from the graph.")}</p><div class="table-scroll" tabindex="0"><table class="compare"><thead><tr><td></td>${column(a, 0)}${column(b, 1)}</tr></thead><tbody>${row(t("المدينة", "City"), (d) => esc(city(d.MongoDB.site.city_id)))}${row(t("نوع التراث", "Heritage"), (d) => esc(d.MongoDB.site.tags.join("، ")))}${row(t("عن المكان", "About"), (d) => esc(d.MongoDB.site.description_ar))}${row(
      t("متوسط التقييم", "Average rating"),
      (d) =>
        d.PostgreSQL.stats.mean_rating
          ? stars(d.PostgreSQL.stats.mean_rating) +
            `<b class="figure">${UI.number(d.PostgreSQL.stats.mean_rating)}</b>`
          : "لا تقييمات",
    )}${row(
      t("زيارات مكتملة", "Completed visits"),
      (d) =>
        `<b class="figure">${UI.number(d.PostgreSQL.stats.visits)}</b>`,
      (d) => Number(d.PostgreSQL.stats.visits),
    )}${row(
      t("الجولات", "Tours"),
      (d) => `<b class="figure">${UI.number(d.MongoDB.tours.length)}</b>`,
      (d) => d.MongoDB.tours.length,
    )}${row(t("أقل سعر جولة", "Lowest tour price"), (d) =>
      lowest(d) === null
        ? "—"
        : `<b class="figure">${UI.number(lowest(d))}</b> شيكل`,
    )}${row(t("بيوت الضيافة", "Guesthouses"), (d) => list(d.MongoDB.guesthouses.map((h) => h.name_ar)))}${row(t("المرشدون", "Guides"), (d) => list(d.Neo4j.guides.map((g) => g.name)))}${row(t("أماكن قريبة", "Nearby"), (d) => list(d.Neo4j.nearby.map((n) => n.name)))}<tr><td></td>${pair.map((d) => `<td>${planButton(d.MongoDB.site._id)}</td>`).join("")}</tr></tbody></table></div></section>`;
  }

  /* Photograph records repeat the credits in the footer. */
  const commons = "https://commons.wikimedia.org/wiki/File:";
  const by4 = ["CC BY-SA 4.0", "https://creativecommons.org/licenses/by-sa/4.0/"];
  const records = {
    "dome-rock.jpg": ["Ludvig14", by4, "Jerusalem_DomeoftheRock_J65_%28cropped%29.JPG"],
    "jerusalem-old.jpg": ["Edmund Gall", ["CC BY-SA 2.0", "https://creativecommons.org/licenses/by-sa/2.0/"], "2014-06_East_Jerusalem_090_%2814936890061%29.jpg"],
    "damascus-gate.jpg": ["Berthold Werner", ["CC BY-SA 3.0", "https://creativecommons.org/licenses/by-sa/3.0/"], "Jerusalem_Damaskustor_BW_1.jpg"],
    "rockefeller-museum.jpg": ["Zachary Ka-Tsun Wong", by4, "Rockefeller_Museum_Courtyard.jpg"],
    "sebastia-theatre-4k.jpg": ["Bukvoed", ["CC BY 4.0", "https://creativecommons.org/licenses/by/4.0/"], "Sebastia-2-068.jpg"],
    "nativity.jpg": ["Bukvoed", ["CC BY 4.0", "https://creativecommons.org/licenses/by/4.0/"], "Bethlehem-Nativity-140.jpg"],
    "star-street.jpg": ["Omar Alamor", by4, encodeURIComponent("شارع_النجمة_في_بيت_لحم_بعد_إعادة_تأهيل_البلدة_القديمة.jpg")],
    "sahour-shepherds.jpg": ["Bukvoed", ["CC BY 4.0", "https://creativecommons.org/licenses/by/4.0/"], "Beit-Sahour-Shepherds-Catholic-056.jpg"],
    "great-mosque.jpg": ["عمرو بن كلثوم", by4, encodeURIComponent("صحن_الجامع_الكبير_في_نابلس.jpg")],
    "rumeida-olives.jpg": ["Paul Rich", ["CC BY 4.0", "https://creativecommons.org/licenses/by/4.0/"], encodeURIComponent("Paul_Rich,_Olive_Trees_on_Tel_Rumeida,_Hebron_(102).jpg")],
    "old-nablus-card.jpg": ["Fateen888", by4, "Nablus_alley_old_city.jpg"],
    "wakala-card.jpg": ["2 awatef roumiyeh", by4, encodeURIComponent("خان_الوكالة_نابلس.jpg")],
    "well-card.jpg": ["Granke", ["CC0 1.0", "https://creativecommons.org/publicdomain/zero/1.0/"], "Jacob%27s_well.jpg"],
    "hebron.jpg": ["Djampa", by4, "Hebron_Cave_of_the_Patriarchs.jpg"],
    "hebron-glass.jpg": ["FlightlessTofu", by4, "Hebron_glass_display.jpg"],
    "aqaba.jpg": [
      "Madosophy Ahmad",
      by4,
      encodeURIComponent("حارة_العقابة_في_الخليل_التاريخية.jpg"),
    ],
    "manger.jpg": ["Alexey Goral", by4, "Manger_Square.jpg"],
    "nablus-old.jpg": ["Mohammad Hijjawi", by4, "Nablus_old_city_24.jpg"],
    "nablus-street.jpg": ["Mohammad Hijjawi", by4, "Nablus_old_city_25.jpg"],
  };
  function viewer(id) {
    const order = catalog.sites.filter((s) => destinationPhotos[s.name_ar]),
      at = order.findIndex((s) => s._id === id);
    if (at < 0) return;
    const s = order[at],
      [file, caption] = destinationPhotos[s.name_ar],
      [author, licence, source] = records[file],
      go = (step) => order[(at + step + order.length) % order.length]._id,
      outside = 'target="_blank" rel="noopener noreferrer"';
    modal(
      t("سجل الصورة", "Photograph record"),
      `<figure class="photo-record"><img src="/${file}" alt="${esc(caption)}"><figcaption><strong>${esc(s.name_ar)}</strong><p>${esc(caption)}</p><dl><div><dt>${t("المصوّر", "Photographer")}</dt><dd><bdi data-user-content>${esc(author)}</bdi></dd></div><div><dt>${t("الترخيص", "Licence")}</dt><dd>${licence[1] ? `<a class="under" href="${licence[1]}" ${outside}>${licence[0]}</a>` : t("ملكية عامة", "Public domain")}</dd></div><div><dt>${t("المصدر", "Source")}</dt><dd><a class="under" href="${commons + source}" ${outside}>Wikimedia Commons</a></dd></div></dl><nav><button type="button" class="secondary" data-journey="photo" data-id="${go(-1)}">${t("السابقة", "Previous")}</button><span>${UI.number(at + 1)} / ${UI.number(order.length)}</span><button type="button" class="secondary" data-journey="photo" data-id="${go(1)}">${t("التالية", "Next")}</button></nav></figcaption></figure>`,
    );
    dialog.classList.add("is-wide");
  }
  function citation(s) {
    const day = UI.day(new Date()),
      place = UI.text(s.name_ar);
    return t(
      `أطلس التراث الفلسطيني، «${place}»، ${city(s.city_id)}. سجل المكان ${s._id}. اطُّلع عليه في ${day}.`,
      `Palestine Heritage Atlas, “${place}”, ${UI.text(city(s.city_id))}. Place record ${s._id}. Accessed ${day}.`,
    );
  }
  function tools(s) {
    return `<div class="place-tools">${planButton(s._id)}<a href="#/compare/${encodeURIComponent(s._id)}">${t("قارن بمكان آخر", "Compare with another place")}</a><button type="button" data-journey="cite" data-id="${esc(s._id)}">${t("انسخ استشهادًا", "Copy a citation")}</button></div>`;
  }
  const photoButton = (s) =>
    destinationPhotos[s.name_ar]
      ? `<button type="button" class="photo-open" data-journey="photo" data-id="${esc(s._id)}">${t("الصورة ومصدرها", "Photograph and source")}</button>`
      : "";

  async function copy(text) {
    try {
      await navigator.clipboard.writeText(text);
      UI.toast(t("نُسخ الاستشهاد.", "Citation copied."));
    } catch (_) {
      modal(
        t("استشهاد", "Citation"),
        `<p class="citation" data-user-content dir="auto">${esc(text)}</p>`,
      );
    }
  }
  document.addEventListener("click", (event) => {
    const b = event.target.closest("button[data-journey]");
    if (!b || b.disabled) return;
    const { journey: act, id } = b.dataset,
      index = plan.stops.findIndex((s) => s.id === id);
    if (act === "toggle") {
      const before = planned(id);
      toggle(id);
      if (location.hash === "#/plan")
        return redraw(`[data-journey="pick"][data-id="${id}"]`);
      b.setAttribute("aria-pressed", String(!before));
      b.textContent = before
        ? t("أضف إلى المسار", "Add to route")
        : t("في مسارك", "On your route");
      UI.toast(
        before
          ? t("حُذف من مسارك.", "Removed from your route.")
          : t("أضيف إلى مسارك.", "Added to your route."),
      );
    } else if (act === "up" || act === "down") {
      const to = index + (act === "up" ? -1 : 1);
      [plan.stops[index], plan.stops[to]] = [plan.stops[to], plan.stops[index]];
      keep();
      redraw(`button[data-journey="${act}"][data-id="${id}"]`);
    } else if (act === "empty") {
      plan.stops = [];
      keep();
      redraw('[data-journey="pick"]');
    } else if (act === "print") print();
    else if (act === "photo") viewer(id);
    else if (act === "cite") copy(citation(item("sites", id)));
  });
  document.addEventListener("change", (event) => {
    const field = event.target,
      { journey: act, id } = field.dataset || {};
    if (act === "pick") {
      toggle(id);
      redraw(`[data-journey="pick"][data-id="${id}"]`);
    } else if (act === "tour") {
      plan.stops.find((s) => s.id === id).tour = field.value;
      keep();
      redraw("#" + field.id);
    } else if (act === "start" || act === "minutes") {
      if (act === "start" && !field.value) return;
      if (act === "start") plan.start = field.value;
      else plan.minutes = Number(field.value);
      keep();
      redraw(`[data-journey="${act}"]`);
    } else if (act === "compare") {
      const ids = Array.from(
        view.querySelectorAll('[data-journey="compare"]'),
        (s) => s.value,
      );
      refocus = `[data-journey="compare"][data-side="${field.dataset.side}"]`;
      location.hash = "/compare/" + ids.map(encodeURIComponent).join("/");
    }
  });
  let refocus = "";
  function mount() {
    if (refocus) view.querySelector(refocus)?.focus({ preventScroll: true });
    refocus = "";
    count();
  }
  document.addEventListener("keydown", (event) => {
    if (!dialog.open || !dialog.classList.contains("is-wide")) return;
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    const buttons = dialog.querySelectorAll('[data-journey="photo"]'),
      forward = (event.key === "ArrowLeft") === (UI.language === "ar");
    buttons[forward ? 1 : 0]?.click();
  });
  return { walkControls, page, compare, compareIds, tools, photoButton, mount };
})();
