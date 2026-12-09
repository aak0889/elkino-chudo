/* Конструктор письма — бесплатный режим (09.12.2026). Оплаты нет: платная версия показана кнопкой «Скоро». */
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

renderPraises(); restore(); renderPraises(); update();
})();
