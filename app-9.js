/* ============================================================
   أثر | ATHAR — الإحصائيات وتحديث النسخة — جزء 9
   ============================================================ */

var APP_VER = 0;

function appVersion() {
  if (APP_VER) return APP_VER;
  try { APP_VER = Number(localStorage.getItem('athar_ver') || 0); } catch (e) { APP_VER = 0; }
  return APP_VER || '—';
}

function showUpdateBanner(remote) {
  if ($('upd-banner')) return;
  var b = document.createElement('div');
  b.id = 'upd-banner';
  b.style.cssText = 'position:fixed;top:0;left:50%;transform:translateX(-50%);width:min(480px,100%);' +
    'background:#D4AF37;color:#15110a;font-weight:700;font-size:13.5px;padding:11px 16px;text-align:center;' +
    'z-index:200;cursor:pointer;box-shadow:0 4px 14px rgba(0,0,0,.35)';
  b.textContent = 'في تحديث جديد للتطبيق — اضغط هنا للتحديث ✦';
  document.body.style.paddingTop = '44px';
  b.onclick = function () {
    b.textContent = 'بنحدّث…';
    try { localStorage.setItem('athar_ver', String(remote)); } catch (e) {}
    var done = function () { location.reload(); };
    if (window.caches && caches.keys) {
      caches.keys().then(function (ks) {
        return Promise.all(ks.map(function (k) { return caches.delete(k); }));
      }).catch(function () {}).then(function () {
        if (navigator.serviceWorker && navigator.serviceWorker.getRegistrations) {
          return navigator.serviceWorker.getRegistrations().then(function (rs) {
            return Promise.all(rs.map(function (r) { return r.unregister(); }));
          });
        }
      }).then(done, done);
    } else done();
  };
  document.body.appendChild(b);
}

function checkUpdate(manual) {
  return fetch('sw.js?t=' + Date.now(), { cache: 'no-store' }).then(function (r) {
    return r.text();
  }).then(function (txt) {
    var m = txt.match(/athar-v(\d+)/);
    if (!m) { if (manual) toast('تعذّر التحقق من التحديث'); return; }
    var remote = Number(m[1]);
    var local = 0;
    try { local = Number(localStorage.getItem('athar_ver') || 0); } catch (e) {}
    if (!local) {
      try { localStorage.setItem('athar_ver', String(remote)); } catch (e) {}
      APP_VER = remote;
      if (typeof paintSettings === 'function') paintSettings();
      if (manual) toast('التطبيق محدَّث ✓');
      return;
    }
    APP_VER = local;
    if (typeof paintSettings === 'function') paintSettings();
    if (remote > local) {
      showUpdateBanner(remote);
      if (manual) toast('في تحديث جديد فوق ☝');
    } else if (manual) {
      toast('التطبيق محدَّث ✓');
    }
  }).catch(function () { if (manual) toast('النت واقف، جرّب تاني'); });
}

/* ---------------- آخر ظهور ---------------- */
function touchSeen() {
  if (!state.uid || !db) return;
  var last = 0;
  try { last = Number(localStorage.getItem('athar_seen') || 0); } catch (e) {}
  if (Date.now() - last < 6 * 3600 * 1000) return;
  try { localStorage.setItem('athar_seen', String(Date.now())); } catch (e) {}
  db.collection('users').doc(state.uid).update({ lastSeen: FS.serverTimestamp() }).catch(function () {});
}

(function hookSeen() {
  if (typeof paintMe !== 'function') return;
  var orig = paintMe;
  paintMe = function () {
    orig();
    touchSeen();
    var ms = $('menu-stats');
    if (ms) ms.style.display = isFounder() ? 'block' : 'none';
  };
})();

