"use strict";
/* Scroll choreography. Content is complete without it: every effect is added on top of a readable page,
 * follows the reader's own scrolling and is absent when reduced motion is requested. */
const Motion = (() => {
  const still = matchMedia("(prefers-reduced-motion: reduce)"),
    stageFits = matchMedia("(min-width: 941px) and (min-height: 680px)");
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
    const text = scope.querySelector(".manifesto p");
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

  /* The opening photograph narrows into an arch while the page is pinned to it. */
  function openingScene() {
    const stage = root.querySelector(".hero-stage");
    if (!stage) return;
    const hero = stage.firstElementChild,
      travel = stage.offsetHeight - hero.offsetHeight,
      progress =
        stageFits.matches && travel > 40
          ? clamp(-stage.getBoundingClientRect().top / travel)
          : 0;
    hero.style.setProperty("--hp", progress.toFixed(4));
    hero.classList.toggle("is-arch", progress > 0.42);
  }
  function manifesto() {
    const section = root.querySelector(".manifesto");
    if (!section) return;
    const words = section.querySelectorAll("p span"),
      box = section.getBoundingClientRect(),
      travel = box.height - innerHeight * 0.95,
      lit = Math.round(
        clamp((innerHeight * 0.2 - box.top) / travel) * words.length,
      );
    words.forEach((word, i) => word.classList.toggle("is-lit", i < lit));
    /* The map beside the words draws its coast, then its towns, then the atlas route. */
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
  function update() {
    frame = 0;
    if (!root?.isConnected || still.matches) return;
    openingScene();
    manifesto();
    cityProgress();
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
    for (const observer of watchers) observer.disconnect();
    watchers = [];
  }
  function mount(scope) {
    cleanup();
    root = scope;
    if (still.matches || !("IntersectionObserver" in window)) return;
    splitLines(scope);
    splitWords(scope);
    watch(
      scope.querySelectorAll(".atlas-figures [data-value]"),
      { threshold: 0.6 },
      (entry, observer) => {
        if (!entry.isIntersecting) return;
        observer.unobserve(entry.target);
        countUp(entry.target);
      },
    );
    watch(
      scope.querySelectorAll(".walk-stops li"),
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
