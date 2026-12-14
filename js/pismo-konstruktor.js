/* Конструктор письма: бесплатное скачивание (со знаком) + платная версия без знака через Robokassa (10.12.2026). */
(function () {
'use strict';
window.EK_PREVIEW_DIR = 'free';           // превью и бесплатный PDF — из бланков с вшитым знаком «бесплатная версия»
const K = window.Konstruktor; const $ = s => document.querySelector(s);
const MAXP = 5; const STORE = 'elkino_letter_cfg_free';

$('#wish').innerHTML = '<option value="">Без мечты</option>' + K.D.wishes.map(w => `<option value="${w.id}">${w.label}</option>`).join('');
$('#styles').innerHTML = Object.entries(K.STYLES).map(([id, s], i) =>
  `<label class="pk-style"><input type="radio" name="style" value="${id}"${i === 0 ? ' checked' : ''}><img src="img/konstruktor/icons/${id}.jpg" alt="" width="160" height="160" loading="lazy"><b>${s.title}</b></label>`).join('');

function renderPraises() {
  const age = val('age'); const avail = new Set(K.available(age).map(p => p.id));
  const chosen = new Set([...document.querySelectorAll('#praises input:checked')].map(i => i.value));
  $('#praises').innerHTML = K.D.praises.filter(p => avail.has(p.id)).map(p =>
    `<label class="pk-chip"><input type="checkbox" value="${p.id}"${chosen.has(p.id) ? ' checked' : ''}><span>${p.label}</span></label>`).join('');
  limitPraises();
}
function limitPraises() {
  const boxes = [...document.querySelectorAll('#praises input')]; const n = boxes.filter(b => b.checked).length;
  boxes.forEach(b => { b.disabled = !b.checked && n >= MAXP; });
  $('#pcount').textContent = `(выбрано ${n} из ${MAXP})`;
}
const val = n => (document.querySelector(`input[name="${n}"]:checked`) || {}).value;
function cfg() {
  return {name: $('#name').value, gender: val('gender'), ageGroup: val('age'), style: val('style'),
    praises: [...document.querySelectorAll('#praises input:checked')].map(i => i.value),
    wish: $('#wish').value, ps: $('#ps').checked, riddle: $('#riddle').checked && val('age') === '9-12', cert: $('#cert').checked};
}
function restore() {
  try {
    const c = JSON.parse(localStorage.getItem(STORE) || 'null'); if (!c) return;
    $('#name').value = c.name || '';
    for (const [n, v] of [['gender', c.gender], ['age', c.ageGroup], ['style', c.style]]) { const el = document.querySelector(`input[name="${n}"][value="${v}"]`); if (el) el.checked = true; }
    renderPraises(); (c.praises || []).forEach(id => { const el = document.querySelector(`#praises input[value="${id}"]`); if (el) el.checked = true; });
    $('#wish').value = c.wish || ''; $('#ps').checked = c.ps !== false; $('#riddle').checked = !!c.riddle; $('#cert').checked = !!c.cert;
  } catch (e) {}
}
let seq = 0; let view = 'letter';
async function update() {
  limitPraises();
  $('#riddleRow').style.display = val('age') === '9-12' ? '' : 'none';
  const c = cfg(); try { localStorage.setItem(STORE, JSON.stringify(c)); } catch (e) {}
  const total = K.PRICES.letter + (c.cert ? K.PRICES.cert : 0);
  $('#buy').innerHTML = `Купить за ${total}&nbsp;₽`;
  $('#paidDesc').textContent = c.cert ? 'Письмо и свидетельство без знака, в высоком качестве. Оплата картой или СБП, файлы сразу после оплаты.' : 'Высокое качество, без знака «бесплатная версия». Оплата картой или СБП, файл сразу после оплаты.';
  $('#ptabs').hidden = !c.cert; if (!c.cert) view = 'letter';
  $('#certBox').hidden = view !== 'cert'; $('#letterBox').hidden = view === 'cert';
  $('#capCert').hidden = view !== 'cert'; $('#capLetter').hidden = view === 'cert';
  document.querySelectorAll('#ptabs button').forEach(b => b.classList.toggle('on', b.dataset.v === view));
  const my = ++seq;
  await K.loadFonts(); if (my !== seq) return;
  await K.drawLetterPreview($('#letter'), c);
  if (c.cert && my === seq) await K.drawCertPreview($('#certCanvas'), c);
}
document.addEventListener('input', e => { if (e.target.name === 'age') renderPraises(); update(); });
document.addEventListener('change', e => { if (e.target.name === 'age') renderPraises(); update(); });
document.querySelectorAll('#ptabs button').forEach(b => b.addEventListener('click', () => { view = b.dataset.v; update(); }));
$('#cert').addEventListener('change', () => { if ($('#cert').checked) view = 'cert'; });

// бесплатное скачивание: PDF собирается в браузере из бланка со знаком
$('#dl').addEventListener('click', async () => {
  const c = cfg(); const b = $('#dl');
  if (!K.normalizeName(c.name)) { $('#status').innerHTML = '<span class="err">Впишите имя ребёнка.</span>'; $('#name').focus(); return; }
  b.disabled = true; $('#status').textContent = 'Собираем PDF…';
  try {
    const bytes = await K.buildPdf(c, {withCert: false, getAsset: async id => {
      const r = await fetch('img/konstruktor/free/' + id + '.jpg'); if (!r.ok) throw new Error('бланк не загрузился'); return r.arrayBuffer(); }});
    const url = URL.createObjectURL(new Blob([bytes], {type: 'application/pdf'}));
    const a = document.createElement('a'); a.href = url; a.download = `pismo-deda-moroza-${K.normalizeName(c.name)}.pdf`; document.body.appendChild(a); a.click();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
    $('#status').textContent = 'Готово! Файл сохраняется в «Загрузки».';
  } catch (e) { $('#status').innerHTML = `<span class="err">Не получилось: ${e.message}</span>`; }
  finally { b.disabled = false; }
});

// ---- платная версия: заказ подписывает сервер (Robokassa), цены и выдача чистых бланков — только там ----
const API = (window.EK_API || '').replace(/\/$/, '');
$('#buy').addEventListener('click', () => {
  const c = cfg();
  if (!K.normalizeName(c.name)) { $('#status').innerHTML = '<span class="err">Впишите имя ребёнка.</span>'; $('#name').focus(); return; }
  $('#status').textContent = '';
  const nm = K.normalizeName(c.name).replace(/[<>&"]/g, '');
  $('#clist').innerHTML = `<li>Именное письмо для «${nm}», стиль «${K.STYLES[c.style].title}» — ${K.PRICES.letter}&nbsp;₽</li>` +
    (c.cert ? `<li>Свидетельство «Самый хороший ребёнок» — ${K.PRICES.cert}&nbsp;₽</li>` : '') +
    `<li><b>Итого: ${K.PRICES.letter + (c.cert ? K.PRICES.cert : 0)}&nbsp;₽</b></li>`;
  $('#confirm').showModal();
});
$('#cancel').addEventListener('click', () => $('#confirm').close());
$('#go').addEventListener('click', async () => {
  const c = cfg(); const btn = $('#go'); btn.disabled = true; btn.textContent = 'Готовим оплату…';
  try {
    const r = await fetch(API + '/api/order', {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({items: c.cert ? ['letter', 'cert'] : ['letter']})});
    if (!r.ok) throw new Error('сервер оплаты ответил ' + r.status);
    const o = await r.json();
    // выбор остаётся только в браузере: он нужен странице «Оплата прошла», чтобы собрать PDF
    localStorage.setItem('elkino_order_' + o.inv, JSON.stringify({cfg: c, ts: Date.now()}));
    localStorage.setItem('elkino_last_inv', String(o.inv));
    const f = document.createElement('form'); f.method = 'POST'; f.action = o.action; f.acceptCharset = 'utf-8';
    for (const [k, v] of Object.entries(o.fields)) { const i = document.createElement('input'); i.type = 'hidden'; i.name = k; i.value = v; f.appendChild(i); }
    document.body.appendChild(f); f.submit();
  } catch (e) {
    $('#confirm').close(); $('#status').innerHTML = '<span class="err">Не получилось начать оплату (' + e.message + '). Проверьте интернет и попробуйте ещё раз. Бесплатная версия работает без оплаты.</span>';
    btn.disabled = false; btn.textContent = 'Перейти к оплате';
  }
});
window.addEventListener('pageshow', () => { const b = $('#go'); if (b) { b.disabled = false; b.textContent = 'Перейти к оплате'; } });
{ const sp = new URLSearchParams(location.search), pay = sp.get('pay');
  if (/^tale_/.test(sp.get('Shp_items') || '')) location.replace('oplata-skazki.html?pay=cancel');   // отмена оплаты именной сказки
  if (pay === 'cancel') $('#status').innerHTML = '<span class="err">Оплата не завершена, деньги не списаны. Письмо сохранено в этом браузере, можно попробовать снова.</span>';
  if (pay === 'error') $('#status').innerHTML = '<span class="err">Не удалось подтвердить оплату. Если деньги списались, напишите нам: <a href="kontakty.html">контакты</a>.</span>'; }

renderPraises(); restore(); renderPraises(); update();
})();
