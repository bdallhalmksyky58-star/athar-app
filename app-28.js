/* ============================================================
   أثر · بطاقة أثر — صفحة شخصية بلينكاتك، والبحث بالرقم
   ============================================================ */
var P28 = { uid: null, u: null, mine: true, busy: false };

var P28_ICONS = {
  wa: '<svg viewBox="0 0 24 24" width="21" height="21" fill="currentColor"><path d="M12 3.2a8.8 8.8 0 00-7.6 13.2L3.2 20.8l4.5-1.2A8.8 8.8 0 1012 3.2zm0 1.7a7.1 7.1 0 11-3.7 13.2l-.4-.2-2.4.6.6-2.3-.2-.4A7.1 7.1 0 0112 4.9z"/><path d="M9.4 8.2c.2 0 .4.1.5.3l.7 1.5c.1.2 0 .4-.1.5l-.5.5c-.1.1-.2.3 0 .5.4.7 1 1.3 1.7 1.7.2.1.4.1.5 0l.5-.6c.1-.1.3-.2.5-.1l1.5.7c.2.1.3.3.3.5 0 .9-.7 1.6-1.6 1.6-1 0-2.4-.6-3.5-1.7-1.1-1.1-1.7-2.5-1.7-3.5 0-.9.7-1.6 1.6-1.6z"/></svg>',
  fb: '<svg viewBox="0 0 24 24" width="21" height="21" fill="currentColor"><path d="M13.3 21v-7.6h2.6l.4-3h-3V8.5c0-.9.3-1.5 1.6-1.5h1.5V4.3c-.3 0-1.2-.1-2.3-.1-2.3 0-3.8 1.4-3.8 3.9v2.3H7.7v3h2.6V21z"/></svg>',
  ig: '<svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="1.9"><rect x="3.6" y="3.6" width="16.8" height="16.8" rx="5.2"/><circle cx="12" cy="12" r="3.7"/><circle cx="16.9" cy="7.1" r="1.15" fill="currentColor" stroke="none"/></svg>',
  tt: '<svg viewBox="0 0 24 24" width="21" height="21" fill="currentColor"><path d="M15.2 3h-2.6v11.6a2.5 2.5 0 11-1.8-2.4V9.5a5.2 5.2 0 104.4 5.1V8.7c.9.7 2.1 1.1 3.4 1.2V7.3c-1.9-.2-3.2-1.6-3.4-3.5z"/></svg>',
  yt: '<svg viewBox="0 0 24 24" width="21" height="21"><rect x="2.6" y="5.4" width="18.8" height="13.2" rx="4" fill="currentColor"/><path d="M10.2 8.9l5 3.1-5 3.1z" fill="#0D0D0D"/></svg>'
};

var P28_ROWS = [
  { k: 'wa', label: 'واتساب' },
  { k: 'fb', label: 'فيسبوك' },
  { k: 'ig', label: 'إنستجرام' },
  { k: 'tt', label: 'تيك توك' },
  { k: 'yt', label: 'يوتيوب' }
];

