var P7 = { week: null, contest: null, at: 0, cache: {} };

(function p7CSS() {
  if ($('p7-style')) return;
  var st = document.createElement('style');
  st.id = 'p7-style';
  st.textContent =
    '.p7-ov{position:fixed;inset:0;background:var(--bg);z-index:386;display:none;flex-direction:column}' +
    '.p7-top{display:flex;align-items:center;justify-content:space-between;padding:14px 16px;border-bottom:1px solid var(--line)}' +
    '.p7-top b{font-family:Amiri,serif;font-size:20px;color:var(--gold)}' +
    '.p7-body{flex:1;overflow-y:auto;padding:14px 16px 40px}' +
    '.p7-badges{display:flex;flex-wrap:wrap;gap:8px;margin:8px 0 4px}' +
    '.p7-bd{border:1px solid var(--gold);color:var(--gold);border-radius:999px;padding:4px 12px;font-size:12.5px;' +
    'font-family:Cairo,sans-serif;background:rgba(212,175,55,.08)}' +
    '.p7-stats{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;text-align:center;margin-top:10px}' +
    '.p7-stats b{display:block;font-family:Amiri,serif;font-size:19px;color:var(--ivory)}' +
    '.p7-stats span{font-size:11px;color:var(--muted)}' +
    '.p7-hcard{padding:12px 14px;margin-bottom:12px;cursor:pointer}' +
    '.p7-hcard b{font-family:Amiri,serif;color:var(--gold);font-size:16px}' +
    '.p7-ent{display:flex;gap:10px;align-items:center;padding:12px;margin-bottom:10px;cursor:pointer}';
  document.head.appendChild(st);
})();

function p7Box(id, title, back) {
  var o = $(id);
  if (o) return o;
  o = document.createElement('div');
  o.id = id;
  o.className = 'p7-ov';
  o.innerHTML = '<div class="p7-top"><b>' + title + '</b><button class="btn btn-ghost btn-sm" id="' + id + '-x">رجوع</button></div>' +
    '<div class="p7-body" id="' + id + '-b"></div>';
  document.body.appendChild(o);
  $(id + '-x').onclick = back || function () { o.style.display = 'none'; };
  return o;
}
function p7Sum(m) { var n = 0; if (m) for (var k in m) n += Number(m[k]) || 0; return n; }

/* ---------------- كاتب الأسبوع والمسابقة ---------------- */
function p7LoadStars(done) {
  if (Date.now() - P7.at < 120000) { if (done) done(); return; }
  Promise.all([
    db.collection('stars').doc('week').get().catch(function () { return null; }),
    db.collection('stars').doc('contest').get().catch(function () { return null; })
  ]).then(function (r) {
    P7.week = r[0] && r[0].exists ? r[0].data() : null;
    P7.contest = r[1] && r[1].exists ? r[1].data() : null;
    P7.at = Date.now();
    if (done) done();
  });
}

function p7PaintHome() {
  var home = $('s-home');
  if (!home) return;
  var box = $('p7-home');
  if (!box) {
    box = document.createElement('div');
    box.id = 'p7-home';
    var ref = $('p4-writers') || $('feed');
    if (ref && ref.parentNode) ref.parentNode.insertBefore(box, ref); else home.appendChild(box);
  }
  var h = '';
  var w = P7.week;
  if (w && w.writerUid) {
    h += '<div class="card p7-hcard" data-user="' + esc(w.writerUid) + '"><b>كاتب الأسبوع</b>' +
      '<div style="margin-top:4px"><b style="color:var(--ivory);font-family:Cairo,sans-serif">' + esc(w.writerName || '') + '</b></div>' +
      (w.note ? '<div class="muted" style="font-size:13px;margin-top:2px">' + esc(w.note) + '</div>' : '') + '</div>';
  }
  var c = P7.contest;
  if (c && c.topic) {
    h += '<div class="card p7-hcard" id="p7-contest-open"><b>مسابقة الأسبوع: ' + esc(c.topic) + '</b>' +
      '<div class="muted" style="font-size:13px;margin-top:4px">' + esc(c.desc || 'اكتب عن الموضوع وشارك') +
      (c.endsAt ? ' · لحد ' + esc(c.endsAt) : '') + '</div></div>';
  }
  box.innerHTML = h;
}

