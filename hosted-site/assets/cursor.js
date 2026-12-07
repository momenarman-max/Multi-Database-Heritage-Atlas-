"use strict";
/* The atlas pointer: a terracotta point with a stitched ring that trails it and turns slowly. On links the
 * ring closes and grows; over photographs it opens into a lens that names the action. It is built on the
 * first real mouse move, so touch screens keep their own pointer; typing and dialogs use the system one. */
(() => {
  let started = false;
  addEventListener(
    "pointermove",
    function start(event) {
      if (started || event.pointerType !== "mouse") return;
      started = true;
      removeEventListener("pointermove", start);
      init(event);
    },
    { passive: true },
  );
  function init(first) {
    const still = matchMedia("(prefers-reduced-motion: reduce)"),
      html = document.documentElement,
      dot = document.createElement("div"),
      ring = document.createElement("div");
    dot.className = "cursor-dot";
    ring.className = "cursor-ring";
    for (const part of [dot, ring]) part.setAttribute("aria-hidden", "true");
    ring.innerHTML =
      '<svg viewBox="0 0 44 44" focusable="false"><circle cx="22" cy="22" r="20"/></svg><span class="cursor-label"></span>';
    document.body.append(ring, dot);
    html.classList.add("has-cursor");
    const label = ring.querySelector(".cursor-label"),
      links = 'a[href], button:not(:disabled), summary, label, select, [role="button"], [role="tab"], [data-act]',
      lenses = ".gallery-frame, .place-card, .scene-option, .destination-visual, .intro-image, .experience-photo, .site-hero > img",
      typing = 'input:not([type="radio"], [type="checkbox"], [type="range"]), textarea, [contenteditable="true"]';
    let x = first.clientX,
      y = first.clientY,
      rx = x,
      ry = y,
      frame = 0,
      shown = false;
    function place() {
      frame = 0;
      const pull = still.matches ? 1 : 0.2;
      rx += (x - rx) * pull;
      ry += (y - ry) * pull;
      dot.style.transform = `translate(${x}px, ${y}px)`;
      ring.style.transform = `translate(${rx.toFixed(1)}px, ${ry.toFixed(1)}px)`;
      if (Math.abs(x - rx) > 0.15 || Math.abs(y - ry) > 0.15) frame = requestAnimationFrame(place);
    }
    function read(target) {
      const el = target instanceof Element ? target : null,
        lens = el?.closest(lenses),
        link = el?.closest(links);
      ring.classList.toggle("is-lens", Boolean(lens));
      ring.classList.toggle("is-link", Boolean(link) && !lens);
      html.classList.toggle("cursor-text", Boolean(el?.closest(typing)));
      if (lens)
        label.textContent = lens.matches(".site-hero > img, .intro-image, .experience-photo, .destination-visual")
          ? UI.t("تأمّل", "Look")
          : UI.t("افتح", "Open");
    }
    function move(event) {
      if (event.pointerType && event.pointerType !== "mouse") return;
      x = event.clientX;
      y = event.clientY;
      if (!shown) {
        shown = true;
        html.classList.add("cursor-on");
      }
      read(event.target);
      if (!frame) frame = requestAnimationFrame(place);
    }
    addEventListener("pointermove", move, { passive: true });
    /* Leaving the window hides the pointer; it returns where the mouse comes back. */
    document.addEventListener("mouseout", (event) => {
      if (event.relatedTarget) return;
      shown = false;
      html.classList.remove("cursor-on");
    });
    addEventListener("pointerdown", () => ring.classList.add("is-pressed"));
    addEventListener("pointerup", () => ring.classList.remove("is-pressed"));
    /* A page change replaces what is under the pointer without moving it. */
    addEventListener("hashchange", () => setTimeout(() => read(document.elementFromPoint(x, y)), 900));
    move(first);
  }
})();
