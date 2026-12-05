/* ============================================================
   أثر · المؤسسين — إضافة مؤسس مشارك بكل الصلاحيات
   + متابعة كل المؤسسين تلقائيًا لأي حساب
   ============================================================ */
var P24 = { list: [], orig: '', fset: {}, found: null, busy: false };

(function p24CSS() {
  if ($('p24-style')) return;
  var st = document.createElement('style');
  st.id = 'p24-style';
  st.textContent =
    '.p24-ov{position:fixed;inset:0;background:var(--bg);z-index:390;display:none;flex-direction:column}' +
    '.p24-top{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:14px 16px;border-bottom:1px solid var(--line)}' +
    '.p24-top b{font-family:Amiri,serif;font-size:20px;color:var(--gold)}' +
    '.p24-body{flex:1;overflow-y:auto;padding:14px 16px 40px;-webkit-overflow-scrolling:touch}' +
    '.p24-note{font-size:12.5px;line-height:1.9;color:var(--muted);background:var(--card);border:1px solid var(--line);' +
    'border-radius:14px;padding:12px 14px;margin-bottom:16px}' +
    '.p24-sec{font-family:Amiri,serif;font-size:16px;color:var(--gold);margin:18px 0 10px}' +
    '.p24-card .p24-act{margin-top:10px}' +
    '.p24-find{display:flex;gap:8px;align-items:center}' +
    '.p24-find .field{margin:0}' +
    '.p24-ok{font-size:12px;color:#7bd88f;margin-top:8px}';
  document.head.appendChild(st);
})();

/* ---------------- شاشة المؤسسين ---------------- */
function p24Open() {
  if (!isFounder()) { toast('الشاشة دي للمؤسس بس'); return; }
  var o = $('p24-sheet');
  if (!o) {
    o = document.createElement('div');
    o.id = 'p24-sheet';
    o.className = 'p24-ov';
    o.innerHTML =
      '<div class="p24-top"><b>المؤسسين</b><button class="btn btn-ghost btn-sm" id="p24-x">رجوع</button></div>' +
      '<div class="p24-body">' +
        '<div class="p24-note">اللي تضيفه هنا بياخد كل صلاحياتك: لوحة الإدارة، الحظر، التوثيق، والكتب المدفوعة.' +
        '<br>وأي حساب جديد بيعمله حد في أثر بيتابع المؤسسين كلهم تلقائي.</div>' +
        '<div class="p24-sec">المؤسسين الحاليين</div>' +
        '<div id="p24-list"><div class="spinner"></div></div>' +
        '<div class="p24-sec">ضيف مؤسس جديد</div>' +
        '<div class="p24-find">' +
          '<input class="field" id="p24-q" placeholder="اليوزر نيم بتاعه" autocapitalize="off" autocorrect="off">' +
          '<button class="btn btn-gold btn-sm" id="p24-go">دور</button>' +
        '</div>' +
        '<div id="p24-res" style="margin-top:12px"></div>' +
      '</div>';
    document.body.appendChild(o);
    $('p24-x').onclick = function () { o.style.display = 'none'; };
    $('p24-go').onclick = p24Find;
    $('p24-q').addEventListener('keydown', function (e) { if (e.key === 'Enter') p24Find(); });
    $('p24-list').addEventListener('click', function (e) {
      var b = e.target.closest('[data-p24demote]');
      if (b) { e.preventDefault(); p24Demote(b.getAttribute('data-p24demote')); }
    });
    $('p24-res').addEventListener('click', function (e) {
      var b = e.target.closest('[data-p24promote]');
      if (b) { e.preventDefault(); p24Promote(b.getAttribute('data-p24promote')); }
    });
  }
  o.style.display = 'flex';
  p24Load();
}

function p24Load() {
  var lst = $('p24-list');
  if (lst) lst.innerHTML = '<div class="spinner"></div>';
  return Promise.all([
    db.collection('users').where('role', '==', 'founder').limit(30).get(),
    db.collection('meta').doc('founder').get().catch(function () { return null; })
  ]).then(function (r) {
    var arr = [];
    r[0].forEach(function (d) { var o = d.data() || {}; o.uid = d.id; arr.push(o); });
    P24.orig = (r[1] && r[1].exists) ? ((r[1].data() || {}).uid || '') : '';
    arr.sort(function (a, b) {
      if (a.uid === P24.orig) return -1;
      if (b.uid === P24.orig) return 1;
      return 0;
    });
    P24.list = arr;
    P24.fset = {};
    arr.forEach(function (u) { P24.fset[u.uid] = 1; });
    p24Paint();
  }).catch(function (e) {
    if (lst) lst.innerHTML = '<div class="empty">' + esc(authErrText(e)) + '</div>';
  });
}

