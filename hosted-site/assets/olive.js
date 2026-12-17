"use strict";
/* Olive branches: the opening curtain on a visitor's first page, and the sprig that grows while a page is read.
 * Drawn as SVG and grown with CSS. With reduced motion the opening is skipped and every branch is complete. */
const Olive = (() => {
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  /* A small seeded generator keeps every branch the same from one visit to the next. */
  function seeded(seed) {
    let s = seed >>> 0 || 1;
    return () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296;
  }
  const round = (n) => Math.round(n * 10) / 10;
  function branch({ width = 560, height = 220, leaves = 15, olives = 5, seed = 7, bend = 46 } = {}) {
    const r = seeded(seed),
      p0 = [18, height * 0.62],
      p1 = [width * 0.34, height * 0.62 - bend],
      p2 = [width * 0.66, height * 0.62 + bend * 0.7],
      p3 = [width - 18, height * 0.42];
    const point = (t) => {
      const u = 1 - t;
      return [0, 1].map(
        (i) => u * u * u * p0[i] + 3 * u * u * t * p1[i] + 3 * u * t * t * p2[i] + t * t * t * p3[i],
      );
    };
    const angle = (t) => {
      const [x1, y1] = point(Math.max(0, t - 0.01)),
        [x2, y2] = point(Math.min(1, t + 0.01));
      return (Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI;
    };
    const stem = `M${p0}C${p1} ${p2} ${p3}`;
    let parts = "";
    for (let i = 0; i < leaves; i++) {
      const t = 0.07 + (i / (leaves - 1)) * 0.9,
        [x, y] = point(t),
        side = i % 2 ? 1 : -1,
        a = angle(t) + side * (30 + r() * 26),
        len = (52 + r() * 24) * (1 - t * 0.3),
        w = len * 0.16,
        tone = r() < 0.38 ? "leaf-silver" : "leaf-green";
      parts += `<g transform="translate(${round(x)} ${round(y)}) rotate(${round(a)})"><g class="olive-leaf ${tone}" data-at="${t.toFixed(3)}"><path d="M0 0C${round(len * 0.25)} ${round(-w)} ${round(len * 0.72)} ${round(-w)} ${round(len)} 0C${round(len * 0.72)} ${round(w)} ${round(len * 0.25)} ${round(w)} 0 0Z"/><path class="leaf-rib" d="M3 0L${round(len * 0.9)} 0"/></g></g>`;
    }
    for (let i = 0; i < olives; i++) {
      const t = 0.2 + (i / Math.max(1, olives - 1)) * 0.68 + r() * 0.04,
        [x, y] = point(t),
        a = angle(t) + 90 + (r() - 0.5) * 50;
      parts += `<g transform="translate(${round(x)} ${round(y)}) rotate(${round(a)})"><g class="olive-fruit${i % 2 ? " is-ripe" : ""}" data-at="${(t + 0.06).toFixed(3)}"><path class="olive-stalk" d="M0 0L11 0"/><ellipse cx="19" cy="0" rx="9" ry="6.4"/><ellipse class="olive-shine" cx="16" cy="-2.2" rx="2.6" ry="1.4"/></g></g>`;
    }
    return `<svg class="olive-branch" viewBox="0 0 ${width} ${height}" aria-hidden="true" focusable="false"><path class="olive-stem" pathLength="1" d="${stem}"/>${parts}</svg>`;
  }
  /* Each leaf waits for the stem to reach it. The policy refuses style attributes, so delays go through the CSSOM. */
  function grow(scope) {
    for (const part of scope.querySelectorAll("[data-at]"))
      part.style.setProperty("--at", part.dataset.at);
  }

  /* The loading notice in the page and the small sprig shown while a later page is read. */
  function loaders() {
    const waiting = document.querySelector(".loading-state");
    if (waiting && !waiting.querySelector(".olive-branch")) {
      waiting.insertAdjacentHTML("afterbegin", branch({ width: 300, height: 120, leaves: 9, olives: 3, seed: 3, bend: 22 }));
      waiting.classList.add("is-growing");
      grow(waiting);
    }
    if (!document.querySelector(".olive-pill")) {
      const pill = document.createElement("div");
      pill.className = "olive-pill";
      pill.setAttribute("aria-hidden", "true");
      pill.innerHTML = branch({ width: 150, height: 64, leaves: 6, olives: 2, seed: 11, bend: 12 });
      document.body.append(pill);
      grow(pill);
    }
  }

  /* The opening, once per visit and about four seconds long: the map of Palestine wearing the keffiyeh is
   * drawn in the middle of the screen, its outline first and then the cloth, while the atlas's name is set
   * beside it. Then the map comes forward and the curtain fades onto the page. */
  const LAST = 3800;
  function opening() {
    let seen = false;
    try {
      seen = sessionStorage.getItem("atlas-opening") === "1";
      sessionStorage.setItem("atlas-opening", "1");
    } catch (_) {
      /* Without storage the opening plays on each load. */
    }
    if (seen || still.matches || typeof Tatreez === "undefined") return;
    const t = UI.t,
      rtl = UI.language === "ar",
      title = t("أطلس التراث", "Heritage Atlas"),
      /* Latin letters rise one by one; Arabic rises a word at a time so its letters stay joined. */
      set = title
        .split(" ")
        .map(
          (word) =>
            `<span class="opening-word">${rtl ? `<span class="opening-glyph">${word}</span>` : [...word].map((ch) => `<span class="opening-glyph">${ch}</span>`).join("")}</span>`,
        )
        .join(" "),
      curtain = document.createElement("div");
    curtain.className = "opening";
    curtain.innerHTML = `<div class="opening-frame" aria-hidden="true"></div><div class="opening-stage"><svg class="opening-map" viewBox="40 6 220 612" aria-hidden="true" focusable="false">${Tatreez.keffiyeh("opening", { net: 21, blob: [4.4, 2.9], line: 1.3, wave: [15, 3.4, 3, 14], band: 24, zig: [2.4, 5] })}</svg><div class="opening-words"><p class="opening-eyebrow">${t("فلسطين، كما تُعاش", "PALESTINE, AS IT IS LIVED")}</p><p class="opening-title" aria-label="${title}">${set}</p><span class="opening-thread" aria-hidden="true"></span><p class="opening-cities">${[t("الخليل", "Hebron"), t("بيت لحم", "Bethlehem"), t("القدس", "Jerusalem"), t("نابلس", "Nablus")].map((c) => `<span>${c}</span>`).join('<i aria-hidden="true">✦</i>')}</p></div></div><button type="button" class="opening-skip">${t("تخطَّ المقدمة", "Skip the opening")}</button>`;
    document.body.append(curtain);
    document.documentElement.classList.add("has-opening");
    curtain.querySelectorAll(".opening-glyph").forEach((g, i) => g.style.setProperty("--i", i));
    curtain.querySelectorAll(".opening-cities > *").forEach((c, i) => c.style.setProperty("--i", i));
    const view = document.getElementById("view"),
      begun = performance.now();
    let closing = false;
    function lift() {
      if (closing) return;
      closing = true;
      observer.disconnect();
      removeEventListener("keydown", lift);
      curtain.classList.add("is-lifting");
      document.documentElement.classList.remove("has-opening");
      document.documentElement.classList.add("opening-done");
      setTimeout(() => curtain.remove(), 1000);
    }
    /* Lift once the name is set and the first page is drawn, never later than a few seconds more. */
    function ready() {
      if (view.getAttribute("aria-busy") !== "false") return;
      setTimeout(lift, Math.max(0, LAST - (performance.now() - begun)));
    }
    const observer = new MutationObserver(ready);
    observer.observe(view, { attributes: true, attributeFilter: ["aria-busy"] });
    ready();
    setTimeout(lift, LAST + 3000);
    curtain.addEventListener("click", lift);
    addEventListener("keydown", lift);
  }

  loaders();
  opening();
  return { branch, grow };
})();
