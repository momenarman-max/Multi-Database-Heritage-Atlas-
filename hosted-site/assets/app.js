"use strict";
const $ = (selector) => document.querySelector(selector);
const esc = (value) =>
  String(value ?? "").replace(
    /[&<>"']/g,
    (char) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        char
      ],
  );
const arabic = (value) => UI.number(value);
const date = (value) => UI.date(value);
const states = {
  requested: "قيد الطلب",
  confirmed: "مؤكد",
  completed: "مكتمل",
  cancelled: "ملغى",
};
let catalog,
  me,
  pending,
  sessionDown = false,
  revision = 0;
const view = $("#view"),
  dialog = $("dialog");
const item = (kind, id) =>
  catalog[kind].find((row) => row._id === id || row.id === id);
const city = (id) => item("cities", id)?.name || "";
const linkSite = (id) => "#/site/" + encodeURIComponent(id);
/* Two ways to search the places, loaded only when a visitor first types: by name or spelling (search.js), and
 * by the meaning of the description with a small embedding model (semantic-search.js). Both run in the browser. */
const searchIndexes = new Map();
let searchRevision = 0;
async function buildSearchIndex(mode, multilingual) {
  const { localizeResponse } = await import("./i18n.js");
  const searchCatalog = localizeResponse("catalog", catalog);
  if (mode === "meaning") {
    const { loadSemanticIndex } = await import("./semantic-search.js");
    if (multilingual) {
      searchCatalog.sites.forEach((site, index) => {
        site.semanticDescriptions.push(...UI.searchTranslations(catalog.sites[index].description_ar));
      });
    }
    return loadSemanticIndex(searchCatalog.sites.filter((site) => !site.archived));
  }
  const { createSiteSearch } = await import("./search.js");
  // Index the displayed names in every language so a switch never leaves a stale index.
  searchCatalog.sites.forEach((site, index) => {
    const original = catalog.sites[index];
    site.aliases.push(...[original.name_ar, city(original.city_id), ...original.tags]
      .flatMap(UI.searchTranslations));
  });
  const byName = await createSiteSearch(searchCatalog);
  return (query) => byName(query).map((site) => site._id);
}
async function api(path, data) {
  const options =
    data === undefined
      ? {}
      : {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(data),
        };
  const response = await fetch("/api/" + path, options),
    result = await response.json();
  if (!response.ok)
    throw Object.assign(
      Error(result.error || "تعذر تنفيذ الطلب. حاول مرة أخرى."),
      { status: response.status },
    );
  return result;
}
function modal(title, html) {
  dialog.className = "";
  $("#dialogTitle").textContent = UI.text(title);
  $("#panel").innerHTML = html;
  UI.translate($("#panel"));
  $(".error").textContent = "";
  if (!dialog.open) dialog.showModal();
}
function account() {
  $("#account").textContent = me
    ? me.name + UI.t(" · حسابي", " · My account")
    : UI.t("دخول الزوار", "Visitor sign in");
}
/* Counted nouns: Arabic agreement needs several forms, English two. */
function counted(n, ar, en) {
  n = Number(n);
  if (UI.language !== "ar")
    return (n === 0 && UI.language === "en" ? "No" : arabic(n)) + " " + UI.text(n === 1 ? en[0] : en[1]);
  if (n === 0) return "لا " + ar[2];
  if (n === 1) return ar[0];
  if (n === 2) return ar[1];
  const rest = n % 100;
  return arabic(n) + " " + (rest >= 3 && rest <= 10 ? ar[2] : ar[3]);
}
const toursCount = (n) =>
  counted(n, ["جولة واحدة", "جولتان", "جولات", "جولة"], ["tour", "tours"]);
const visitsCount = (n) =>
  counted(n, ["زيارة واحدة", "زيارتان", "زيارات", "زيارة"], ["visit", "visits"]);
const reviewsCount = (n) =>
  counted(
    n,
    ["تقييم واحد", "تقييمان", "تقييمات", "تقييمًا"],
    ["review", "reviews"],
  );
let starSequence = 0;
/* Partial stars need a gradient; presentation attributes keep the strict CSP intact. */
function stars(value) {
  const id = "star-fill-" + ++starSequence,
    share = Math.max(0, Math.min(1, Number(value) / 5)),
    rtl = UI.language === "ar",
    outline =
      " 1.6l2.6 5.3 5.8.8-4.2 4.1 1 5.8-5.2-2.8-5.2 2.8 1-5.8-4.2-4.1 5.8-.8z";
  return (
    '<svg class="star-meter" viewBox="0 0 108 20" role="img" aria-label="' +
    arabic(value) +
    UI.t(" من ٥ نجوم", " out of 5 stars") +
    '"><defs><linearGradient id="' +
    id +
    '" gradientUnits="userSpaceOnUse" x1="' +
    (rtl ? 108 : 0) +
    '" y1="0" x2="' +
    (rtl ? 0 : 108) +
    '" y2="0"><stop class="star-on" offset="' +
    share +
    '"/><stop class="star-off" offset="' +
    share +
    '"/></linearGradient></defs><path fill="url(#' +
    id +
    ')" d="' +
    [10, 32, 54, 76, 98].map((x) => "M" + x + outline).join("") +
    '"/></svg>'
  );
}
function auth(create = false) {
  if (sessionDown) return sessionNotice();
  modal(
    create ? "إنشاء حساب زائر" : "تسجيل الدخول",
    '<p class="modal-lead">' +
      (create
        ? UI.t(
            "حساب واحد لطلب الجولات والإقامات ومتابعتها وتقييمها.",
            "One account to request, follow and review your visits.",
          )
        : UI.t(
            "تابع حجوزاتك من حيث توقفت.",
            "Pick up your visits where you left off.",
          )) +
      '</p><form id="auth">' +
      (create
        ? '<label>الاسم<input name="name" maxlength="80" required autocomplete="name"></label>'
        : "") +
      '<label>البريد الإلكتروني<input type="email" name="email" required autocomplete="email" dir="ltr"></label><label>كلمة المرور<span class="password-field"><input type="password" name="password" minlength="8" maxlength="128" required autocomplete="' +
      (create ? "new" : "current") +
      '-password" dir="ltr"><button type="button" class="reveal-password" data-act="toggle-password" aria-pressed="false">' +
      UI.t("إظهار", "Show") +
      "</button></span>" +
      (create
        ? '<small class="field-hint">' +
          UI.t("٨ أحرف على الأقل.", "At least 8 characters.") +
          "</small>"
        : "") +
      "</label>" +
      (create
        ? '<fieldset class="choice-chips"><legend>اهتماماتك</legend>' +
          ["آثار", "حرف", "عمارة"]
            .map(
              (x) =>
                '<label><input type="checkbox" name="interest" value="' +
                x +
                '"><span>' +
                x +
                "</span></label>",
            )
            .join("") +
          "</fieldset>"
        : "") +
      '<button class="primary" value="' +
      (create ? "register" : "login") +
      '">' +
      (create ? "إنشاء الحساب" : "دخول") +
      '</button> <button type="button" class="secondary" data-act="' +
      (create ? "login" : "register") +
      '">' +
      (create ? "لدي حساب" : "إنشاء حساب جديد") +
      "</button></form>",
  );
}
/* Redis holds the sign-in sessions. Browsing continues without it. */
function sessionNotice() {
  modal(
    UI.t("الحسابات متوقفة مؤقتًا", "Accounts are briefly unavailable"),
    '<p class="modal-lead">' +
      UI.t(
        "خدمة الجلسات لا تستجيب الآن. يمكنك متابعة تصفّح المواقع، ويعود الدخول والحجز عند رجوعها.",
        "The session service is not responding. You can keep exploring; sign-in and booking return with it.",
      ) +
      '</p><button class="primary" data-act="retry-session">' +
      UI.t("حاول مجددًا", "Try again") +
      "</button>",
  );
}
function sessionBanner() {
  const notice = $("#notice");
  notice.hidden = !sessionDown;
  notice.innerHTML = sessionDown
    ? "<p>" +
      UI.t(
        "تصفّح المواقع متاح. الدخول والحجز متوقفان مؤقتًا حتى تعود خدمة الجلسات.",
        "You can keep exploring. Sign-in and booking are paused until the session service returns.",
      ) +
      '</p><button type="button" data-act="retry-session">' +
      UI.t("حاول مجددًا", "Try again") +
      "</button>"
    : "";
}
async function loadVisitor() {
  try {
    me = await api("me");
    sessionDown = false;
  } catch (_) {
    me = null;
    sessionDown = true;
  }
  account();
  sessionBanner();
}
const destinationPhotos = {
  "قبة الصخرة": ["dome-rock.jpg", "قبة الصخرة · القدس"],
  "البلدة القديمة في القدس": ["jerusalem-old.jpg", "البلدة القديمة في القدس · القدس"],
  "باب العامود": ["damascus-gate.jpg", "باب العامود · القدس"],
  "متحف الآثار الفلسطيني": ["rockefeller-museum.jpg", "متحف الآثار الفلسطيني · القدس"],
  "سبسطية": ["sebastia-theatre-4k.jpg", "المسرح الروماني في سبسطية · نابلس"],
  "البلدة القديمة في الخليل": ["hebron.jpg", "الحرم الإبراهيمي · الخليل"],
  "سوق القزازين": ["hebron-glass.jpg", "من حرفة المدينة: الزجاج الخليلي"],
  "حارة العقابة": ["aqaba.jpg", "حارة العقابة التاريخية · الخليل"],
  "شارع النجمة": ["star-street.jpg", "شارع النجمة بعد ترميم البلدة القديمة · بيت لحم"],
  "بيت ساحور القديمة": ["sahour-shepherds.jpg", "كنيسة حقل الرعاة · بيت ساحور"],
  "كنيسة المهد": ["nativity.jpg", "قناديل كنيسة المهد وأيقوناتها · بيت لحم"],
  "البلدة القديمة في نابلس": ["old-nablus-card.jpg", "زقاق في البلدة القديمة · نابلس"],
  "خان الوكالة": ["wakala-card.jpg", "فناء خان الوكالة · نابلس"],
  "المسجد الصلاحي الكبير": ["great-mosque.jpg", "صحن المسجد الصلاحي الكبير وبركة الوضوء · نابلس"],
  "بئر يعقوب": ["well-card.jpg", "بئر يعقوب في سرداب الكنيسة · نابلس"],
  "تل الرميدة": ["rumeida-olives.jpg", "زيتون معمّر على تل الرميدة · الخليل"],
};
function home() {
  view.innerHTML = UI.home(
    catalog,
    "",
    offers(catalog.guesthouses, "guesthouses"),
    destinationPhotos,
  );
  // The method switch is not shown. A name or two is looked up by spelling; a sentence
  // ("I want to see hand-blown glass") by its meaning. A suggested search asks for the meaning.
  $("#explore .filters").oninput = (event) => {
    if (event.isTrusted && event.target.id === "search") {
      const words = searchWords(event.target.value).length;
      $('input[name="search-mode"][value="' + (words >= 3 ? "meaning" : "name") + '"]').checked = true;
    }
    cards();
  };
  const tabs = Array.from(view.querySelectorAll('[role="tab"]'));
  function selectTab(tab) {
    for (const b of tabs) {
      const selected = b === tab;
      b.setAttribute("aria-selected", String(selected));
      b.tabIndex = selected ? 0 : -1;
      document.getElementById(b.getAttribute("aria-controls")).hidden =
        !selected;
    }
  }
  for (const tab of tabs) {
    tab.onclick = () => selectTab(tab);
    tab.onkeydown = (e) => {
      if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(e.key)) return;
      e.preventDefault();
      const target =
        e.key === "Home"
          ? tabs[0]
          : e.key === "End"
            ? tabs[tabs.length - 1]
            : tabs[(tabs.indexOf(tab) + 1) % tabs.length];
      selectTab(target);
      target.focus();
    };
  }
  cards();
}
function searchWords(text) {
  return text.normalize("NFD").replace(/[\p{M}ـ]/gu, "").toLowerCase()
    .match(/[\p{L}\p{N}]+/gu)?.map(word => word.replace(/^و?ال(?=.{2})/u, "")) || [];
}

