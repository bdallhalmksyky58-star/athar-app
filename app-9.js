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
  maybeWelcome();
  setTimeout(function () {
    var ms = $('menu-stats');
    if (ms) ms.style.display = isFounder() ? 'block' : 'none';
  }, 1500);
});

/* ============================================================
   إضافات المرحلة ١: شاشات الترحيب، وسوم النشر، تبويبات الملف،
   متابعة المؤسس التلقائية، لينك قناة واتساب
   ============================================================ */

var CHANNEL_URL = 'https://whatsapp.com/channel/0029VbE1JJF7j6gBvBMhD80P';

/* ---------------- شاشات الترحيب (أول مرة بس) ---------------- */
(function welcomeHTML() {
  if ($('welcome-ov')) return;
  var st = document.createElement('style');
  st.textContent =
    '#welcome-ov{position:fixed;inset:0;background:var(--bg);z-index:400;display:none;' +
    'flex-direction:column;align-items:center;justify-content:center;padding:34px 26px;text-align:center}' +
    '#welcome-ov .wlogo{font-family:Amiri,serif;font-size:54px;color:var(--gold);margin-bottom:8px}' +
    '#welcome-ov h2{font-size:23px;margin-bottom:12px}' +
    '#welcome-ov p{color:var(--muted);font-size:15px;line-height:2;max-width:330px;margin:0 0 20px}' +
    '#welcome-ov .wdots{display:flex;gap:8px;margin:4px 0 26px}' +
    '#welcome-ov .wdot{width:8px;height:8px;border-radius:50%;background:var(--line)}' +
    '#welcome-ov .wdot.on{background:var(--gold)}' +
    '#welcome-ov .wskip{position:absolute;top:18px;left:20px;background:none;border:none;color:var(--muted);' +
    'font-family:Cairo,sans-serif;font-size:13.5px;cursor:pointer}';
  document.head.appendChild(st);
  var d = document.createElement('div');
  d.id = 'welcome-ov';
  d.innerHTML = '<button class="wskip" id="w-skip">تخطي</button>' +
    '<div id="w-slide"></div>' +
    '<div class="wdots" id="w-dots"></div>' +
    '<button class="btn btn-gold" id="w-next" style="max-width:300px">التالي</button>';
  document.body.appendChild(d);
})();

var WSLIDES = [
  { t: 'أثر', s: 'مكانك اللي تكتب فيه قصيدتك وخاطرتك… وتترك أثرك عند الناس.', logo: true },
  { t: 'تفاعل بإحساسك', s: 'مش مجرد لايك. قول اللي جواك: «أثّر فيّ» · «وجع» · «صدقت» · «أبدعت».' },
  { t: 'احتفظ بالأثر', s: 'أي عمل يلمس قلبك، دوس «احتفظ بالأثر» وهتلاقيه محفوظ في ملفك.' }
];
var wIdx = 0;

function wPaint() {
  var s = WSLIDES[wIdx];
  $('w-slide').innerHTML = (s.logo ? '<div class="wlogo">أثر</div>' : '<h2>' + s.t + '</h2>') +
    '<p>' + s.s + '</p>';
  var dots = '';
  for (var i = 0; i < WSLIDES.length; i++) dots += '<span class="wdot' + (i === wIdx ? ' on' : '') + '"></span>';
  $('w-dots').innerHTML = dots;
  $('w-next').textContent = wIdx === WSLIDES.length - 1 ? 'ابدأ ✦' : 'التالي';
}

function wClose() {
  try { localStorage.setItem('athar_welcomed', '1'); } catch (e) {}
  var d = $('welcome-ov');
  if (d) d.style.display = 'none';
}

function maybeWelcome() {
  var seen = null;
  try { seen = localStorage.getItem('athar_welcomed'); } catch (e) {}
  if (seen) return;
  var d = $('welcome-ov');
  if (!d) return;
  wIdx = 0;
  wPaint();
  d.style.display = 'flex';
  $('w-next').onclick = function () {
    if (wIdx < WSLIDES.length - 1) { wIdx++; wPaint(); } else wClose();
  };
  $('w-skip').onclick = wClose;
}

/* ---------------- وسوم الموضوع في شاشة النشر ---------------- */
var PUB_TAGS = ['حزن', 'فراق', 'غزة', 'حب', 'فقد', 'أمل', 'وطن', 'فرح'];

(function pubTagsHTML() {
  var types = $('pub-types');
  if (!types || $('pub-tags')) return;
  state.pubTag = state.pubTag || '';
  var lbl = document.createElement('label');
  lbl.className = 'flabel';
  lbl.style.marginTop = '-6px';
  lbl.textContent = 'موضوع العمل (اختياري)';
  types.parentNode.insertBefore(lbl, types.nextSibling);
  var d = document.createElement('div');
  d.className = 'chips';
  d.id = 'pub-tags';
  d.style.marginBottom = '16px';
  d.innerHTML = PUB_TAGS.map(function (t) { return '<button class="chip" data-tag="' + t + '">' + t + '</button>'; }).join('');
  types.parentNode.insertBefore(d, lbl.nextSibling);
  d.addEventListener('click', function (e) {
    var c = e.target.closest('.chip');
    if (!c) return;
    var tag = c.getAttribute('data-tag');
    var was = c.classList.contains('on');
    var all = d.querySelectorAll('.chip');
    for (var i = 0; i < all.length; i++) all[i].classList.remove('on');
    if (!was) { c.classList.add('on'); state.pubTag = tag; }
    else state.pubTag = '';
  });
})();