/* ---------------- stats screen ---------------- */
(function statsHTML() {
  var app = $('app');
  if (!app || $('s-stats')) return;
  var d = document.createElement('div');
  d.innerHTML =
    '<section class="screen no-nav" id="s-stats">' +
      '<div class="screenhead"><h2>إحصائيات أثر</h2><button class="xbtn" id="st-back">→</button></div>' +
      '<div id="st-body"><div class="spinner"></div></div>' +
      '<p class="muted center small" style="margin-top:16px">الشاشة دي لصاحب التطبيق بس.</p>' +
    '</section>';
  while (d.firstChild) app.appendChild(d.firstChild);

  var box = document.querySelector('#menu-sheet .sheetbox');
  if (box && !$('menu-stats')) {
    var b = document.createElement('button');
    b.id = 'menu-stats';
    b.textContent = 'إحصائيات التطبيق 📊';
    b.style.display = 'none';
    box.insertBefore(b, $('menu-close'));
  }
  $('st-back').onclick = function () { go('home'); };
  $('menu-stats').onclick = function () { $('menu-sheet').classList.remove('show'); go('stats'); };
})();

function loadStats() {
  var box = $('st-body');
  if (!box) return;
  if (!isFounder()) { box.innerHTML = '<div class="empty">الشاشة دي لصاحب التطبيق بس.</div>'; return; }
  box.innerHTML = '<div class="spinner"></div>';
  var weekAgo = Date.now() - 7 * 86400000;
  var out = { users: 0, active: 0, posts: 0, orders: 0, pending: 0 };

  db.collection('users').limit(1000).get().then(function (s) {
    out.users = s.size;
    s.forEach(function (d) {
      var u = d.data() || {};
      var t = u.lastSeen && u.lastSeen.seconds ? u.lastSeen.seconds * 1000
        : (u.createdAt && u.createdAt.seconds ? u.createdAt.seconds * 1000 : 0);
      if (t && t > weekAgo) out.active++;
    });
  }).catch(function () {}).then(function () {
    return db.collection('posts').limit(1000).get().then(function (s) { out.posts = s.size; }).catch(function () {});
  }).then(function () {
    return db.collection('book_orders').where('status', '==', 'new').limit(200).get()
      .then(function (s) { out.orders = s.size; }).catch(function () {});
  }).then(function () {
    return db.collection('verification_requests').where('status', '==', 'pending').limit(200).get()
      .then(function (s) { out.pending = s.size; }).catch(function () {});
  }).then(function () {
    box.innerHTML = '<div class="card">' +
      '<div class="row spread" style="padding:10px 0"><span>عدد الحسابات</span><b class="gold" style="font-family:Amiri,serif;font-size:27px">' + ar(out.users) + '</b></div>' +
      '<div class="row spread" style="padding:10px 0"><span>نشِط آخر ٧ أيام</span><b class="gold" style="font-family:Amiri,serif;font-size:27px">' + ar(out.active) + '</b></div>' +
      '<div class="row spread" style="padding:10px 0"><span>عدد المنشورات</span><b class="gold" style="font-family:Amiri,serif;font-size:27px">' + ar(out.posts) + '</b></div>' +
      '<div class="row spread" style="padding:10px 0"><span>طلبات كتب جديدة</span><b class="gold" style="font-family:Amiri,serif;font-size:27px">' + ar(out.orders) + '</b></div>' +
      '<div class="row spread" style="padding:10px 0"><span>طلبات توثيق معلقة</span><b class="gold" style="font-family:Amiri,serif;font-size:27px">' + ar(out.pending) + '</b></div>' +
      '</div>' +
      '<p class="muted small" style="margin-top:12px">العدد بيتحسب من الحسابات المسجلة. "نشِط" يعني فتح التطبيق خلال آخر ٧ أيام.</p>';
  });
}

/* ---------------- boot ---------------- */
function registerSW() {
  if (!('serviceWorker' in navigator)) return;
  if (location.protocol !== 'https:' && location.hostname !== 'localhost' && location.hostname !== '127.0.0.1') return;
  navigator.serviceWorker.register('sw.js').catch(function () {});
}

window.addEventListener('load', function () {
  registerSW();
  checkUpdate(false);
  setTimeout(function () {
    var ms = $('menu-stats');
    if (ms) ms.style.display = isFounder() ? 'block' : 'none';
  }, 1500);
});
