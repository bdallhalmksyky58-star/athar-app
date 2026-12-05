/* ============================================================
   أثر · الدعوات — لكل مستخدم لينك دعوة خاص بيه،
   وكل ١٠ حسابات تدخل من لينكه = توثيق مجاني ٣ أيام تلقائي
   ============================================================ */
var P26 = { count: 0, ready: false, busy: false };

(function p26CSS() {
  if ($('p26-style')) return;
  var st = document.createElement('style');
  st.id = 'p26-style';
  st.textContent =
    '.p26-ov{position:fixed;inset:0;background:var(--bg);z-index:395;display:none;flex-direction:column}' +
    '.p26-top{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:14px 16px;border-bottom:1px solid var(--line)}' +
    '.p26-top b{font-family:Amiri,serif;font-size:20px;color:var(--gold)}' +
    '.p26-body{flex:1;overflow-y:auto;padding:14px 16px 40px;-webkit-overflow-scrolling:touch}' +
    '.p26-note{font-size:12.5px;line-height:1.9;color:var(--muted);background:var(--card);border:1px solid var(--line);' +
    'border-radius:14px;padding:12px 14px;margin-bottom:14px}' +
    '.p26-card{background:var(--card);border-radius:16px;padding:14px;margin-bottom:14px}' +
    '.p26-lab{font-family:Amiri,serif;font-size:15px;color:var(--gold);margin-bottom:8px}' +
    '.p26-link{font-size:12px;direction:ltr;text-align:left}' +
    '.p26-row{display:flex;gap:8px;margin-top:10px;flex-wrap:wrap}' +
    '.p26-count{font-family:Amiri,serif;font-size:24px;color:var(--ivory);margin-bottom:8px}' +
    '.p26-count small{font-size:14px;color:var(--muted)}' +
    '.p26-bar{height:10px;border-radius:6px;background:var(--line);overflow:hidden}' +
    '.p26-bar i{display:block;height:100%;background:var(--gold);width:0;transition:width .3s}' +
    '.p26-sub{font-size:12.5px;line-height:1.9;color:var(--muted);margin-top:10px}' +
    '.p26-ok{color:#7bd88f;font-size:12.5px;margin-top:6px}';
  document.head.appendChild(st);
})();

/* اللينك اللي فيه ?ref= بيتسجّل أول ما الصفحة تفتح، قبل أي حاجة */
(function p26Capture() {
  try {
    var q = String(location.search || '').replace(/^\?/, '');
    if (!q) return;
    var parts = q.split('&'), ref = '';
    for (var i = 0; i < parts.length; i++) {
      var kv = parts[i].split('=');
      var k = decodeURIComponent(kv[0] || '');
      if (k === 'ref' || k === 'r') ref = decodeURIComponent(kv[1] || '');
    }
    ref = String(ref || '').trim().toLowerCase().replace(/^@+/, '').replace(/[^a-z0-9_]/g, '');
    if (ref) localStorage.setItem('athar_ref', ref);
  } catch (e) {}
})();

function p26Ms(ts) {
  if (!ts) return 0;
  if (typeof ts.toMillis === 'function') return ts.toMillis();
  if (typeof ts.seconds === 'number') return ts.seconds * 1000;
  var n = Date.parse(ts);
  return isNaN(n) ? 0 : n;
}

/* ---------------- لينك الدعوة ---------------- */
function p26Link() {
  var me = state.me || {};
  var u = String(me.usernameLower || me.username || '').replace(/^@+/, '');
  var base = location.origin + location.pathname;
  return base + (base.indexOf('?') >= 0 ? '&' : '?') + 'ref=' + encodeURIComponent(u);
}

function p26CopyLink() {
  var url = p26Link();
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(url).then(function () { toast('اتنسخ لينكك ✓'); })
      .catch(function () { window.prompt('انسخ اللينك:', url); });
  } else {
    window.prompt('انسخ اللينك:', url);
  }
}

