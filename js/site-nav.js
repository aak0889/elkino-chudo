/* «Ёлкино чудо»: нижняя панель на телефоне, мини-отсчёт в шапке, меню «Ещё» на внутренних страницах */
(function () {
  'use strict';
  var body = document.body; if (!body) return;
  var path = location.pathname.split('/').pop() || 'index.html';
  var isHome = path === 'index.html';

  // Полные дни до 1 января 00:00:00 МСК — тот же Math.floor, что nyLeft в js/main.js.
  // Календарная разница дат прибавляла лишний день к хвосту текущих суток.
  function daysLeft(now) {
    now = now || new Date();
    var msk = new Date(now.getTime() + 3 * 3600000);
    if (msk.getUTCMonth() === 0 && msk.getUTCDate() === 1) return 0;
    var target = Date.UTC(msk.getUTCFullYear() + 1, 0, 1) - 3 * 3600000;
    var left = Math.floor((target - now.getTime()) / 1000);
    if (left <= 0) return 0;
    return Math.floor(left / 86400);
  }
  function plural(n, a, b, c) { var n10 = n % 10, n100 = n % 100; if (n10 === 1 && n100 !== 11) return a; if (n10 >= 2 && n10 <= 4 && (n100 < 10 || n100 >= 20)) return b; return c; }
  function countText(now) {
    var d = daysLeft(now);
    return d + ' ' + plural(d, 'день', 'дня', 'дней') + ' до НГ';
  }

  // мини-отсчёт: то же число дней, что у главного таймера, и обновление после полуночи
  var countEl = null;
  if (isHome) {
    var nav = document.querySelector('header.top .nav');
    if (nav) {
      countEl = document.createElement('span');
      countEl.className = 'sn-count';
      countEl.textContent = countText();
      nav.insertBefore(countEl, nav.firstChild);
    }
  } else {
    var top = document.querySelector('header.pg-top');
    if (top) {
      var back = top.querySelector('.pg-back');
      countEl = document.createElement('span');
      countEl.className = 'sn-count';
      countEl.textContent = countText();
      if (back) { back.replaceWith(countEl); } else { top.appendChild(countEl); }
    }
  }
  if (countEl) {
    setInterval(function () {
      var text = countText();
      if (countEl.textContent !== text) countEl.textContent = text;
    }, 1000);
  }

  // меню для внутренних страниц
  var menu = document.getElementById('menu');
  if (!menu) {
    var items = [
      ['./', 'Главная', 'Отсчёт до Нового года'],
      ['pismo-deda-moroza.html', 'Письмо от Деда Мороза', 'Личное письмо ребёнку'],
      ['imennaya-otkrytka.html', 'Именная открытка', 'Поздравление с именем'],
      ['pesni-na-zakaz.html', 'Песни на заказ', 'Личная песня к любому поводу'],
      ['skazki.html', 'Именные сказки', 'Ребёнок — герой книги, 1 000 ₽'],
      ['./#shary', 'Шары-игры', 'Игры внутри снежного шара'],
      ['kvest-propavshaya-iskra.html', 'Квест для детей', 'Скачать и распечатать бесплатно'],
      ['igry.html', 'Игры для детей', 'Загадки, эмодзи, раскраски'],
      ['kuda-poyti.html', 'Куда пойти', 'Ёлки, катки, спектакли'],
      ['nas-ne-slomit.html', 'Песни', '«Нас не сломить» и новые'],
      ['recepty.html', 'Рецепты к столу', ''],
      ['kak-bylo.html', 'Как было у нас', ''],
      ['./#kalendar', 'Календарь декабря', ''],
      ['about.html', 'О проекте', '']
    ];
    menu = document.createElement('div'); menu.className = 'sn-drawer'; menu.id = 'sn-drawer'; menu.hidden = true;
    menu.setAttribute('role', 'dialog'); menu.setAttribute('aria-modal', 'true'); menu.setAttribute('aria-label', 'Все разделы');
    var html = '<div class="sn-drawer-back" data-sn-close></div><div class="sn-drawer-panel"><div class="sn-drawer-head"><b>Ёлкино чудо</b><button type="button" class="sn-drawer-x" data-sn-close aria-label="Закрыть меню">×</button></div><ul>';
    items.forEach(function (it) { html += '<li><a href="' + it[0] + '"><b>' + it[1] + '</b>' + (it[2] ? '<small>' + it[2] + '</small>' : '') + '</a></li>'; });
    menu.innerHTML = html + '</ul></div>';
    body.appendChild(menu);
  }
  function openMenu() {
    var btn = document.getElementById('menu-btn');
    if (isHome && btn) { btn.click(); return; }
    menu.hidden = false; document.documentElement.classList.add('sn-lock');
    var x = menu.querySelector('.sn-drawer-x'); if (x) x.focus();
  }
  function closeMenu() { if (menu.id === 'sn-drawer') { menu.hidden = true; document.documentElement.classList.remove('sn-lock'); } }
  menu.addEventListener('click', function (e) { if (e.target.closest('[data-sn-close]')) closeMenu(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeMenu(); });

  // нижняя панель
  var tab = document.createElement('nav'); tab.className = 'sn-tab'; tab.setAttribute('aria-label', 'Основное меню');
  function on(p) { return path === p ? ' on' : ''; }
  tab.innerHTML =
    '<a class="' + on('index.html').trim() + '" href="./"><span class="sn-ic" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M3 11 12 3.5 21 11v9.5h-6v-6h-6v6H3Z" fill="currentColor"/></svg></span>Главная</a>' +
    '<a class="' + on('imennaya-otkrytka.html').trim() + '" href="imennaya-otkrytka.html"><span class="sn-ic" aria-hidden="true"><svg viewBox="0 0 24 24"><rect x="4" y="3" width="16" height="18" rx="2.5" fill="#fff"/><path d="M12 15.5c-3-2-4.5-3.3-4.5-5A2.4 2.4 0 0 1 12 9a2.4 2.4 0 0 1 4.5 1.5c0 1.7-1.5 3-4.5 5Z" fill="#d83a4b"/><path d="M7 18h10" stroke="#d9b45c" stroke-width="1.6"/></svg></span>Открытки</a>' +
    '<a class="sn-pay' + on('pismo-deda-moroza.html') + '" href="pismo-deda-moroza.html"><span class="sn-ic" aria-hidden="true"><svg viewBox="0 0 24 24"><rect x="2.5" y="5" width="19" height="14" rx="2.5" fill="#fff"/><path d="M3 6.5 12 13l9-6.5" fill="none" stroke="#c8283a" stroke-width="1.8"/><path d="M12 17.2c-2.4-1.6-3.6-2.6-3.6-4a1.9 1.9 0 0 1 3.6-.8 1.9 1.9 0 0 1 3.6.8c0 1.4-1.2 2.4-3.6 4Z" fill="#c8283a"/></svg></span>Письмо</a>' +
    '<a href="./#shary"><span class="sn-ic" aria-hidden="true"><svg viewBox="0 0 24 24"><circle cx="12" cy="10.5" r="8" fill="#bfe3ff" fill-opacity=".55" stroke="#e8f6ff" stroke-width="1.2"/><path d="M8 8.5a5 5 0 0 1 3-2.6" stroke="#fff" stroke-width="1.4" fill="none" stroke-linecap="round"/><path d="M12 6.5 13 9l2.5.3-1.9 1.7.6 2.5-2.2-1.3-2.2 1.3.6-2.5L8.5 9.3 11 9Z" fill="#ffd678"/><path d="M6.5 19h11l1 2.5h-13Z" fill="#c9a35a"/></svg></span>Игры</a>' +
    '<button type="button" class="sn-more-btn" aria-haspopup="dialog"><span class="sn-ic" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M4 7h16M4 12h16M4 17h16" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg></span>Ещё</button>';
  body.appendChild(tab);
  tab.querySelector('.sn-more-btn').addEventListener('click', openMenu);
})();