function p7OpenContest() {
  var c = P7.contest;
  if (!c || !c.topic) return;
  var o = p7Box('p7-contest', 'المسابقة');
  o.style.display = 'flex';
  var b = $('p7-contest-b');
  b.innerHTML = '<div class="spinner"></div>';
  db.collection('posts').where('tag', '==', c.topic).limit(40).get().then(function (s) {
    var arr = [];
    s.forEach(function (d) { var p = d.data() || {}; p.id = d.id; if (!p.hidden) arr.push(p); });
    arr.forEach(function (p) { p.score = p7Sum(p.reactCounts) || p.likes || 0; });
    arr.sort(function (a, b2) { return b2.score - a.score; });
    var h = '<div class="card"><b style="font-family:Amiri,serif;font-size:19px;color:var(--gold)">' + esc(c.topic) + '</b>' +
      '<p class="muted" style="font-size:13.5px;line-height:2">' + esc(c.desc || '') + (c.endsAt ? '<br>آخر ميعاد: ' + esc(c.endsAt) : '') +
      '<br>الترتيب بعدد التفاعلات على العمل.</p>' +
      '<button class="btn btn-gold" id="p7-join">شارك بعمل</button></div>';
    if (c.winnerName) h += '<div class="card center"><span class="muted small">الفائز</span><br><b class="gold">' + esc(c.winnerName) + '</b></div>';
    h += arr.length ? arr.map(function (p, i) {
      return '<div class="card p7-ent" data-p7post="' + esc(p.id) + '"><b class="gold" style="font-size:20px;min-width:26px">' + ar(i + 1) + '</b>' +
        '<div class="grow"><b>' + esc(p.title || 'بدون عنوان') + '</b><div class="muted" style="font-size:12.5px">' + esc(p.authorName || '') + '</div></div>' +
        '<span class="muted" style="font-size:12.5px">' + ar(p.score) + ' تفاعل</span></div>';
    }).join('') : '<div class="empty">لسه مفيش مشاركات. كن أول واحد.</div>';
    b.innerHTML = h;
    $('p7-join').onclick = function () {
      o.style.display = 'none';
      go('publish');
      state.pubTag = c.topic;
      if (typeof p2MarkChips === 'function') p2MarkChips('pub-tags', c.topic);
      toast('الوسم اتحدد: ' + c.topic);
    };
  }).catch(function () { b.innerHTML = '<div class="empty">تعذّر التحميل.</div>'; });
}

/* ---------------- الأوسمة والإحصائيات ---------------- */
function p7Badges(st, uid) {
  var out = [];
  if (st.posts >= 1) out.push('أول أثر');
  if (st.posts >= 5) out.push('قلم نشط');
  if (st.posts >= 20) out.push('غزير الإنتاج');
  if (st.reacts >= 50) out.push('ملهِم');
  if (st.reacts >= 200) out.push('نجم التفاعل');
  if (st.views >= 500) out.push('مقروء');
  if (st.followers >= 25) out.push('محبوب');
  if (P7.week && P7.week.writerUid === uid) out.push('كاتب الأسبوع');
  return out;
}

