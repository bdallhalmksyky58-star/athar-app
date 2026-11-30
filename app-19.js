/* ============================================================
   أثر · متابعة المؤسس التلقائية، تفاعلات جديدة، دعوة الأصدقاء،
   سبب إبلاغ «منقول»، أوسمة أدبية
   ============================================================ */
var P19_FU = '';
var P19_DAYS = {};

/* ---------------- تفاعلات جديدة ---------------- */
(function p19React() {
  if (typeof REACTS === 'undefined') return;
  var have = {};
  REACTS.forEach(function (r) { have[r.k] = 1; });
  if (!have.bakaa) REACTS.push({ k: 'bakaa', label: 'أبكاني', icon: '😢' });
  if (!have.dahsha) REACTS.push({ k: 'dahsha', label: 'أدهشني', icon: '😮' });
  var st = document.createElement('style');
  st.textContent = '.reactrow{flex-wrap:wrap}';
  document.head.appendChild(st);
  setTimeout(function () { try { if (typeof refreshPostCards === 'function') refreshPostCards(); } catch (e) {} }, 300);
})();

/* ---------------- متابعة المؤسس تلقائيًا ---------------- */
function p19Follow(done) {
  if (!state.uid || !db) return;
  var key = 'athar_af_' + state.uid;
  try { if (localStorage.getItem(key) === '1') { if (done) done(true); return; } } catch (e) {}
  db.collection('meta').doc('founder').get().then(function (d) {
    var fu = d.exists ? (d.data() || {}).uid : '';
    if (!fu) return;
    P19_FU = fu;
    if (fu === state.uid) { try { localStorage.setItem(key, '1'); } catch (e) {} if (done) done(true); return; }
    var ref = db.collection('follows').doc(state.uid + '_' + fu);
    return ref.get().then(function (s) {
      if (s.exists) return true;
      return ref.set({ follower: state.uid, following: fu, createdAt: FS.serverTimestamp() }).then(function () { return true; });
    }).then(function () {
      try { localStorage.setItem(key, '1'); } catch (e) {}
      if (done) done(true);
    });
  }).catch(function () { if (done) done(false); });
}

(function p19FollowBoot() {
  var n = 0;
  (function tick() {
    if (state.uid) {
      p19Follow(function (ok) { if (!ok && ++n < 12) setTimeout(tick, 4000); });
    } else if (++n < 40) setTimeout(tick, 1500);
  })();
})();

/* منع إلغاء متابعة المؤسس من الواجهة (القواعد بتمنعه برضه) */
document.addEventListener('click', function (e) {
  var t = e.target;
  if (!t.closest || !P19_FU) return;
  var f = t.closest('#btn-follow');
  var p = t.closest('.p4-follow');
  var hit = (f && state.openUser === P19_FU) || (p && p.getAttribute('data-follow') === P19_FU);
  if (hit) {
    e.preventDefault(); e.stopPropagation();
    toast('متابعة المؤسس ثابتة ✓');
  }
}, true);

/* ---------------- دعوة الأصدقاء ---------------- */
function p19Invite() {
  var url = location.origin + location.pathname;
  var text = 'تعالى على «أثر»، مكان للكتّاب والقصائد والخواطر. اترك أثرك معانا:';
  if (navigator.share) {
    navigator.share({ title: 'أثر', text: text, url: url }).catch(function () {});
    return;
  }
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text + ' ' + url).then(function () { toast('اتنسخت الدعوة، ابعتها لأصحابك'); });
  } else {
    window.prompt('انسخ الدعوة:', text + ' ' + url);
  }
}

