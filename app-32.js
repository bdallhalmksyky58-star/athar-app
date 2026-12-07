/* ============================================================
   أثر · تثبيت التطبيق — بانر بيطلب من الزائر يثبّت أثر على موبايله
   بيستخدم نافذة التثبيت الأصلية بتاعة المتصفح (beforeinstallprompt)
   ============================================================ */
var P32 = { ev: null, shown: false, timer: null };
var P32_DAYS = 14;

(function p32CSS() {
  if ($('p32-style')) return;
  var st = document.createElement('style');
  st.id = 'p32-style';
  st.textContent =
    '#p32-bar{position:fixed;left:50%;transform:translateX(-50%) translateY(18px);' +
    'bottom:calc(88px + env(safe-area-inset-bottom));width:min(452px,calc(100% - 24px));z-index:64;' +
    'display:flex;align-items:center;gap:10px;background:var(--card);border:1.5px solid rgba(212,175,55,.55);' +
    'border-radius:18px;padding:11px 12px;box-shadow:0 10px 30px rgba(0,0,0,.5);' +
    'opacity:0;pointer-events:none;transition:opacity .25s ease,transform .25s ease}' +
    '#p32-bar.on{opacity:1;pointer-events:auto;transform:translateX(-50%) translateY(0)}' +
    '#p32-ico{width:40px;height:40px;border-radius:12px;flex:0 0 auto;display:flex;align-items:center;justify-content:center;' +
    'background:rgba(212,175,55,.12);border:1px solid rgba(212,175,55,.35);color:var(--gold)}' +
    '#p32-txt{flex:1;min-width:0}' +
    '#p32-txt b{display:block;font-family:Amiri,serif;font-size:16.5px;color:var(--ivory);line-height:1.5;font-weight:700}' +
    '#p32-txt span{display:block;font-size:11.5px;color:var(--muted);line-height:1.6;margin-top:1px}' +
    '#p32-go{background:var(--gold);color:#15110a;border:none;border-radius:999px;padding:9px 18px;' +
    'font-family:Cairo,sans-serif;font-size:13.5px;font-weight:700;flex:0 0 auto;cursor:pointer}' +
    '#p32-x{background:none;border:none;color:var(--muted);font-size:16px;line-height:1;padding:6px 2px;flex:0 0 auto;cursor:pointer}';
  document.head.appendChild(st);
})();

/* ---------------- الحالة ---------------- */
function p32Standalone() {
  try {
    if (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) return true;
    if (window.matchMedia && window.matchMedia('(display-mode: fullscreen)').matches) return true;
    if (window.matchMedia && window.matchMedia('(display-mode: minimal-ui)').matches) return true;
    if (navigator.standalone === true) return true;
  } catch (e) {}
  return false;
}

function p32Get(k) {
  try { return localStorage.getItem(k) || ''; } catch (e) { return ''; }
}
function p32Set(k, v) {
  try { localStorage.setItem(k, v); } catch (e) {}
}

function p32Blocked() {
  if (p32Get('athar_install_done') || p32Get('athar_installed')) return true;
  var d = Number(p32Get('athar_install_no') || 0);
  if (d && (Date.now() - d) < P32_DAYS * 86400000) return true;
  var old = Number(p32Get('athar_inst_x') || 0);
  return !!old && (Date.now() - old) < 10 * 86400000;
}

/* ---------------- البانر ---------------- */
function p32Build() {
  var b = $('p32-bar');
  if (b) return b;
  b = document.createElement('div');
  b.id = 'p32-bar';
  b.innerHTML =
    '<div id="p32-ico">' +
      '<svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="1.9" ' +
      'stroke-linecap="round" stroke-linejoin="round">' +
      '<path d="M12 4v10"/><path d="M7.8 10.2L12 14.4l4.2-4.2"/><path d="M4.6 16.4v2.2a1.8 1.8 0 001.8 1.8h11.2a1.8 1.8 0 001.8-1.8v-2.2"/>' +
      '</svg></div>' +
    '<div id="p32-txt"><b>ثبّت أثر على موبايلك</b><span>يفتح على طول من غير متصفح، وأسرع</span></div>' +
    '<button id="p32-go">تثبيت</button>' +
    '<button id="p32-x" aria-label="إغلاق">✕</button>';
  document.body.appendChild(b);
  $('p32-x').onclick = function () {
    p32Set('athar_install_no', String(Date.now()));
    p32Hide();
  };
  $('p32-go').onclick = p32Install;
  return b;
}

function p32Show() {
  if (P32.shown || p32Blocked() || p32Standalone() || !P32.ev) return;
  var b = p32Build();
  P32.shown = true;
  b.classList.add('on');
  var t = $('toast');
  if (t) t.style.bottom = '162px';
}

function p32Hide() {
  P32.shown = false;
  var b = $('p32-bar');
  if (b) b.classList.remove('on');
  var t = $('toast');
  if (t) t.style.bottom = '';
}

function p32Install() {
  var ev = P32.ev;
  if (!ev || typeof ev.prompt !== 'function') { p32Hide(); return; }
  var btn = $('p32-go');
  if (btn) { btn.disabled = true; btn.textContent = '…'; }
  P32.ev = null;
  try { window.P2_DEFERRED = null; } catch (e) {}
  try { ev.prompt(); } catch (e) {}
  var ch = ev.userChoice;
  if (!ch || typeof ch.then !== 'function') { p32Hide(); return; }
  ch.then(function (r) {
    if (r && r.outcome === 'accepted') {
      p32Set('athar_install_done', '1');
      p32Hide();
      toast('أثر بقى على موبايلك ✓');
    } else {
      p32Set('athar_install_no', String(Date.now()));
      p32Hide();
    }
  }).catch(function () {
    p32Hide();
  });
}

/* ---------------- استلام الشغل من البانر القديم (app-10) ---------------- */
(function p32Takeover() {
  if (typeof p2PaintInstall === 'function') {
    var p32OrigPaint = p2PaintInstall;
    p2PaintInstall = function () {
      var oldBar = $('inst-bar');
      if (oldBar && P32.ev) { oldBar.classList.remove('show'); return; }
      return p32OrigPaint.apply(null, arguments);
    };
  }
  if (typeof p2AskInstall === 'function') {
    var p32OrigAsk = p2AskInstall;
    p2AskInstall = function () {
      if (P32.ev) return p32Install();
      return p32OrigAsk.apply(null, arguments);
    };
  }
})();

/* ---------------- الالتقاط ---------------- */
window.addEventListener('beforeinstallprompt', function (e) {
  try { e.preventDefault(); } catch (err) {}
  P32.ev = e;
  try { if (typeof p2PaintInstall === 'function') p2PaintInstall(); } catch (e2) {}
  if (P32.timer) clearTimeout(P32.timer);
  P32.timer = setTimeout(p32Show, 1200);
});

window.addEventListener('appinstalled', function () {
  p32Set('athar_install_done', '1');
  P32.ev = null;
  p32Hide();
});

(function p32Boot() {
  if (p32Blocked() || p32Standalone()) return;
  var n = 0;
  (function tick() {
    if (P32.ev && !P32.shown) { p32Show(); return; }
    if (++n < 40) setTimeout(tick, 500);
  })();
})();
