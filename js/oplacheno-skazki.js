/* Страница «Спасибо» после оплаты именной сказки. Файлов нет, сервер ничего не выдаёт. */
(function () {
'use strict';
const q = new URLSearchParams(location.search);
const p = q.get('p');
const inv = q.get('inv') || q.get('InvId') || (function () { try { return localStorage.getItem('elkino_last_inv'); } catch (e) { return ''; } })();
const show = id => { document.querySelector('#' + id).hidden = false; };
document.querySelector('#msg-pre').hidden = true;
show(p === 'rest' ? 'msg-rest' : p === 'pre' ? 'msg-pre' : 'msg-any');
if (inv && /^\d{1,19}$/.test(inv)) document.querySelector('#invno').textContent = inv;
})();
