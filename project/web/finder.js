"use strict";
/* Quick find: press "/" or Ctrl+K (⌘K) on any page, type part of a place, city or theme,
 * and jump straight to it. It reads the catalogue app.js already holds, so nothing is fetched. */
const Finder = (() => {
  const t = (ar, en) => UI.t(ar, en);
  // Arabic is matched without vowel marks and with its common spelling variants folded together.
  const fold = (value) =>
    String(value ?? "")
      .toLowerCase()
      .normalize("NFKD")
      .replace(/[\u064B-\u065F\u0670\u0640\u0300-\u036f]/g, "")
      .replace(/[أإآٱ]/g, "ا")
      .replace(/ة/g, "ه")
      .replace(/ى/g, "ي")
      .replace(/ؤ/g, "و")
      .replace(/ئ/g, "ي")
      .replace(/^ال|\sال/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  const pages = () => [
    ["#/plan", t("خطّط زيارتك", "Plan a visit"), t("صفحة", "Page")],
    ["#/compare", t("قارن بين مكانين", "Compare places"), t("صفحة", "Page")],
    ["#/bookings", t("حجوزاتي", "My bookings"), t("صفحة", "Page")],
    ["#/analytics", t("إحصاءات السياحة", "Tourism insights"), t("صفحة", "Page")],
  ];
  let box, field, list, empty, entries = [], shown = [], active = 0, opener = null;

  function index() {
    const places = catalog.sites
      .filter((s) => !s.archived)
      .map((s) => {
        const town = city(s.city_id),
          tags = s.tags || [];
        return {
          href: linkSite(s._id),
          name: UI.text(s.name_ar),
          detail: [UI.text(town), ...tags.map((tag) => UI.text(tag))].join(" · "),
          photo: destinationPhotos[s.name_ar]?.[0],
          name_key: fold(s.name_ar + " " + UI.text(s.name_ar)),
          rest_key: fold([town, UI.text(town), ...tags, ...tags.map((tag) => UI.text(tag))].join(" ")),
        };
      });
    const links = pages().map(([href, name, detail]) => ({
      href,
      name,
      detail,
      name_key: fold(name),
      rest_key: "",
      page: true,
    }));
    return [...places, ...links];
  }

  function build() {
    box = document.createElement("dialog");
    box.className = "finder";
    box.innerHTML = `<form method="dialog" class="finder-box" role="search">
      <span class="finder-stitch" aria-hidden="true"></span>
      <label class="finder-field"><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.5 15.5 5 5"/></svg>
      <input type="text" autocomplete="off" spellcheck="false" role="combobox" aria-expanded="true" aria-controls="finderList" aria-autocomplete="list"><kbd class="finder-esc">Esc</kbd></label>
      <p class="finder-heading" id="finderHeading"></p>
      <ul class="finder-list" id="finderList" role="listbox" aria-labelledby="finderHeading"></ul>
      <p class="finder-empty" role="status"></p>
      <p class="finder-keys" aria-hidden="true"><span><kbd>↑</kbd><kbd>↓</kbd> <b class="finder-move"></b></span><span><kbd>Enter</kbd> <b class="finder-go"></b></span><span><kbd>Esc</kbd> <b class="finder-close"></b></span></p>
    </form>`;
    document.body.append(box);
    field = box.querySelector("input");
    list = box.querySelector(".finder-list");
    empty = box.querySelector(".finder-empty");
    field.addEventListener("input", () => show(field.value));
    field.addEventListener("keydown", keys);
    list.addEventListener("pointermove", (event) => {
      const option = event.target.closest("[role=option]");
      if (option) select(Number(option.dataset.i), false);
    });
    list.addEventListener("click", (event) => {
      const option = event.target.closest("[role=option]");
      if (option) go(Number(option.dataset.i));
    });
    // A click on the dimmed page around the box closes it.
    box.addEventListener("click", (event) => {
      if (event.target === box) close();
    });
    box.addEventListener("close", () => {
      document.documentElement.classList.remove("has-finder");
      opener?.focus?.({ preventScroll: true });
    });
  }

  function label() {
    field.placeholder = t("ابحث عن مكان، مدينة أو طابع…", "Find a place, city or theme…");
    field.setAttribute("aria-label", t("بحث سريع في الأطلس", "Quick find in the atlas"));
    box.setAttribute("aria-label", t("بحث سريع", "Quick find"));
    box.querySelector(".finder-move").textContent = t("للتنقل", "to move");
    box.querySelector(".finder-go").textContent = t("للفتح", "to open");
    box.querySelector(".finder-close").textContent = t("للإغلاق", "to close");
  }

  function rank(query) {
    const q = fold(query);
    if (!q) return entries.filter((e) => !e.page).slice(0, 8).concat(entries.filter((e) => e.page));
    const words = q.split(" ");
    return entries
      .map((e) => {
        let score = 0;
        for (const w of words) {
          if (e.name_key.startsWith(w) || e.name_key.includes(" " + w)) score += 3;
          else if (e.name_key.includes(w)) score += 2;
          else if (e.rest_key.includes(w)) score += 1;
          else return null;
        }
        return [score, e];
      })
      .filter(Boolean)
      .sort((a, b) => b[0] - a[0])
      .map(([, e]) => e)
      .slice(0, 9);
  }

  function show(query) {
    shown = rank(query);
    box.querySelector(".finder-heading").textContent = query.trim()
      ? t("النتائج", "Results")
      : t("أماكن وصفحات", "Places and pages");
    list.innerHTML = shown
      .map(
        (e, i) =>
          `<li role="option" id="finder-${i}" data-i="${i}" aria-selected="false" style="--i:${i}">` +
          (e.photo
            ? `<img src="/${e.photo}" alt="" width="56" height="56" loading="lazy" decoding="async">`
            : `<span class="finder-mark" aria-hidden="true">${e.page ? "✦" : "◆"}</span>`) +
          `<span class="finder-text"><strong>${esc(e.name)}</strong><small>${esc(e.detail)}</small></span><span class="finder-enter" aria-hidden="true">↵</span></li>`,
      )
      .join("");
    empty.textContent = shown.length
      ? ""
      : t("ما في مكان بهالاسم بعد. جرّب اسم مدينة أو كلمة مثل «سوق».", "Nothing by that name yet. Try a city or a word such as “market”.");
    box.classList.toggle("is-empty", !shown.length);
    select(0);
  }

  function select(i, scroll = true) {
    if (!shown.length) {
      field.removeAttribute("aria-activedescendant");
      return;
    }
    active = (i + shown.length) % shown.length;
    list.querySelectorAll("[role=option]").forEach((o, n) => o.setAttribute("aria-selected", String(n === active)));
    field.setAttribute("aria-activedescendant", "finder-" + active);
    if (scroll) list.children[active]?.scrollIntoView({ block: "nearest" });
  }

  function keys(event) {
    if (event.key === "ArrowDown") select(active + 1);
    else if (event.key === "ArrowUp") select(active - 1);
    else if (event.key === "Enter") go(active);
    else return;
    event.preventDefault();
  }

  function go(i) {
    const target = shown[i];
    if (!target) return;
    box.close();
    if (location.hash === target.href) window.scrollTo({ top: 0, behavior: "smooth" });
    else location.hash = target.href.slice(1);
  }

  function open() {
    if (typeof catalog === "undefined" || !catalog) return;
    if (!box) build();
    if (box.open) return;
    if (dialog.open) dialog.close();
    opener = document.activeElement;
    entries = index();
    label();
    field.value = "";
    show("");
    document.documentElement.classList.add("has-finder");
    box.showModal();
    field.focus();
  }

  function close() {
    if (box?.open) box.close();
  }

  const typing = (target) =>
    target.closest?.("input, textarea, select, [contenteditable=''], [contenteditable='true']");
  document.addEventListener("keydown", (event) => {
    const combo = (event.ctrlKey || event.metaKey) && !event.altKey && event.key.toLowerCase() === "k";
    const slash = event.key === "/" && !event.ctrlKey && !event.metaKey && !event.altKey && !typing(event.target);
    if (!combo && !slash) return;
    event.preventDefault();
    if (box?.open) close();
    else open();
  });
  document.addEventListener("click", (event) => {
    if (event.target.closest(".finder-open")) open();
  });

  return { open, close, fold };
})();
