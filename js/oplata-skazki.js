/* Оплата именной сказки: две кнопки (300 ₽ и 700 ₽). Сумму определяет только сервер оплаты (Vercel), здесь передаётся лишь код этапа. */
(function () {
'use strict';
const API = (window.EK_API || '').replace(/\/$/, '');
const $ = s => document.querySelector(s);
const ITEM = {pre: 'tale_pre', rest: 'tale_rest'};
const q = new URLSearchParams(location.search);
const status = $('#status'), btns = Array.from(document.querySelectorAll('[data-go]'));
const msg = (html, err) => { status.innerHTML = err ? '<span class="err">' + html + '</span>' : html; };
const labels = new Map(btns.map(b => [b, b.innerHTML]));
function reset() { btns.forEach(b => { b.disabled = false; b.innerHTML = labels.get(b); }); }
async function start(key) {
  if (!ITEM[key]) return;
  btns.forEach(b => b.disabled = true);
  const cur = btns.find(b => b.dataset.go === key); if (cur) cur.textContent = 'Готовим оплату…';
  const note = ($('#name').value || '').trim().slice(0, 40);
  try {
    const r = await fetch(API + '/api/order', {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({items: [ITEM[key]], note: note})});
    if (!r.ok) throw new Error('сервер оплаты ответил ' + r.status);
    const o = await r.json();
    try { localStorage.setItem('elkino_last_inv', String(o.inv)); } catch (e) {}
    const f = document.createElement('form'); f.method = 'POST'; f.action = o.action; f.acceptCharset = 'utf-8';
    for (const [k, v] of Object.entries(o.fields)) { const i = document.createElement('input'); i.type = 'hidden'; i.name = k; i.value = v; f.appendChild(i); }
    document.body.appendChild(f); f.submit();
  } catch (e) {
    msg('Не получилось начать оплату (' + e.message + '). Проверьте интернет и попробуйте ещё раз.', true);
    reset();
  }
}
btns.forEach(b => b.addEventListener('click', () => { msg(''); start(b.dataset.go); }));
window.addEventListener('pageshow', reset);
const pay = q.get('pay');
if (pay === 'cancel') msg('Оплата не завершена, деньги не списаны. Можно попробовать снова.', true);
if (pay === 'error') msg('Не удалось подтвердить оплату. Если деньги списались, напишите нам: <a href="kontakty.html">контакты</a>.', true);
if (q.get('name')) $('#name').value = q.get('name').slice(0, 40);
// прямая ссылка для клиента: ?go=pre или ?go=rest сразу открывает оплату; параметр убираем из адреса, чтобы «Назад» не запускал оплату повторно
const go = q.get('go');
if (ITEM[go]) {
  history.replaceState(null, '', location.pathname + (q.get('name') ? '?name=' + encodeURIComponent(q.get('name')) : ''));
  msg('Переходим к оплате…');
  window.addEventListener('load', () => start(go));
}
})();