function p24Paint() {
  var lst = $('p24-list');
  if (!lst) return;
  if (!P24.list.length) {
    lst.innerHTML = '<div class="empty">مفيش مؤسسين لسه.</div>';
    return;
  }
  lst.innerHTML = P24.list.map(p24Row).join('');
}

function p24Row(u) {
  var isOrig = u.uid === P24.orig;
  var badge = isOrig
    ? '<span class="badge fill">المؤسس الأساسي</span>'
    : '<span class="badge fill">مؤسس مشارك</span>';
  var act = '';
  if (!isOrig) {
    act = (u.uid === state.uid)
      ? '<div class="muted" style="font-size:12px">ده حسابك انت</div>'
      : '<button class="btn btn-ghost btn-sm" data-p24demote="' + esc(u.uid) + '">شيله من المؤسسين</button>';
  }
  return '<div class="card p24-card">' +
    '<div class="row">' + avatarHTML(u) +
    '<div class="grow"><b>' + esc(u.name || 'كاتب') + '</b>' +
    '<div class="muted" style="font-size:12px;text-align:right" dir="ltr">@' + esc(u.username || '') + '</div></div>' +
    badge + '</div>' +
    (act ? '<div class="p24-act">' + act + '</div>' : '') +
    '</div>';
}

function p24ResultCard(d) {
  var r = d.role || 'user';
  var badge = r === 'founder'
    ? '<span class="badge fill">مؤسس بالفعل</span>'
    : (r === 'moderator' ? '<span class="badge">مشرف</span>' : '');
  return '<div class="card p24-card">' +
    '<div class="row">' + avatarHTML(d) +
    '<div class="grow"><b>' + esc(d.name || 'كاتب') + '</b>' +
    '<div class="muted" style="font-size:12px;text-align:right" dir="ltr">@' + esc(d.username || '') + '</div></div>' +
    badge + '</div>' +
    (r === 'founder' ? '' :
      '<div class="p24-act"><button class="btn btn-gold btn-sm" data-p24promote="' + esc(d.uid) + '">خليه مؤسس</button></div>') +
    '</div>';
}

function p24Find() {
  var q = cleanUsername($('p24-q').value);
  var res = $('p24-res');
  if (!res) return;
  if (!q) return;
  res.innerHTML = '<div class="spinner"></div>';
  P24.found = null;
  db.collection('usernames').doc(q).get().then(function (s) {
    if (s.exists) return db.collection('users').doc(s.data().uid).get();
    return db.collection('users').where('usernameLower', '==', q).limit(1).get().then(function (sn) {
      var first = null;
      sn.forEach(function (d) { if (!first) first = d; });
      return first ? db.collection('users').doc(first.id).get() : null;
    });
  }).then(function (u) {
    if (!u || !u.exists) {
      res.innerHTML = '<div class="empty">مفيش حد باليوزر نيم «' + esc(q) + '».</div>';
      return;
    }
    var d = u.data() || {};
    d.uid = u.id;
    P24.found = d;
    res.innerHTML = p24ResultCard(d);
  }).catch(function (e) {
    res.innerHTML = '<div class="empty">' + esc(authErrText(e)) + '</div>';
  });
}

function p24Promote(uid) {
  if (!uid || P24.busy || uid === state.uid) return;
  var nm = (P24.found && P24.found.uid === uid) ? (P24.found.name || '') : '';
  if (!confirm('هتدّي ' + (nm || 'الحساب ده') + ' كل صلاحياتك: لوحة الإدارة، الحظر، التوثيق، والكتب المدفوعة. متأكد؟')) return;
  P24.busy = true;
  db.collection('users').doc(uid).update({ role: 'founder' }).then(function () {
    P24.busy = false;
    toast('بقى مؤسس ✓');
    if ($('p24-q')) $('p24-q').value = '';
    if ($('p24-res')) $('p24-res').innerHTML = '';
    p24Load();
  }).catch(function (e) { P24.busy = false; toast(authErrText(e)); });
}