(function p28CSS() {
  if ($('p28-style')) return;
  var st = document.createElement('style');
  st.id = 'p28-style';
  st.textContent =
    '.p28-ov{position:fixed;inset:0;background:var(--bg);z-index:394;display:none;flex-direction:column}' +
    '.p28-top{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:14px 16px;border-bottom:1px solid var(--line)}' +
    '.p28-top b{font-family:Amiri,serif;font-size:20px;color:var(--gold)}' +
    '.p28-topb{display:flex;gap:8px;align-items:center}' +
    '.p28-body{flex:1;overflow-y:auto;padding:16px 16px 40px;-webkit-overflow-scrolling:touch}' +
    '.p28-srch{display:flex;align-items:center;gap:8px;border:1.5px solid rgba(212,175,55,.45);background:var(--card2);' +
    'border-radius:16px;padding:6px 12px;margin-bottom:16px}' +
    '.p28-srch input{flex:1;background:none;border:none;outline:none;color:var(--gold2);font-size:16px;' +
    'font-family:inherit;text-align:left;padding:8px 0;letter-spacing:.5px}' +
    '.p28-srch input::placeholder{color:var(--muted);letter-spacing:0}' +
    '.p28-srch button{background:none;border:none;color:var(--gold);padding:4px;display:flex;align-items:center}' +
    '.p28-av{width:104px;height:104px;border-radius:50%;margin:2px auto 12px;position:relative;overflow:hidden;' +
    'background:#17140c;border:2px solid var(--gold);box-shadow:0 0 0 6px rgba(212,175,55,.10),0 0 26px rgba(212,175,55,.18);' +
    'display:flex;align-items:center;justify-content:center;font-family:Amiri,serif;font-size:46px;color:var(--gold2)}' +
    '.p28-av img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}' +
    '.p28-name{font-family:Amiri,serif;font-size:28px;color:var(--ivory);text-align:center;line-height:1.5}' +
    '.p28-un{text-align:center;color:var(--muted);font-size:14px;margin-top:2px}' +
    '.p28-bio{font-family:Amiri,serif;font-size:16.5px;line-height:1.9;color:var(--muted);text-align:center;' +
    'margin:10px auto 16px;max-width:320px}' +
    '.p28-bio span{color:var(--gold)}' +
    '.p28-link{display:flex;align-items:center;gap:12px;border:1.2px solid rgba(212,175,55,.42);background:var(--card2);' +
    'border-radius:15px;padding:9px 13px;margin-bottom:9px;text-decoration:none;color:var(--ivory)}' +
    '.p28-ico{width:38px;height:38px;border-radius:11px;background:rgba(212,175,55,.12);border:1px solid rgba(212,175,55,.28);' +
    'display:flex;align-items:center;justify-content:center;color:var(--gold);flex:0 0 auto}' +
    '.p28-lbl{flex:1;font-size:15.5px}' +
    '.p28-chev{color:var(--gold);font-size:17px;line-height:1;direction:ltr}' +
    '.p28-foot{margin-top:14px;display:flex;flex-direction:column;gap:10px}' +
    '.p28-pill{display:flex;align-items:center;justify-content:center;gap:9px;border:1.4px solid var(--gold);' +
    'background:none;color:var(--gold);border-radius:999px;padding:12px;font-family:inherit;font-size:15px}' +
    '.p28-pill.ghost{border-color:var(--line);color:var(--muted)}' +
    '.p28-note{font-size:12.5px;line-height:1.9;color:var(--muted);text-align:center;margin-top:12px}' +
    '.p28-hint{font-size:12px;color:var(--muted);line-height:1.8;margin:2px 2px 10px}' +
    '.p28-sheet{position:fixed;inset:0;background:var(--bg);z-index:396;display:none;flex-direction:column}' +
    '.p28-sw{display:flex;align-items:center;justify-content:space-between;gap:12px;background:var(--card);' +
    'border:1px solid var(--line);border-radius:14px;padding:12px 14px;margin:6px 0 14px}' +
    '.p28-sw span{font-size:13.5px;line-height:1.7}' +
    '.p28-sw input{width:20px;height:20px;accent-color:#D4AF37;flex:0 0 auto}';
  document.head.appendChild(st);
})();

/* ---------------- أدوات ---------------- */
function p28Phone(v) {
  var d = String(v || '').replace(/[^0-9]/g, '');
  if (d.indexOf('0020') === 0) d = d.slice(4);
  else if (d.indexOf('20') === 0 && d.length === 12) d = d.slice(2);
  if (d.length === 10 && d.charAt(0) === '1') d = '0' + d;
  return /^01[0-9]{9}$/.test(d) ? d : '';
}

