/* ============================================================
   أثر | ATHAR — منطق التطبيق — جزء 6 من 6
   التوثيق المدفوع: طلب المستخدم + طابور المؤسس + الشارة
   ============================================================ */

(function injectVBadgeCSS() {
  var st = document.createElement('style');
  st.textContent = '.badge.fill.vfill{background:#1D9BF0;border-color:#1D9BF0;color:#fff}';
  document.head.appendChild(st);
})();

var VERIFY_PLANS = {
  month: { price: 100, days: 30, label: 'شهري' },
  year: { price: 500, days: 365, label: 'سنوي' }
};
var PAY_NUMBER = '01124573377';
var vState = { plan: 'month', file: null, latest: null };
var vMeUnsub = null;
var vMe = null;

function money(n) { return ar(n) + ' جنيه'; }

function fmtDate(ts) {
  if (!ts) return '';
  var d = ts.toDate ? ts.toDate() : new Date(ts.seconds ? ts.seconds * 1000 : Date.parse(ts));
  try {
    return d.toLocaleDateString('ar-EG', { year: 'numeric', month: 'long', day: 'numeric' });
  } catch (e) {
    return d.toISOString().slice(0, 10);
  }
}

function msOf(ts) {
  if (!ts) return 0;
  if (ts.toMillis) return ts.toMillis();
  if (ts.seconds) return ts.seconds * 1000;
  var p = Date.parse(ts);
  return isNaN(p) ? 0 : p;
}

function verifiedNow(u) {
  if (!u || !u.verified) return false;
  return msOf(u.verifiedUntil) > Date.now();
}

function paintVerifiedBadges() {
  var me = vMe || state.me;
  var el = $('my-verified');
  if (el) {
    var want = verifiedNow(me) ? '<span class="badge fill vfill">✓ موثَّق</span>' : '';
    if (el.innerHTML !== want) el.innerHTML = want;
  }
  var uEl = $('u-verified');
  if (uEl) {
    var want2 = verifiedNow(state.openUserData) ? '<span class="badge fill vfill">✓ موثَّق</span>' : '';
    if (uEl.innerHTML !== want2) uEl.innerHTML = want2;
  }
}

function refreshVerifyMenu() {
  var q = $('menu-verifyq');
  if (q) q.style.display = isFounder() ? 'block' : 'none';
}

/* ---------- شاشة المستخدم ---------- */
function openVerify() {
  showScreen('verify');
  loadMyVerification();
}

function loadMyVerification() {
  if (!state.uid) return;
  var box = $('verify-status');
  if (box) box.innerHTML = '<div class="spinner"></div>';
  db.collection('verification_requests').where('uid', '==', state.uid).limit(5).get().then(function (snap) {
    var arr = [];
    snap.forEach(function (d) { var o = d.data(); o.id = d.id; arr.push(o); });
    arr.sort(function (a, b) {
      return ((b.createdAt && b.createdAt.seconds) || 0) - ((a.createdAt && a.createdAt.seconds) || 0);
    });
    vState.latest = arr[0] || null;
    renderVerifyStatus();
  }).catch(function (e) {
    if (box) box.innerHTML = '<div class="empty">' + esc(authErrText(e)) + '</div>';
  });
}

function renderVerifyStatus() {
  var box = $('verify-status');
  var form = $('verify-form');
  if (!box || !form) return;
  var r = vState.latest;
  var me = state.me || {};
  var html = '';
  var showForm = true;

  if (verifiedNow(me)) {
    html = '<div class="card bordered center"><b class="gold">✓ حسابك موثَّق</b>' +
      '<div class="muted small" style="margin-top:6px">ساري حتى ' + esc(fmtDate(me.verifiedUntil)) + '</div></div>';
    showForm = false;
  } else if (r && r.status === 'pending') {
    html = '<div class="card"><b>طلبك تحت المراجعة</b>' +
      '<div class="muted small" style="margin-top:6px">خطة ' + esc((VERIFY_PLANS[r.plan] || {}).label || '') +
      ' · ' + money(r.price) + ' · ' + timeAgo(r.createdAt) + '</div>' +
      '<div class="muted" style="font-size:11.5px;margin-top:6px">هيوصلك إشعار أول ما يتراجع.</div></div>';
    showForm = false;
  } else if (r && r.status === 'rejected') {
    html = '<div class="card"><b>الطلب اترفض</b>' +
      '<div class="muted small" style="margin-top:6px">' + esc(r.note || 'من غير سبب مكتوب') + '</div>' +
      '<div class="muted" style="font-size:11.5px;margin-top:6px">تقدر تبعت طلب جديد بصورة أوضح.</div></div>';
  }
  box.innerHTML = html;
  form.style.display = showForm ? 'block' : 'none';
}