/* ---------------- ربط الأزرار ---------------- */
function p19Wire() {
  var box = document.querySelector('#menu-sheet .sheetbox');
  if (box && !$('menu-invite')) {
    var m = document.createElement('button');
    m.id = 'menu-invite';
    m.textContent = 'ادعُ أصحابك لأثر';
    var ed = $('menu-edit');
    if (ed && ed.nextSibling) box.insertBefore(m, ed.nextSibling); else box.appendChild(m);
  }
  var rs = $('report-sheet');
  if (rs && !$('report-copied')) {
    var b = document.createElement('button');
    b.id = 'report-copied';
    b.className = 'report-reason';
    b.setAttribute('data-reason', 'منقول أو مسروق من كاتب تاني');
    b.textContent = 'منقول أو مسروق من كاتب تاني';
    b.onclick = function () { submitReport('منقول أو مسروق من كاتب تاني'); };
    var other = null, all = rs.querySelectorAll('.report-reason');
    for (var i = 0; i < all.length; i++) if (all[i].getAttribute('data-reason') === 'سبب آخر') other = all[i];
    if (other) other.parentNode.insertBefore(b, other); else $('report-cancel').parentNode.insertBefore(b, $('report-cancel'));
  }
  /* زر القلم الذهبي للمؤسس على بروفايل أي كاتب */
  var fb = $('btn-follow');
  if (fb && typeof isFounder === 'function' && isFounder() && !$('p19-gp') && state.openUser && state.openUser !== state.uid) {
    var g = document.createElement('button');
    g.id = 'p19-gp';
    g.className = 'btn btn-ghost btn-pill';
    fb.parentNode.insertBefore(g, fb.nextSibling);
  }
  var gp = $('p19-gp');
  if (gp) {
    var d = state.openUserData || {};
    gp.style.display = (state.openUser && state.openUser !== state.uid) ? '' : 'none';
    gp.textContent = d.goldenPen ? 'سحب الذهبي' : '🖋 ذهبي';
  }
}
setInterval(p19Wire, 1000);

document.addEventListener('click', function (e) {
  var t = e.target;
  if (!t.closest) return;
  if (t.closest('#menu-invite')) {
    e.preventDefault(); e.stopPropagation();
    $('menu-sheet').classList.remove('show');
    p19Invite();
    return;
  }
  if (t.closest('#p19-gp')) {
    e.preventDefault(); e.stopPropagation();
    var d = state.openUserData || {}, uid = state.openUser, nv = !d.goldenPen;
    if (!uid) return;
    db.collection('users').doc(uid).update({ goldenPen: nv }).then(function () {
      d.goldenPen = nv;
      toast(nv ? 'اتمنح القلم الذهبي ✓' : 'اتسحب القلم الذهبي');
      p19Wire();
    }).catch(function (x) { toast(authErrText(x)); });
  }
}, true);

/* ---------------- أوسمة أدبية ---------------- */
function p19Streak(posts) {
  var seen = {};
  posts.forEach(function (p) {
    var c = p.createdAt && (p.createdAt.seconds ? p.createdAt.seconds * 1000 : 0);
    if (!c || p.hidden) return;
    seen[Math.floor((c - new Date(c).getTimezoneOffset() * 60000) / 86400000)] = 1;
  });
  var days = Object.keys(seen).map(Number).sort(function (a, b) { return a - b; });
  var best = 0, run = 0, prev = null;
  days.forEach(function (d) {
    run = (prev !== null && d === prev + 1) ? run + 1 : 1;
    if (run > best) best = run;
    prev = d;
  });
  return best;
}

if (typeof p7Badges === 'function') {
  var p19OrigBadges = p7Badges;
  p7Badges = function (st, uid) {
    var out = p19OrigBadges(st, uid);
    var x = P19_DAYS[uid] || {};
    if (x.streak >= 7) out.push('شاعر الفجر');
    if (st.reacts >= 100) out.push('صاحب أثر');
    if (x.gold) out.push('القلم الذهبي');
    return out;
  };
}

if (typeof p7Profile === 'function') {
  var p19OrigProfile = p7Profile;
  p7Profile = function (uid, kind) {
    var go2 = function () { p19OrigProfile(uid, kind); };
    if (!uid) return go2();
    var gold = (kind === 'my' ? (state.me || {}) : (state.openUser === uid ? (state.openUserData || {}) : {})).goldenPen === true;
    db.collection('posts').where('uid', '==', uid).limit(100).get().then(function (s) {
      var arr = [];
      s.forEach(function (d) { arr.push(d.data() || {}); });
      P19_DAYS[uid] = { streak: p19Streak(arr), gold: gold };
      go2();
    }).catch(function () { P19_DAYS[uid] = { streak: 0, gold: gold }; go2(); });
  };
}
