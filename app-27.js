/* ============================================================
   أثر · الموثقين — شاشة للمؤسس فيها كل الحسابات الموثقة،
   وزرار يشيل التوثيق من أي حساب على طول
   ============================================================ */
var P27 = { list: [], busy: false };

(function p27CSS() {
  if ($('p27-style')) return;
  var st = document.createElement('style');
  st.id = 'p27-style';
  st.textContent =
    '.p27-ov{position:fixed;inset:0;background:var(--bg);z-index:392;display:none;flex-direction:column}' +
    '.p27-top{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:14px 16px;border-bottom:1px solid var(--line)}' +
    '.p27-top b{font-family:Amiri,serif;font-size:20px;color:var(--gold)}' +
    '.p27-body{flex:1;overflow-y:auto;padding:14px 16px 40px;-webkit-overflow-scrolling:touch}' +
    '.p27-note{font-size:12.5px;line-height:1.9;color:var(--muted);background:var(--card);border:1px solid var(--line);' +
    'border-radius:14px;padding:12px 14px;margin-bottom:14px}' +
    '.p27-card .p27-act{margin-top:10px}' +
    '.p27-meta{font-size:12px;color:var(--muted);margin-top:6px;line-height:1.8}' +
    '.p27-count{font-family:Amiri,serif;font-size:15px;color:var(--gold);margin-bottom:10px}';
  document.head.appendChild(st);
})();

function p27Ms(ts) {
  if (!ts) return 0;
  if (typeof ts.toMillis === 'function') return ts.toMillis();
  if (typeof ts.seconds === 'number') return ts.seconds * 1000;
  var n = Date.parse(ts);
  return isNaN(n) ? 0 : n;
}

function p27Active(u) {
  var until = p27Ms(u && u.verifiedUntil);
  return until ? until > Date.now() : !!(u && u.verified);
}

function p27Open() {
  if (!isFounder()) { toast('الشاشة دي للمؤسس بس'); return; }
  var o = $('p27-sheet');
  if (!o) {
    o = document.createElement('div');
    o.id = 'p27-sheet';
    o.className = 'p27-ov';
    o.innerHTML =
      '<div class="p27-top"><b>الموثقين</b><button class="btn btn-ghost btn-sm" id="p27-x">رجوع</button></div>' +
      '<div class="p27-body">' +
        '<div class="p27-note">كل اللي شايلين الشارة الزرقا دلوقتي. لو شلت التوثيق من حد، الشارة بتختفي عنده على طول.</div>' +
        '<div class="p27-count" id="p27-count"></div>' +
        '<div id="p27-list"><div class="spinner"></div></div>' +
      '</div>';
    document.body.appendChild(o);
    $('p27-x').onclick = function () { o.style.display = 'none'; };
    $('p27-list').addEventListener('click', function (e) {
      var b = e.target.closest('[data-p27rm]');
      if (b) {
        e.preventDefault();
        p27Remove(b.getAttribute('data-p27rm'), b.getAttribute('data-p27name'));
      }
    });
  }
  o.style.display = 'flex';
  p27Load();
}

function p27Load() {
  var box = $('p27-list');
  if (box) box.innerHTML = '<div class="spinner"></div>';
  var nowTs = firebase.firestore.Timestamp.fromMillis(Date.now());
  Promise.all([
    db.collection('users').where('verified', '==', true).limit(60).get(),
    db.collection('users').where('verifiedUntil', '>', nowTs).limit(60).get()
  ]).then(function (r) {
    var map = {}, arr = [];
    [r[0], r[1]].forEach(function (snap) {
      snap.forEach(function (d) {
        var u = d.data() || {};
        u.uid = d.id;
        map[u.uid] = u;
      });
    });
    for (var k in map) {
      if (!map.hasOwnProperty(k)) continue;
      if (p27Active(map[k])) arr.push(map[k]);
    }
    arr.sort(function (a, b) { return p27Ms(b.verifiedUntil) - p27Ms(a.verifiedUntil); });
    P27.list = arr;
    p27Paint();
  }).catch(function (e) {
    if (box) box.innerHTML = '<div class="empty">' + esc(authErrText(e)) + '</div>';
  });
}

function p27Paint() {
  var box = $('p27-list');
  var cnt = $('p27-count');
  if (cnt) cnt.textContent = P27.list.length ? (ar(P27.list.length) + ' حساب موثَّق') : '';
  if (!box) return;
  if (!P27.list.length) {
    box.innerHTML = '<div class="empty">مفيش حسابات موثقة دلوقتي.</div>';
    return;
  }
  box.innerHTML = P27.list.map(function (u) {
    var until = p27Ms(u.verifiedUntil);
    var kind = u.verified
      ? ('مدفوع · ' + (u.verifiedPlan === 'year' ? 'سنوي' : 'شهري'))
      : 'دعوات (مجاني)';
    var line = until ? ('لحد ' + esc(fmtDate(u.verifiedUntil))) : 'بدون تاريخ انتهاء';
    return '<div class="card p27-card">' +
      '<div class="row">' + avatarHTML(u) +
      '<div class="grow"><b>' + esc(u.name || 'كاتب') + '</b>' +
      '<div class="muted" style="font-size:12px;text-align:right" dir="ltr">@' + esc(u.username || '') + '</div></div>' +
      '<span class="badge fill vfill">✓ موثَّق</span></div>' +
      '<div class="p27-meta">' + esc(kind) + ' · ' + line + '</div>' +
      '<div class="p27-act"><button class="btn btn-danger btn-sm" data-p27rm="' + esc(u.uid) + '" data-p27name="' + esc(u.name || '') + '">شيل التوثيق</button></div>' +
      '</div>';
  }).join('');
}

function p27Remove(uid, name) {
  if (!uid || P27.busy) return;
  if (!confirm('هتشيل التوثيق من ' + (name || 'الحساب ده') + '؟ الشارة هتختفي على طول.')) return;
  P27.busy = true;
  db.collection('users').doc(uid).update({
    verified: false,
    verifiedUntil: null,
    verifiedPlan: '',
    verifiedAt: null
  }).then(function () {
    P27.busy = false;
    toast('اتشال التوثيق ✓');
    p27Load();
  }).catch(function (e) {
    P27.busy = false;
    toast(authErrText(e));
  });
}

/* ---------------- زرار «الموثقين» في القائمة ---------------- */
function p27MenuRefresh() {
  var b = $('menu-verified');
  if (b) b.style.display = isFounder() ? 'block' : 'none';
}

(function p27Menu() {
  var n = 0;
  (function tick() {
    var box = document.querySelector('#menu-sheet .sheetbox');
    if (box && !$('menu-verified')) {
      var b = document.createElement('button');
      b.id = 'menu-verified';
      b.textContent = 'الموثقين';
      b.style.display = 'none';
      b.onclick = function () {
        $('menu-sheet').classList.remove('show');
        p27Open();
      };
      var q = $('menu-verifyq');
      var close = $('menu-close');
      if (q && q.parentNode === box) box.insertBefore(b, q.nextSibling);
      else if (close && close.parentNode === box) box.insertBefore(b, close);
      else box.appendChild(b);
      p27MenuRefresh();
      return;
    }
    if (++n < 40) setTimeout(tick, 400);
  })();
})();

document.addEventListener('click', function (e) {
  var t = e.target;
  if (t && t.closest && t.closest('#profile-menu')) setTimeout(p27MenuRefresh, 0);
}, true);
