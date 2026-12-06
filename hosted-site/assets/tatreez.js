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

  /* Register: one line per place, dated only by a completed booking. */
  function register(rows, sites, city, link) {
    const t = UI.t,
      visits = new Map();
    for (const b of rows)
      if (b.status === "completed" && !visits.has(b.site_id))
        visits.set(b.site_id, b);
    const share = Math.round((100 * visits.size) / sites.length);
    return `<section class="register" aria-labelledby="registerTitle"><header><h2 id="registerTitle">${t("سجل الزيارات", "Visit register")}</h2><p><b class="figure">${UI.number(visits.size)}</b> ${t("من", "of")} <b class="figure">${UI.number(sites.length)}</b> ${t("أماكن", "places")}</p><progress max="100" value="${share}" aria-label="${t("الأماكن التي زرتها", "Places you have visited")}"></progress></header><ol>${sites
      .map((s) => {
        const b = visits.get(s._id);
        return `<li><a class="register-row${b ? " is-visited" : ""}" href="${link(s._id)}"><strong>${esc(s.name_ar)}</strong><small>${esc(city(s.city_id))}</small><span>${b ? esc(UI.day(b.service_at)) : "—"}</span></a></li>`;
      })
      .join("")}</ol></section>`;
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
  function mountNetwork(scope) {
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
  return { band, register, network, relations, mount: mountNetwork };
})();