// Match the whole negative expression before ranking the remaining query.
const exclusionPatterns = [
  /(?:غير|بدون|باستثناء|ما\s+بدي|من\s+دون)/,
  /(?:sin|excepto|salvo|excluyendo|no\s+quiero)(?:\s+(?:el|la|los|las))?/,
  /(?:without|except(?:\s+for)?|excluding|not|no|(?:i\s+)?(?:don['’]t|do\s+not)\s+want)(?:\s+(?:the|any))?/,
  /(?:sans|sauf|hors|(?:je\s+)?(?:ne\s+)?veux\s+pas|pas)(?:\s+(?:de|du|des|le|la|les))?/,
  /(?:ohne|außer|ausser|kein(?:e|en|em|er|es)?|nicht|ich\s+(?:will|möchte)\s+kein(?:e|en|em|er|es)?)(?:\s+(?:das|die|den|dem|der))?/,
];
const negativeTerm = new RegExp(
  String.raw`(^|[\s،,])(?:${exclusionPatterns.map(pattern => pattern.source).join("|")})(?:\s+)(?:[dl]['’])?([\p{L}\p{M}\p{N}]+)`,
  "giu",
);

function searchTerms(input) {
  const excluded = [];
  const normalized = input.replace(
    /((?:غير|بدون|باستثناء|ما\s+بدي|من\s+دون)\s+)(?:ال)?(?:معلم|معالم|مكان|أماكن|موقع|مواقع|وجهة|وجهات)\s+(?=(?:ال)?(?:ديني|مقدس|إسلامي|مسيحي))/gu,
    "$1",
  );
  const positive = normalized.replace(negativeTerm, (_, space, word) => {
    excluded.push(...searchWords(word));
    return space;
  }).trim();
  return { positive, excluded };
}

function translatedTerms(fields) {
  return fields.flatMap(field => [field, ...UI.searchTranslations(field)]);
}

// The vector vocabulary misses short category queries such as "ديني".
// Keep architecture/archaeology tags separate from the place of worship.
const worshipTerms = {
  religious: new Set([
    "ديني", "دينية", "دينيه", "دينى", "دين", "مقدس", "مقدسة", "مقدسه", "مقدسات",
    "روحاني", "روحانية", "روحي", "روحية", "عبادة", "عباده", "للعبادة", "للعباده", "صلاة", "للصلاة",
    "religious", "sacred", "holy", "worship", "spiritual", "religieux", "religieuse", "religieuses",
    "sacre", "sacree", "culte", "religioso", "religiosa", "religiosos", "religiosas",
    "sagrado", "sagrada", "religios", "religiose", "religioser", "heilig", "heilige", "gotteshaus",
  ]),
  mosque: new Set([
    "مسجد", "مساجد", "جامع", "جوامع", "اسلامي", "اسلامية", "اسلاميه",
    "mosque", "mosques", "mosquee", "mosquees", "mezquita", "mezquitas", "moschee", "moscheen",
  ]),
  church: new Set([
    "كنيسة", "كنيسه", "كنائس", "كنايس", "مسيحي", "مسيحية", "مسيحيه",
    "church", "churches", "eglise", "eglises", "iglesia", "iglesias", "kirche", "kirchen",
  ]),
};

function worshipTypes(words) {
  const types = ["church", "mosque"].filter(type => words.some(w => worshipTerms[type].has(w)));
  if (types.length) return types;
  return words.some(w => worshipTerms.religious.has(w)) ? ["church", "mosque"] : [];
}

function worshipMatches(query) {
  const types = worshipTypes(searchWords(query));
  if (!types.length) return null;
  // Match a city inside the question, including Arabic forms such as بالقدس.
  const phrase = " " + searchWords(query).map(w => w.replace(/^[بوف]ال/u, "")).join(" ") + " ";
  const cities = catalog.cities.filter(c => translatedTerms([c.name]).some(label =>
    phrase.includes(" " + searchWords(label).join(" ") + " "),
  ));
  const matches = catalog.sites.filter(site => types.includes(site.worship_type) &&
    (!cities.length || cities.some(c => c.id === site.city_id)));
  const named = matches.filter(site => translatedTerms([site.name_ar, ...(site.aliases || [])]).some(label => {
    const words = searchWords(label);
    return words.length > 1 && phrase.includes(" " + words.join(" ") + " ");
  }));
  return named.length ? named : matches;
}

function matchesTerm(site, term) {
  if (worshipTypes([term]).includes(site.worship_type)) return true;
  const fields = [site.name_ar, site.description_ar, city(site.city_id), ...site.tags];
  const phrases = [...translatedTerms(fields), ...(site.aliases || [])];
  return phrases.some(phrase => searchWords(phrase).includes(term));
}

function discoveryWalk(start, ranked, excludedIds, allowFallback = true) {
  if (!start) return "";
  const neighbors = new Set();
  for (const [a, b] of catalog.near || []) {
    if (a === start._id) neighbors.add(b);
    if (b === start._id) neighbors.add(a);
  }
  const next = (allowFallback ? [...ranked, ...catalog.sites] : ranked).find(
    (s) => s._id !== start._id && !excludedIds.has(s._id) && !s.archived && s.city_id === start.city_id && neighbors.has(s._id),
  );
  if (!next) return "";
  const stops = [start, next].map((s) =>
    '<li><a class="under" href="' + linkSite(s._id) + '">' + esc(UI.text(s.name_ar)) + '</a></li>',
  );
  return '<aside class="discovery-walk" aria-labelledby="walk-heading"><h3 id="walk-heading">' +
    UI.t("مسار اكتشاف من محطتين", "A two-stop discovery walk") + '</h3><p>' +
    UI.t("ابدأ بأقرب نتيجة لوصفك، ثم زر مكانًا مرتبطًا بها في نفس المدينة.",
         "Start with the closest match to your search, then visit a related place in the same city.") +
    '</p><ol>' + stops.join("") + '</ol>' + Journey.walkControls([start, next]) + '</aside>';
}
async function cards() {
  const request = ++searchRevision;
  const gallery = $("#cards");
  const walkPanel = $("#discovery-walk");
  walkPanel.replaceChildren();
  const { positive: query, excluded } = searchTerms($("#search").value.trim());
  const excludedIds = new Set();
  if (excluded.length) {
    for (const site of catalog.sites) {
      if (excluded.some(term => matchesTerm(site, term))) excludedIds.add(site._id);
    }
  }
  const mode = $('input[name="search-mode"]:checked').value;
  let candidates = catalog.sites;
  activeFilters();
  // City and heritage filters may be written in any supported language.
  const filterText = searchWords(query).join(" ");
  // A named city or landmark should not disappear behind the top three vector hits.
  const matchesQuery = labels => translatedTerms(labels).some(
    label => searchWords(label).join(" ") === filterText,
  );
  const exactMatches = filterText && (excluded.length || mode === "meaning")
    ? catalog.sites.filter(site =>
        matchesQuery([city(site.city_id)]) ||
        (excluded.length && matchesQuery(site.tags)) ||
        (mode === "meaning" && matchesQuery([site.name_ar, ...(site.aliases || [])])),
      )
    : [];
  const exactFilter = exactMatches.length > 0;
  const worship = mode === "meaning" && !exactFilter ? worshipMatches(query) : null;
  // Punctuation alone otherwise turns into an unfiltered name search.
  if (query && !filterText) {
    candidates = [];
  } else if (worship !== null) {
    candidates = worship;
  } else if (exactFilter) {
    candidates = exactMatches;
  } else if (query) {
    $("#count").textContent = UI.t("جارٍ البحث…", "Searching…");
    gallery.replaceChildren();
    $("#toursPanel").replaceChildren();
    try {
      // Preserve the original Arabic and English model rankings for the course demo.
      const multilingual = mode === "meaning" && ["fr", "es", "de"].includes(UI.language)
        && !/\p{Script=Arabic}/u.test(query);
      const key = multilingual ? "meaning-multilingual" : mode;
      if (!searchIndexes.has(key)) {
        searchIndexes.set(
          key,
          buildSearchIndex(mode, multilingual).catch((error) => {
            searchIndexes.delete(key);
            throw error;
          }),
        );
      }
      const search = await searchIndexes.get(key);
      if (request !== searchRevision || !gallery.isConnected) return;
      candidates = search(query).map((id) => item("sites", id)).filter(Boolean);
    } catch {
      if (request === searchRevision && gallery.isConnected) {
        $("#count").textContent = UI.t(
          "تعذّر تحميل البحث. عدّل العبارة أو اضغط على اقتراح لإعادة المحاولة.",
          "Search could not load. Edit your query or select a suggestion to retry.",
        );
      }
      return;
    }
  }
  let rows = candidates.filter(
    (s) =>
      !excludedIds.has(s._id) && !s.archived &&
      (!$("#city").value || s.city_id === $("#city").value) &&
      (!$("#tag").value || s.tags.includes($("#tag").value)),
  );
  // No place by that name: try the meaning of the words instead.
  if (mode === "name" && filterText && !rows.length) {
    $('input[name="search-mode"][value="meaning"]').checked = true;
    return cards();
  }
  if (query && mode === "meaning") {
    if (!exactFilter && worship === null) rows = rows.slice(0, 3);
    walkPanel.innerHTML = discoveryWalk(rows[0], worship === null ? candidates : rows, excludedIds, worship === null);
    UI.translate(walkPanel);
  }
  $("#count").textContent = rows.length
    ? counted(
        rows.length,
        ["وجهة واحدة", "وجهتان", "وجهات", "وجهة"],
        ["place to discover", "places to discover"],
      )
    : UI.t("لا وجهات مطابقة", "No matching places");
  gallery.innerHTML = UI.gallery(
    rows,
    city,
    linkSite,
    destinationPhotos,
    offerSummary,
  );
  /* The guided walks follow the places on show, grouped by city. */
  const tourGroups = catalog.cities.map((c) => {
    const sites = new Set(rows.filter((s) => s.city_id === c.id).map((s) => s._id));
    const tours = catalog.tours.filter((o) =>
      o.site_ids.some((id) => sites.has(id)) && !o.site_ids.some((id) => excludedIds.has(id)),
    );
    return tours.length
      ? "<section><h3>" + esc(UI.text(c.name)) + "</h3>" + offers(tours, "tours") + "</section>"
      : "";
  });
  $("#toursPanel").innerHTML = tourGroups.join("") || offers([], "tours");
  UI.translate($("#toursPanel"));
  UI.observe($("#cards"));
}
function offerSummary(s) {
  const tours = catalog.tours.filter((o) => o.site_ids.includes(s._id)),
    stays = catalog.guesthouses.filter((o) => o.site_id === s._id),
    parts = [];
  if (tours.length)
    parts.push(
      toursCount(tours.length) +
        UI.t(" من ", " from ") +
        arabic(Math.min(...tours.map((o) => o.price_ils))) +
        UI.t(" شيكل", " ILS"),
    );
  if (stays.length) parts.push(UI.t("إقامة قريبة", "Stay nearby"));
  return parts;
}
function activeFilters() {
  const chips = [];
  for (const [id, label] of [
    ["search", $("#search").value.trim()],
    ["city", $("#city").selectedOptions[0].textContent],
    ["tag", $("#tag").selectedOptions[0].textContent],
  ])
    if ($("#" + id).value.trim())
      chips.push(
        '<button type="button" data-act="clear-filter" data-id="' +
          id +
          '"><span dir="auto">' +
          esc(label) +
          '</span><span aria-hidden="true">×</span><span class="sr-only">' +
          UI.t("، إزالة", ", remove") +
          "</span></button>",
      );
  const box = $("#activeFilters");
  box.hidden = !chips.length;
  box.innerHTML = chips.length
    ? chips.join("") +
      '<button type="button" class="clear-all" data-act="clear-filter" data-id="all">' +
      UI.t("مسح الكل", "Clear all") +
      "</button>"
    : "";
}
function offers(rows, kind) {
  return (
    rows
      .map((o) => {
        const tour = kind === "tours",
          g = tour ? item("guides", o.guide_id) : null;
        return (
          '<article class="offer"><div class="offer-copy"><span class="offer-kicker">' +
          UI.t(
            tour ? "دعوة للمشي" : "مساحة للإقامة",
            tour ? "AN INVITATION TO WALK" : "A PLACE TO STAY",
          ) +
          "</span><strong>" +
          esc(o.name_ar) +
          "</strong><p>" +
          esc(
            tour
              ? "المرشد " +
                  g.name_ar +
                  " · " +
                  g.services.join("، ") +
                  " · العربية والإنجليزية"
              : o.description_ar +
                  " · " +
                  [...o.rooms, ...o.amenities].join("، "),
          ) +
          "</p>" +
          (tour
            ? "<small>جولة مشي في " +
              esc(
                o.site_ids.map((id) => item("sites", id).name_ar).join("، "),
              ) +
              "</small>"
            : "") +
          '</div><div class="offer-stub">' +
          (tour
            ? '<p class="offer-price"><b>' +
              arabic(o.price_ils) +
              "</b> شيكل</p>"
            : "") +
          '<button class="action" data-act="book" data-kind="' +
          kind +
          '" data-id="' +
          esc(o._id) +
          '">' +
          (tour ? "احجز الجولة" : "احجز الإقامة") +
          "</button></div></article>"
        );
      })
      .join("") ||
    '<p class="empty-note">لا تتوفر خيارات مسجّلة في هذا الموقع حاليًا.</p>'
  );
}
function itinerary(s) {
  const stops = {
    "قبة الصخرة": ["تأمّل القبة من الساحة.", "تتبّع أضلاع المبنى الثمانية.", "لاحظ الزخارف الزرقاء حول النوافذ."],
    "البلدة القديمة في القدس": ["ابدأ من مدخل السوق.", "تأمّل الأقواس فوق الدكاكين.", "تعرّف إلى العطارة في السوق."],
    "باب العامود": ["انظر إلى البوابة من أعلى الدرج.", "قارن بين البرجين على جانبي المدخل.", "تتبّع تفرّع الطرق نحو الأسواق."],
    "متحف الآثار الفلسطيني": ["تأمّل الواجهة الحجرية للمتحف.", "تتبّع الأروقة حول البركة.", "قارن بين القطع الأثرية من عصور مختلفة."],
    "البلدة القديمة في الخليل": [
      "ابدأ عند مدخل السوق واقرأ شكل القوس الحجري.",
      "تتبّع مع المرشد كيف تتفرع الحارات عن طريق السوق.",
      "توقّف عند واجهة حانوت وناقش صلة الحرفة بالمكان.",
    ],
    "سوق القزازين": [
      "تعرّف إلى تسمية السوق مع المرشد.",
      "قارن واجهات المحال ومداخلها.",
      "اسأل عن الحرف التي يتذكّرها أهل السوق.",
    ],
    "حارة العقابة": [
      "تأمّل شكل الزقاق من مدخله.",
      "قارن الأقواس والأبواب على امتداد الحارة.",
      "ارسم مخططًا بسيطًا للعلاقة بين الطريق والفناء.",
    ],
    "كنيسة المهد": [
      "ابدأ من باب التواضع عند مدخل الكنيسة.",
      "تأمّل صفوف الأعمدة في الصحن.",
      "استمع إلى شرح المرشد عن مغارة الميلاد.",
    ],
    "شارع النجمة": [
      "ابدأ من واجهة حجرية تطل على الطريق.",
      "تتبّع تفاصيل الأبواب والنوافذ.",
      "قارن بين استعمال الطابق الأرضي والعلوي.",
    ],
    "بيت ساحور القديمة": [
      "انطلق من أحد أزقة البلدة.",
      "تعرّف إلى خشب الزيتون واستخداماته في الحرفة المحلية.",
      "استمع إلى حكاية عن انتقال الحرفة بين الأجيال.",
    ],
    "البلدة القديمة في نابلس": [
      "تتبّع مسارًا يربط السوق بالخانات.",
      "لاحظ كيف يتغير إيقاع الشارع بين المحال والأفنية.",
      "ناقش دور الحرفيين في حياة السوق.",
    ],
    "خان الوكالة": [
      "تأمّل مدخل الخان.",
      "انتقل إلى قراءة الفناء وعلاقته بالغرف المحيطة.",
      "ناقش كيف خدم هذا التنظيم حركة الزوار والتجار.",
    ],
    "تل الرميدة": [
      "ابدأ بتحديد موضع التل بالنسبة إلى مدينة الخليل.",
      "ناقش كيف يميّز الأثريون بين طبقات الاستيطان.",
      "اختم برسم يربط تضاريس المكان بنشأة التجمعات السكنية.",
    ],
  };
  const walk = stops[s.name_ar] || [];
  return (
    '<section class="visit-story" id="walk"><h2>مسار مقترح للزيارة</h2><div class="walk-layout"><ol class="walk-stops">' +
    walk.map((stop) => "<li>" + esc(stop) + "</li>").join("") +
    "</ol>" +
    Tatreez.walkMap(s._id, walk.length) +
    "</div>" + Journey.walkControls([s]) + "</section>"
  );
}
/* Reads of each page in this visit, newest last, so the cache effect is visible. */
const reads = new Map();
function recordRead(id, data, elapsed) {
  if (!data.cache_status) return;
  const rows = reads.get(id) || [];
  rows.push({ status: data.cache_status, ms: elapsed });
  reads.set(id, rows.slice(-5));
}
const cacheStates = {
  miss: {
    label: ["جُمعت من القواعد", "Assembled from the databases"],
    note: [
      "لم تكن الصفحة محفوظة. جُمعت من القواعد الثلاث وحُفظت في Redis لمدة ٩٠ ثانية.",
      "The page was not cached. It was assembled from three databases and kept in Redis for 90 seconds.",
    ],
  },
  hit: {
    label: ["من الذاكرة", "Served from memory"],
    note: [
      "رجعت نسخة محفوظة من Redis دون سؤال القواعد الأخرى.",
      "A stored copy came from Redis; the other databases were not queried.",
    ],
  },
  bypass: {
    label: ["دون ذاكرة", "Without the cache"],
    note: [
      "لم تُحفظ الصفحة في Redis هذه المرة. رجعت البيانات كاملة من القواعد الثلاث.",
      "Redis did not keep this copy. The full data still arrived from the three databases.",
    ],
  },
};
function dataJourney(data) {
  const { site: s, tours, guesthouses } = data.MongoDB,
    { stats, reviews } = data.PostgreSQL,
    { nearby, guides } = data.Neo4j,
    state = cacheStates[data.cache_status],
    rows = reads.get(s._id) || [],
    slowest = Math.max(1, ...rows.map((r) => r.ms));
  const store = (name, role, detail) =>
    '<li><b lang="en" dir="ltr">' +
    name +
    "</b><span>" +
    role +
    "</span><p>" +
    detail +
    "</p></li>";
  if (!state) {
    return '<section class="data-journey" id="data"><h2>' +
      UI.t("من أين جاءت بيانات المكان؟", "Where did the place data come from?") + "</h2><p>" +
      UI.t("في نسخة الاستضافة نقرأ وصف المكان وعروضه من الكتالوج، ونتتبّع روابط المواقع وتغطية المرشدين فيه. نحسب الزيارات ونقرأ أعلى خمسة تقييمات من D1. في نسخة المساق المحلية تنفّذ MongoDB وNeo4j وPostgreSQL هذه القراءات، ويحفظ Redis الصفحة لمدة ٩٠ ثانية.",
           "This hosted demo reads the place and its offers from the catalog and follows its links to nearby sites and guides. D1 supplies visit counts and the five highest-rated reviews. In the local course project, MongoDB, Neo4j and PostgreSQL serve those queries, and Redis caches the page for 90 seconds.") + "</p></section>";
  }
  return (
    '<section class="data-journey" id="data" aria-labelledby="dataTitle"><div class="journey-head"><div><h2 id="dataTitle">' +
    UI.t("كيف وصلتك هذه الصفحة؟", "How this page reached you") +
    "</h2><p>" +
    UI.t(
      "أربع قواعد بيانات، لكل منها دور. أعد القراءة وشاهد أثر الذاكرة.",
      "Four databases, each with its own role. Read it again to see the cache at work.",
    ) +
    '</p></div><button type="button" class="button-light" data-act="reread" data-id="' +
    esc(s._id) +
    '">' +
    UI.t("اقرأ الصفحة مرة ثانية", "Read the page again") +
    "</button></div>" +
    (state
      ? '<div class="cache-state" data-status="' +
        data.cache_status +
        '"><div role="status"><p class="cache-badge"><code dir="ltr">' +
        data.cache_status +
        "</code>" +
        UI.t(...state.label) +
        "</p><p>" +
        UI.t(...state.note) +
        '</p></div><ol class="read-log" aria-label="' +
        UI.t("زمن القراءات في هذه الزيارة", "Read times in this visit") +
        '">' +
        rows
          .map(
            (r, i) =>
              "<li><span>" +
              UI.t("قراءة ", "Read ") +
              arabic(i + 1) +
              ' <code dir="ltr">' +
              r.status +
              '</code></span><progress max="' +
              slowest +
              '" value="' +
              r.ms +
              '"></progress><b>' +
              arabic(
                r.ms < 10 ? Math.round(r.ms * 10) / 10 : Math.round(r.ms),
              ) +
              UI.t(" م.ث", " ms") +
              "</b></li>",
          )
          .join("") +
        "</ol></div>"
      : "") +
    '<ul class="store-list">' +
    store(
      "MongoDB",
      UI.t("وصف المكان والعروض", "Place profile and offers"),
      toursCount(tours.length) +
        " · " +
        counted(
          guesthouses.length,
          ["بيت ضيافة", "بيتا ضيافة", "بيوت ضيافة", "بيت ضيافة"],
          ["guesthouse", "guesthouses"],
        ),
    ) +
    store(
      "Neo4j",
      UI.t("القرب وتغطية المرشدين", "Proximity and guide coverage"),
      counted(
        nearby.length,
        ["موقع قريب", "موقعان قريبان", "مواقع قريبة", "موقعًا قريبًا"],
        ["nearby place", "nearby places"],
      ) +
        " · " +
        counted(
          guides.length,
          ["مرشد واحد", "مرشدان", "مرشدين", "مرشدًا"],
          ["guide", "guides"],
        ),
    ) +
    store(
      "PostgreSQL",
      UI.t("الزيارات والتقييمات", "Visits and reviews"),
      visitsCount(stats.visits) + " · " + reviewsCount(reviews.length),
    ) +
    store(
      "Redis",
      UI.t("نسخة مؤقتة من الصفحة", "A short-lived copy of the page"),
      UI.t("صلاحيتها ٩٠ ثانية", "Kept for 90 seconds") + ' &middot; <code dir="ltr">site:' + esc(s._id) + ':page</code>',
    ) +
    "</ul><small>" +
    UI.t(
      "الزمن كما قاسه متصفحك من إرسال الطلب حتى وصول الرد.",
      "Timed in your browser, from request to response.",
    ) +
    "</small></section>"
  );
}
function placeCard(id, name) {
  const photo = destinationPhotos[name],
    s = item("sites", id);
  return (
    '<a class="place-card" href="' +
    linkSite(id) +
    '">' +
    (photo
      ? '<img src="/' +
        photo[0] +
        '" alt="" width="480" height="360" loading="lazy" decoding="async">'
      : "") +
    "<span><small>" +
    esc(s ? city(s.city_id) : "") +
    "</small><strong>" +
    esc(name) +
    "</strong></span></a>"
  );
}
// Historic photographs already published with the atlas, shown beside today's view of the same spot.
// Hebron's plate reads "Hebron. Showing the mosque…": the print opens close on the Haram, with a pin.
// The Jacob's Well plate reads "Puits de la Samaritaine": the well in the open, before the church rose over it.
const thenAndNow = {
  "البلدة القديمة في الخليل": {
    key: "hebron",
    file: "hebron-historic-view.jpg",
    date: ["صورة تاريخية", "Historic photograph"],
    pin: ["الحرم الإبراهيمي", "Ibrahimi Mosque"],
    zoom: ["قرّب على الحرم", "Close in on the mosque"],
    note: [
      "المبنى الطويل ذو المئذنتين في قلب الصورة القديمة هو الحرم الإبراهيمي نفسه: المئذنتان والسور ذاتها التي تراها اليوم من درجه الكبير.",
      "The long building with two minarets at the heart of the old view is the Ibrahimi Mosque itself: the same minarets and walls you see today from its wide stairway.",
    ],
    credit: [
      "البلدة القديمة في الخليل والحرم الإبراهيمي · صورة تاريخية من مكتبة الكونغرس",
      "Hebron Old City and the Ibrahimi Mosque · historical photograph, Library of Congress",
    ],
  },
  "بئر يعقوب": {
    key: "well",
    file: "jacobs-well.jpg",
    date: ["نحو ١٨٩٠–١٩٠٠", "Around 1890–1900"],
    note: [
      "كانت البئر في العراء بين الحجارة، يستقي منها أهل بلاطة بجرارهم. بُنيت الكنيسة فوقها لاحقًا، ففوهتها اليوم في سرداب الكنيسة.",
      "The well once lay in the open among the stones, where Balata's women came with their jars. A church was later built over it, and its mouth now lies in the crypt.",
    ],
    credit: ["بئر يعقوب نحو ١٨٩٠–١٩٠٠ · مكتبة الكونغرس", "Jacob’s Well, circa 1890–1900 · Library of Congress"],
  },
};
function thenNow(s, photo) {
  const old = thenAndNow[s.name_ar];
  if (!old || !photo) return "";
  const t = (pair) => UI.t(pair[0], pair[1]),
    print = (file, alt, label, stamp, kind, extra) =>
      '<div class="then-now-photo ' +
      kind +
      '"><div class="then-now-window"><img src="/' +
      file +
      '" alt="' +
      esc(alt) +
      '" loading="lazy" decoding="async">' +
      extra +
      '</div><p class="then-now-label"><b>' +
      label +
      "</b><span>" +
      stamp +
      "</span></p></div>";
  const pin = old.pin ? '<span class="then-pin" aria-hidden="true"><i></i><b>' + t(old.pin) + "</b></span>" : "",
    zoom = old.zoom
      ? '<button type="button" class="then-zoom" data-act="then-zoom" aria-pressed="true">' + t(old.zoom) + "</button>"
      : "";
  return (
    '<figure class="then-now" data-place="' +
    old.key +
    '"><div class="then-now-head"><p class="eyebrow">' +
    UI.t("زمان واليوم", "Then and now") +
    "</p><h3>" +
    UI.t("المكان نفسه بين زمنين", "One place, two times") +
    "</h3></div>" +
    '<div class="then-now-pair">' +
    print(old.file, t(old.credit), UI.t("زمان", "Then"), t(old.date), "is-then is-zoomed", pin + zoom) +
    '<span class="then-now-seam" aria-hidden="true"></span>' +
    print(photo[0], photo[1], UI.t("اليوم", "Today"), esc(s.name_ar === "بئر يعقوب" ? UI.t("سرداب الكنيسة", "The church crypt") : UI.t("الحرم من درجه", "From the stairway")), "is-now", "") +
    '</div><p class="then-now-note"><span aria-hidden="true">✦</span>' +
    t(old.note) +
    "</p><figcaption>" +
    esc(t(old.credit)) +
    "</figcaption></figure>"
  );
}
function site(data) {
  const { site: s, tours, guesthouses } = data.MongoDB,
    { stats, reviews } = data.PostgreSQL,
    { nearby, guides } = data.Neo4j,
    photo = destinationPhotos[s.name_ar];
  const jump = (target, label) =>
    '<button type="button" data-act="jump" data-target="' +
    target +
    '">' +
    label +
    "</button>";
  const fact = (label, value) =>
    "<div><dt>" + label + "</dt><dd>" + value + "</dd></div>";
  return (
    '<article class="site-page"><header class="site-hero">' +
    (photo
      ? '<img src="/' +
        photo[0] +
        '" alt="' +
        esc(photo[1]) +
        '" width="960" height="720" fetchpriority="high" decoding="async">'
      : "") +
    '<div class="site-hero-copy wrap"><nav class="crumbs" aria-label="' +
    UI.t("مسار التنقل", "Breadcrumb") +
    '"><a href="#/">دليل الوجهات</a><span aria-hidden="true">/</span><span>' +
    esc(city(s.city_id)) +
    "</span></nav><h1>" +
    esc(s.name_ar) +
    '</h1><p class="site-tags">' +
    s.tags.map((tag) => "<span>" + esc(tag) + "</span>").join("") +
    (photo ? "<small>" + esc(photo[1]) + "</small>" : "") +
    "</p>" +
    Journey.photoButton(s) +
    Keepsakes.postcardButton(s) +
    '</div></header><nav class="section-nav" aria-label="' +
    UI.t("أقسام الصفحة", "Page sections") +
    '"><div class="wrap">' +
    jump("about", UI.t("عن المكان", "About")) +
    jump("walk", UI.t("مسار الزيارة", "The walk")) +
    jump("tours", UI.t("الجولات", "Tours")) +
    jump("stays", UI.t("الإقامة", "Stays")) +
    jump("reviews", UI.t("التقييمات", "Reviews")) +
    jump("data", UI.t("رحلة البيانات", "Data journey")) +
    '</div></nav><div class="wrap content"><div><section id="about"><h2>عن المكان وتراثه</h2><p class="lead">' +
    esc(s.description_ar) +
    "</p>" +
    (s._id === catalog.sites[0]._id
      ? '<p>تحتفظ البلدة القديمة بنسيج عمراني تشكّل في العصر المملوكي، وتكشف أسواقها وحاراتها علاقة التجارة بالحياة اليومية حول الحرم الإبراهيمي. أُدرجت على قائمة التراث العالمي عام ٢٠١٧. <a class="under" href="https://whc.unesco.org/en/list/1565/">صفحة الموقع لدى اليونسكو</a></p>'
      : "") +
    thenNow(s, photo) +
    "</section>" +
    itinerary(s) +
    '<section id="tours"><h2>جولات مع المرشدين</h2><div class="experience-list">' +
    offers(tours, "tours") +
    '</div></section><section id="stays"><h2>بيوت الضيافة</h2><div class="experience-list">' +
    offers(guesthouses, "guesthouses") +
    (s._id === "00000000-0000-0000-0000-0000001e8481"
      ? `<article class="offer"><div class="offer-copy">
          <span class="offer-kicker">${UI.t("مقهى تراثي · ساحة القزّازين", "Historic café · Al-Qazzazin Square")}</span>
          <h3>${UI.t("قهوة بدران", "Badran Coffeehouse")}</h3>
          <p>${UI.t("استراحة على مسار سوق القصبة في البلدة القديمة. عُرفت قهوة بدران كمكان يلتقي فيه أهل الخليل على فنجان قهوة ويتبادلون أخبار السوق.", "A coffee stop on the Old City's Qasaba Market walk. People from Hebron have long gathered here over coffee to exchange news from the market.")}</p>
          <a class="under" href="https://www.mahmiyat.ps/ecotourism/3093.html">${UI.t("دليل مسار البلدة القديمة", "Hebron Old City walking guide")}</a>
        </div></article>`
      : "") +
    '</div></section><section id="reviews"><h2>تقييمات الزوار</h2>' +
    (reviews.length
      ? '<div class="review-summary"><strong class="figure">' +
        arabic(stats.mean_rating) +
        "</strong><div>" +
        stars(stats.mean_rating) +
        "<span>" +
        UI.t(
          "متوسط تقييم من أكملوا زيارتهم",
          "Average from completed visits",
        ) +
        '</span></div></div><div class="review-grid">' +
        reviews
          .map(
            (r) =>
              '<div class="review">' +
              stars(r.rating) +
              '<p dir="auto">' +
              esc(r.body) +
              "</p>" +
              (r.created_at
                ? "<small>" + esc(UI.day(r.created_at)) + "</small>"
                : "") +
              "</div>",
          )
          .join("") +
        "</div>"
      : '<p class="empty-note">كن أول من يقيّم خدمة بعد إكمال حجزها.</p>') +
    '</section></div><aside class="facts"><h2>دليل الزيارة</h2><dl>' +
    fact(
      "متوسط التقييم",
      stats.mean_rating
        ? stars(stats.mean_rating) + "<b>" + arabic(stats.mean_rating) + "</b>"
        : "لا تقييمات",
    ) +
    fact("زيارات مكتملة", "<b>" + arabic(stats.visits) + "</b>") +
    (tours.length
      ? fact(
          UI.t("الجولات تبدأ من", "Tours from"),
          "<b>" +
            arabic(Math.min(...tours.map((o) => o.price_ils))) +
            "</b> شيكل",
        )
      : "") +
    "</dl><h3>" +
    UI.t("المواعيد", "Opening times") +
    "</h3><p>" +
    esc(s.opening_info) +
    '</p><h3>مرشدون يخدمون المنطقة</h3><ul class="guide-list">' +
    (guides
      .map(
        (g) =>
          '<li><span aria-hidden="true">' +
          esc(UI.text(g.name).slice(0, 1)) +
          "</span>" +
          esc(g.name) +
          "</li>",
      )
      .join("") || "<li>لا يوجد مرشد مدرج</li>") +
    "</ul>" +
    (tours.length
      ? '<button type="button" class="primary" data-act="jump" data-target="tours">' +
        UI.t("اختر جولتك", "Choose your tour") +
        "</button>"
      : "") +
    Journey.tools(s) +
    "</aside></div>" +
    Tatreez.relations(data, linkSite) +
    dataJourney(data) +
    '<section class="nearby wrap"><h2>مواقع قريبة</h2>' +
    (nearby.length
      ? '<div class="nearby-grid">' +
        nearby.map((n) => placeCard(n.id, n.name)).join("") +
        "</div>"
      : '<p class="empty-note">لا توجد مواقع مرتبطة حاليًا.</p>') +
    "</section></article>"
  );
}
function bookingForm(kind, id) {
  if (sessionDown) return sessionNotice();
  if (!me) {
    pending = { kind, id };
    return auth();
  }
  const stay = kind === "guesthouses",
    o = item(kind, id),
    s = item("sites", stay ? o.site_id : o.site_ids[0]),
    photo = destinationPhotos[s?.name_ar];
  modal(
    stay ? "حجز إقامة" : "حجز جولة",
    '<div class="ticket">' +
      (photo
        ? '<img src="/' + photo[0] + '" alt="" width="96" height="96">'
        : "") +
      "<div><strong>" +
      esc(o.name_ar) +
      "</strong><span>" +
      esc(s?.name_ar) +
      "</span><span>" +
      (stay
        ? esc(o.amenities.join(" · "))
        : "<b>" + arabic(o.price_ils) + "</b> شيكل") +
      '</span></div></div><form id="booking" data-kind="' +
      kind +
      '" data-id="' +
      esc(id) +
      '"><label>نوع الموعد<select name="mode"><option value="demo">تجربة فورية للحجز والتقييم</option><option value="scheduled">تحديد موعد مستقبلي</option></select></label><div id="dates" hidden><label>' +
      (stay ? "موعد الوصول" : "موعد الجولة") +
      '<input type="datetime-local" name="at"></label>' +
      (stay
        ? '<label>موعد المغادرة<input type="datetime-local" name="departure"></label>'
        : "") +
      '</div><button class="primary">إرسال طلب الحجز</button><small class="field-hint">' +
      UI.t(
        "يمكنك إلغاء الطلب من «حجوزاتي» قبل إكمال الزيارة.",
        "You can cancel from your bookings before the visit is completed.",
      ) +
      "</small></form>",
  );
  const form = $("#booking");
  const local = (time) => {
    const d = new Date(time);
    return new Date(d - d.getTimezoneOffset() * 60000)
      .toISOString()
      .slice(0, 16);
  };
  form.elements.mode.onchange = () => {
    const active = form.elements.mode.value === "scheduled";
    $("#dates").hidden = !active;
    for (const input of $("#dates").querySelectorAll("input")) {
      input.required = active;
      input.min = active ? local(Date.now() + 60000) : "";
    }
  };
  if (stay)
    form.elements.at.onchange = () => {
      if (form.elements.at.value)
        form.elements.departure.min = local(
          new Date(form.elements.at.value).getTime() + 60000,
        );
    };
}
function action(label, act, id, style = "secondary") {
  return (
    '<button class="' +
    style +
    '" data-act="' +
    act +
    '" data-id="' +
    esc(id) +
    '">' +
    label +
    "</button>"
  );
}
/* Request, confirmation, visit and review, in the order the ledger allows them. */
function bookingSteps(b) {
  if (b.status === "cancelled")
    return (
      '<p class="cancel-line">' +
      UI.t(
        "أُلغي هذا الحجز، ولا تُحتسب له زيارة أو تقييم.",
        "This booking was cancelled. It counts no visit or review.",
      ) +
      "</p>"
    );
  const done = b.rating
    ? 4
    : { requested: 1, confirmed: 2, completed: 3 }[b.status];
  return (
    '<ol class="steps" aria-label="' +
    UI.t("مراحل الحجز", "Booking progress") +
    '">' +
    [
      UI.t("الطلب", "Request"),
      UI.t("التأكيد", "Confirmation"),
      UI.t("الزيارة", "Visit"),
      UI.t("التقييم", "Review"),
    ]
      .map(
        (label, i) =>
          "<li" +
          (i < done ? ' class="is-done"' : "") +
          (i === done ? ' aria-current="step"' : "") +
          ">" +
          label +
          "</li>",
      )
      .join("") +
    "</ol>"
  );
}
/* Stamps earned since this visitor last saw the passport in this browser. The first visit sets the baseline,
 * so only a visit completed afterwards is pressed. Storage is a courtesy: without it nothing is animated. */
function freshStamps(rows) {
  const stamped = [
      ...new Set(rows.filter((b) => b.status === "completed").map((b) => b.site_id)),
    ],
    key = "atlas-stamps:" + (me?.id || me?.email || me?.name || "visitor");
  try {
    const seen = JSON.parse(localStorage.getItem(key) || "null");
    localStorage.setItem(key, JSON.stringify(stamped));
    return new Set(Array.isArray(seen) ? stamped.filter((id) => !seen.includes(id)) : []);
  } catch (_) {
    return new Set();
  }
}
function bookings(rows, suggested) {
  const used = Object.keys(states).filter((key) =>
    rows.some((b) => b.status === key),
  );
  const chip = (key, label, n) =>
    '<button type="button" data-act="booking-filter" data-id="' +
    key +
    '" aria-pressed="' +
    !key +
    '">' +
    label +
    " <b>" +
    arabic(n) +
    "</b></button>";
  return (
    '<section class="section bookings-page"><h1>حجوزاتي</h1><p>تابع طلبات الجولات والإقامات هنا. تتيح لك التجربة محاكاة تأكيد مقدم الخدمة وتسجيل اكتمال الزيارة.</p>' +
    (rows.length
      ? Tatreez.register(
          rows,
          catalog.sites,
          city,
          linkSite,
          me?.name,
          freshStamps(rows),
        )
      : "") +
    (used.length > 1
      ? '<div class="filter-chips" role="group" aria-label="' +
        UI.t("تصفية الحجوزات", "Filter bookings") +
        '">' +
        chip("", UI.t("الكل", "All"), rows.length) +
        used
          .map((key) =>
            chip(
              key,
              states[key],
              rows.filter((b) => b.status === key).length,
            ),
          )
          .join("") +
        "</div>"
      : "") +
    rows
      .map((b) => {
        const o = item(b.offering_type, b.offering_id),
          photo = destinationPhotos[item("sites", b.site_id)?.name_ar],
          due = new Date(b.departure_at || b.service_at) <= new Date();
        return (
          '<article class="booking-card" data-status="' +
          esc(b.status) +
          '">' +
          (photo
            ? '<img src="/' +
              photo[0] +
              '" alt="" width="240" height="240" loading="lazy" decoding="async">'
            : "<span></span>") +
          '<div class="booking-body"><p class="booking-meta"><span class="status-pill" data-status="' +
          esc(b.status) +
          '">' +
          esc(states[b.status]) +
          "</span><span>" +
          (b.offering_type === "tours" ? "جولة" : "إقامة") +
          "</span></p><h3>" +
          esc(o?.name_ar) +
          '</h3><p class="booking-when">' +
          esc(date(b.service_at)) +
          (b.departure_at ? " — " + esc(date(b.departure_at)) : "") +
          "</p>" +
          bookingSteps(b) +
          (b.rating
            ? '<div class="own-review">' +
              stars(b.rating) +
              '<span data-user-content dir="auto">' +
              esc(b.body) +
              "</span></div>"
            : "") +
          '</div><div class="booking-actions">' +
          (b.status === "requested"
            ? action("تأكيد الحجز التجريبي", "confirm", b.id, "primary")
            : "") +
          (b.status === "confirmed" && due
            ? action("تسجيل اكتمال الزيارة", "complete", b.id, "primary")
            : "") +
          (b.status === "completed" && !b.rating
            ? action("قيّم الخدمة", "review", b.id, "primary")
            : "") +
          '<a class="under" href="' +
          linkSite(b.site_id) +
          '">تفاصيل الموقع</a>' +
          (["requested", "confirmed"].includes(b.status)
            ? action("إلغاء الحجز", "cancel", b.id, "secondary quiet-danger")
            : "") +
          "</div></article>"
        );
      })
      .join("") +
    (rows.length
      ? ""
      : '<div class="empty-state"><h2>' +
        UI.t("حكايتك الأولى بانتظارك.", "Your first story awaits.") +
        '</h2><p>لم تحجز بعد. </p><a class="button-olive" href="#/">' +
        UI.t("استكشف الوجهات", "Explore places") +
        "</a></div>") +
    (suggested.length
      ? '<section class="nearby"><h2>' +
        UI.t("قد يعجبك أيضًا", "You may also like") +
        "</h2><p>" +
        UI.t(
          "أماكن زارها من يشاركونك الاهتمام، ولم تصلها بعد.",
          "Places visited by people who share your interests, still new to you.",
        ) +
        '</p><div class="nearby-grid">' +
        suggested.map((r) => placeCard(r.id, r.name)).join("") +
        "</div></section>"
      : "") +
    "</section>"
  );
}
function monthlyChart(monthly) {
  const totals = new Map();
  for (const r of monthly)
    totals.set(r.month, (totals.get(r.month) || 0) + Number(r.visits));
  const rows = [...totals].sort((a, b) => a[0].localeCompare(b[0]));
  if (!rows.length) return "";
  const max = Math.max(...rows.map((r) => r[1])),
    width = 720,
    base = 205,
    slot = width / rows.length,
    bar = Math.min(54, slot * 0.5),
    rtl = UI.language === "ar";
  const columns = rows
    .map(([month, n], i) => {
      const center = ((rtl ? rows.length - 1 - i : i) + 0.5) * slot,
        x = center - bar / 2,
        y = base - (n / max) * 160,
        label = UI.month(month),
        title = label + ": " + visitsCount(n);
      return (
        '<g class="column" tabindex="0" role="listitem" aria-label="' +
        esc(title) +
        '"><title>' +
        esc(title) +
        '</title><rect class="column-hit" x="' +
        (center - slot / 2) +
        '" y="0" width="' +
        slot +
        '" height="245"/><path d="' +
        `M${x} ${base}V${y + 4}q0-4 4-4H${x + bar - 4}q4 0 4 4V${base}Z` +
        '"/><text class="column-value" x="' +
        center +
        '" y="' +
        (y - 11) +
        '">' +
        arabic(n) +
        '</text><text x="' +
        center +
        '" y="' +
        (base + 29) +
        '">' +
        esc(label) +
        "</text></g>"
      );
    })
    .join("");
  return (
    '<article class="panel panel-wide"><h2>' +
    UI.t("الزيارات حسب الشهر", "Visits by month") +
    '</h2><svg class="columns" viewBox="0 0 ' +
    width +
    ' 245" role="list" aria-label="' +
    UI.t("عدد الزيارات المكتملة في كل شهر", "Completed visits per month") +
    '"><line x1="0" x2="' +
    width +
    '" y1="' +
    base +
    '" y2="' +
    base +
    '"/>' +
    columns +
    '</svg><details class="chart-table"><summary>' +
    UI.t("عرض الأرقام حسب الموقع", "Show the figures by place") +
    '</summary><div class="table-scroll" tabindex="0"><table><thead><tr>' +
    [
      UI.t("الشهر", "Month"),
      UI.t("الموقع", "Place"),
      UI.t("الزيارات", "Visits"),
      UI.t("متوسط التقييم", "Average rating"),
      UI.t("أيام بين الحجز والزيارة", "Days from booking to visit"),
    ]
      .map((h) => '<th scope="col">' + h + "</th>")
      .join("") +
    "</tr></thead><tbody>" +
    monthly
      .map(
        (r) =>
          "<tr><td>" +
          [
            esc(UI.month(r.month)),
            esc(item("sites", r.site_id)?.name_ar),
            arabic(r.visits),
            r.mean_rating === null ? "—" : arabic(r.mean_rating),
            r.lead_days === null ? "—" : arabic(r.lead_days),
          ].join("</td><td>") +
          "</td></tr>",
      )
      .join("") +
    "</tbody></table></div></details></article>"
  );
}
/* One sentence states what the figures below show, from the same response. */
function reading(a, visits, share) {
  const top = a.most_visited[0],
    months = new Map();
  if (!top) return "";
  for (const r of a.monthly || [])
    months.set(r.month, (months.get(r.month) || 0) + Number(r.visits));
  const peak = Math.max(0, ...months.values()),
    busiest = [...months].filter(([, n]) => n === peak).map(([m]) => m),
    place = esc(item("sites", top.site_id)?.name_ar),
    list = new Intl.ListFormat(UI.language).format(
      busiest.sort().map(UI.month),
    );
  return (
    '<p class="reading">' +
    UI.t(
      place +
        " أكثر الأماكن زيارة، بنصيب " +
        arabic(top.visits) +
        " من " +
        visitsCount(visits) +
        ".",
      place +
        UI.text(" leads with ") +
        arabic(top.visits) +
        UI.text(" of ") +
        visitsCount(visits) +
        ".",
    ) +
    (busiest.length
      ? " " +
        UI.t(
          "أعلى النشاط في " + list + ".",
          UI.text("Activity peaked in ") + list + ".",
        )
      : "") +
    " " +
    UI.t(
      "ونال " +
        arabic(Math.round(share)) +
        "٪ من التقييمات أربع نجوم أو أكثر.",
      arabic(Math.round(share)) + UI.text("% of reviews gave four stars or more."),
    ) +
    "</p>"
  );
}
function analytics(a) {
  const ranking = (title, rows, label, field, max) =>
    '<article class="panel"><h2>' +
    title +
    "</h2>" +
    rows
      .map(
        (r) =>
          '<div class="rank"><span>' +
          esc(label(r)) +
          "</span><b>" +
          arabic(r[field]) +
          '</b><progress aria-label="' +
          esc(title + " · " + label(r)) +
          '" value="' +
          Number(r[field]) +
          '" max="' +
          max +
          '"></progress></div>',
      )
      .join("") +
    (rows.length ? "" : "لا توجد بيانات بعد.") +
    "</article>";
  const quarters = [
    "كانون الثاني – آذار",
    "نيسان – حزيران",
    "تموز – أيلول",
    "تشرين الأول – كانون الأول",
  ];
  const weekdays = a.busiest_weekdays || [],
    total = Number(a.satisfaction.total),
    share = total ? (100 * a.satisfaction.positive) / total : 0,
    visits = a.most_visited.reduce((sum, r) => sum + Number(r.visits), 0),
    top = a.most_visited[0];
  const tile = (label, value, note) =>
    "<div><dt>" +
    label +
    '</dt><dd><b class="figure">' +
    value +
    "</b><span>" +
    note +
    "</span></dd></div>";
  return (
    '<section class="section insights"><h1>إحصاءات السياحة</h1><p>تُحسب الزيارات عند إكمال الحجز. تجمع هذه اللوحة بيانات العينة وتجارب الزوار على هذه النسخة.</p>' +
    reading(a, visits, share) +
    '<div class="insight-head"><div class="satisfaction"><svg viewBox="0 0 120 120" aria-hidden="true"><circle class="ring-track" cx="60" cy="60" r="50"/><circle class="ring-value" cx="60" cy="60" r="50" pathLength="100" stroke-dasharray="' +
    share +
    ' 100" transform="rotate(-90 60 60)"/></svg><div><h2>رضا الزوار</h2><strong class="figure">' +
    (total ? arabic(Math.round(share)) + UI.t("٪", "%") : "—") +
    "</strong><p>" +
    UI.t("أعطوا الخدمة أربع نجوم أو خمسًا", "gave four or five stars") +
    '</p></div></div><dl class="tiles">' +
    tile(
      "زيارات مكتملة",
      arabic(visits),
      UI.t("من سجل الزيارات", "from the visit ledger"),
    ) +
    tile(
      "متوسط التقييم",
      a.satisfaction.mean ? arabic(a.satisfaction.mean) : "—",
      a.satisfaction.mean ? stars(a.satisfaction.mean) : "",
    ) +
    tile(
      UI.t("التقييمات", "Reviews"),
      arabic(total),
      UI.t("من حجوزات مكتملة", "from completed bookings"),
    ) +
    tile(
      UI.t("أكثر موقع زيارة", "Top place"),
      top ? arabic(top.visits) : "—",
      top ? esc(item("sites", top.site_id)?.name_ar) : "",
    ) +
    '</dl></div><div class="panels">' +
    Tatreez.network(catalog) +
    monthlyChart(a.monthly || []) +
    ranking(
      "المواقع الأكثر زيارة",
      a.most_visited,
      (r) => item("sites", r.site_id)?.name_ar,
      "visits",
      a.most_visited[0]?.visits || 1,
    ) +
    ranking(
      "مواسم الذروة",
      a.peak_quarters,
      (r) => quarters[r.quarter - 1],
      "visits",
      a.peak_quarters[0]?.visits || 1,
    ) +
    ranking(
      "تقييمات المرشدين",
      a.guide_ratings,
      (r) => item("guides", r.guide_id)?.name_ar,
      "rating",
      5,
    ) +
    ranking(
      "تقييمات المواقع",
      a.site_ratings,
      (r) => item("sites", r.site_id)?.name_ar,
      "rating",
      5,
    ) +
    (weekdays.length
      ? ranking(
          UI.t("أيام الذروة", "Busiest days"),
          weekdays,
          (r) => UI.weekday(r.weekday),
          "visits",
          weekdays[0].visits,
        )
      : "") +
    "</div></section>"
  );
}
function signInPrompt() {
  return (
    '<section class="section bookings-page"><h1>حجوزاتي</h1><div class="empty-state"><h2>' +
    (sessionDown
      ? UI.t("الحسابات متوقفة مؤقتًا", "Accounts are briefly unavailable")
      : UI.t("زياراتك في مكان واحد.", "Your visits, in one place.")) +
    "</h2><p>" +
    (sessionDown
      ? UI.t(
          "خدمة الجلسات لا تستجيب الآن. حجوزاتك محفوظة وتظهر عند رجوعها.",
          "The session service is not responding. Your bookings are stored and will return with it.",
        )
      : "سجّل الدخول لعرض حجوزاتك وتقييماتك.") +
    '</p><button class="primary" data-act="' +
    (sessionDown ? "retry-session" : "login") +
    '">' +
    (sessionDown ? UI.t("حاول مجددًا", "Try again") : "تسجيل الدخول") +
    "</button></div></section>"
  );
}
function pageTitle(path, data) {
  const name =
    path === "/bookings"
      ? "حجوزاتي"
      : path === "/analytics"
        ? "إحصاءات السياحة"
        : path === "/plan"
          ? UI.t("خطّط زيارتك", "Plan your visit")
          : path.startsWith("/compare")
            ? UI.t("مقارنة بين مكانين", "Compare places")
            : data?.MongoDB?.site.name_ar ||
              (path === "/" ? "" : UI.t("ضعت بين الحارات", "Lost in the lanes"));
  document.title =
    (name ? UI.text(name) + " · " : "") +
    UI.t("أطلس التراث الفلسطيني", "Palestine Heritage Atlas");
}
async function readSite(id) {
  const begun = performance.now(),
    data = await api("sites/" + encodeURIComponent(id));
  recordRead(id, data, performance.now() - begun);
  return data;
}
function failure(e) {
  document.body.classList.remove("home-page");
  view.innerHTML =
    '<section class="page-error"><h1>' +
    UI.t("نعود للحكاية قريبًا.", "Back to the story, soon.") +
    "</h1><p>" +
    esc(UI.text(e.message)) +
    '</p><button class="primary" data-act="retry">' +
    UI.t("حاول مجددًا", "Try again") +
    "</button></section>";
}
/* A link that leads nowhere opens a small drawn alley instead of a blank redirect: the lanes are
 * traced, a walker follows the trail to a dead end, and three real places are offered. */
const lanes =
  "M20 178 H150 Q166 178 166 162 V128 Q166 112 182 112 H300 Q318 112 318 130 V176 Q318 192 302 192 H214 Q198 192 198 208 V258 Q198 274 214 274 H262";
function lost(path) {
  let seed = 0;
  for (const char of path) seed = (seed * 31 + char.charCodeAt(0)) % 9973;
  const pool = catalog.sites.filter((s) => !s.archived && destinationPhotos[s.name_ar]),
    picks = [];
  while (picks.length < Math.min(3, pool.length)) {
    const s = pool[(seed + picks.length * 5) % pool.length];
    if (!picks.includes(s)) picks.push(s);
    else seed++;
  }
  const blocks = [
    "M36 40 H142 V96 H104 V150 H36Z",
    "M184 34 H296 V94 H246 V96 H184Z",
    "M338 42 H444 V160 H388 V116 H338Z",
    "M36 206 H128 V250 H176 V326 H36Z",
    "M222 210 H300 V246 H340 V326 H222 V292 H246 V258 H222Z",
    "M362 212 H444 V326 H362Z",
  ];
  return (
    '<section class="lost-page wrap"><figure class="lost-art" aria-hidden="true"><svg viewBox="0 0 480 360" focusable="false">' +
    blocks
      .map((d, i) => '<path class="lost-block" pathLength="1" style="--i:' + i + '" d="' + d + '"/>')
      .join("") +
    '<defs><mask id="lostTrail"><path class="lost-reveal" pathLength="1" d="' + lanes + '"/></mask></defs>' +
    '<path class="lost-trail" mask="url(#lostTrail)" d="' + lanes + '"/>' +
    '<g class="lost-end" transform="translate(262 274)"><circle class="lost-ring" r="14"/><path d="M-6 -6l12 12M6 -6l-12 12"/></g>' +
    (matchMedia("(prefers-reduced-motion: reduce)").matches
      ? '<circle class="lost-walker" r="6" cx="262" cy="274"/>'
      : '<circle class="lost-walker" r="6"><animateMotion dur="2.2s" begin="0.7s" fill="freeze" calcMode="spline" keyPoints="0;1" keyTimes="0;1" keySplines="0.45 0.05 0.3 1" path="' +
        lanes +
        '"/></circle>') +
    '</svg><svg class="lost-compass" viewBox="-50 -50 100 100" focusable="false"><circle r="44"/><path class="lost-ticks" d="M0 -44v9M0 44v-9M-44 0h9M44 0h-9"/><g class="lost-needle"><path class="lost-north" d="M0 -32 L7 0 H-7Z"/><path d="M0 32 L7 0 H-7Z"/></g><text y="-34">N</text></svg></figure>' +
    '<div class="lost-copy"><p class="lost-kicker">' +
    UI.t("٤٠٤ · زقاق مسدود", "404 · A dead end") +
    "</p><h1>" +
    UI.t("ضعت بين الحارات؟", "Lost in the lanes?") +
    "</h1><p>" +
    UI.t(
      "هذا الزقاق لا يوصل إلى مكان في الأطلس. لكن الحارات القديمة تلتقي دائمًا، فجرّب واحدة من هذه:",
      "This lane does not lead to a place in the atlas. Old lanes always meet again, so try one of these:",
    ) +
    '</p><div class="nearby-grid lost-places">' +
    picks.map((s) => placeCard(s._id, s.name_ar)).join("") +
    '</div><p class="lost-actions"><a class="button-olive" href="#/">' +
    UI.t("ارجع إلى بداية الحكاية", "Back to the beginning") +
    '</a><button type="button" class="finder-open lost-find">' +
    UI.t("أو ابحث عن مكان", "Or find a place") +
    ' <kbd aria-hidden="true">/</kbd></button></p></div></section>'
  );
}
/* Sessions end when they expire or when Redis restarts without its data. */
function sessionEnded() {
  me = null;
  account();
}
/* Back and forward return to the reader's place on the page; links start at the top. */
const positions = new Map();
let traversed = false;
if ("navigation" in window) {
  history.scrollRestoration = "manual";
  navigation.addEventListener("navigate", (event) => {
    positions.set(location.hash.slice(1) || "/", window.scrollY);
    traversed = event.navigationType === "traverse";
  });
}
function returnTop(path) {
  const top = traversed ? positions.get(path) || 0 : 0;
  traversed = false;
  return top;
}
async function route() {
  const rev = ++revision,
    path = location.hash.slice(1) || "/";
  UI.cleanup();
  UI.closeMenu();
  view.setAttribute("aria-busy", "true");
  try {
    let data, draw;
    if (path === "/") {
      draw = home;
    } else if (path === "/bookings" && !me) {
      draw = () => (view.innerHTML = signInPrompt());
    } else if (path === "/plan") {
      draw = () => (view.innerHTML = Journey.page());
    } else if (path.split("/")[1] === "compare") {
      const pair = await Promise.all(Journey.compareIds(path).map(readSite));
      draw = () => (view.innerHTML = Journey.compare(pair));
    } else if (path === "/bookings") {
      const [rows, suggested] = await Promise.all([
        api("bookings"),
        // Recommendations are a courtesy; the booking list must not depend on them.
        api("recommendations").catch(() => []),
      ]);
      draw = () => (view.innerHTML = bookings(rows, suggested));
    } else if (path === "/analytics") {
      data = await api("analytics");
      draw = () => (view.innerHTML = analytics(data));
    } else if (path.startsWith("/site/")) {
      data = await readSite(decodeURIComponent(path.split("/")[2]));
      draw = () => (view.innerHTML = site(data));
    } else {
      draw = () => (view.innerHTML = lost(path));
    }
    if (rev !== revision) return;
    await UI.swap(() => {
      if (rev !== revision) return;
      document.body.classList.toggle("home-page", path === "/");
      draw();
      for (const a of document.querySelectorAll("#mainNav a")) {
        if (
          !a.dataset.section &&
          (a.hash === "#" + path ||
            (path.startsWith("/site/") && a.hash === "#/") ||
            (path.startsWith("/compare") && a.hash === "#/plan"))
        )
          a.setAttribute("aria-current", "page");
        else a.removeAttribute("aria-current");
      }
      UI.translate(view);
      UI.mount(view);
      Tatreez.mount(view);
      Motion.mount(view);
      pageTitle(path, data);
      window.scrollTo({ top: returnTop(path), behavior: "instant" });
      Journey.mount();
    });
  } catch (e) {
    if (rev !== revision) return;
    if (e.status === 401) {
      sessionEnded();
      view.innerHTML = signInPrompt();
      UI.translate(view);
    } else if (e.status === 404 && path.startsWith("/site/")) {
      document.body.classList.remove("home-page");
      view.innerHTML = lost(path);
      UI.translate(view);
      pageTitle("/lost");
      window.scrollTo({ top: 0, behavior: "instant" });
    } else failure(e);
  } finally {
    if (rev === revision) view.setAttribute("aria-busy", "false");
  }
}
/* Read the open page again in place, so the cache state changes under the reader's eyes. */
async function reread(id) {
  const rev = revision,
    data = await readSite(id);
  if (rev !== revision) return;
  const top = window.scrollY;
  view.innerHTML = site(data);
  UI.translate(view);
  UI.mount(view);
  Tatreez.mount(view);
  Motion.mount(view);
  window.scrollTo({ top, behavior: "instant" });
  view.querySelector('[data-act="reread"]').focus({ preventScroll: true });
}
$("#close").onclick = () => dialog.close();
dialog.addEventListener("close", () => {
  if (!dialog.open) pending = null;
});
$("#account").onclick = () =>
  me
    ? modal(
        "حساب الزائر",
        '<p class="profile-name" data-user-content dir="auto">' +
          esc(me.name) +
          '</p><dl class="profile-details"><dt>' +
          UI.t("اهتماماتك", "Your interests") +
          "</dt><dd>" +
          esc(
            (me.interests || []).map(UI.text).join(" · ") ||
              UI.t("لم تُحدّد بعد", "Not set"),
          ) +
          "</dd><dt>" +
          UI.t("لغاتك", "Your languages") +
          "</dt><dd>" +
          esc(
            (me.languages || [])
              .map((code) => UI.languageName(code))
              .join(" · "),
          ) +
          '</dd></dl><button class="primary" data-act="logout">تسجيل الخروج</button>',
      )
    : auth();
$("#menuToggle").onclick = () => {
  const open = $("#menuToggle").getAttribute("aria-expanded") !== "true";
  $("#menuToggle").setAttribute("aria-expanded", String(open));
  $("#mainNav").classList.toggle("is-open", open);
};
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") UI.closeMenu();
});
$("#language").onchange = (event) => {
  UI.toggleLanguage(event.target.value);
  account();
  sessionBanner();
  if (catalog) {
    footerIndex();
    route();
  } else start();
};
document.addEventListener("click", async (event) => {
  const sectionLink = event.target.closest("[data-section]");
  if (sectionLink) {
    event.preventDefault();
    if (location.hash && location.hash !== "#/") {
      history.pushState(null, "", "#/");
      await route();
    }
    UI.closeMenu();
    UI.scrollToSection(sectionLink.dataset.section);
    return;
  }
  if (event.target.closest('a[href="#photoCredits"]')) {
    event.preventDefault();
    $("#photoCredits").open = true;
    UI.scrollToSection("photoCredits");
    return;
  }
  if (event.target.closest(".skip-link")) {
    event.preventDefault();
    view.focus();
    return;
  }
  const b = event.target.closest("[data-act]");
  if (!b || b.disabled) return;
  const act = b.dataset.act,
    id = b.dataset.id;
  if (act === "retry") return catalog ? route() : start();
  if (act === "then-zoom") {
    const zoomed = b.getAttribute("aria-pressed") !== "true";
    b.setAttribute("aria-pressed", String(zoomed));
    b.closest(".then-now-photo").classList.toggle("is-zoomed", zoomed);
    return;
  }
  if (act === "gallery-view") return UI.setGalleryMode(b.dataset.mode);
  if (act === "interest-focus") {
    $("#city").value = "";
    $("#search").value = "";
    $("#tag").value = b.dataset.tag;
    cards();
    UI.scrollToSection("explore");
    $("#tag").focus({ preventScroll: true });
    return;
  }
  if (act === "top") {
    view.focus({ preventScroll: true });
    window.scrollTo({
      top: 0,
      behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "instant"
        : "smooth",
    });
    return;
  }
  if (act === "explore") {
    UI.scrollToSection("explore");
    $("#search")?.focus({ preventScroll: true });
    return;
  }
  if (act === "introduction") {
    UI.scrollToSection("introduction");
    return;
  }
  if (act === "city-focus") {
    $("#city").value = id;
    $("#search").value = "";
    $("#tag").value = "";
    cards();
    UI.scrollToSection("explore");
    $("#city").focus({ preventScroll: true });
    return;
  }
  if (act === "jump") return UI.scrollToSection(b.dataset.target);
  if (act === "toggle-password") {
    const field = b.parentElement.querySelector("input"),
      show = field.type === "password";
    field.type = show ? "text" : "password";
    b.setAttribute("aria-pressed", String(show));
    b.textContent = show ? UI.t("إخفاء", "Hide") : UI.t("إظهار", "Show");
    return;
  }
  if (act === "clear-filter") {
    for (const key of id === "all" ? ["search", "city", "tag"] : [id])
      $("#" + key).value = "";
    cards();
    $("#" + (id === "all" ? "search" : id)).focus({ preventScroll: true });
    return;
  }
  if (act === "booking-filter") {
    for (const chip of view.querySelectorAll('[data-act="booking-filter"]'))
      chip.setAttribute("aria-pressed", String(chip === b));
    for (const card of view.querySelectorAll(".booking-card"))
      card.hidden = Boolean(id) && card.dataset.status !== id;
    return;
  }
  if (act === "cancel")
    return modal(
      "إلغاء الحجز",
      '<p class="modal-lead">' +
        UI.t(
          "لا يمكن التراجع عن الإلغاء. ستحتاج إلى طلب حجز جديد إذا غيّرت رأيك.",
          "Cancelling cannot be undone. You would need a new booking if you change your mind.",
        ) +
        '</p><div class="dialog-actions"><button class="primary danger" data-act="cancel-now" data-id="' +
        esc(id) +
        '">' +
        UI.t("نعم، ألغِ الحجز", "Yes, cancel it") +
        '</button><button class="secondary" data-act="keep">' +
        UI.t("احتفظ بالحجز", "Keep my booking") +
        "</button></div>",
    );
  if (act === "keep") return dialog.close();
  if (act === "login" || act === "register") return auth(act === "register");
  if (act === "book") return bookingForm(b.dataset.kind, id);
  if (act === "review")
    return modal(
      "تقييم الخدمة",
      '<form id="rating" data-id="' +
        esc(id) +
        '"><fieldset class="star-input"><legend>النجوم</legend><div>' +
        [5, 4, 3, 2, 1]
          .map(
            (n) =>
              '<input type="radio" name="rating" id="rate' +
              n +
              '" value="' +
              n +
              '"' +
              (n === 5 ? " checked" : "") +
              '><label for="rate' +
              n +
              '"><span class="sr-only">' +
              arabic(n) +
              UI.t(" من ٥", " of 5") +
              '</span><span aria-hidden="true">★</span></label>',
          )
          .join("") +
        '</div></fieldset><label>تعليقك<textarea name="body" maxlength="600" required></textarea><small class="field-hint" id="reviewCount">' +
        arabic(0) +
        " / " +
        arabic(600) +
        '</small></label><button class="primary">حفظ تقييمي</button></form>',
    );
  b.disabled = true;
  try {
    if (act === "logout") {
      await api("logout", {});
      me = null;
      account();
      dialog.close();
    } else if (act === "retry-session") {
      await loadVisitor();
      if (sessionDown)
        return UI.toast(
          UI.t("ما زالت خدمة الجلسات متوقفة.", "The session service is still down."),
        );
      dialog.close();
      UI.toast(UI.t("عادت خدمة الجلسات.", "The session service is back."));
    } else if (act === "reread") {
      return await reread(id);
    } else {
      const step = act === "cancel-now" ? "cancel" : act;
      await api("bookings/" + id + "/" + step, {});
      if (act === "cancel-now") dialog.close();
      UI.toast(
        {
          confirm: UI.t("تأكّد الحجز.", "Booking confirmed."),
          complete: UI.t(
            "سُجّلت زيارتك وخُتم جوازك. شاركنا رأيك.",
            "Visit recorded and your passport stamped. Tell us about it.",
          ),
          cancel: UI.t("أُلغي الحجز.", "Booking cancelled."),
        }[step],
      );
    }
    await route();
  } catch (e) {
    if (e.status === 401) {
      sessionEnded();
      return auth();
    }
    modal("تعذّر تنفيذ الطلب", "<p>" + esc(e.message) + "</p>");
  } finally {
    b.disabled = false;
  }
});
document.addEventListener("submit", async (event) => {
  event.preventDefault();
  const f = event.target,
    button = event.submitter;
  if (!button || button.disabled) return;
  button.disabled = true;
  const data = Object.fromEntries(new FormData(f));
  try {
    if (f.id === "auth") {
      me = await api(button.value, {
        ...data,
        language: UI.language,
        interests: new FormData(f).getAll("interest"),
      });
      account();
      UI.toast(UI.t("أهلًا بك.", "Welcome."));
      if (pending) {
        const p = pending;
        pending = null;
        return bookingForm(p.kind, p.id);
      }
    }
    if (f.id === "booking") {
      const schedule = data.mode === "scheduled";
      await api("bookings", {
        kind: f.dataset.kind,
        offering: f.dataset.id,
        at: schedule ? new Date(data.at).toISOString() : null,
        departure:
          schedule && data.departure
            ? new Date(data.departure).toISOString()
            : null,
      });
      location.hash = "/bookings";
      UI.toast(UI.t("وصل طلب الحجز.", "Booking requested."));
    }
    if (f.id === "rating") {
      await api("bookings/" + f.dataset.id + "/review", {
        rating: Number(data.rating),
        body: data.body,
      });
      UI.toast(UI.t("حُفظ تقييمك، شكرًا لك.", "Review saved. Thank you."));
    }
    dialog.close();
    await route();
  } catch (e) {
    $(".error").textContent = UI.text(e.message);
  } finally {
    button.disabled = false;
  }
});
function footerIndex() {
  const column = (title, links) =>
    "<section><h2>" + title + "</h2><ul>" + links.join("") + "</ul></section>";
  const link = (href, label) =>
    '<li><a href="' + href + '">' + label + "</a></li>";
  $("#footerIndex").setAttribute(
    "aria-label",
    UI.t("فهرس الأطلس", "Atlas index"),
  );
  $("#footerIndex").innerHTML =
    catalog.cities
      .map((c) =>
        column(
          esc(UI.text(c.name)),
          catalog.sites
            .filter((s) => s.city_id === c.id)
            .map((s) => link(linkSite(s._id), esc(UI.text(s.name_ar)))),
        ),
      )
      .join("") +
    column(UI.t("أدوات الزائر", "Visitor tools"), [
      link("#/plan", UI.t("خطّط زيارتك", "Plan a visit")),
      link("#/compare", UI.t("قارن بين مكانين", "Compare places")),
      link("#/bookings", UI.t("حجوزاتي", "My bookings")),
      link("#/analytics", UI.t("إحصاءات السياحة", "Tourism insights")),
    ]);
}
async function start() {
  try {
    // Sign-in state lives in Redis; losing it must not take the catalogue down.
    const [places] = await Promise.all([api("catalog"), loadVisitor()]);
    catalog = places;
    footerIndex();
    await route();
  } catch (e) {
    failure(e);
  } finally {
    view.setAttribute("aria-busy", "false");
  }
}
document.addEventListener("input", (event) => {
  if (event.target.name === "body" && $("#reviewCount"))
    $("#reviewCount").textContent =
      arabic(event.target.value.length) + " / " + arabic(600);
});
UI.chrome();
window.addEventListener("hashchange", route);
start();