function p7Profile(uid, kind) {
  if (!uid) return;
  var anchor = kind === 'my' ? $('my-posts-list') : $('u-posts-list');
  if (!anchor) return;
  var id = 'p7-card-' + kind;
  var card = $(id);
  if (!card) {
    card = document.createElement('div');
    card.id = id;
    card.className = 'card';
    card.style.marginBottom = '14px';
    card.style.display = 'none';
    var chips = anchor.previousElementSibling;
    var target = kind === 'my' && chips ? chips : anchor;
    target.parentNode.insertBefore(card, target);
  }
  Promise.all([
    db.collection('posts').where('uid', '==', uid).limit(100).get(),
    db.collection('follows').where('following', '==', uid).limit(500).get().catch(function () { return null; })
  ]).then(function (r) {
    var st = { posts: 0, reacts: 0, views: 0, comments: 0, followers: r[1] ? r[1].size : 0, top: null };
    r[0].forEach(function (d) {
      var p = d.data() || {};
      if (p.hidden) return;
      st.posts++;
      var sc = p7Sum(p.reactCounts) || p.likes || 0;
      st.reacts += sc;
      st.views += p.views || 0;
      st.comments += p.comments || 0;
      if (!st.top || sc > st.top.sc) st.top = { sc: sc, title: p.title || '' };
    });
    var bd = p7Badges(st, uid);
    var h = '<b style="font-family:Amiri,serif;color:var(--gold);font-size:17px">الأوسمة</b>' +
      '<div class="p7-badges">' + (bd.length ? bd.map(function (x) { return '<span class="p7-bd">' + esc(x) + '</span>'; }).join('')
        : '<span class="muted" style="font-size:13px">لسه مفيش أوسمة. أول منشور هيجيب أول وسام.</span>') + '</div>' +
      '<div class="p7-stats"><div><b>' + ar(st.posts) + '</b><span>أعمال</span></div>' +
      '<div><b>' + ar(st.reacts) + '</b><span>تفاعل</span></div>' +
      '<div><b>' + ar(st.views) + '</b><span>قراءة</span></div>' +
      '<div><b>' + ar(st.comments) + '</b><span>تعليق</span></div></div>' +
      (st.top && st.top.sc ? '<div class="muted" style="font-size:12.5px;margin-top:10px">أكتر عمل تفاعلًا: «' + esc(st.top.title) + '»</div>' : '');
    card.innerHTML = h;
    card.style.display = 'block';
  }).catch(function () {});
}

/* ---------------- لوحة المؤسس ---------------- */
function p7OpenPanel() {
  if (!isFounder()) return;
  var o = p7Box('p7-panel', 'لوحة النجوم');
  o.style.display = 'flex';
  var w = P7.week || {}, c = P7.contest || {};
  $('p7-panel-b').innerHTML =
    '<div class="divider">كاتب الأسبوع</div>' +
    '<input class="field" id="p7-wuser" dir="ltr" style="text-align:left" placeholder="اسم المستخدم (بدون @)" value="">' +
    '<input class="field" id="p7-wnote" maxlength="300" placeholder="سبب الاختيار (اختياري)" value="' + esc(w.note || '') + '">' +
    '<div class="muted small" style="margin-bottom:8px">الحالي: ' + esc(w.writerName || 'مفيش') + '</div>' +
    '<button class="btn btn-gold" id="p7-wsave">حفظ كاتب الأسبوع</button>' +
    '<div class="divider" style="margin-top:22px">مسابقة الأسبوع</div>' +
    '<input class="field" id="p7-ctopic" maxlength="24" placeholder="الموضوع / الوسم (مثلاً: غزة)" value="' + esc(c.topic || '') + '">' +
    '<textarea class="field" id="p7-cdesc" rows="2" maxlength="400" placeholder="وصف المسابقة">' + esc(c.desc || '') + '</textarea>' +
    '<input class="field" id="p7-cend" maxlength="20" placeholder="آخر ميعاد (مثلاً: ٥ ديسمبر)" value="' + esc(c.endsAt || '') + '">' +
    '<input class="field" id="p7-cwin" maxlength="60" placeholder="اسم الفائز (بعد ما تنتهي)" value="' + esc(c.winnerName || '') + '">' +
    '<button class="btn btn-gold" id="p7-csave">حفظ المسابقة</button>' +
    '<button class="btn btn-ghost" id="p7-cclear" style="margin-top:10px">إنهاء المسابقة وإخفاؤها</button>';
  $('p7-wsave').onclick = function () {
    var un = ($('p7-wuser').value || '').trim().toLowerCase().replace(/^@/, '');
    if (!un) { toast('اكتب اسم المستخدم'); return; }
    db.collection('users').where('usernameLower', '==', un).limit(1).get().then(function (s) {
      var u = null;
      s.forEach(function (d) { u = d.data() || {}; u.uid = d.id; });
      if (!u) { toast('مفيش مستخدم بالاسم ده'); return; }
      return db.collection('stars').doc('week').set({
        writerUid: u.uid, writerName: u.name || '', note: ($('p7-wnote').value || '').trim().slice(0, 300), updatedAt: FS.serverTimestamp()
      }).then(function () { P7.at = 0; toast('اتحفظ ✓'); addActivity(u.uid, 'mod', { text: 'مبروك! اتختارت كاتب الأسبوع في أثر' }); });
    }).catch(function (e) { toast(authErrText(e)); });
  };
  $('p7-csave').onclick = function () {
    var topic = ($('p7-ctopic').value || '').trim();
    if (!topic) { toast('اكتب الموضوع'); return; }
    var doc = { topic: topic, desc: ($('p7-cdesc').value || '').trim().slice(0, 400), endsAt: ($('p7-cend').value || '').trim(), updatedAt: FS.serverTimestamp() };
    var win = ($('p7-cwin').value || '').trim();
    if (win) doc.winnerName = win;
    db.collection('stars').doc('contest').set(doc).then(function () { P7.at = 0; toast('اتحفظت ✓'); }).catch(function (e) { toast(authErrText(e)); });
  };
  $('p7-cclear').onclick = function () {
    db.collection('stars').doc('contest').delete().then(function () { P7.at = 0; toast('اتشالت'); }).catch(function (e) { toast(authErrText(e)); });
  };
}

