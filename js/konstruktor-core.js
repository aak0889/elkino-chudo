/* Ёлкино чудо — конструктор именного письма. Общий модуль: тексты, вёрстка, превью, PDF.
   Имя нигде не склоняется: только именительный падеж (см. letter_texts.md). */
(function () {
'use strict';
const D = window.LETTER_DATA;
const W = 595.2756, H = 841.8898;           // A4 в пунктах (портрет)
const IMG = 'img/konstruktor/';

// ---- конфиг бланков: поля текста (доли листа) замерены по каждому фону ----
const FONTS = {
  marck:  {file: 'fonts/MarckScript-Regular.ttf', family: 'EkMarck'},
  bad:    {file: 'fonts/BadScript-Regular.ttf',  family: 'EkBad'},
  neucha: {file: 'fonts/Neucha-Regular.ttf',     family: 'EkNeucha'},
  philo:  {file: 'fonts/Philosopher-Italic.ttf', family: 'EkPhilo'},
  kurale: {file: 'fonts/Kurale-Regular.ttf',     family: 'EkKurale'},
  ptsi:   {file: 'fonts/PTSerif-Italic.ttf',     family: 'EkPTSerif'}
};
const STYLES = {
  terem:    {title: 'Северный терем',  font: 'marck',  color: [.27,.15,.10], head: [.55,.18,.14], box: [.125,.875,.125,.895], seal: 'seal_wax_red',    sign: 'sign_brown', lh: 1.5,  cert: 'terem'},
  akvarel:  {title: 'Снежная акварель', font: 'bad',   color: [.16,.22,.38], head: [.25,.32,.58], box: [.115,.885,.135,.915], seal: 'seal_wax_blue',   sign: 'sign_blue',  lh: 1.45, cert: 'akvarel'},
  retro:    {title: 'Ретро-гуашь',     font: 'neucha', color: [.20,.17,.12], head: [.65,.20,.12], box: [.14,.86,.135,.895],   seal: 'stamp_red_terem', sign: 'sign_brown', lh: 1.38, cert: 'retro'},
  // у «сияния» тонкие серебряные линии идут по краям до самого низа: подпись и печать держим внутри поля текста
  siyanie:  {title: 'Северное сияние', font: 'philo',  color: [.14,.20,.32], head: [.18,.38,.45], box: [.12,.88,.165,.915],   seal: 'seal_wax_blue',   sign: 'sign_blue',  lh: 1.40, cert: 'zolotaya', signInset: .03},
  igrushki: {title: 'Ёлочные игрушки', font: 'kurale', color: [.25,.12,.14], head: [.60,.12,.15], box: [.15,.85,.165,.915],   seal: 'seal_wax_red',    sign: 'sign_brown', lh: 1.42, cert: 'zolotaya'},
  zolotaya: {title: 'Золотая нить',    font: 'ptsi',   color: [.22,.17,.10], head: [.55,.40,.12], box: [.105,.895,.115,.905], seal: 'seal_gold',       sign: 'sign_brown', lh: 1.42, cert: 'zolotaya'}
};
// свидетельства (альбомный A4). seal/sign — доли листа; у «золотой нити» рамка тонкая и заходит в нижние углы,
// поэтому печать и подпись сдвинуты внутрь (x 0.22…0.82) и не ниже 0.86 высоты
const CERTS = {
  terem:    {font: 'marck',  color: [.27,.15,.10], head: [.55,.18,.14], top: .27, seal: 'seal_wax_red',    sign: 'sign_brown'},
  retro:    {font: 'neucha', color: [.20,.17,.12], head: [.65,.20,.12], top: .26, seal: 'stamp_red_terem', sign: 'sign_brown'},
  akvarel:  {font: 'bad',    color: [.16,.22,.38], head: [.25,.32,.58], top: .22, seal: 'seal_wax_blue',   sign: 'sign_blue'},
  zolotaya: {font: 'ptsi',   color: [.22,.17,.10], head: [.55,.40,.12], top: .23, seal: 'seal_gold',       sign: 'sign_brown'}
};
const INK = new Set(['stamp_red_terem', 'sign_blue', 'sign_brown', 'sign_snegurochka']); // накладываем «умножением»
const PRICES = {letter: 199, cert: 50};      // показ на сайте; настоящие цены считает сервер

// ---------------- тексты ----------------
function normalizeName(raw) {
  let s = (raw || '').replace(/\s+/g, ' ').trim().replace(/[^A-Za-zА-Яа-яЁё\-' ]/g, '').slice(0, 20).replace(/^[\s\-']+|[\s\-']+$/g, '');
  return s.split(' ').filter(Boolean).map(p => p.split('-').filter(Boolean).map(x => x[0].toUpperCase() + x.slice(1).toLowerCase()).join('-')).join(' ');
}
const AGE = {'3-5': 5, '6-8': 8, '9-12': 12};
function nameHash(n) { let h = 0; for (const ch of n) h += ch.codePointAt(0); return h; }
function pick(list, h, shift) { return list && list.length ? list[(h + (shift || 0)) % list.length] : ''; }
function available(ageGroup) { return D.praises.filter(p => p.minAge <= AGE[ageGroup]); }

function praiseItems(ids, gender, ageGroup) {
  const ok = new Set(available(ageGroup).map(p => p.id));
  ids = ids.filter(i => ok.has(i)).slice(0, 5);
  const out = []; const used = new Set();
  for (const id of ids) {
    if (used.has(id)) continue;
    const m = D.merge.find(x => (x.a === id && ids.includes(x.b)) || (x.b === id && ids.includes(x.a)));
    if (m) { out.push({text: m[gender], short: m.short}); used.add(m.a); used.add(m.b); continue; }
    const p = D.praises.find(x => x.id === id); out.push({text: p[gender], short: p.short}); used.add(id);
  }
  return out;
}
function joinPraises(items) {
  if (items.length === 1) return [items[0], ''];
  if (items.length === 2) return [`${items[0]}, а ещё ${items[1]}`, ''];
  const first = `${items[0]}, ${items[1]}, а ещё ${items[2]}`;
  if (items.length === 3) return [first, ''];
  const rest = items.slice(3);
  const tail = rest.length === 1 ? rest[0] : `${rest[0]}, а ещё ${rest[1]}`;
  return [first, `Слышал я и другое: ты ${tail}.`];
}
// cfg: {name, gender:'m'|'f', ageGroup:'3-5'|'6-8'|'9-12', praises:[ids], wish:id|'', ps:bool, riddle:bool, style}
function buildLetterParts(cfg) {
  const name = normalizeName(cfg.name) || 'Друг';
  const h = nameHash(name); const T = D.brackets[cfg.ageGroup];
  const items = praiseItems(cfg.praises || [], cfg.gender, cfg.ageGroup).map(x => x.text);
  const parts = ['Северный терем, декабрь 2026', pick(T.intro, h).split('{Имя}').join(name)];
  if (items.length) { const [p1, p2] = joinPraises(items); parts.push(T.praise.replace('{praises}', p1) + (p2 ? ' ' + p2 : '')); }
  if (cfg.wish) { const w = D.wishes.find(x => x.id === cfg.wish); parts.push(T.wish.replace('{wish}', w.phrase)); }
  else parts.push(T.nowish);
  if (cfg.riddle && T.riddle && T.riddle.length) parts.push(pick(T.riddle, h));
  parts.push(pick(T.outro, h, 1).split('{Имя}').join(name));
  if (cfg.ps) parts.push(pick(T.ps, h, 2));
  return parts;
}
function certMerits(cfg) { return praiseItems(cfg.praises || [], cfg.gender, cfg.ageGroup).slice(0, 3).map(x => x.short); }

// ---------------- шрифты и картинки ----------------
const fontBytes = {}; let fontsReady = null;
function loadFonts() {
  if (fontsReady) return fontsReady;
  fontsReady = Promise.all(Object.values(FONTS).map(async f => {
    const face = new FontFace(f.family, `url(${f.file})`); await face.load(); document.fonts.add(face);
  }));
  return fontsReady;
}
async function getFontBytes(key) {
  if (!fontBytes[key]) fontBytes[key] = fetch(FONTS[key].file).then(r => r.arrayBuffer());
  return fontBytes[key];
}
const imgCache = new Map();
function loadImage(src) {
  if (!imgCache.has(src)) imgCache.set(src, new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error(src)); i.src = src; }));
  return imgCache.get(src);
}
const mctx = document.createElement('canvas').getContext('2d');
function measure(fontKey, size, text) { mctx.font = `${size}px ${FONTS[fontKey].family}`; return mctx.measureText(text).width; }

// ---------------- вёрстка письма (в пунктах A4) ----------------
function wrap(text, fontKey, size, width) {
  const lines = [];
  for (const raw of text.split('\n')) {
    let cur = '';
    for (const w of raw.split(' ')) {
      const t = (cur + ' ' + w).trim();
      if (measure(fontKey, size, t) <= width) cur = t; else { if (cur) lines.push(cur); cur = w; }
    }
    lines.push(cur);
  }
  return lines;
}
function layout(parts, st, size) {
  const [x0, x1] = st.box; const bw = (x1 - x0) * W; const f = st.font; const lh = st.lh;
  const items = []; let y = 0; const sealh = 0.072 * H;
  const para = (text, s, align = 'left', color = 'color', gap = 0.5) => {
    for (const ln of wrap(text, f, s, bw)) { items.push({k: 'line', text: ln, y: y + s, s, align, color}); y += s * lh; }
    y += s * gap;
  };
  const body = parts.slice(1); let ps = null;
  if (body.length && body[body.length - 1].startsWith('P.S.')) ps = body.pop();
  para(parts[0], size * 0.78, 'center', 'color', 0.9);
  body.forEach((p, i) => {
    if (i === 0) { const k = p.indexOf('\n'); para(p.slice(0, k), size * 1.3, 'left', 'head', 0.35); para(p.slice(k + 1), size, 'left', 'color', 0.6); }
    else if (p.includes('Твой Дед Мороз')) {
      const ls = p.split('\n'); const last = ls.pop();
      para(ls.join('\n'), size, 'left', 'color', 0.5); para(last, size * 1.08, 'right', 'head', 0.1);
      items.push({k: 'sign', y}); y += sealh + size * 0.4;
    } else para(p, size, 'left', 'color', 0.6);
  });
  if (ps) { para(ps, size * 0.92, 'left', 'color', 0.1); items.push({k: 'snow', y}); y += 0.04 * H; }
  return {items, height: y};
}
function fitLetter(cfg) {
  const st = STYLES[cfg.style]; const parts = buildLetterParts(cfg);
  const avail = (st.box[3] - st.box[2]) * H;
  for (let s = 19; s >= 10.5; s -= 0.25) { const L = layout(parts, st, s); if (L.height <= avail) return {st, size: s, ...L, fill: L.height / avail}; }
  const L = layout(parts, st, 10.5); return {st, size: 10.5, ...L, overflow: true};
}
// геометрия картинок печати/подписи (общая для canvas и PDF), в пунктах от верхнего левого угла
function signGeom(st, it, img) {
  const ox = st.box[0] * W, oy = st.box[2] * H, bw = (st.box[1] - st.box[0]) * W, sealh = 0.072 * H;
  const ins = (st.signInset || 0) * W;
  if (img.kind === 'seal') { const w = sealh * img.ar; return {x: ox + bw * 0.04 + ins, y: oy + it.y, w, h: sealh}; }
  if (img.kind === 'sign') { const w = bw * 0.42, h = w / img.ar; return {x: ox + bw - w - ins, y: oy + it.y + sealh * 0.5 - h * 0.5 + sealh * 0.05, w, h}; }
  const w = bw * 0.24, h = w / img.ar; return {x: ox + bw - w - ins, y: oy + it.y + h * 0.2, w, h};  // подпись Снегурочки
}
function lineX(st, it, width) {
  const ox = st.box[0] * W, bw = (st.box[1] - st.box[0]) * W;
  return it.align === 'left' ? ox : it.align === 'right' ? ox + bw - width : ox + (bw - width) / 2;
}

// ---------------- превью на canvas ----------------
async function drawLetterPreview(canvas, cfg) {
  await loadFonts();
  const R = fitLetter(cfg); const st = R.st; const k = canvas.width / W;
  const ctx = canvas.getContext('2d');
  const bg = await loadImage(IMG + `${window.EK_PREVIEW_DIR || 'preview'}/letter_${cfg.style}.jpg`);
  ctx.globalCompositeOperation = 'source-over'; ctx.drawImage(bg, 0, 0, canvas.width, canvas.height);
  const oy = st.box[2] * H;
  for (const it of R.items) {
    if (it.k === 'line') {
      const c = st[it.color]; ctx.fillStyle = `rgb(${c.map(v => Math.round(v * 255)).join(',')})`;
      ctx.font = `${it.s * k}px ${FONTS[st.font].family}`;
      const wpt = measure(st.font, it.s, it.text);
      ctx.fillText(it.text, lineX(st, it, wpt) * k, (oy + it.y) * k);
    } else {
      const list = it.k === 'sign' ? [['seal', st.seal], ['sign', st.sign]] : [['snow', 'sign_snegurochka']];
      for (const [kind, name] of list) {
        const im = await loadImage(IMG + `seal/${name}.png`); const g = signGeom(st, it, {kind, ar: im.width / im.height});
        ctx.globalCompositeOperation = INK.has(name) ? 'multiply' : 'source-over';
        ctx.drawImage(im, g.x * k, g.y * k, g.w * k, g.h * k);
      }
      ctx.globalCompositeOperation = 'source-over';
    }
  }
  return R;
}
// ---------------- свидетельство ----------------
function certLayout(cfg) {
  const cs = CERTS[STYLES[cfg.style].cert]; const CW = H, CH = W;   // альбомный
  const name = normalizeName(cfg.name) || 'Друг'; const lines = [];
  const ctext = (t, yf, size, color, maxw = CW * 0.60) => { while (measure(cs.font, size, t) > maxw) size -= 0.5; lines.push({t, y: yf * CH, size, color, center: true}); };
  ctext('Свидетельство', cs.top, 46, 'head');
  ctext('о присвоении звания «Самый хороший ребёнок»', cs.top + 0.065, 17, 'color');
  ctext('Выдано:', cs.top + 0.15, 16, 'color');
  ctext(name, cs.top + 0.255, 54, 'head', CW * 0.58);
  let y = cs.top + 0.33;
  const verb = cfg.gender === 'm' ? 'заслужил' : 'заслужила';
  for (const ln of wrap(`${name} ${verb} это звание за добрые дела, тёплые поступки и веру в чудеса в 2026 году.`, cs.font, 16, CW * 0.56)) { lines.push({t: ln, y: y * CH, size: 16, color: 'color'}); y += 0.052; }
  const m = certMerits(cfg);
  if (m.length) for (const ln of wrap('Особые заслуги: ' + m.join(', ') + '.', cs.font, 14, CW * 0.56)) { lines.push({t: ln, y: y * CH, size: 14, color: 'color'}); y += 0.048; }
  ctext('Северный терем, декабрь 2026', 0.885, 12, 'color');
  return {cs, lines, CW, CH, seal: {x: .22 * CW, y: .705 * CH, h: .15 * CH}, sign: {x: .58 * CW, cy: .80 * CH, w: .24 * CW}};
}
async function drawCertPreview(canvas, cfg) {
  await loadFonts();
  const L = certLayout(cfg); const k = canvas.width / L.CW; const ctx = canvas.getContext('2d');
  const bg = await loadImage(IMG + `preview/cert_${STYLES[cfg.style].cert}.jpg`);
  ctx.globalCompositeOperation = 'source-over'; ctx.drawImage(bg, 0, 0, canvas.width, canvas.height);
  for (const l of L.lines) {
    const c = L.cs[l.color]; ctx.fillStyle = `rgb(${c.map(v => Math.round(v * 255)).join(',')})`;
    ctx.font = `${l.size * k}px ${FONTS[L.cs.font].family}`; const w = measure(L.cs.font, l.size, l.t);
    ctx.fillText(l.t, (L.CW - w) / 2 * k, l.y * k);
  }
  const sp = await loadImage(IMG + `seal/${L.cs.seal}.png`); const sg = await loadImage(IMG + `seal/${L.cs.sign}.png`);
  ctx.globalCompositeOperation = INK.has(L.cs.seal) ? 'multiply' : 'source-over';
  ctx.drawImage(sp, L.seal.x * k, L.seal.y * k, L.seal.h * sp.width / sp.height * k, L.seal.h * k);
  ctx.globalCompositeOperation = 'multiply';
  const gh = L.sign.w * sg.height / sg.width; ctx.drawImage(sg, L.sign.x * k, (L.sign.cy - gh / 2) * k, L.sign.w * k, gh * k);
  ctx.globalCompositeOperation = 'source-over';
}

// ---------------- PDF (A4, 300 dpi фоны) ----------------
// getAsset(id) -> Promise<ArrayBuffer> чистого JPEG (letter_<style> | cert_<style>), выдаётся сервером только после оплаты
async function buildPdf(cfg, opts) {
  await loadFonts();
  const {PDFDocument, rgb, BlendMode} = window.PDFLib;
  const pdf = await PDFDocument.create(); pdf.registerFontkit(window.fontkit);
  pdf.setTitle('Письмо Деда Мороза — Ёлкино чудо'); pdf.setCreator('ёлкино-чудо.рф');
  const embedded = {}; const font = async key => embedded[key] || (embedded[key] = await pdf.embedFont(await getFontBytes(key), {subset: false}));
  const pngs = {}; const png = async name => pngs[name] || (pngs[name] = await pdf.embedPng(await fetch(IMG + `seal/${name}.png`).then(r => r.arrayBuffer())));
  const col = c => rgb(c[0], c[1], c[2]);
  // письмо
  const R = fitLetter(cfg); const st = R.st;
  const page = pdf.addPage([W, H]);
  page.drawImage(await pdf.embedJpg(await opts.getAsset('letter_' + cfg.style)), {x: 0, y: 0, width: W, height: H});
  const f = await font(st.font); const oy = st.box[2] * H;
  for (const it of R.items) {
    if (it.k === 'line') {
      const w = f.widthOfTextAtSize(it.text, it.s);
      page.drawText(it.text, {x: lineX(st, it, w), y: H - (oy + it.y), size: it.s, font: f, color: col(st[it.color])});
    } else {
      const list = it.k === 'sign' ? [['seal', st.seal], ['sign', st.sign]] : [['snow', 'sign_snegurochka']];
      for (const [kind, name] of list) {
        const im = await png(name); const g = signGeom(st, it, {kind, ar: im.width / im.height});
        page.drawImage(im, {x: g.x, y: H - g.y - g.h, width: g.w, height: g.h, blendMode: INK.has(name) ? BlendMode.Multiply : BlendMode.Normal});
      }
    }
  }
  // свидетельство (второй лист, альбомный)
  if (opts.withCert) {
    const L = certLayout(cfg); const p2 = pdf.addPage([L.CW, L.CH]);
    p2.drawImage(await pdf.embedJpg(await opts.getAsset('cert_' + STYLES[cfg.style].cert)), {x: 0, y: 0, width: L.CW, height: L.CH});
    const cf = await font(L.cs.font);
    for (const l of L.lines) { const w = cf.widthOfTextAtSize(l.t, l.size); p2.drawText(l.t, {x: (L.CW - w) / 2, y: L.CH - l.y, size: l.size, font: cf, color: col(L.cs[l.color])}); }
    const sp = await png(L.cs.seal); const sw = L.seal.h * sp.width / sp.height;
    p2.drawImage(sp, {x: L.seal.x, y: L.CH - L.seal.y - L.seal.h, width: sw, height: L.seal.h, blendMode: INK.has(L.cs.seal) ? BlendMode.Multiply : BlendMode.Normal});
    const sg = await png(L.cs.sign); const gh = L.sign.w * sg.height / sg.width;
    p2.drawImage(sg, {x: L.sign.x, y: L.CH - L.sign.cy - gh / 2, width: L.sign.w, height: gh, blendMode: BlendMode.Multiply});
  }
  return pdf.save();
}

window.Konstruktor = {D, STYLES, CERTS, PRICES, AGE, normalizeName, available, buildLetterParts, fitLetter, drawLetterPreview, drawCertPreview, buildPdf, loadFonts};
})();