function submitVerification() {
  if (!state.uid) return;
  if (!vState.file) { toast('ارفع صورة إثبات التحويل الأول'); return; }
  var plan = vState.plan;
  var p = VERIFY_PLANS[plan];
  var btn = $('verify-send');
  btn.disabled = true;
  btn.textContent = 'بجهّز الصورة…';

  makeImage(vState.file, 800, 120000).then(function (dataUrl) {
    btn.textContent = '…';
    var me = state.me || {};
    return db.collection('verification_requests').add({
      uid: state.uid,
      name: me.name || '',
      username: me.username || '',
      plan: plan,
      price: p.price,
      days: p.days,
      payTo: PAY_NUMBER,
      proof: dataUrl,
      status: 'pending',
      note: '',
      createdAt: FS.serverTimestamp()
    });
  }).then(function () {
    vState.file = null;
    $('verify-preview').style.display = 'none';
    $('verify-preview').removeAttribute('src');
    toast('وصل طلبك ✓');
    loadMyVerification();
  }).catch(function (e) {
    toast(authErrText(e));
  }).then(function () {
    btn.disabled = false;
    btn.textContent = 'إرسال الطلب';
  });
}

/* ---------- طابور المؤسس ---------- */
function openVerifyQueue() {
  if (!isFounder()) { toast('الصفحة دي للمؤسس بس'); go('profile'); return; }
  showScreen('verifyq');
  loadVerifyQueue();
}

function loadVerifyQueue() {
  var box = $('vq-list');
  if (!box) return;
  box.innerHTML = '<div class="spinner"></div>';
  db.collection('verification_requests').where('status', '==', 'pending').limit(20).get().then(function (snap) {
    var arr = [];
    snap.forEach(function (d) { var o = d.data(); o.id = d.id; arr.push(o); });
    arr.sort(function (a, b) {
      return ((b.createdAt && b.createdAt.seconds) || 0) - ((a.createdAt && a.createdAt.seconds) || 0);
    });
    if (!arr.length) { box.innerHTML = '<div class="empty">مفيش طلبات جديدة.</div>'; return; }
    box.innerHTML = arr.map(function (r) {
      var pl = VERIFY_PLANS[r.plan] || VERIFY_PLANS.month;
      return '<div class="card">' +
        '<div class="row spread"><b>' + esc(r.name || 'مستخدم') + '</b>' +
        '<span class="muted small" dir="ltr">@' + esc(r.username || '') + '</span></div>' +
        '<div class="muted small" style="margin-top:4px">خطة ' + esc(pl.label) + ' · ' + money(r.price) +
        ' · ' + timeAgo(r.createdAt) + '</div>' +
        (r.proof ? '<img class="postimg" src="' + esc(r.proof) + '" alt="" style="max-height:300px">' : '') +
        '<div class="modrow">' +
        '<button class="btn btn-ok btn-sm vq-ok" data-id="' + esc(r.id) + '" data-uid="' + esc(r.uid) + '" data-plan="' + esc(r.plan) + '">موافقة ✓</button>' +
        '<button class="btn btn-danger btn-sm vq-no" data-id="' + esc(r.id) + '">رفض</button>' +
        '</div></div>';
    }).join('');
  }).catch(function (e) {
    box.innerHTML = '<div class="empty">' + esc(authErrText(e)) + '</div>';
  });
}

function approveVerification(reqId, uid, plan) {
  var p = VERIFY_PLANS[plan] || VERIFY_PLANS.month;
  var until = firebase.firestore.Timestamp.fromMillis(Date.now() + p.days * 86400000);
  db.collection('users').doc(uid).update({
    verified: true,
    verifiedPlan: plan,
    verifiedUntil: until,
    verifiedAt: FS.serverTimestamp()
  }).then(function () {
    return db.collection('verification_requests').doc(reqId).update({
      status: 'approved',
      decidedBy: state.uid,
      decidedAt: FS.serverTimestamp(),
      note: '',
      proof: FS.delete(),
      proofDeleted: true
    });
  }).then(function () {
    toast('اتفعّل التوثيق ✓');
    loadVerifyQueue();
  }).catch(function (e) { toast(authErrText(e)); });
}