/* ---------------- ربط ---------------- */
function p7Wire() {
  var box = document.querySelector('#menu-sheet .sheetbox');
  if (box && !$('menu-stars')) {
    var m = document.createElement('button');
    m.id = 'menu-stars';
    m.textContent = 'لوحة النجوم (المؤسس)';
    m.style.display = 'none';
    var close = $('menu-close');
    if (close) box.insertBefore(m, close); else box.appendChild(m);
  }
  document.addEventListener('click', function (e) {
    var t = e.target;
    if (!t.closest) return;
    if (t.closest('#menu-stars')) { e.preventDefault(); e.stopPropagation(); $('menu-sheet').classList.remove('show'); p7OpenPanel(); return; }
    if (t.closest('#p7-contest-open')) { e.preventDefault(); e.stopPropagation(); p7OpenContest(); return; }
    var pp = t.closest('[data-p7post]');
    if (pp) { e.preventDefault(); e.stopPropagation(); $('p7-contest').style.display = 'none'; go('post', pp.getAttribute('data-p7post')); }
  }, true);

  if (typeof paintMe === 'function') {
    var opm = paintMe;
    paintMe = function () {
      opm();
      var ms = $('menu-stars'); if (ms) ms.style.display = isFounder() ? '' : 'none';
      p7LoadStars(function () { p7Profile(state.uid, 'my'); });
      p7LoadStars(p7PaintHome);
    };
  }
  if (typeof openUser === 'function') {
    var ou = openUser;
    openUser = function (uid) {
      ou(uid);
      p7LoadStars(function () { p7Profile(uid, 'u'); });
    };
  }
  if (typeof go === 'function') {
    var og = go;
    go = function (n, a) {
      og(n, a);
      if (n === 'home') p7LoadStars(p7PaintHome);
    };
  }
  var tries = 0;
  (function first() {
    if (state.uid) { p7LoadStars(p7PaintHome); return; }
    if (++tries < 20) setTimeout(first, 500);
  })();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', function () { setTimeout(p7Wire, 0); });
} else {
  setTimeout(p7Wire, 0);
}
