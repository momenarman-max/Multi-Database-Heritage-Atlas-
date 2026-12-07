"use strict";
/* A keepsake a visitor takes home: a postcard from a place.
 * It is drawn on a canvas in this browser and saved as a PNG file. Nothing is sent anywhere. */
const Keepsakes = (() => {
  const t = (ar, en) => UI.t(ar, en);
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  const hasArabic = (text) => /[؀-ۿ]/.test(text);
  const inks = {
    terracotta: { ink: "#a3412a", wash: "#f1dccd", ar: "طيني", en: "Terracotta" },
    olive: { ink: "#3f5a35", wash: "#dde4cf", ar: "زيتوني", en: "Olive" },
    indigo: { ink: "#2b3a67", wash: "#d8dcec", ar: "نيلي", en: "Indigo" },
  };
  function seeded(seed) {
    let s = seed >>> 0 || 1;
    return () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296;
  }
  const fonts = (list) => Promise.all(list.map((f) => document.fonts.load(f).catch(() => null)));
  const picture = (src) =>
    new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = reject;
      img.src = src;
    });
  const fileName = (text) => text.replace(/[\\/:*?"<>|%#\s]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40) || "atlas";
  function save(canvas, name) {
    canvas.toBlob((blob) => {
      if (!blob) return UI.toast(t("تعذّر حفظ الصورة.", "The image could not be saved."));
      const url = URL.createObjectURL(blob),
        link = document.createElement("a");
      link.href = url;
      link.download = name;
      document.body.append(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 5000);
      UI.toast(t("حُفظت الصورة في جهازك.", "Saved to your device."));
    }, "image/png");
  }
  async function share(canvas, name, title) {
    const blob = await new Promise((done) => canvas.toBlob(done, "image/png"));
    const file = blob && new File([blob], name, { type: "image/png" });
    if (!file || !navigator.canShare?.({ files: [file] })) return save(canvas, name);
    try {
      await navigator.share({ files: [file], title });
    } catch (_) {
      /* The visitor closed the share sheet. */
    }
  }
  /* One cross-stitch: the under leg, then the over leg, with a little light on the thread. */
  function stitch(ctx, x, y, size, colour, light) {
    const o = size * 0.15,
      s = size - 2 * o;
    ctx.lineCap = "round";
    ctx.lineWidth = size * 0.27;
    ctx.strokeStyle = "rgba(40,25,15,.28)";
    ctx.beginPath();
    ctx.moveTo(x + o + size * 0.05, y + o + s + size * 0.06);
    ctx.lineTo(x + o + s + size * 0.05, y + o + size * 0.06);
    ctx.moveTo(x + o + size * 0.05, y + o + size * 0.06);
    ctx.lineTo(x + o + s + size * 0.05, y + o + s + size * 0.06);
    ctx.stroke();
    ctx.strokeStyle = colour;
    ctx.beginPath();
    ctx.moveTo(x + o, y + o + s);
    ctx.lineTo(x + o + s, y + o);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x + o, y + o);
    ctx.lineTo(x + o + s, y + o + s);
    ctx.stroke();
    ctx.lineWidth = size * 0.07;
    ctx.strokeStyle = light;
    ctx.beginPath();
    ctx.moveTo(x + o + size * 0.1, y + o + size * 0.02);
    ctx.lineTo(x + o + s * 0.55, y + o + s * 0.5);
    ctx.stroke();
  }
  /* Tint a hex colour lighter (+) or darker (-). */
  function tint(hex, amount) {
    const n = parseInt(hex.slice(1), 16),
      c = [n >> 16, (n >> 8) & 255, n & 255].map((v) =>
        Math.round(amount > 0 ? v + (255 - v) * amount : v * (1 + amount)),
      );
    return `rgb(${c})`;
  }
  function wrap(ctx, text, width) {
    const lines = [];
    for (const paragraph of text.split("\n")) {
      let line = "";
      for (const word of paragraph.split(/\s+/).filter(Boolean)) {
        const next = line ? line + " " + word : word;
        if (ctx.measureText(next).width > width && line) {
          lines.push(line);
          line = word;
        } else line = next;
      }
      lines.push(line);
    }
    return lines;
  }

  /* ---------- Postcard ---------- */
  const W = 1500,
    H = 1000;
  let card = null;
  function paper(ctx, wash) {
    ctx.fillStyle = "#f6efe1";
    ctx.fillRect(0, 0, W, H);
    const grain = seeded(9);
    for (let i = 0; i < 5200; i++) {
      ctx.fillStyle = grain() < 0.5 ? "rgba(120,96,60,.06)" : "rgba(255,255,255,.35)";
      ctx.fillRect(grain() * W, grain() * H, 1.6, 1.6);
    }
    const glow = ctx.createRadialGradient(W / 2, H / 2, H * 0.2, W / 2, H / 2, H * 0.95);
    glow.addColorStop(0, "rgba(0,0,0,0)");
    glow.addColorStop(1, "rgba(110,80,40,.14)");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, H);
    /* A stitched frame: a running line and a diamond every few cells. */
    const cell = 12;
    for (let x = 1; x < W / cell - 1; x++)
      for (const y of [1, H / cell - 2]) {
        stitch(ctx, x * cell, y * cell, cell, wash, "rgba(255,255,255,.2)");
      }
    for (let y = 2; y < H / cell - 2; y++)
      for (const x of [1, W / cell - 2]) stitch(ctx, x * cell, y * cell, cell, wash, "rgba(255,255,255,.2)");
  }
  function cover(ctx, img, x, y, w, h) {
    const scale = Math.max(w / img.naturalWidth, h / img.naturalHeight),
      sw = w / scale,
      sh = h / scale;
    ctx.drawImage(img, (img.naturalWidth - sw) / 2, (img.naturalHeight - sh) / 2, sw, sh, x, y, w, h);
  }
  async function drawCard() {
    if (!card) return;
    const { canvas, site, photo, form } = card,
      ctx = canvas.getContext("2d"),
      rtl = UI.language === "ar",
      choice = inks[form.querySelector("[name=ink]:checked")?.value] || inks.terracotta,
      message = form.querySelector("[name=message]").value.trim(),
      from = form.querySelector("[name=from]").value.trim(),
      place = UI.text(site.name_ar),
      town = UI.text(city(site.city_id)),
      display = rtl ? '"Palestine", "Madinet Al Bat", serif' : '"Atlas Editorial", Georgia, serif',
      body = rtl ? '"Atlas Arabic", sans-serif' : '"Atlas Sans", sans-serif',
      handFont = (size) =>
        rtl ? `${size}px "OY Mandisa", "Atlas Arabic", sans-serif` : `italic 400 ${size}px "Atlas Editorial", Georgia, serif`;
    await fonts([`88px ${display}`, handFont(40), `500 26px ${body}`]);
    ctx.save();
    ctx.direction = rtl ? "rtl" : "ltr";
    paper(ctx, choice.wash);
    /* The picture side: the place's photograph with a white border and a greeting. */
    const px = rtl ? 770 : 60,
      py = 60,
      pw = 670,
      ph = 880;
    ctx.fillStyle = "#fffdf8";
    ctx.shadowColor = "rgba(60,40,20,.25)";
    ctx.shadowBlur = 24;
    ctx.shadowOffsetY = 8;
    ctx.fillRect(px, py, pw, ph);
    ctx.shadowColor = "transparent";
    if (photo) cover(ctx, photo, px + 16, py + 16, pw - 32, ph - 32);
    const fade = ctx.createLinearGradient(0, py + ph * 0.45, 0, py + ph - 16);
    fade.addColorStop(0, "rgba(20,24,18,0)");
    fade.addColorStop(1, "rgba(20,24,18,.82)");
    ctx.fillStyle = fade;
    ctx.fillRect(px + 16, py + ph * 0.45, pw - 32, ph * 0.55 - 16);
    ctx.textAlign = rtl ? "right" : "left";
    const tx = rtl ? px + pw - 52 : px + 52;
    ctx.fillStyle = "#f3ede2";
    ctx.font = `500 28px ${body}`;
    ctx.fillText(t("تحيّات من", "GREETINGS FROM"), tx, py + ph - 230);
    let size = 104;
    ctx.font = `${size}px ${display}`;
    while (ctx.measureText(place).width > pw - 104 && size > 54) ctx.font = `${(size -= 4)}px ${display}`;
    const nameLines = wrap(ctx, place, pw - 104).slice(0, 2);
    nameLines.forEach((line, i) =>
      ctx.fillText(line, tx, py + ph - 120 - (nameLines.length - 1 - i) * size * 0.95),
    );
    ctx.font = `500 24px ${body}`;
    ctx.fillStyle = "#e7d6b8";
    ctx.fillText(`${town} · ${t("فلسطين", "Palestine")}`, tx, py + ph - 62);

    /* The writing side: stamp, postmark, ruled lines and the visitor's words. */
    const mx = rtl ? 80 : 770,
      mw = 650,
      outer = rtl ? mx : mx + mw,
      inner = rtl ? mx + mw : mx;
    const sx = rtl ? mx + 6 : mx + mw - 176,
      sy = 92;
    ctx.fillStyle = "#fffdf8";
    ctx.shadowColor = "rgba(60,40,20,.22)";
    ctx.shadowBlur = 10;
    ctx.fillRect(sx, sy, 170, 206);
    ctx.shadowColor = "transparent";
    ctx.fillStyle = "#f6efe1";
    for (let i = 0; i <= 10; i++) {
      for (const [cx, cy] of [
        [sx + i * 17, sy],
        [sx + i * 17, sy + 206],
      ]) {
        ctx.beginPath();
        ctx.arc(cx, cy, 5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    for (let i = 0; i <= 12; i++)
      for (const [cx, cy] of [
        [sx, sy + i * 17.2],
        [sx + 170, sy + i * 17.2],
      ]) {
        ctx.beginPath();
        ctx.arc(cx, cy, 5, 0, Math.PI * 2);
        ctx.fill();
      }
    if (photo) cover(ctx, photo, sx + 16, sy + 16, 138, 132);
    ctx.fillStyle = choice.ink;
    ctx.fillRect(sx + 16, sy + 152, 138, 38);
    ctx.fillStyle = "#fffdf8";
    ctx.textAlign = "center";
    ctx.font = `500 22px ${body}`;
    ctx.fillText(t("فلسطين", "PALESTINE"), sx + 85, sy + 179);
    /* The postmark leans over the stamp's inner edge. */
    const cx = rtl ? sx + 190 : sx - 20,
      cy = sy + 150;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rtl ? -0.18 : 0.18);
    ctx.globalAlpha = 0.78;
    ctx.strokeStyle = choice.ink;
    ctx.fillStyle = choice.ink;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, 74, 0, Math.PI * 2);
    ctx.stroke();
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 62, 0, Math.PI * 2);
    ctx.stroke();
    ctx.font = `500 21px ${body}`;
    ctx.fillText(town, 0, -22);
    ctx.font = `500 19px ${body}`;
    ctx.fillText(UI.day(new Date()), 0, 10);
    ctx.font = `500 15px ${body}`;
    ctx.fillText(t("أطلس التراث", "HERITAGE ATLAS"), 0, 38);
    ctx.lineWidth = 3;
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      const dir = rtl ? 1 : -1,
        y = -30 + i * 20;
      ctx.moveTo(dir * 84, y);
      for (let k = 0; k <= 8; k++) ctx.lineTo(dir * (84 + k * 22), y + (k % 2 ? 7 : -7));
      ctx.stroke();
    }
    ctx.restore();

    ctx.textAlign = rtl ? "right" : "left";
    ctx.fillStyle = "#6b5d49";
    ctx.font = `500 22px ${body}`;
    ctx.fillText(t("بطاقة من أطلس التراث الفلسطيني", "A card from the Palestine Heritage Atlas"), inner, 128);
    ctx.fillStyle = choice.ink;
    ctx.fillRect(rtl ? inner - 70 : inner, 146, 70, 3);

    const top = 392,
      gap = 66;
    ctx.strokeStyle = "rgba(118,99,75,.35)";
    ctx.lineWidth = 2;
    for (let i = 0; i < 7; i++) {
      ctx.beginPath();
      ctx.moveTo(mx, top + i * gap);
      ctx.lineTo(mx + mw, top + i * gap);
      ctx.stroke();
    }
    let hs = 44;
    ctx.font = handFont(hs);
    let lines = wrap(ctx, message, mw - 10);
    while (lines.length > 6 && hs > 30) {
      ctx.font = handFont((hs -= 2));
      lines = wrap(ctx, message, mw - 10);
    }
    ctx.fillStyle = "#2c2a3a";
    lines.slice(0, 6).forEach((line, i) => ctx.fillText(line, inner - (rtl ? 4 : -4), top - 14 + i * gap));
    if (from) {
      ctx.textAlign = rtl ? "left" : "right";
      ctx.font = handFont(42);
      ctx.fillText(`— ${from}`, outer, top - 14 + Math.min(6, lines.length) * gap + 4);
    }
    ctx.textAlign = "center";
    ctx.fillStyle = "#8a7a62";
    ctx.font = `400 19px ${body}`;
    ctx.fillText(t("صُنعت هذه البطاقة على أطلس التراث الفلسطيني", "Made on the Palestine Heritage Atlas"), mx + mw / 2, H - 70);
    ctx.restore();
    canvas.setAttribute(
      "aria-label",
      t(`بطاقة بريدية من ${place}`, `A postcard from ${place}`) + (message ? ": " + message : ""),
    );
  }
  async function postcard(id) {
    const site = item("sites", id);
    if (!site) return;
    const photo = destinationPhotos[site.name_ar],
      place = UI.text(site.name_ar),
      swatches = Object.entries(inks)
        .map(
          ([key, v], i) =>
            `<label class="swatch swatch-${key}"><input type="radio" name="ink" value="${key}"${i ? "" : " checked"}><span>${t(v.ar, v.en)}</span></label>`,
        )
        .join("");
    modal(
      t("أرسل بطاقة من هنا", "Send a card from here"),
      `<div class="postcard-maker"><div class="postcard-stage"><canvas width="${W}" height="${H}" role="img"></canvas></div><form class="postcard-form" novalidate><label>${t("رسالتك", "Your message")}<textarea name="message" rows="4" maxlength="160" dir="auto">${esc(
        t(
          `سلامٌ من ${place}. مشيت بين الحجارة القديمة وتذكّرتك، وحملت لك من هنا حكاية.`,
          `Greetings from ${place}. I walked among the old stones, thought of you, and kept a story for you.`,
        ),
      )}</textarea></label><label>${t("التوقيع", "Signed")}<input name="from" maxlength="30" dir="auto" autocomplete="name" value="${esc(me?.name || "")}"></label><fieldset class="swatches"><legend>${t("لون الحبر", "Ink colour")}</legend>${swatches}</fieldset><div class="keepsake-actions"><button type="button" class="primary" data-keepsake="card-save">${t("نزّل البطاقة", "Download the card")}</button>${navigator.canShare ? `<button type="button" class="secondary" data-keepsake="card-share">${t("شاركها", "Share it")}</button>` : ""}</div><p class="keepsake-note">${t("تُرسم البطاقة في متصفحك ولا تُرسل إلى أي خادم.", "The card is drawn in your browser and never sent to a server.")}</p></form></div>`,
    );
    dialog.classList.add("is-wide", "is-keepsake");
    const canvas = dialog.querySelector(".postcard-stage canvas"),
      form = dialog.querySelector(".postcard-form");
    card = { canvas, form, site, photo: null };
    let pending = 0;
    form.addEventListener("input", () => {
      cancelAnimationFrame(pending);
      pending = requestAnimationFrame(drawCard);
    });
    await drawCard();
    if (photo)
      try {
        card.photo = await picture("/" + photo[0]);
        if (card?.canvas === canvas) await drawCard();
      } catch (_) {
        /* The card stays without its photograph. */
      }
  }
  const postcardButton = (s) =>
    `<button type="button" class="postcard-open" data-keepsake="postcard" data-id="${esc(s._id)}">${t("أرسل بطاقة من هنا", "Send a card from here")}</button>`;

  document.addEventListener("click", (event) => {
    const b = event.target.closest("[data-keepsake]");
    if (!b) return;
    const act = b.dataset.keepsake;
    if (act === "postcard") postcard(b.dataset.id);
    else if (act === "card-save" && card)
      save(card.canvas, `${fileName(t("بطاقة-", "postcard-") + UI.text(card.site.name_ar))}.png`);
    else if (act === "card-share" && card)
      share(card.canvas, `${fileName("postcard-" + card.site._id.slice(-6))}.png`, t("بطاقة من أطلس التراث", "A card from the Heritage Atlas"));
  });
  document.querySelector("dialog").addEventListener("close", () => {
    card = null;
  });
  return { postcardButton };
})();
