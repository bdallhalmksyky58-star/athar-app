/* ============================================================
   أثر | ATHAR — الإعدادات والمظهر — جزء 8
   ============================================================ */

var SET = { theme: 'dark', fs: 'md' };

(function readPrefs() {
  try {
    var t = localStorage.getItem('athar_theme');
    var f = localStorage.getItem('athar_fs');
    if (t === 'light' || t === 'dark') SET.theme = t;
    if (f === 'sm' || f === 'md' || f === 'lg') SET.fs = f;
  } catch (e) {}
})();

function applyTheme(t) {
  SET.theme = t === 'light' ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', SET.theme);
  try { localStorage.setItem('athar_theme', SET.theme); } catch (e) {}
}

function applyFs(f) {
  SET.fs = (f === 'sm' || f === 'lg') ? f : 'md';
  document.documentElement.setAttribute('data-fs', SET.fs);
  try { localStorage.setItem('athar_fs', SET.fs); } catch (e) {}
}

(function settingsHTML() {
  var app = $('app');
  if (!app || $('s-settings')) return;

  var st = document.createElement('style');
  st.textContent =
    'html[data-fs="sm"] .screen p.amiri{font-size:14.5px !important;line-height:2 !important}' +
    'html[data-fs="lg"] .screen p.amiri{font-size:19.5px !important;line-height:2.3 !important}' +
    '#s-settings .setrow{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:14px 0;border-bottom:1px solid var(--line)}' +
    '#s-settings .setrow:last-child{border-bottom:none}' +
    '#s-settings .seg{display:flex;gap:6px}' +
    '#s-settings .seg button{border:1.5px solid var(--line);background:none;color:var(--ivory);' +
    'font-family:Cairo,sans-serif;font-size:13px;font-weight:700;border-radius:999px;padding:8px 14px;cursor:pointer}' +
    '#s-settings .seg button.on{background:var(--gold);color:#15110a;border-color:var(--gold)}';
  document.head.appendChild(st);

  var d = document.createElement('div');
  d.innerHTML =
    '<section class="screen no-nav" id="s-settings">' +
      '<div class="screenhead"><h2>الإعدادات</h2><button class="xbtn" id="set-back">→</button></div>' +
      '<div class="card">' +
        '<div class="setrow"><span>المظهر</span><div class="seg">' +
          '<button id="set-dark">داكن</button><button id="set-light">فاتح</button></div></div>' +
        '<div class="setrow"><span>حجم الخط</span><div class="seg">' +
          '<button id="set-fs-sm">صغير</button><button id="set-fs-md">عادي</button><button id="set-fs-lg">كبير</button></div></div>' +
      '</div>' +
      '<div class="card" style="margin-top:14px">' +
        '<div class="setrow"><span>اسمك وصورتك</span><button class="btn btn-ghost btn-sm" id="set-edit">تعديل</button></div>' +
        '<div class="setrow"><span>تسجيل الخروج</span><button class="btn btn-danger btn-sm" id="set-logout">خروج</button></div>' +
      '</div>' +
      '<div class="card" style="margin-top:14px">' +
        '<div class="setrow"><span>إصدار التطبيق</span><span class="muted small" id="set-ver" dir="ltr">—</span></div>' +
        '<div class="setrow"><span>لو في تحديث جديد</span><button class="btn btn-ghost btn-sm" id="set-check">تحقق</button></div>' +
      '</div>' +
      '<p class="muted center small" style="margin-top:18px">أثر — منصة نشر أدبية</p>' +
    '</section>';
  while (d.firstChild) app.appendChild(d.firstChild);

  var box = document.querySelector('#menu-sheet .sheetbox');
  if (box && !$('menu-settings')) {
    var b = document.createElement('button');
    b.id = 'menu-settings';
    b.textContent = 'الإعدادات ⚙️';
    box.insertBefore(b, $('menu-close'));
  }

  $('set-back').onclick = function () { go('home'); };
  $('set-dark').onclick = function () { applyTheme('dark'); paintSettings(); };
  $('set-light').onclick = function () { applyTheme('light'); paintSettings(); };
  $('set-fs-sm').onclick = function () { applyFs('sm'); paintSettings(); };
  $('set-fs-md').onclick = function () { applyFs('md'); paintSettings(); };
  $('set-fs-lg').onclick = function () { applyFs('lg'); paintSettings(); };
  $('set-edit').onclick = function () { go('edit'); };
  $('set-logout').onclick = function () {
    if (!confirm('تسجيل الخروج من حسابك؟')) return;
    if (typeof logout === 'function') logout();
  };
  $('set-check').onclick = function () {
    if (typeof checkUpdate === 'function') checkUpdate(true);
    else location.reload();
  };
  var ms = $('menu-settings');
  if (ms) ms.onclick = function () { $('menu-sheet').classList.remove('show'); go('settings'); };
})();

function paintSettings() {
  if (!$('set-dark')) return;
  $('set-dark').classList.toggle('on', SET.theme !== 'light');
  $('set-light').classList.toggle('on', SET.theme === 'light');
  $('set-fs-sm').classList.toggle('on', SET.fs === 'sm');
  $('set-fs-md').classList.toggle('on', SET.fs === 'md');
  $('set-fs-lg').classList.toggle('on', SET.fs === 'lg');
  var v = $('set-ver');
  if (v) v.textContent = 'v' + (typeof appVersion === 'function' ? appVersion() : '—');
}

/* تطبيق المظهر المحفوظ أول ما الصفحة تفتح */
applyTheme(SET.theme);
applyFs(SET.fs);
