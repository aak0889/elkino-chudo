/* Страница «Оплата прошла»: обмен подписанных параметров возврата Robokassa на токен и скачивание PDF.
   Данные письма (имя, выбор) берутся из браузера, где письмо собиралось; на сервер они не отправляются. */
(function () {
'use strict';
// возврат с Robokassa после оплаты именной сказки: файла нет, отправляем на страницу «Спасибо»
{ const s = new URLSearchParams(location.search), it = s.get('Shp_items') || '';
  if (/^tale_/.test(it)) { location.replace('oplacheno-skazki.html?' + new URLSearchParams({inv: s.get('InvId') || '', p: it === 'tale_rest' ? 'rest' : 'pre'})); return; } }
const K = window.Konstruktor; const $ = s => document.querySelector(s);
const API = (window.EK_API || '').replace(/\/$/, '');
const q = new URLSearchParams(location.search);
const RAW = ['OutSum', 'InvId', 'SignatureValue', 'Shp_items', 'Shp_ts'];
const ls = { get: k => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} } };

let inv = q.get('InvId') || q.get('inv');
if (q.get('InvId') && q.get('SignatureValue')) {                // возврат с Robokassa: сохраняем подписанные параметры и убираем подпись из адреса
  ls.set('elkino_ret_' + inv, Object.fromEntries(RAW.map(k => [k, q.get(k) || ''])));
  history.replaceState(null, '', 'oplacheno.html?inv=' + encodeURIComponent(inv));
} else if (q.get('t') && inv) {                                  // запасной путь: /api/success выдал токен
  ls.set('elkino_tok_' + inv, {inv, items: q.get('items'), exp: q.get('exp'), t: q.get('t')});
  history.replaceState(null, '', 'oplacheno.html?inv=' + encodeURIComponent(inv));
}
if (!inv) inv = localStorage.getItem('elkino_last_inv');
$('#invno').textContent = inv || '—';

const fail = (h, m, retry) => { $('#h').textContent = h; $('#msg').textContent = m; $('#retry').hidden = !retry; };
async function getToken() {
  let tk = ls.get('elkino_tok_' + inv);
  if (tk && Number(tk.exp) > Date.now() / 1000 + 120) return tk;
  const raw = ls.get('elkino_ret_' + inv);
  if (!raw) return null;
  const r = await fetch(API + '/api/claim?' + new URLSearchParams(raw));
  if (r.status === 403) throw Object.assign(new Error('unpaid'), {code: 403});
  if (r.status === 410) throw Object.assign(new Error('expired'), {code: 410});
  if (!r.ok) throw new Error('http ' + r.status);
  tk = await r.json(); ls.set('elkino_tok_' + inv, tk); return tk;
}
async function run() {
  $('#retry').hidden = true; $('#h').textContent = 'Проверяем оплату…';
  const rec = ls.get('elkino_order_' + inv);
  let tk;
  try { tk = await getToken(); }
  catch (e) {
    if (e.code === 403) return fail('Оплата не подтверждена', 'Не удалось подтвердить платёж. Если деньги списались, напишите нам: номер заказа ниже.');
    if (e.code === 410) return fail('Срок скачивания истёк', 'Файл доступен 3 суток после оплаты. Напишите нам, если не успели скачать.');
    return fail('Нет связи с сервером оплаты', 'Платёж не потерян, данные сохранены в этом браузере. Проверьте интернет и нажмите «Проверить ещё раз».', true);
  }
  if (!tk) return fail('Не нашли заказ в этом браузере', 'Откройте страницу в том же браузере, где оформляли письмо, либо напишите нам: поможем по номеру заказа.');
  if (!rec || !rec.cfg) return fail('Оплата прошла, но письмо собрано в другом браузере', 'Данные письма хранятся только в браузере, где вы его собирали. Откройте эту страницу там либо напишите нам с номером заказа, и мы пришлём файл.');
  const items = String(tk.items).split('-'); const withCert = items.includes('cert');
  $('#h').textContent = 'Оплата прошла, спасибо!'; $('#msg').hidden = true; $('#ready').hidden = false;
  $('#who').textContent = K.normalizeName(rec.cfg.name) || 'ребёнка';
  $('#what').textContent = withCert ? 'Письмо и свидетельство' : 'Именное письмо';
  $('#until').textContent = new Date(Number(tk.exp) * 1000).toLocaleString('ru-RU', {day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit'});
  $('#dl').onclick = async () => {
    const b = $('#dl'); b.disabled = true; $('#status').textContent = 'Собираем PDF…';
    try {
      const qs = new URLSearchParams({inv: tk.inv, items: tk.items, exp: tk.exp, t: tk.t});
      const bytes = await K.buildPdf(rec.cfg, {withCert, getAsset: async id => {
        const r = await fetch(`${API}/api/asset?${qs}&id=${encodeURIComponent(id)}`); if (!r.ok) throw new Error('файл не выдан (' + r.status + ')'); return r.arrayBuffer(); }});
      const url = URL.createObjectURL(new Blob([bytes], {type: 'application/pdf'}));
      const a = document.createElement('a'); a.href = url; a.download = `pismo-deda-moroza-${K.normalizeName(rec.cfg.name) || 'elkino'}.pdf`; document.body.appendChild(a); a.click();
      setTimeout(() => URL.revokeObjectURL(url), 30000);
      $('#status').textContent = 'Готово! Файл сохранён в «Загрузки».';
    } catch (e) { $('#status').innerHTML = `<span class="err">Не получилось: ${e.message}. Нажмите ещё раз.</span>`; }
    finally { b.disabled = false; }
  };
}
$('#retry').addEventListener('click', run);
window.addEventListener('load', run);
})();