function p26Share() {
  var url = p26Link();
  var text = 'تعالى على «أثر»، مكان للكتّاب والقصائد والخواطر. اترك أثرك معانا:';
  if (navigator.share) {
    navigator.share({ title: 'أثر', text: text, url: url }).catch(function () {});
    return;
  }
  p26CopyLink();
}

/* ---------------- الشاشة ---------------- */
function p26Open() {
  var o = $('p26-sheet');
  if (!o) {
    o = document.createElement('div');
    o.id = 'p26-sheet';
    o.className = 'p26-ov';
    o.innerHTML =
      '<div class="p26-top"><b>دعوة الأصدقاء</b><button class="btn btn-ghost btn-sm" id="p26-x">رجوع</button></div>' +
      '<div class="p26-body">' +
        '<div class="p26-note">لينكك انت لوحدك. كل ١٠ حسابات تدخل أثر من لينكك = توثيق مجاني ٣ أيام، وبيتفعّل لوحده من غير أي خطوة منك.</div>' +
        '<div class="p26-card">' +
          '<div class="p26-lab">لينكك الخاص</div>' +
          '<input class="field p26-link" id="p26-link" readonly dir="ltr">' +
          '<div class="p26-row">' +
            '<button class="btn btn-gold btn-sm" id="p26-copy">انسخ اللينك</button>' +
            '<button class="btn btn-ghost btn-sm" id="p26-share">شارك</button>' +
          '</div>' +
        '</div>' +
        '<div class="p26-card">' +
          '<div class="p26-lab">دخلوا من لينكك</div>' +
          '<div class="p26-count"><b id="p26-n">٠</b> <small>/ ١٠</small></div>' +
          '<div class="p26-bar"><i id="p26-fill"></i></div>' +
          '<div class="p26-sub" id="p26-sub"></div>' +
          '<div id="p26-ok"></div>' +
        '</div>' +
      '</div>';
    document.body.appendChild(o);
    $('p26-x').onclick = function () { o.style.display = 'none'; };
    $('p26-copy').onclick = p26CopyLink;
    $('p26-share').onclick = p26Share;
  }
  o.style.display = 'flex';
  p26Paint();
  p26Refresh();
}

function p26Paint() {
  var me = state.me || {};
  var n = P26.count;
  var el = $('p26-link');
  if (el) el.value = p26Link();
  var num = $('p26-n');
  if (num) num.textContent = ar(n);
  var fill = $('p26-fill');
  if (fill) fill.style.width = Math.min(100, (n % 10) * 10) + '%';
  var sub = $('p26-sub');
  if (sub) {
    var rem = 10 - (n % 10);
    var head = (n > 0 && n % 10 === 0) ? 'وصلت ' + ar(n) + ' دعوة ✓ ' : '';
    sub.innerHTML = head + 'فاضل ' + ar(rem) + ' ' + (rem === 1 ? 'شخص' : 'أشخاص') + ' وتاخد توثيق مجاني ٣ أيام.';
  }
  var ok = $('p26-ok');
  if (ok) {
    var until = p26Ms(me.verifiedUntil);
    if (until > Date.now()) {
      ok.innerHTML = '<div class="p26-ok">✓ موثَّق لحد ' + esc(fmtDate(me.verifiedUntil)) + '</div>';
    } else {
      ok.innerHTML = '';
    }
  }
}

/* ---------------- تسجيل الدعوة (للحساب الجديد) ---------------- */
function p26Ref() { try { return localStorage.getItem('athar_ref') || ''; } catch (e) { return ''; } }
function p26ClearRef() { try { localStorage.removeItem('athar_ref'); } catch (e) {} }