function p28Clean(v, dom) {
  v = String(v || '').trim();
  if (!v) return '';
  if (dom === 'yt' && /^https?:\/\//i.test(v)) return v.slice(0, 120);
  v = v.replace(/^https?:\/\//i, '').replace(/^www\./i, '').replace(/\/+$/, '');
  if (dom) v = v.replace(new RegExp('^(' + dom + ')/?', 'i'), '');
  v = v.replace(/^@/, '');
  return v.slice(0, 40);
}

function p28Val(u, k) {
  var c = (u && u.card) || {};
  var l = (u && u.links) || {};
  return c[k] || l[k] || '';
}

function p28Href(k, v) {
  if (!v) return '';
  if (k === 'wa') {
    var ph = p28Phone(v);
    return ph ? 'https://wa.me/20' + ph.slice(1) : '';
  }
  if (k === 'fb') return 'https://facebook.com/' + v;
  if (k === 'ig') return 'https://instagram.com/' + v;
  if (k === 'tt') return 'https://tiktok.com/@' + v;
  if (k === 'yt') return /^https?:\/\//i.test(v) ? v : 'https://youtube.com/@' + v;
  return '';
}

function p28Link(uid) {
  return location.origin + location.pathname + '#/card/' + uid;
}

/* ---------------- الشاشة ---------------- */
function p28Build() {
  var o = document.createElement('div');
  o.id = 'p28-ov';
  o.className = 'p28-ov';
  o.innerHTML =
    '<div class="p28-top"><b>بطاقة أثر</b>' +
      '<div class="p28-topb"><button class="btn btn-ghost btn-sm" id="p28-edit">تعديل</button>' +
      '<button class="btn btn-ghost btn-sm" id="p28-x">رجوع</button></div></div>' +
    '<div class="p28-body">' +
      '<div class="p28-srch">' +
        '<input id="p28-q" dir="ltr" inputmode="numeric" maxlength="16" placeholder="دوّر برقم الموبايل">' +
        '<button id="p28-find" aria-label="بحث">' +
          '<svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="2">' +
          '<circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.4 15.4L21 21"/></svg>' +
        '</button>' +
      '</div>' +
      '<div id="p28-card"><div class="spinner"></div></div>' +
    '</div>';
  document.body.appendChild(o);

  $('p28-x').onclick = function () { go('profile'); };
  $('p28-edit').onclick = function () { p28Edit(); };
  $('p28-find').onclick = function () { p28Find(); };
  $('p28-q').addEventListener('keydown', function (e) {
    if (e.key === 'Enter') { e.preventDefault(); p28Find(); }
  });
  $('p28-card').addEventListener('click', function (e) {
    var t = e.target.closest ? e.target.closest('[data-p28]') : null;
    if (!t) return;
    var a = t.getAttribute('data-p28');
    if (a === 'share') p28Share(P28.uid);
    else if (a === 'mine') { $('p28-q').value = ''; p28Open(state.uid); }
    else if (a === 'edit') p28Edit();
  });
}

function p28Open(uid) {
  uid = uid || state.uid;
  if (!uid) { toast('سجّل دخول الأول'); return; }
  if (!$('p28-ov')) p28Build();
  $('p28-ov').style.display = 'flex';
  p28Load(uid);
}

function p28Load(uid) {
  var box = $('p28-card');
  if (box) box.innerHTML = '<div class="spinner" style="margin:30px auto"></div>';
  P28.uid = uid;
  P28.mine = (uid === state.uid);
  db.collection('users').doc(uid).get().then(function (s) {
    if (!s.exists) {
      if (box) box.innerHTML = '<div class="empty">مفيش حساب بالرقم ده.</div>';
      return;
    }
    P28.u = s.data() || {};
    P28.u.uid = uid;
    p28Paint();
  }).catch(function (e) {
    if (box) box.innerHTML = '<div class="empty">' + esc(authErrText(e)) + '</div>';
  });
}

function p28Paint() {
  var box = $('p28-card');
  if (!box) return;
  var u = P28.u || {};
  var photo = u.photoURL || u.photoThumb || '';
  var rows = '';
  P28_ROWS.forEach(function (R) {
    var v = p28Val(u, R.k);
    var href = p28Href(R.k, v);
    if (!href) return;
    rows += '<a class="p28-link" href="' + esc(href) + '" target="_blank" rel="noopener">' +
      '<span class="p28-ico">' + P28_ICONS[R.k] + '</span>' +
      '<span class="p28-lbl">' + esc(R.label) + '</span>' +
      '<span class="p28-chev">›</span></a>';
  });
  if (!rows) {
    rows = '<div class="empty">' + (P28.mine ? 'لسه مضفتش لينكات. اضغط «تعديل» واكتبهم.' : 'مفيش لينكات على البطاقة دي.') + '</div>';
  }
  var foot = '<div class="p28-foot">' +
      '<button class="p28-pill" data-p28="share">' +
        '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.9">' +
        '<path d="M12 15V4"/><path d="M8 7.5L12 3.6l4 3.9"/><path d="M5 13v6.4h14V13"/></svg>' +
        'شارك البطاقة</button>' +
      (P28.mine
        ? '<button class="p28-pill ghost" data-p28="edit">تعديل بطاقتي</button>'
        : '<button class="p28-pill ghost" data-p28="mine">بطاقتي أنا</button>') +
    '</div>';
  var eb = $('p28-edit');
  if (eb) eb.style.display = P28.mine ? '' : 'none';
  box.innerHTML =
    '<div class="p28-av">' + (photo ? '<img src="' + esc(photo) + '" alt="" onerror="this.remove()">' : '') +
      '<span' + (photo ? ' style="display:none"' : '') + '>' + esc(initialOf(u)) + '</span></div>' +
    '<div class="p28-name">' + esc(u.name || 'كاتب') + '</div>' +
    '<div class="p28-un" dir="ltr">@' + esc(u.username || '') + '</div>' +
    (u.bio ? '<div class="p28-bio"><span>«</span>' + esc(u.bio) + '<span>»</span></div>' : '<div style="height:14px"></div>') +
    rows + foot +
    (P28.mine ? '' : '<div class="p28-note">دي بطاقة ' + esc(u.name || 'كاتب') + ' على أثر</div>');
}

function p28Share(uid) {
  var url = p28Link(uid);
  if (navigator.share) {
    navigator.share({ title: 'بطاقة أثر', url: url }).catch(function () {});
    return;
  }
  var done = function () { toast('اتنسخ لينك البطاقة ✓'); };
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(url).then(done, function () { p28FallbackCopy(url, done); });
  } else {
    p28FallbackCopy(url, done);
  }
}

function p28FallbackCopy(txt, done) {
  var t = document.createElement('textarea');
  t.value = txt;
  t.style.position = 'fixed';
  t.style.opacity = '0';
  document.body.appendChild(t);
  t.select();
  try { document.execCommand('copy'); done(); } catch (e) { toast('انسخ اللينك من هنا: ' + txt); }
  t.remove();
}

/* ---------------- البحث بالرقم ---------------- */
function p28Find() {
  var q = $('p28-q');
  var ph = p28Phone(q ? q.value : '');
  if (!ph) { toast('اكتب رقم مظبوط، مثال: 01012345678'); return; }
  var minePh = p28Phone(p28Val(state.me || {}, 'wa'));
  if (minePh && ph === minePh) { q.value = ''; p28Open(state.uid); return; }
  var box = $('p28-card');
  if (box) box.innerHTML = '<div class="spinner" style="margin:30px auto"></div>';
  db.collection('card_phones').doc(ph).get().then(function (s) {
    if (!s.exists) {
      if (box) box.innerHTML = '<div class="empty">مفيش حد مسجل بالرقم ده.<br>لو ده رقمك، اضغط «تعديل» وفعّل البحث برقمك.</div>';
      return;
    }
    var uid = s.data().uid;
    if (!uid) { if (box) box.innerHTML = '<div class="empty">مفيش حد مسجل بالرقم ده.</div>'; return; }
    if (q) q.value = '';
    p28Load(uid);
  }).catch(function (e) {
    if (box) box.innerHTML = '<div class="empty">' + esc(authErrText(e)) + '</div>';
  });
}

/* ---------------- تعديل البطاقة ---------------- */
function p28Edit() {
  var u = state.me || {};
  var s = $('p28-sheet');
  if (!s) {
    s = document.createElement('div');
    s.id = 'p28-sheet';
    s.className = 'p28-sheet';
    s.innerHTML =
      '<div class="p28-top"><b>بطاقتي</b><button class="btn btn-ghost btn-sm" id="p28-sx">رجوع</button></div>' +
      '<div class="p28-body">' +
        '<label class="flabel">رقم الواتساب</label>' +
        '<input class="field" id="p28-f-wa" dir="ltr" inputmode="numeric" maxlength="16" placeholder="01xxxxxxxxx" style="text-align:left">' +
        '<label class="flabel">فيسبوك</label>' +
        '<input class="field" id="p28-f-fb" dir="ltr" maxlength="60" placeholder="username" style="text-align:left">' +
        '<label class="flabel">إنستجرام</label>' +
        '<input class="field" id="p28-f-ig" dir="ltr" maxlength="60" placeholder="username" style="text-align:left">' +
        '<label class="flabel">تيك توك</label>' +
        '<input class="field" id="p28-f-tt" dir="ltr" maxlength="60" placeholder="username" style="text-align:left">' +
        '<label class="flabel">يوتيوب</label>' +
        '<input class="field" id="p28-f-yt" dir="ltr" maxlength="120" placeholder="channel" style="text-align:left">' +
        '<div class="p28-hint">اكتب اسم الحساب بس، من غير @ ولا لينك كامل. سيب أي خانة فاضية لو مش عايزها، وهتختفي من البطاقة.</div>' +
        '<div class="p28-sw"><span>اسمح إن الناس تلاقوني برقمي<br><span class="muted" style="font-size:11.5px">لو شغّلتها، أي حد يكتب رقمك يطلعله بطاقتك</span></span>' +
        '<input type="checkbox" id="p28-toggle"></div>' +
        '<div class="p28-hint">رقم الواتساب اللي بتكتبه فوق هو اللي بيتكتب في خانة الواتساب على بطاقتك، وبيبان لأي حد يفتحها.</div>' +
        '<button class="btn btn-gold" id="p28-save" style="width:100%;margin-top:6px">حفظ</button>' +
      '</div>';
    document.body.appendChild(s);
    $('p28-sx').onclick = function () { s.style.display = 'none'; };
    $('p28-save').onclick = p28Save;
  }
  $('p28-f-wa').value = p28Val(u, 'wa');
  $('p28-f-fb').value = p28Val(u, 'fb');
  $('p28-f-ig').value = p28Val(u, 'ig');
  $('p28-f-tt').value = p28Val(u, 'tt');
  $('p28-f-yt').value = p28Val(u, 'yt');
  $('p28-toggle').checked = false;
  s.style.display = 'flex';
  var wa = p28Phone(p28Val(u, 'wa'));
  if (wa) {
    db.collection('card_phones').doc(wa).get().then(function (d) {
      var t = $('p28-toggle');
      if (t && d.exists && d.data().uid === state.uid) t.checked = true;
    }).catch(function () {});
  }
}

function p28Save() {
  if (P28.busy) return;
  var waRaw = $('p28-f-wa').value.trim();
  var wa = p28Phone(waRaw);
  if (waRaw && !wa) { toast('رقم الواتساب مش مظبوط، اكتبه زي 01012345678'); return; }
  var card = {
    wa: wa,
    fb: p28Clean($('p28-f-fb').value, 'facebook\\.com'),
    ig: p28Clean($('p28-f-ig').value, 'instagram\\.com'),
    tt: p28Clean($('p28-f-tt').value, 'tiktok\\.com'),
    yt: p28Clean($('p28-f-yt').value, 'yt')
  };
  var on = !!$('p28-toggle').checked;
  if (on && !wa) { toast('اكتب رقمك في خانة الواتساب الأول'); return; }
  var oldWa = p28Phone(p28Val(P28.u || {}, 'wa'));
  var btn = $('p28-save');
  P28.busy = true;
  btn.disabled = true;
  btn.textContent = '…';
  db.collection('users').doc(state.uid).update({ card: card }).then(function () {
    if (P28.u && P28.u.uid === state.uid) P28.u.card = card;
    if (state.me) state.me.card = card;
    var jobs = [];
    if (oldWa && oldWa !== wa) jobs.push(db.collection('card_phones').doc(oldWa).delete().catch(function () {}));
    if (!on) {
      if (wa) jobs.push(db.collection('card_phones').doc(wa).delete().catch(function () {}));
      return Promise.all(jobs);
    }
    return Promise.all(jobs).then(function () {
      return db.collection('card_phones').doc(wa).get().then(function (d) {
        if (d.exists && d.data().uid !== state.uid) throw new Error('TAKEN');
        return db.collection('card_phones').doc(wa).set({
          uid: state.uid,
          at: firebase.firestore.FieldValue.serverTimestamp()
        });
      });
    });
  }).then(function () {
    P28.busy = false;
    btn.disabled = false;
    btn.textContent = 'حفظ';
    $('p28-sheet').style.display = 'none';
    toast('اتحفظت البطاقة ✓');
    p28Load(state.uid);
  }).catch(function (e) {
    P28.busy = false;
    btn.disabled = false;
    btn.textContent = 'حفظ';
    if (e && e.message === 'TAKEN') toast('الرقم ده متسجل لحساب تاني. جرّب رقم تاني.');
    else if (e && (e.code === 'permission-denied' || /insufficient permissions/i.test(String(e.message || '')))) {
      toast('البطاقة اتحفظت، بس البحث بالرقم محتاج ملف القواعد الجديد يترفع في Firebase');
    } else toast(authErrText(e));
  });
}

/* ---------------- زرار «بطاقتي» في القائمة + اللينك ---------------- */
(function p28Menu() {
  var n = 0;
  (function tick() {
    var box = document.querySelector('#menu-sheet .sheetbox');
    if (box && !$('menu-card')) {
      var b = document.createElement('button');
      b.id = 'menu-card';
      b.textContent = 'بطاقتي 🪪';
      b.onclick = function () {
        $('menu-sheet').classList.remove('show');
        go('card', state.uid);
      };
      var close = $('menu-close');
      if (close && close.parentNode === box) box.insertBefore(b, close);
      else box.appendChild(b);
      return;
    }
    if (++n < 40) setTimeout(tick, 400);
  })();
})();

function p28Route() {
  var raw = (location.hash || '').replace(/^#\/?/, '').split('/');
  var o = $('p28-ov');
  if (raw[0] === 'card' && state.uid) {
    p28Open(raw[1] || state.uid);
    return;
  }
  if (o) o.style.display = 'none';
  var s = $('p28-sheet');
  if (s) s.style.display = 'none';
}

window.addEventListener('hashchange', p28Route);

(function p28Boot() {
  var n = 0;
  (function tick() {
    if (state.uid) { p28Route(); return; }
    if (++n < 60) setTimeout(tick, 400);
  })();
})();