function rejectVerification(reqId) {
  var reason = prompt('سبب الرفض (يظهر للمستخدم):', 'الصورة مش واضحة');
  if (reason === null) return;
  db.collection('verification_requests').doc(reqId).update({
    status: 'rejected',
    decidedBy: state.uid,
    decidedAt: FS.serverTimestamp(),
    note: reason,
    proof: FS.delete(),
    proofDeleted: true
  }).then(function () {
    toast('اترفض الطلب');
    loadVerifyQueue();
  }).catch(function (e) { toast(authErrText(e)); });
}

/* ---------- ربط ---------- */
(function wireVerify() {
  var mv = $('menu-verify');
  if (mv) mv.onclick = function () {
    $('menu-sheet').classList.remove('show');
    openVerify();
  };
  var mq = $('menu-verifyq');
  if (mq) mq.onclick = function () {
    $('menu-sheet').classList.remove('show');
    openVerifyQueue();
  };
  var pm = $('profile-menu');
  if (pm) pm.addEventListener('click', refreshVerifyMenu);

  var back = $('verify-back');
  if (back) back.onclick = function () { go('profile'); };
  var qback = $('vq-back');
  if (qback) qback.onclick = function () { go('profile'); };

  var copy = $('verify-copy');
  if (copy) copy.onclick = function () {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(PAY_NUMBER).then(function () { toast('اتنسخ الرقم'); });
    } else {
      window.prompt('انسخ الرقم:', PAY_NUMBER);
    }
  };

  var plans = $('verify-plans');
  // أسعار الخطط بتتكتب من VERIFY_PLANS نفسه، عشان مايحصلش تعارض بين الصفحة والكود
  if (plans) {
    var pchips = plans.querySelectorAll('.chip[data-plan]');
    for (var pi = 0; pi < pchips.length; pi++) {
      var pl = VERIFY_PLANS[pchips[pi].getAttribute('data-plan')];
      if (!pl) continue;
      pchips[pi].innerHTML = esc(pl.label) + '<br><span style="font-size:11px;opacity:.85">' + money(pl.price) + '</span>';
    }
  }
  if (plans) plans.addEventListener('click', function (e) {
    var c = e.target.closest('.chip');
    if (!c) return;
    var chips = plans.querySelectorAll('.chip');
    for (var i = 0; i < chips.length; i++) chips[i].classList.remove('on');
    c.classList.add('on');
    vState.plan = c.getAttribute('data-plan') || 'month';
  });

  var ib = $('verify-imgbtn');
  if (ib) ib.onclick = function () { $('verify-img').click(); };
  var fi = $('verify-img');
  if (fi) fi.addEventListener('change', function (e) {
    var f = e.target.files && e.target.files[0];
    if (!f) return;
    vState.file = f;
    var pv = $('verify-preview');
    pv.src = URL.createObjectURL(f);
    pv.style.display = 'block';
  });

  var send = $('verify-send');
  if (send) send.onclick = submitVerification;

  document.addEventListener('click', function (e) {
    var t = e.target;
    if (!t || !t.closest) return;
    var ok = t.closest('.vq-ok');
    if (ok) {
      approveVerification(ok.getAttribute('data-id'), ok.getAttribute('data-uid'), ok.getAttribute('data-plan'));
      return;
    }
    var no = t.closest('.vq-no');
    if (no) { rejectVerification(no.getAttribute('data-id')); return; }
  });

  if (typeof openUser === 'function') {
    var _openUser = openUser;
    openUser = function (uid) {
      _openUser(uid);
      setTimeout(paintVerifiedBadges, 600);
    };
  }

  if (typeof auth !== 'undefined' && auth) {
    auth.onAuthStateChanged(function (user) {
      if (vMeUnsub) { vMeUnsub(); vMeUnsub = null; }
      vMe = null;
      if (!user) return;
      vMeUnsub = db.collection('users').doc(user.uid).onSnapshot(function (snap) {
        if (!snap.exists) return;
        vMe = snap.data();
        paintVerifiedBadges();
        refreshVerifyMenu();
      }, function () {});
    });
  }
})();