function p24Demote(uid) {
  if (!uid || P24.busy) return;
  if (uid === state.uid) { toast('مش ممكن تشيل نفسك'); return; }
  if (uid === P24.orig) { toast('المؤسس الأساسي مش بيتشال'); return; }
  if (!confirm('هترجّعه مستخدم عادي وتشيل منه صلاحيات المؤسس؟')) return;
  P24.busy = true;
  db.collection('users').doc(uid).update({ role: 'user' }).then(function () {
    P24.busy = false;
    toast('اتشال من المؤسسين');
    p24Load();
  }).catch(function (e) { P24.busy = false; toast(authErrText(e)); });
}

/* ---------------- متابعة كل المؤسسين تلقائيًا ---------------- */
function p24FollowOne(fu) {
  var key = 'athar_af3_' + state.uid + '_' + fu;
  try { if (localStorage.getItem(key) === '1') return Promise.resolve(true); } catch (e) {}
  var ref = db.collection('follows').doc(state.uid + '_' + fu);
  return ref.get().then(function (s) {
    if (s.exists) {
      try { localStorage.setItem(key, '1'); } catch (e) {}
      return true;
    }
    return ref.set({
      follower: state.uid,
      following: fu,
      createdAt: FS.serverTimestamp()
    }).then(function () {
      try { localStorage.setItem(key, '1'); } catch (e) {}
      return true;
    });
  }).catch(function (e) {
    // لو الرفض من الصلاحيات (حساب محظور مثلًا) مش هنعيد المحاولة
    return !!(e && (e.code === 'permission-denied' || e.code === 'failed-precondition'));
  });
}

function p24FollowAll(done) {
  if (!state.uid || !db) { if (done) done(false); return; }
  db.collection('users').where('role', '==', 'founder').limit(30).get().then(function (snap) {
    var jobs = [];
    snap.forEach(function (d) {
      var fu = d.id;
      if (!fu || fu === state.uid) return;
      P24.fset[fu] = 1;
      jobs.push(p24FollowOne(fu));
    });
    return Promise.all(jobs);
  }).then(function () { if (done) done(true); }).catch(function () { if (done) done(false); });
}

(function p24Boot() {
  var n = 0;
  (function tick() {
    if (state.uid) {
      p24FollowAll(function (ok) { if (!ok && ++n < 12) setTimeout(tick, 4000); });
    } else if (++n < 40) {
      setTimeout(tick, 1500);
    }
  })();
})();

/* منع إلغاء متابعة أي مؤسس من الواجهة */
document.addEventListener('click', function (e) {
  var t = e.target;
  if (!t || !t.closest) return;
  var f = t.closest('#btn-follow');
  var p = t.closest('.p4-follow');
  var uid = f ? state.openUser : (p ? p.getAttribute('data-follow') : '');
  if (!uid || !P24.fset[uid]) return;
  if (isFounder()) return;
  e.preventDefault();
  e.stopPropagation();
  toast('متابعة المؤسس ثابتة ✓');
}, true);

/* ---------------- زرار «المؤسسين» في قائمة الملف ---------------- */
function p24MenuRefresh() {
  var b = $('menu-founders');
  if (b) b.style.display = isFounder() ? 'block' : 'none';
}

(function p24Menu() {
  var n = 0;
  (function tick() {
    var box = document.querySelector('#menu-sheet .sheetbox');
    if (box && !$('menu-founders')) {
      var b = document.createElement('button');
      b.id = 'menu-founders';
      b.textContent = 'المؤسسين';
      b.style.display = 'none';
      b.onclick = function () {
        $('menu-sheet').classList.remove('show');
        p24Open();
      };
      var mod = $('menu-mod');
      var close = $('menu-close');
      if (mod && mod.parentNode === box) box.insertBefore(b, mod.nextSibling);
      else if (close && close.parentNode === box) box.insertBefore(b, close);
      else box.appendChild(b);
      p24MenuRefresh();
      return;
    }
    if (++n < 40) setTimeout(tick, 400);
  })();
})();

document.addEventListener('click', function (e) {
  var t = e.target;
  if (t && t.closest && t.closest('#profile-menu')) setTimeout(p24MenuRefresh, 0);
}, true);