function p26Consume(tries) {
  var ref = p26Ref();
  if (!ref || !state.uid || !state.me) return;
  var me = state.me;
  if (String(me.usernameLower || me.username || '') === ref) { p26ClearRef(); return; }
  var created = p26Ms(me.createdAt);
  if (created && (Date.now() - created) > 30 * 60000) { p26ClearRef(); return; }
  db.collection('usernames').doc(ref).get().then(function (s) {
    if (!s.exists) {
      if ((tries || 0) < 3) { setTimeout(function () { p26Consume((tries || 0) + 1); }, 2500); return; }
      p26ClearRef();
      return;
    }
    var inviter = (s.data() || {}).uid || '';
    if (!inviter || inviter === state.uid) { p26ClearRef(); return; }
    return db.collection('invites').doc(inviter + '_' + state.uid)
      .set({ inviter: inviter, newUid: state.uid, createdAt: FS.serverTimestamp() })
      .then(function () { p26ClearRef(); });
  }).catch(function () {
    if ((tries || 0) < 5) setTimeout(function () { p26Consume((tries || 0) + 1); }, 3000);
  });
}

/* ---------------- العدّ والجوايز ---------------- */
function p26Grant(rewards) {
  if (P26.busy || !state.uid) return;
  var me = state.me || {};
  var until = Date.now() + 3 * 86400000;
  var patch;
  if (p26Ms(me.verifiedUntil) >= until) {
    patch = { inviteRewards: rewards };
  } else {
    patch = {
      verifiedUntil: firebase.firestore.Timestamp.fromMillis(until),
      inviteRewards: rewards
    };
  }
  P26.busy = true;
  db.collection('users').doc(state.uid).update(patch).then(function () {
    P26.busy = false;
    toast('مبروك! خدت توثيق مجاني ٣ أيام ✓');
    try { if (typeof paintVerifiedBadges === 'function') paintVerifiedBadges(); } catch (e) {}
    p26Paint();
  }).catch(function (e) {
    P26.busy = false;
    if (e && e.code === 'permission-denied') { /* القواعد القديمة لسه — منعيدش */ }
  });
}

function p26Refresh() {
  if (!state.uid || !state.me) return;
  db.collection('invites').where('inviter', '==', state.uid).limit(50).get().then(function (snap) {
    P26.count = snap.size;
    P26.ready = true;
    var rewards = Math.floor(P26.count / 10);
    var claimed = Number((state.me || {}).inviteRewards || 0);
    p26MenuLabel();
    p26Paint();
    if (rewards > claimed) p26Grant(rewards);
  }).catch(function () {});
}

function p26MenuLabel() {
  var b = $('menu-invite');
  if (!b) return;
  var t = 'ادعُ أصحابك لأثر';
  if (P26.ready && P26.count > 0) t += ' (' + ar(P26.count) + ')';
  if (b.textContent !== t) b.textContent = t;
}

/* زر القائمة بيتضاف من app-19، فبنحدّثه أول ما يظهر */
setInterval(p26MenuLabel, 3000);

/* ---------------- الشارة بتقف لوحدها لما التوثيق يخلص ---------------- */
(function p26Badge() {
  window.verifiedNow = function (u) {
    if (!u) return false;
    var until = p26Ms(u.verifiedUntil);
    if (until) return until > Date.now();
    return !!u.verified;
  };
})();

/* الشارة بتتراجع كل دقيقة، عشان تقع لوحدها لو التوثيق خلص والتطبيق مفتوح */
setInterval(function () {
  try { if (typeof paintVerifiedBadges === 'function') paintVerifiedBadges(); } catch (e) {}
}, 60000);

/* ---------------- تشغيل ---------------- */
(function p26Boot() {
  var n = 0;
  (function tick() {
    if (state.uid && state.me) {
      p26Consume(0);
      p26Refresh();
      try { if (typeof paintVerifiedBadges === 'function') paintVerifiedBadges(); } catch (e) {}
      return;
    }
    if (++n < 40) setTimeout(tick, 1500);
  })();
})();

/* بديل زرار «ادعُ أصحابك لأثر» */
(function p26Invite() {
  window.p19Invite = function () { p26Open(); };
})();
