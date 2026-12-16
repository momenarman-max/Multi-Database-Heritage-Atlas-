"use strict";
/* Cross-stitch ornament, the visit register and the atlas network.
 * Motifs are original drawings inspired by Palestinian embroidery; they claim no village of origin. */
const Tatreez = (() => {
  const mirror = (rows) => [...rows, ...rows.slice(0, -1).reverse()];
  const motifs = {
    star: mirror([
      "......a......",
      ".....aaa.....",
      ".a..aa.aa..a.",
      ".aaaa...aaaa.",
      ".aaa..c..aaa.",
      "..a..ccc..a..",
      "aa..ccbcc..aa",
    ]),
    cypress: [
      "....b....",
      "...bbb...",
      "....b....",
      "...bbb...",
      "..bb.bb..",
      "...bbb...",
      "..bb.bb..",
      ".bb.a.bb.",
      "..bb.bb..",
      ".bb.a.bb.",
      "bbbbbbbbb",
      "....a....",
      "...aaa...",
    ],
    diamond: mirror(["...c...", "..c.c..", ".c.a.c.", "c.aaa.c"]),
  };
  /* One path per thread keeps long borders light. */
  function stitches(cells, size = 1) {
    const paths = {};
    for (const [x, y, thread] of cells) {
      const px = x * size,
        py = y * size,
        s = size * 0.72,
        o = size * 0.14;
      paths[thread] =
        (paths[thread] || "") +
        `M${px + o} ${py + o}l${s} ${s}m0-${s}l-${s} ${s}`;
    }
    return Object.entries(paths)
      .map(([thread, d]) => `<path class="thread thread-${thread}" d="${d}"/>`)
      .join("");
  }
  function place(rows, left, top) {
    const cells = [];
    rows.forEach((row, y) =>
      [...row].forEach((thread, x) => {
        if (thread !== ".") cells.push([left + x, top + y, thread]);
      }),
    );
    return cells;
  }
  let bandSequence = 0;
  function band(tone = "") {
    const id = "tatreez-" + ++bandSequence,
      width = 46,
      cells = [
        ...place(motifs.star, 1, 3),
        ...place(motifs.diamond, 16, 6),
        ...place(motifs.cypress, 25, 3),
        ...place(motifs.diamond, 36, 6),
      ];
    for (let x = 0; x < width; x++) {
      cells.push([x, x % 2, "a"], [x, 18 - (x % 2), "a"]);
    }
    return `<div class="tatreez-band ${tone}" aria-hidden="true"><svg width="100%" height="76" focusable="false"><defs><pattern id="${id}" width="${width * 4}" height="76" patternUnits="userSpaceOnUse">${stitches(cells, 4)}</pattern></defs><rect width="100%" height="76" fill="url(#${id})"/></svg></div>`;
  }

  /* Heritage passport: one page per city, one stamp per place, inked only by a completed booking.
   * `fresh` names the places stamped since the visitor last opened the page; they are pressed in view. */
  const inks = ["terracotta", "olive", "indigo"];
  const tilt = (id) => (parseInt(id.slice(-2), 16) % 15) - 7;
  /* Size a line of text to the room it has, in viewBox units. */
  const fit = (text, room, largest) =>
    Math.min(largest, room / (Math.max(text.length, 4) * 0.56)).toFixed(1);
  const motifAt = (x, y, size) =>
    `<g class="stamp-stitch" transform="translate(${x} ${y}) scale(${size / 7})">${stitches(place(motifs.diamond, 0, 0), 1)}</g>`;
  /* Two postmark faces: a round frank with the name on its rim, and a cut-corner entry stamp. */
  function postmark(s, b, n, town) {
    const t = UI.t,
      name = UI.text(s.name_ar),
      date = UI.day(b.service_at),
      land = t("فلسطين", "PALESTINE"),
      key = "pm" + s._id.slice(-6);
    if (n % 2 === 0)
      return `<svg class="stamp-art" viewBox="0 0 120 120" aria-hidden="true" focusable="false"><defs><path id="${key}t" d="M21 60A39 39 0 0 1 99 60"/><path id="${key}b" d="M15 60A45 45 0 0 0 105 60"/></defs><circle class="pm-line pm-bold" cx="60" cy="60" r="56"/><circle class="pm-line" cx="60" cy="60" r="51.5"/><circle class="pm-line pm-thin" cx="60" cy="60" r="31"/><text class="pm-name" font-size="${fit(name, 98, 10.5)}"><textPath href="#${key}t" startOffset="50%" text-anchor="middle">${esc(name)}</textPath></text><text class="pm-rim" font-size="6.4"><textPath href="#${key}b" startOffset="50%" text-anchor="middle">${esc(town)} · ${esc(land)}</textPath></text><text class="pm-star" x="10.5" y="62.5">✦</text><text class="pm-star" x="102.5" y="62.5">✦</text>${motifAt(53, 34, 14)}<rect class="pm-band" x="20" y="55" width="80" height="16"/><text class="pm-date" x="60" y="66" font-size="${fit(date, 74, 8)}">${esc(date)}</text><text class="pm-word" x="60" y="84" font-size="5.6">${esc(t("زيارة مكتملة", "VISITED"))}</text></svg>`;
    return `<svg class="stamp-art" viewBox="0 0 120 120" aria-hidden="true" focusable="false"><path class="pm-line pm-bold" d="M20 6H100L114 20V100L100 114H20L6 100V20Z"/><path class="pm-line" d="M23 12H97L108 23V97L97 108H23L12 97V23Z"/><text class="pm-word" x="60" y="25" font-size="6.6">${esc(land)} · ${esc(town)}</text>${motifAt(53, 30, 14)}<text class="pm-name" x="60" y="61" font-size="${fit(name, 88, 10.5)}">${esc(name)}</text><rect class="pm-band" x="16" y="69" width="88" height="16"/><text class="pm-date" x="60" y="80" font-size="${fit(date, 80, 8)}">${esc(date)}</text><text class="pm-word" x="60" y="99" font-size="5.6">${esc(t("دخول · زيارة مكتملة", "ENTRY · VISITED"))}</text></svg>`;
  }
  function stamp(s, b, link, n, ink, isNew, town) {
    const t = UI.t,
      name = esc(UI.text(s.name_ar)),
      face = b
        ? postmark(s, b, n, town)
        : `<svg class="stamp-motif" viewBox="0 0 7 7" aria-hidden="true" focusable="false">${stitches(place(motifs.diamond, 0, 0), 1)}</svg><strong>${name}</strong><small>${t("لم يُختم بعد", "Not stamped yet")}</small>`;
    return `<li><a class="stamp-slot${b ? " is-stamped" : ""}${isNew ? " is-new" : ""}" href="${link(s._id)}" data-site="${esc(s._id)}" data-tilt="${tilt(s._id)}"><span class="stamp" data-shape="${n % 2 ? "frame" : "round"}" data-ink="${ink}">${face}</span><span class="sr-only">${b ? `${name}، ${t("زرته في", "visited on")} ${esc(UI.day(b.service_at))}` : t("لم تزره بعد", "Not visited yet")}</span></a></li>`;
  }
  function register(rows, sites, city, link, holder, fresh = new Set()) {
    const t = UI.t,
      visits = new Map();
    for (const b of rows)
      if (b.status === "completed" && !visits.has(b.site_id))
        visits.set(b.site_id, b);
    const share = Math.round((100 * visits.size) / sites.length),
      cities = [];
    for (const s of sites) {
      let page = cities.find((c) => c.id === s.city_id);
      if (!page) cities.push((page = { id: s.city_id, sites: [] }));
      page.sites.push(s);
    }
    let n = 0;
    return `<section class="passport" aria-labelledby="registerTitle"><svg class="passport-ink" width="0" height="0" aria-hidden="true" focusable="false"><filter id="stampInk" x="-4%" y="-4%" width="108%" height="108%"><feTurbulence type="fractalNoise" baseFrequency="0.04" numOctaves="2" seed="3" result="warp"/><feDisplacementMap in="SourceGraphic" in2="warp" scale="1.8" result="pressed"/><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="1" seed="11" result="grain"/><feColorMatrix in="grain" type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 -1.25 1.32" result="worn"/><feComposite in="pressed" in2="worn" operator="in"/></filter></svg><header class="passport-cover"><p class="eyebrow">${t("دولة الحكايات · أطلس التراث", "Atlas of stories · Heritage")}</p><h2 id="registerTitle">${t("جواز التراث", "Heritage passport")}</h2>${holder ? `<p class="passport-holder"><span>${t("حامله", "Holder")}</span> <b data-user-content dir="auto">${esc(holder)}</b></p>` : ""}<p class="passport-count"><b class="figure">${UI.number(visits.size)}</b> ${t("من", "of")} <b class="figure">${UI.number(sites.length)}</b> ${t("أختام", "stamps")}</p><progress max="100" value="${share}" aria-label="${t("الأماكن التي خُتمت", "Places stamped")}"></progress></header><div class="passport-pages">${cities
      .map(
        (c, i) =>
          `<section class="passport-page" aria-label="${esc(UI.text(city(c.id)))}"><h3><span>${esc(UI.text(city(c.id)))}</span><small class="figure">${UI.number(i + 1)}</small></h3><ol>${c.sites
            .map((s) =>
              stamp(
                s,
                visits.get(s._id),
                link,
                n++,
                inks[i % inks.length],
                fresh.has(s._id),
                UI.text(city(c.id)),
              ),
            )
            .join("")}</ol></section>`,
      )
      .join("")}</div></section>`;
  }
  /* A freshly earned stamp is brought into view, then pressed onto the page. */
  function pressStamps(scope) {
    /* The page's policy refuses inline style attributes; the tilt is set through the CSSOM instead. */
    for (const slot of scope.querySelectorAll(".stamp-slot[data-tilt]"))
      slot.style.setProperty("--tilt", slot.dataset.tilt + "deg");
    const slots = scope.querySelectorAll(".stamp-slot.is-new");
    if (!slots.length) return;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    setTimeout(() => {
      if (!slots[0].isConnected) return;
      slots[0].scrollIntoView({ block: "center", behavior: still ? "instant" : "smooth" });
      setTimeout(() => {
        slots.forEach((slot, i) =>
          setTimeout(() => {
            slot.classList.add("is-pressing");
            slot.closest(".passport-page")?.classList.add("is-struck");
          }, i * 380),
        );
      }, still ? 0 : 700);
    }, 80);
  }

  /* Map of historic Palestine. The outline is Natural Earth 1:10m (public domain), Israel and Palestine joined,
   * the occupied Syrian Golan removed, simplified and projected into a 300 × 620 frame. */
  const outline =
    "M54.1 321.2L64.9 311.4L67.6 306.6L73.8 301.9L76.4 297.2L86.5 286.8L91.2 280.0L108.6 250.7L119.8 225.6L122.3 221.7L126.4 207.9L126.4 204.7L128.3 203.7L139.0 170.3L152.9 101.0L153.7 87.0L154.7 83.9L156.7 82.8L161.1 85.0L164.3 85.1L169.0 80.1L171.3 72.7L171.0 70.9L169.4 70.0L171.1 58.2L173.5 50.2L172.9 47.5L174.8 45.4L173.9 44.4L185.3 44.9L188.3 43.2L191.9 43.8L198.4 42.2L201.4 44.1L204.9 49.1L206.6 49.4L220.5 44.7L224.6 44.4L228.9 35.0L229.9 23.4L233.9 14.2L235.4 14.0L238.6 18.7L241.0 20.5L243.0 18.1L243.3 16.0L244.3 15.4L243.3 58.0L245.9 107.9L242.2 107.8L235.3 114.1L235.8 116.5L236.9 117.2L236.0 119.3L237.9 126.7L237.2 127.6L236.8 126.8L236.0 128.9L235.3 128.1L236.0 132.1L234.3 132.1L234.2 133.0L235.5 133.1L237.9 137.4L235.4 139.7L235.2 140.7L236.9 141.7L236.9 142.8L235.3 143.8L236.0 144.9L234.3 146.0L235.2 147.1L234.2 147.2L235.2 149.5L233.3 150.3L236.0 156.7L234.2 155.7L234.8 162.9L236.0 165.2L235.4 170.0L236.9 174.8L235.2 176.9L236.9 177.1L234.6 186.9L235.2 189.9L233.5 191.2L234.2 193.0L232.0 196.9L231.9 198.7L233.3 200.6L231.1 202.4L230.3 205.1L230.6 212.3L233.4 222.8L233.3 224.0L231.0 225.5L230.6 226.8L233.8 239.2L232.4 242.3L235.2 250.8L230.9 255.5L224.6 270.2L222.5 281.5L221.0 307.7L216.2 318.4L217.1 319.6L216.9 322.9L213.4 330.0L215.4 338.3L218.8 345.3L219.7 349.6L219.1 354.0L212.8 366.5L212.0 376.0L210.5 378.8L205.3 383.9L203.6 387.4L202.8 397.9L197.9 404.5L195.8 414.0L188.0 430.0L179.3 459.2L179.3 462.9L182.3 469.9L179.5 477.3L177.3 488.2L177.3 492.6L180.0 502.2L180.0 507.1L177.8 512.3L172.1 521.0L167.9 538.3L167.2 551.0L161.0 568.0L159.3 580.7L156.2 587.5L154.2 597.3L148.8 606.0L145.6 605.9L141.4 597.3L140.4 593.5L140.7 582.7L137.2 566.7L126.2 535.7L125.1 524.4L107.3 472.6L97.6 462.4L97.5 457.9L98.8 451.1L95.4 446.2L94.6 443.6L94.3 437.1L91.4 424.7L71.3 371.1L57.3 327.2L54.1 321.2Z";
  /* Atlas cities carry places; the other towns orient the reader. Label side is physical, not logical. */
  const mapCities = {
    القدس: { key: "jerusalem", x: 191.9, y: 249 },
    نابلس: { key: "nablus", x: 195.3, y: 179.7 },
    "بيت لحم": { key: "bethlehem", x: 188.3, y: 260.3 },
    الخليل: { key: "hebron", x: 175.3, y: 288.3 },
  };
  const towns = [
    ["عكا", "Akka", 170, 69.7, "end"],
    ["حيفا", "Haifa", 159.2, 90.2, "end"],
    ["يافا", "Jaffa", 127.6, 205.9, "end"],

    ["غزة", "Gaza", 89.6, 291.9, "end"],
  ];
  /* The land as a polygon, for deciding which marks fall inside it. */
  const land = outline
    .replace(/[MZ]/g, "")
    .split("L")
    .map((pair) => pair.trim().split(/\s+/).map(Number));
  function inside(x, y) {
    let hit = false;
    for (let i = 0, j = land.length - 1; i < land.length; j = i++) {
      const [xi, yi] = land[i],
        [xj, yj] = land[j];
      if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) hit = !hit;
    }
    return hit;
  }
  /* The keffiyeh worn by the land: the fishnet over the north and east, a dark band edged with zigzags
   * from the coast towards the Naqab, and wavy lines over the south-west. The home page map and the pointer
   * share this drawing; only the size of its marks changes. */
  function keffiyeh(id, k) {
    const f = (v) => v.toFixed(1),
      P = [116, 211],
      d = [0.324, 0.946],
      n = [0.946, -0.324],
      at = (along, across) => [P[0] + d[0] * along + n[0] * across, P[1] + d[1] * along + n[1] * across],
      half = k.band / 2,
      edge = half + k.zig[0] * 1.8 + 2,
      strip = (a, b) =>
        "M" + [at(-420, a), at(760, a), at(760, b), at(-420, b)].map((p) => p.map(f).join(" ")).join("L") + "Z";
    let s = 9;
    const r = () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296;
    /* Fishnet: two families of lines crossing at right angles, a dark knot at every crossing. */
    const u = [Math.cos(0.61), Math.sin(0.61)],
      v = [-u[1], u[0]],
      C = [150, 310],
      reach = Math.ceil(420 / k.net);
    let lines = "",
      knots = "";
    for (let i = -reach; i <= reach; i++) {
      for (const [a, b] of [
        [u, v],
        [v, u],
      ]) {
        const o = [C[0] + b[0] * i * k.net, C[1] + b[1] * i * k.net];
        lines += `M${f(o[0] - a[0] * 420)} ${f(o[1] - a[1] * 420)}L${f(o[0] + a[0] * 420)} ${f(o[1] + a[1] * 420)}`;
      }
      for (let j = -reach; j <= reach; j++) {
        const x = C[0] + u[0] * i * k.net + v[0] * j * k.net + (r() - 0.5) * k.net * 0.08,
          y = C[1] + u[1] * i * k.net + v[1] * j * k.net + (r() - 0.5) * k.net * 0.08;
        if (x < 40 || x > 260 || y < 0 || y > 620 || !inside(x, y)) continue;
        if ((x - P[0]) * n[0] + (y - P[1]) * n[1] < edge) continue;
        const rx = k.blob[0] * (0.85 + r() * 0.3),
          ry = k.blob[1] * (0.8 + r() * 0.35),
          tilt = 35 + (r() - 0.5) * 24,
          c = Math.cos((tilt * Math.PI) / 180),
          sn = Math.sin((tilt * Math.PI) / 180);
        knots += `M${f(x - rx * c)} ${f(y - rx * sn)}A${f(rx)} ${f(ry)} ${f(tilt)} 1 0 ${f(x + rx * c)} ${f(y + rx * sn)}A${f(rx)} ${f(ry)} ${f(tilt)} 1 0 ${f(x - rx * c)} ${f(y - rx * sn)}Z`;
      }
    }
    /* Zigzag stitches on both sides of the band. */
    let zig = "";
    for (const side of [1, -1]) {
      const off = side * (half + k.zig[0] + 1.5);
      zig += "M" + at(-300, off).map(f).join(" ");
      for (let t = -300, flip = 1; t <= 660; t += k.zig[1] / 2, flip = -flip)
        zig += "L" + at(t, off + flip * k.zig[0]).map(f).join(" ");
    }
    /* Wavy lines over the south-west, parallel to the band. */
    let waves = "";
    const [gap, , amp, length] = k.wave;
    for (let m = 1; m * gap < 260; m++) {
      const off = -(edge + m * gap - gap * 0.4);
      let t = -320;
      waves += "M" + at(t, off).map(f).join(" ");
      for (let flip = 1; t < 680; flip = -flip) {
        const c1 = at(t + length / 4, off + flip * amp * 2),
          end = at((t += length / 2), off);
        waves += `Q${c1.map(f).join(" ")} ${end.map(f).join(" ")}`;
      }
    }
    return `<defs><clipPath id="${id}Land"><path d="${outline}"/></clipPath><clipPath id="${id}Net"><path d="${strip(edge, 900)}"/></clipPath></defs><g class="kf" clip-path="url(#${id}Land)"><path class="kf-cloth" d="${outline}"/><g class="kf-net" clip-path="url(#${id}Net)"><path class="kf-lines" stroke-width="${k.line}" d="${lines}"/><path class="kf-knots" d="${knots}"/></g><path class="kf-band" d="${strip(-half, half)}"/><path class="kf-weave" stroke-width="${k.line}" d="M${at(-300, half * 0.35).map(f).join(" ")}L${at(700, half * 0.35).map(f).join(" ")}M${at(-300, -half * 0.35).map(f).join(" ")}L${at(700, -half * 0.35).map(f).join(" ")}"/><path class="kf-zig" stroke-width="${k.line}" d="${zig}"/><path class="kf-waves" stroke-width="${k.wave[1]}" d="${waves}"/></g><path class="kf-edge" pathLength="1" d="${outline}"/>`;
  }
  /* Projection of the frame: x = 195.3 + (lon - 35.26) × 132.7, y = 179.7 − (lat − 32.22) × 157.4. */
  const px = (lon) => 195.3 + (lon - 35.26) * 132.7,
    py = (lat) => 179.7 - (lat - 32.22) * 157.4,
    f1 = (v) => v.toFixed(1);
  /* The map drawn with one ink line, with the lakes and the Jordan as fine blue lines. */
  function inkMap() {
    const tiberias = `M${f1(px(35.57))} ${f1(py(32.9))}C${f1(px(35.66))} ${f1(py(32.89))} ${f1(px(35.65))} ${f1(py(32.74))} ${f1(px(35.6))} ${f1(py(32.7))}C${f1(px(35.55))} ${f1(py(32.71))} ${f1(px(35.5))} ${f1(py(32.82))} ${f1(px(35.57))} ${f1(py(32.9))}Z`,
      dead = `M${f1(px(35.51))} ${f1(py(31.77))}C${f1(px(35.57))} ${f1(py(31.74))} ${f1(px(35.58))} ${f1(py(31.55))} ${f1(px(35.55))} ${f1(py(31.4))}C${f1(px(35.53))} ${f1(py(31.33))} ${f1(px(35.47))} ${f1(py(31.32))} ${f1(px(35.46))} ${f1(py(31.4))}C${f1(px(35.44))} ${f1(py(31.55))} ${f1(px(35.46))} ${f1(py(31.7))} ${f1(px(35.51))} ${f1(py(31.77))}Z`,
      jordan = `M${f1(px(35.58))} ${f1(py(32.69))}C${f1(px(35.6))} ${f1(py(32.5))} ${f1(px(35.52))} ${f1(py(32.35))} ${f1(px(35.56))} ${f1(py(32.15))}S${f1(px(35.5))} ${f1(py(31.95))} ${f1(px(35.52))} ${f1(py(31.78))}`;
    return `<g class="ink-water"><path d="${tiberias}"/><path d="${dead}"/><path d="${jordan}"/></g><path class="ink-line" pathLength="1" d="${outline}"/>`;
  }
  function atlasMap(catalogue) {
    const t = UI.t,
      pins = catalogue.cities
        .filter((c) => mapCities[c.name])
        .map((c, i) => {
          const at = mapCities[c.name],
            count = catalogue.sites.filter((s) => s.city_id === c.id).length;
          return `<button type="button" class="map-city" data-city="${at.key}" data-act="city-focus" data-id="${esc(c.id)}" data-order="${i}"><span class="map-pin" aria-hidden="true"></span><span class="map-label"><strong>${esc(UI.text(c.name))}</strong><small>${UI.number(count)} ${count > 2 && count < 11 && UI.language === "ar" ? "أماكن" : t("مكان", "places")}</small></span></button>`;
        })
        .join(""),
      nablus = mapCities["نابلس"],
      bethlehem = mapCities["بيت لحم"],
      hebron = mapCities["الخليل"],
      route = `M${nablus.x} ${nablus.y}Q206 225 ${mapCities.القدس.x} ${mapCities.القدس.y}L${bethlehem.x} ${bethlehem.y}L${hebron.x} ${hebron.y}`;
    return `<figure class="atlas-map"><div class="atlas-map-canvas"><svg viewBox="0 0 300 620" role="img" aria-label="${t("خريطة فلسطين", "Map of Palestine")}" focusable="false"><defs><mask id="routeReveal" maskUnits="userSpaceOnUse"><path class="map-route-reveal" pathLength="1" d="${route}"/></mask></defs>${inkMap()}<text class="map-sea" transform="translate(66 236) rotate(-66)">${t("البحر الأبيض المتوسط", "MEDITERRANEAN SEA")}</text><path class="map-route" d="${route}" mask="url(#routeReveal)"/>${towns
      .map(
        ([ar, en, x, y]) =>
          `<g class="map-town"><circle cx="${x}" cy="${y}" r="2.6"/><text x="${x - 7}" y="${y + 3.4}" text-anchor="end">${esc(t(ar, en))}</text></g>`,
      )
      .join("")}<g class="map-cartouche" transform="translate(18 548)"><text class="map-cartouche-title">${t("فلسطين", "Palestine")}</text><path class="map-cartouche-line" d="M0 9C30 5 60 13 92 8"/><text class="map-cartouche-sub" y="23">${t("أطلس التراث", "HERITAGE ATLAS")}</text></g></svg>${pins}</div><figcaption>${t("الأماكن الستة عشر على خريطة فلسطين. اختر مدينة لترى أماكنها.", "The sixteen places on the map of Palestine. Choose a city to see its places.")}</figcaption></figure>`;
  }
  /* The words beside the map. */
  function atlasVerse(catalogue) {
    const t = UI.t,
      swatch = (cls) => `<span class="legend-swatch ${cls}" aria-hidden="true"></span>`,
      cities = ["نابلس", "القدس", "بيت لحم", "الخليل"]
        .map((name) => catalogue.cities.find((c) => c.name === name))
        .filter(Boolean)
        .map((c) => {
          const count = catalogue.sites.filter((s) => s.city_id === c.id).length;
          return `<button type="button" class="verse-city" data-act="city-focus" data-id="${esc(c.id)}" data-city="${mapCities[c.name].key}"><strong>${esc(UI.text(c.name))}</strong><small>${UI.number(count)} ${count > 2 && count < 11 && UI.language === "ar" ? "أماكن" : t("مكان", "places")}</small></button>`;
        })
        .join("");
    return `<div class="manifesto-copy"><p class="manifesto-kicker">${t("أربع مدن على خريطة واحدة", "FOUR CITIES, ONE MAP")}</p><blockquote class="manifesto-verse"><p class="manifesto-lead">${t("على هذه الأرض ما يستحق الحياة.", "On this earth is what makes life worth living.")}</p><cite>${t("محمود درويش", "Mahmoud Darwish")}</cite></blockquote><p class="manifesto-note">${t("من نابلس شمالًا إلى القدس وبيت لحم ثم الخليل جنوبًا، طريقٌ واحد يمرّ بالأماكن الستة عشر في الأطلس. اختر مدينة لترى أماكنها.", "From Nablus in the north to Jerusalem, Bethlehem and then Hebron in the south, one road runs past the sixteen places in the atlas. Choose a city to see its places.")}</p><ul class="map-legend"><li>${swatch("sw-city")}${t("مدينة في الأطلس", "A city in the atlas")}</li><li>${swatch("sw-road")}${t("الطريق بين المدن", "The road between them")}</li></ul><div class="verse-cities" role="group" aria-label="${t("مدن الأطلس", "Cities of the atlas")}">${cities}</div></div>`;
  }
  /* The network draws catalogue links: a place in its city, a guide on their tours. */
  function network(catalogue) {
    const t = UI.t,
      nodes = [],
      edges = [],
      width = 1080,
      /* Busier cities get a wider share, so neighbouring labels stay apart. */
      share = (c) =>
        catalogue.sites.filter((s) => s.city_id === c.id).length + 1,
      unit = width / catalogue.cities.reduce((sum, c) => sum + share(c), 0);
    let edge = UI.language === "ar" ? width : 0;
    catalogue.cities.forEach((c) => {
      const slot = share(c) * unit,
        cx = edge + (UI.language === "ar" ? -slot : slot) / 2,
        cy = 250,
        sites = catalogue.sites.filter((s) => s.city_id === c.id);
      edge += UI.language === "ar" ? -slot : slot;
      nodes.push({ id: c.id, kind: "city", name: c.name, x: cx, y: cy });
      sites.forEach((s, n) => {
        const angle =
          -Math.PI / 2 + ((n + 0.5) / sites.length - 0.5) * Math.PI * 1.15;
        nodes.push({
          id: s._id,
          kind: "site",
          name: s.name_ar,
          x: cx + Math.cos(angle) * slot * 0.34,
          y: cy + Math.sin(angle) * 165,
        });
        edges.push([c.id, s._id]);
      });
      const guides = catalogue.guides.filter((g) =>
        catalogue.tours.some(
          (o) =>
            o.guide_id === g._id &&
            o.site_ids.some((id) => sites.some((s) => s._id === id)),
        ),
      );
      guides.forEach((g, n) => {
        nodes.push({
          id: g._id,
          kind: "guide",
          name: g.name_ar,
          x: cx + (n - (guides.length - 1) / 2) * 150,
          y: 400,
        });
      });
    });
    for (const o of catalogue.tours)
      for (const id of o.site_ids) edges.push([o.guide_id, id]);
    const at = Object.fromEntries(nodes.map((n) => [n.id, n]));
    const lines = edges
      .filter(([a, b]) => at[a] && at[b])
      .map(([a, b]) => {
        const p = at[a],
          q = at[b],
          tour = p.kind === "guide";
        return `<path class="link ${tour ? "link-tour" : "link-city"}" data-a="${a}" data-b="${b}" d="M${p.x} ${p.y}Q${(p.x + q.x) / 2 + (tour ? (q.x >= p.x ? 26 : -26) : 0)} ${(p.y + q.y) / 2} ${q.x} ${q.y}"/>`;
      })
      .join("");
    const marks = nodes
      .map((n) => {
        const shape =
          n.kind === "city"
            ? `<path d="M${n.x - 30} ${n.y + 32}V${n.y - 4}a30 34 0 0 1 60 0V${n.y + 32}Z"/>`
            : n.kind === "site"
              ? `<path d="M${n.x} ${n.y - 15}l15 15-15 15-15-15Z"/>`
              : `<circle cx="${n.x}" cy="${n.y}" r="17"/>`;
        const label = `<text x="${n.x}" y="${n.y + (n.kind === "city" ? 62 : n.kind === "guide" ? 46 : -27)}">${esc(UI.text(n.name))}</text>`;
        const body = `<circle class="node-hit" cx="${n.x}" cy="${n.y}" r="42"/>${shape}${label}`;
        return n.kind === "site"
          ? `<a class="node node-site" data-node="${n.id}" href="#/site/${encodeURIComponent(n.id)}" aria-label="${esc(UI.text(n.name))}">${body}</a>`
          : `<g class="node node-${n.kind}" data-node="${n.id}" tabindex="0" role="img" aria-label="${esc(UI.text(n.name))}">${body}</g>`;
      })
      .join("");
    return `<article class="panel panel-wide network-panel"><div class="network-head"><div><h2>${t("شبكة الأطلس", "The atlas network")}</h2><p>${t("المدن وأماكنها والمرشدون الذين يسيرون إليها. مرّر على عقدة لترى صلاتها، أو افتح مكانًا.", "Cities, their places and the guides who walk there. Point at a node to see its links, or open a place.")}</p></div><ul class="network-key"><li class="key-city">${t("مدينة", "City")}</li><li class="key-site">${t("مكان", "Place")}</li><li class="key-guide">${t("مرشد", "Guide")}</li></ul></div><div class="table-scroll network-scroll" tabindex="0"><svg id="network" viewBox="0 0 ${width} 470" role="group" aria-label="${t("شبكة المدن والأماكن والمرشدين", "Network of cities, places and guides")}">${lines}${marks}</svg></div></article>`;
  }
  /* One place and its graph links, as returned with the place page. */
  function relations(data, link) {
    const t = UI.t,
      { site: s } = data.MongoDB,
      { nearby, guides } = data.Neo4j;
    if (!nearby.length && !guides.length) return "";
    const width = 1080,
      height = 330,
      cx = width / 2,
      cy = height / 2,
      side = UI.language === "ar" ? 1 : -1;
    const column = (items, x, kind) =>
      items
        .map((n, i) => {
          const y = ((i + 0.5) / items.length) * (height - 40) + 20,
            label = `<text x="${x}" y="${y + 2}">${esc(UI.text(n.name))}</text><text class="relation-kind" x="${x}" y="${y + 25}">${kind === "near" ? t("مكان قريب", "Nearby place") : t("مرشد يغطي المنطقة", "Guide covering the area")}</text>`,
            edge = x + (x > cx ? -110 : 110),
            from = cx + (x > cx ? 150 : -150);
          return (
            `<path class="tie tie-${kind}" pathLength="1" d="M${from} ${cy}C${(from + edge) / 2} ${cy} ${(from + edge) / 2} ${y} ${edge} ${y}"/>` +
            (kind === "near"
              ? `<a href="${link(n.id)}"><rect x="${x - 105}" y="${y - 28}" width="210" height="62" fill="transparent"/>${label}</a>`
              : label)
          );
        })
        .join("");
    const name = UI.text(s.name_ar),
      hub = Math.max(300, Math.min(400, name.length * 17));
    return `<section class="relations wrap" aria-labelledby="relationsTitle"><h2 id="relationsTitle">${t("صلات المكان", "How this place connects")}</h2><p>${t("علاقات القرب وتغطية المرشدين كما أعادها الرسم البياني مع هذه الصفحة.", "Proximity and guide coverage, as the graph returned them with this page.")}</p><div class="table-scroll" tabindex="0"><svg viewBox="0 0 ${width} ${height}" role="group" aria-label="${t("صلات المكان", "Place connections")}">${column(nearby, cx + side * 420, "near")}${column(guides, cx - side * 420, "guide")}<rect class="hub" x="${cx - hub / 2}" y="${cy - 46}" width="${hub}" height="92"/><text class="relation-name" x="${cx}" y="${cy + 12}">${esc(name)}</text></svg></div></section>`;
  }
  /* A sketch of the suggested walk: old-city blocks, the lane between them and one marker per stop.
   * The shape is drawn from the place's identifier, so each place keeps its own route. Motion walks it. */
  function walkMap(id, count) {
    if (!count) return "";
    let s = parseInt(id.replace(/-/g, "").slice(-8), 16) || 7;
    const r = () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296,
      W = 420,
      H = 300,
      rtl = UI.language === "ar",
      blocks = [];
    for (let row = 0; row < 4; row++)
      for (let col = 0; col < 6; col++) {
        const w = 44 + r() * 18,
          h = 46 + r() * 20;
        blocks.push(
          `<rect x="${(col * 70 + 8 + r() * 10).toFixed(1)}" y="${(row * 75 + 6 + r() * 10).toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" rx="${(3 + r() * 5).toFixed(1)}" transform="rotate(${((r() - 0.5) * 6).toFixed(1)} ${col * 70 + 35} ${row * 75 + 37})"/>`,
        );
      }
    /* Stops sweep across the frame from the reading side, rising and falling like a lane on a hill. */
    const points = [];
    for (let i = 0; i < count; i++) {
      const share = count === 1 ? 0.5 : i / (count - 1),
        x = 70 + share * (W - 140),
        y = (i % 2 ? 92 : 206) + (r() - 0.5) * 40;
      points.push([rtl ? W - x : x, y]);
    }
    const first = points[0],
      last = points[points.length - 1],
      lead = [first[0] + (rtl ? 52 : -52), first[1] + 58],
      tail = [last[0] + (rtl ? -40 : 40), last[1] - 34],
      route = [lead, ...points, tail];
    /* Catmull-Rom through the stops, as cubic curves. */
    let d = `M${lead[0].toFixed(1)} ${lead[1].toFixed(1)}`;
    for (let i = 0; i < route.length - 1; i++) {
      const p0 = route[i - 1] || route[i],
        p1 = route[i],
        p2 = route[i + 1],
        p3 = route[i + 2] || p2,
        c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6],
        c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
      d += `C${c1.map((n) => n.toFixed(1))} ${c2.map((n) => n.toFixed(1))} ${p2.map((n) => n.toFixed(1))}`;
    }
    const mask = "walkReveal" + id.slice(-6),
      t = UI.t;
    return `<figure class="walk-map" data-stops="${count}"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${t("رسم تقريبي لمسار الزيارة ومحطاته", "A sketch of the walk and its stops")}" focusable="false"><defs><mask id="${mask}" maskUnits="userSpaceOnUse"><path class="walk-reveal" pathLength="1" d="${d}"/></mask></defs><g class="walk-blocks">${blocks.join("")}</g><path class="walk-lane" d="${d}"/><path class="walk-path" d="${d}"/><path class="walk-trail" d="${d}" mask="url(#${mask})"/>${points
      .map(
        ([x, y], i) =>
          `<g class="walk-mark" data-stop="${i}" transform="translate(${x.toFixed(1)} ${y.toFixed(1)})"><circle class="walk-halo" r="17"/><circle class="walk-dot" r="12"/><text y="4.5">${UI.number(i + 1)}</text></g>`,
      )
      .join("")}<g class="walk-flag" transform="translate(${tail[0].toFixed(1)} ${tail[1].toFixed(1)})"><path d="M0 0V-26"/><path class="walk-pennant" d="M0-26L${rtl ? -16 : 16}-20L0-14Z"/></g><g class="walker" transform="translate(${lead[0].toFixed(1)} ${lead[1].toFixed(1)})"><g class="walker-body"><circle cy="-21" r="4.2"/><path d="M0-16V-5M0-13L-5-7M0-13L5-8M0-5L-4 3M0-5L4 3"/></g></g><g class="walk-compass" transform="translate(${rtl ? 26 : W - 26} 26)"><circle r="15"/><path d="M0-10L4 2H-4Z"/><text y="12.5">${t("ش", "N")}</text></g></svg><figcaption>${t("رسم توضيحي للمسار، ليس خريطة بمقياس.", "An illustration of the walk, not a scaled map.")}</figcaption></figure>`;
  }
  function mountNetwork(scope) {
    pressStamps(scope);
    const svg = scope.querySelector("#network");
    if (!svg) return;
    const show = (event) => {
      const id = event.target.closest?.("[data-node]")?.dataset.node,
        near = new Set([id]);
      for (const link of svg.querySelectorAll(".link")) {
        const on = link.dataset.a === id || link.dataset.b === id;
        link.classList.toggle("is-lit", on);
        if (on) near.add(link.dataset.a).add(link.dataset.b);
      }
      svg.classList.toggle("has-focus", Boolean(id));
      for (const node of svg.querySelectorAll(".node"))
        node.classList.toggle("is-lit", near.has(node.dataset.node));
    };
    const clear = () => {
      svg.classList.remove("has-focus");
      for (const el of svg.querySelectorAll(".is-lit"))
        el.classList.remove("is-lit");
    };
    svg.addEventListener("pointerover", show);
    svg.addEventListener("pointerleave", clear);
    svg.addEventListener("focusin", show);
    svg.addEventListener("focusout", clear);
  }
  return { band, register, network, relations, atlasMap, atlasVerse, keffiyeh, walkMap, motifs, place, outline, mount: mountNetwork };
})();