/* ---------------- تبويبات الملف: الأعمال / أثّرت فيّ / المحفوظات ---------------- */
(function profileTabsHTML() {
  var prof = $('s-profile');
  if (!prof) return;
  var chips = prof.querySelector('.chips');
  if (!chips || $('ptab-reacts')) return;
  chips.innerHTML =
    '<button class="chip on grow" id="ptab-works">الأعمال</button>' +
    '<button class="chip grow" id="ptab-reacts">أثّرت فيّ</button>' +
    '<button class="chip grow" id="ptab-saved">المحفوظات</button>';
  state.profileTab = 'works';
  $('ptab-works').onclick = function () { pickProfileTab('works'); };
  $('ptab-reacts').onclick = function () { pickProfileTab('reacts'); };
  $('ptab-saved').onclick = function () { pickProfileTab('saved'); };
})();

function pickProfileTab(tab) {
  state.profileTab = tab;
  ['works', 'reacts', 'saved'].forEach(function (x) {
    var b = $('ptab-' + x);
    if (b) b.classList.toggle('on', x === tab);
  });
  renderProfileTab();
}

function renderProfileTabSafe() {
  if (state.profileTab && state.profileTab !== 'works') renderProfileTab();
}

function renderProfileTab() {
  var box = $('my-posts-list');
  if (!box) return;
  if (!state.profileTab || state.profileTab === 'works') { renderMyPosts(); return; }
  box.innerHTML = '<div class="spinner"></div>';
  var coll = state.profileTab === 'reacts' ? 'reactions' : 'saves';
  db.collection(coll).where('uid', '==', state.uid).limit(60).get().then(function (s) {
    var ids = [];
    s.forEach(function (d) {
      var o = d.data();
      if (o.postId) ids.push({ id: o.postId, at: (o.createdAt && o.createdAt.seconds) || 0 });
    });
    ids.sort(function (a, b) { return b.at - a.at; });
    ids = ids.slice(0, 30);
    if (!ids.length) {
      box.innerHTML = '<div class="empty">' +
        (state.profileTab === 'reacts'
          ? 'لسه ما تفاعلتش مع أعمال.<br>دوس «أثّر فيّ» أو «وجع» أو «صدقت» أو «أبدعت» على اللي يلمسك.'
          : 'مفيش محفوظات لسه.<br>دوس «احتفظ بالأثر» على أي عمل يعجبك.') + '</div>';
      return;
    }
    return Promise.all(ids.map(function (x) {
      return db.collection('posts').doc(x.id).get().then(function (ps) {
        if (!ps.exists) return null;
        var o = ps.data();
        o.id = ps.id;
        return o;
      }).catch(function () { return null; });
    })).then(function (posts) {
      posts = posts.filter(function (x) { return x && (!x.hidden || isMod()); });
      box.innerHTML = posts.length
        ? posts.map(function (p) { return postCardHTML(p); }).join('')
        : '<div class="empty">الأعمال دي اتحذفت.</div>';
      fetchVerifiedFor(posts, renderProfileTabSafe);
    });
  }).catch(function (e) {
    box.innerHTML = '<div class="empty">' + esc(authErrText(e)) + '</div>';
  });
}

/* ---------------- متابعة المؤسس تلقائيًا لكل حساب جديد ---------------- */
function maybeAutoFollow() {
  if (!state.uid || !state.me || !db) return;
  var doneFor = null;
  try { doneFor = localStorage.getItem('athar_ff'); } catch (e) {}
  if (doneFor === state.uid) return;
  try { localStorage.setItem('athar_ff', state.uid); } catch (e) {}
  if ((state.me.role || 'user') === 'founder') return;
  db.collection('meta').doc('founder').get().then(function (s) {
    if (!s.exists) return;
    var fuid = s.data().uid;
    if (!fuid || fuid === state.uid) return;
    var ref = db.collection('follows').doc(state.uid + '_' + fuid);
    ref.get().then(function (f) {
      if (f.exists) return;
      return ref.set({
        follower: state.uid,
        following: fuid,
        createdAt: FS.serverTimestamp()
      }).then(function () {
        addActivity(fuid, 'follow', {});
      });
    }).catch(function () {});
  }).catch(function () {});
}

(function hookAutoFollow() {
  if (typeof paintMe !== 'function') return;
  var orig9 = paintMe;
  paintMe = function () {
    orig9();
    maybeAutoFollow();
  };
})();

/* ---------------- لينك قناة واتساب في قائمة الملف ---------------- */
(function channelMenuHTML() {
  var box = document.querySelector('#menu-sheet .sheetbox');
  if (!box || $('menu-channel')) return;
  var b = document.createElement('button');
  b.id = 'menu-channel';
  b.textContent = 'قناة أثر على واتساب 📢';
  box.insertBefore(b, $('menu-close'));
  b.onclick = function () {
    $('menu-sheet').classList.remove('show');
    window.open(CHANNEL_URL, '_blank');
  };
})();

/* ============================================================
   تحميل إضافات المرحلة ٢ (app-10.js)
   ============================================================ */
(function loadPhase2() {
  if (document.getElementById('p2-script')) return;
  var s = document.createElement('script');
  s.id = 'p2-script';
  s.src = 'app-10.js';
  s.async = false;
  document.body.appendChild(s);
})();
