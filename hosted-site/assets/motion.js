"use strict";
/* Scroll choreography. Content is complete without it: every effect is added on top of a readable page,
 * follows the reader's own scrolling and is absent when reduced motion is requested. */
const Motion = (() => {
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  let root = null,
    watchers = [],
    frame = 0;
  const clamp = (n) => Math.max(0, Math.min(1, n));

  /* Headings rise line by line. Arabic is split between words or lines, never inside a word. */
  function splitLines(scope) {
    for (const heading of scope.querySelectorAll(
      ".section-title, .intro-copy h2, .closing-content h2",
    )) {
      if (heading.dataset.split) continue;
      heading.dataset.split = "lines";
      const lines = [[]];
      for (const node of Array.from(heading.childNodes)) {
        if (node.nodeName === "BR") lines.push([]);
        else lines[lines.length - 1].push(node);
      }
      heading.replaceChildren(
        ...lines.map((nodes) => {
          const line = document.createElement("span"),
            inner = document.createElement("span");
          line.className = "line";
          inner.append(...nodes);
          line.append(inner, " ");
          return line;
        }),
      );
    }
  }
  function splitWords(scope) {
    const text = scope.querySelector(".manifesto-lead");
    if (!text || text.dataset.split) return;
    text.dataset.split = "words";
    const words = text.textContent.trim().split(/\s+/);
    text.replaceChildren(
      ...words.flatMap((word, i) => {
        const span = document.createElement("span");
        span.textContent = word;
        return i ? [" ", span] : [span];
      }),
    );
  }

  /* The opening photograph pulls back into a card as it is scrolled away. */
  function openingScene() {
    const stage = root.querySelector(".hero-stage");
    if (!stage) return;
    const hero = stage.firstElementChild,
      progress = clamp(-stage.getBoundingClientRect().top / Math.max(1, hero.offsetHeight));
    hero.style.setProperty("--hp", progress.toFixed(4));
    hero.classList.toggle("is-arch", progress > 0.6);
  }
  function manifesto() {
    const section = root.querySelector(".manifesto");
    if (!section) return;
    const words = section.querySelectorAll(".manifesto-lead span"),
      box = section.getBoundingClientRect(),
      travel = box.height - innerHeight * 0.95,
      share = clamp((innerHeight * 0.2 - box.top) / travel),
      lit = Math.round(clamp(share / 0.45) * words.length);
    words.forEach((word, i) => word.classList.toggle("is-lit", i < lit));
    /* The map beside the words is stitched north to south, then the road between the cities. */
    section.style.setProperty(
      "--draw",
      clamp((innerHeight * 0.85 - box.top) / (box.height * 0.7)).toFixed(4),
    );
  }
  function cityProgress() {
    const story = root.querySelector(".destination-story");
    if (!story) return;
    const box = story.getBoundingClientRect();
    story.style.setProperty(
      "--story",
      clamp(
        (innerHeight * 0.5 - box.top) / (box.height - innerHeight * 0.4),
      ).toFixed(4),
    );
  }
  /* The walk on a place page: the trail draws as the section is read and the walker reaches each stop. */
  let walk = null;
  function walkSetup() {
    walk = null;
    const map = root.querySelector(".walk-map");
    if (!map) return;
    const reveal = map.querySelector(".walk-reveal"),
      length = reveal.getTotalLength(),
      marks = Array.from(map.querySelectorAll(".walk-mark")),
      at = marks.map((mark) => {
        const [x, y] = mark
          .getAttribute("transform")
          .match(/[-\d.]+/g)
          .map(Number);
        let best = 0,
          gap = Infinity;
        for (let i = 0; i <= 160; i++) {
          const q = reveal.getPointAtLength((i / 160) * length),
            g = (q.x - x) ** 2 + (q.y - y) ** 2;
          if (g < gap) [gap, best] = [g, i / 160];
        }
        return best;
      });
    walk = {
      map,
      reveal,
      length,
      marks,
      at,
      walker: map.querySelector(".walker"),
      stops: Array.from(root.querySelectorAll(".walk-stops li")),
      last: null,
    };
    map.classList.add("is-walking");
  }
  function walkStep() {
    if (!walk?.map.isConnected) return;
    const box = walk.map.getBoundingClientRect(),
      p = clamp((innerHeight * 0.88 - box.top) / (innerHeight * 0.62)),
      q = walk.reveal.getPointAtLength(p * walk.length),
      ahead = walk.reveal.getPointAtLength(Math.min(walk.length, p * walk.length + 2));
    walk.reveal.style.strokeDashoffset = String(1 - p);
    walk.walker.setAttribute("transform", `translate(${q.x.toFixed(1)} ${q.y.toFixed(1)})`);
    walk.walker.classList.toggle("faces-back", ahead.x < q.x);
    walk.walker.classList.toggle("has-arrived", p >= 1);
    walk.walker.classList.toggle("has-started", p > 0);
    walk.at.forEach((share, i) => {
      const reached = p >= share - 0.01;
      walk.marks[i].classList.toggle("is-reached", reached);
      walk.stops[i]?.classList.toggle("is-reached", reached);
    });
    /* The walker steps only while the reader scrolls. */
    if (walk.last !== null && walk.last !== p && p > 0 && p < 1) {
      const walker = walk.walker;
      walker.classList.add("is-moving");
      clearTimeout(walk.rest);
      walk.rest = setTimeout(() => walker.classList.remove("is-moving"), 200);
    }
    walk.last = p;
  }

  /* The band of names runs on its own, speeds up with the reader's scrolling and turns back when they do. */
  let band = null;
  function bandSetup() {
    const track = root.querySelector(".marquee-track");
    band = track ? { track, p: 0, boost: 0, sign: 1, last: scrollY, on: false, frame: 0 } : null;
    if (band)
      watch([track.parentElement], {}, (entry) => {
        band.on = entry.isIntersecting;
        if (band.on && !band.frame) band.frame = requestAnimationFrame(bandStep);
      });
  }
  function bandStep() {
    band.frame = 0;
    if (!band.on || !band.track.isConnected) return;
    const half = band.track.scrollWidth / 2;
    band.boost *= 0.92;
    band.p = (((band.p + band.sign * 0.55 + band.boost) % half) + half) % half;
    band.track.style.transform = `translateX(${UI.language === "ar" ? band.p : -band.p}px)`;
    band.frame = requestAnimationFrame(bandStep);
  }
  function bandScroll() {
    if (!band) return;
    const moved = scrollY - band.last;
    band.last = scrollY;
    if (moved) band.sign = moved > 0 ? 1 : -1;
    band.boost = Math.max(-14, Math.min(14, band.boost + moved * 0.12));
  }
  function update() {
    frame = 0;
    if (!root?.isConnected || still.matches) return;
    openingScene();
    manifesto();
    cityProgress();
    walkStep();
    bandScroll();
  }
  function queue() {
    if (!frame) frame = requestAnimationFrame(update);
  }

  /* The final figure is in the page from the start; counting only replays it. */
  function countUp(element) {
    const target = Number(element.dataset.value);
    if (!Number.isFinite(target)) return;
    const begun = performance.now();
    (function step(now) {
      const share = clamp((now - begun) / 900);
      element.textContent = UI.number(
        Math.round(target * (1 - Math.pow(1 - share, 3))),
      );
      if (share < 1 && element.isConnected) requestAnimationFrame(step);
    })(begun);
  }
  function watch(elements, options, seen) {
    if (!elements.length) return;
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) seen(entry, observer);
    }, options);
    for (const element of elements) observer.observe(element);
    watchers.push(observer);
  }
  function cleanup() {
    if (band?.frame) cancelAnimationFrame(band.frame);
    band = null;
    for (const observer of watchers) observer.disconnect();
    watchers = [];
  }
  function mount(scope) {
    cleanup();
    root = scope;
    walk = null;
    if (still.matches || !("IntersectionObserver" in window)) return;
    splitLines(scope);
    splitWords(scope);
    walkSetup();
    bandSetup();
    watch(
      scope.querySelectorAll(".atlas-figures [data-value]"),
      { threshold: 0.6 },
      (entry, observer) => {
        if (!entry.isIntersecting) return;
        observer.unobserve(entry.target);
        countUp(entry.target);
      },
    );
    /* With a drawn walk the map leads the stops; without one each stop lights as it is read. */
    watch(
      walk ? [] : scope.querySelectorAll(".walk-stops li"),
      { rootMargin: "0px 0px -38% 0px" },
      (entry) => {
        if (entry.isIntersecting || entry.boundingClientRect.top < 0)
          entry.target.classList.add("is-reached");
      },
    );
    watch(
      scope.querySelectorAll(".destination-chapter"),
      { rootMargin: "-35% 0px -45% 0px" },
      (entry) =>
        entry.target.classList.toggle("is-current", entry.isIntersecting),
    );
    const rail = scope.querySelector(".chapter-rail");
    if (rail)
      watch(
        scope.querySelectorAll(".chapter"),
        { rootMargin: "-48% 0px -48% 0px" },
        (entry) => {
          if (!entry.isIntersecting) return;
          rail.classList.add("is-on");
          rail.classList.toggle(
            "on-dark",
            entry.target.classList.contains("destinations-section"),
          );
        },
      );
    /* Keyboard focus inside the faded opening brings it back into view. */
    const hero = scope.querySelector(".cinema-hero");
    hero?.addEventListener("focusin", (event) => {
      if (hero.classList.contains("is-arch") && event.target.matches(":focus-visible"))
        scrollTo({ top: 0, behavior: "instant" });
    });
    update();
  }
  addEventListener("scroll", queue, { passive: true });
  addEventListener("resize", queue, { passive: true });
  still.addEventListener("change", () => {
    if (!root) return;
    root.querySelector(".cinema-hero")?.style.removeProperty("--hp");
    root.querySelector(".manifesto")?.style.removeProperty("--draw");
    mount(root);
  });
  return { mount };
})();
