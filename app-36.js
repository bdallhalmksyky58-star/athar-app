/* ============================================================
   أثر | ATHAR — التحديات · الجزء 34 من 35 (النواة + اللي الناس بتشوفه)
   - مساحة مشتركة window.P31 (لازم يتحمّل قبل app-35.js)
   - قراءة التحدي والتصويت من Firestore
   - مشغّل الصوت (تشغيل/إيقاف + شريط تقدم)
   - كارت الرئيسية + صفحة التحدي + شريط قناة واتساب
   مفيش أي حاجة بتترسم هنا لوحده: كل الرسم بيتنادى من app-35.js.
   آخر سطر في الملف: P31.core = true;  ← لو مش موجود يبقى اللصق اتقطع.
   ============================================================ */

window.P31 = window.P31 || {};

/* ملف app-31.js فيه var P31 = { busy: false } — نفس الاسم. لو اتحمّل قبلنا،
   window.P31 بيبقى الحاجة الناقصة دي، وأي قراءة لـ P31.prog أو P31.audio
   بترمي استثناء وتمنع رسم الكارت خالص. فبنكمّل الناقص بدل ما نفترض إننا الأول. */
(function (P) {
  if (P.ch === undefined) P.ch = null;
  if (P.chUnsub === undefined) P.chUnsub = null;
  if (P.voteUnsub === undefined) P.voteUnsub = null;
  if (!P.votes) P.votes = { a: 0, b: 0, total: 0, mine: null };
  if (!P.audio) P.audio = { a: null, b: null };
  if (P.lastTouch === undefined) P.lastTouch = 0;
  if (P.playing === undefined) P.playing = null;
  if (P.timer === undefined) P.timer = null;
  if (!P.prog) P.prog = {};
  if (!P.note) P.note = {};
  if (P.want === undefined) P.want = null;
  if (P.ready === undefined) P.ready = false;
  if (P.core === undefined) P.core = false;
  if (P.ui === undefined) P.ui = false;
})(window.P31);

var P31 = window.P31;

var P31_WA = '201124573377';     // رقم المؤسس — بيفتح الشات على طول

/* المؤسسون اللي بيستقبلوا مشاركات التحدي — الاسم بس اللي بيظهر، والرقم بيتحوّل لينك ومش بيتعرض */
var P31_FOUNDERS = [
  { name: 'عبدالله المكسيكي', wa: '201124573377' },
  { name: 'اسماء محسن', wa: '201124750691' },
  { name: 'شيذو وليد', wa: '201095454305' }
];

(function p31FounderCSS() {
  if (document.getElementById('ch-fw-css')) return;
  var st = document.createElement('style');
  st.id = 'ch-fw-css';
  st.textContent =
    '.ch-frow{display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px;margin-top:12px}' +
    '.ch-fbtn{display:block;text-align:center;padding:12px 6px;border-radius:14px;border:1.4px solid rgba(212,175,55,.55);' +
      'background:linear-gradient(170deg,#2A2311,#1C1C26);color:#E8CF7A;font-family:Cairo,sans-serif;font-size:12.5px;' +
      'font-weight:700;line-height:1.5;text-decoration:none}' +
    '.ch-fbtn:active{transform:scale(.97)}' +
    '.ch-flab{font-size:11.5px;color:var(--muted);margin-top:14px;font-weight:600}';
  document.head.appendChild(st);
})();

function p31FoundersRow(text) {
  return '<div class="ch-frow">' + P31_FOUNDERS.map(function (f) {
    return '<a class="ch-fbtn" href="https://wa.me/' + f.wa + '?text=' + encodeURIComponent(text) +
      '" target="_blank" rel="noopener">' + f.name + '</a>';
  }).join('') + '</div>';
}

var P31_CHAN = 'https://whatsapp.com/channel/0029VbE1JJF7j6gBvBMhD80P';

var P31_CHUNK = 700000;          // حجم الجزء الواحد (تحت حد ١ ميجا للـ doc)

var P31_MAXBYTES = 12 * 1024 * 1024;
var P31_BUILD = 'v15';          // علامة النسخة اللي بتظهر في آخر الكارت

/* ---------------- أدوات ---------------- */
function p31Ms(ts) {
  if (!ts) return 0;
  if (ts.seconds) return ts.seconds * 1000;
  if (ts.toMillis) return ts.toMillis();
  var t = Date.parse(ts);
  return isNaN(t) ? 0 : t;
}

function p31Dur(sec) {
  sec = Math.max(0, Math.floor(sec || 0));
  var m = Math.floor(sec / 60), s = sec % 60;
  return ar(m) + ':' + (s < 10 ? '٠' + ar(s) : ar(s));
}

function p31Left(ms) {
  var d = ms - Date.now();
  if (d <= 0) return 'التصويت قفل';
  var m = Math.floor(d / 60000), h = Math.floor(m / 60);
  if (h >= 24) return 'باقي ' + ar(Math.floor(h / 24)) + ' يوم و' + ar(h % 24) + ' ساعة';
  if (h >= 1) return 'باقي ' + ar(h) + ' ساعة و' + ar(m % 60) + ' دقيقة';
  return 'باقي ' + ar(Math.max(1, m)) + ' دقيقة';
}

function p31Clock(side, txt) {
  var el = $('ch-t-' + side);
  if (!el) return;
  /* المدة بالأرقام تتقري من الشمال، ونص «بنزّل» عربي يتقري من اليمين */
  el.setAttribute('dir', /[\u0600-\u06FF]/.test(txt) ? 'rtl' : 'ltr');
  el.textContent = txt;
}
function p31ClockReset(side) {
  var el = $('ch-t-' + side);
  if (!el) return;
  var m = P31.ch && P31.ch[side + 'Audio'];
  el.textContent = p31Dur((m && m.dur) || 0);
}

function p31TypeName(t) { return t === 'khatera' ? 'خاطرة' : 'قصيدة صوتية'; }

function p31Wa(text) {
  return 'https://wa.me/' + P31_WA + '?text=' + encodeURIComponent(text);
}

/* ---------------- قراءة التحدي الحالي ---------------- */
function p31Listen() {
  if (!state.uid || !db) return;
  if (P31.chUnsub) return;
  P31.chUnsub = db.collection('challenges').orderBy('createdAt', 'desc').limit(4)
    .onSnapshot(function (snap) {
      var pick = null;
      snap.forEach(function (d) {
        var o = d.data() || {};
        if (o.status === 'draft') return;
        if (pick) return;
        o.id = d.id;
        pick = o;
      });
      P31.ch = pick;
      P31.chErr = false;
      if (pick) p31VotesListen(pick.id); else p31VotesClear();
      p31Paint();
    }, function () {
      /* فشلت القراءة: بنفكّ القفل عشان نقدر نعيد المحاولة، وبنعرض رسالة */
      P31.chUnsub = null;
      if (!P31.ch) { P31.chErr = true; p31Paint(); }
      P31.chTries = (P31.chTries || 0) + 1;
      if (P31.chTries < 6) setTimeout(function () { if (!P31.ch) p31Listen(); }, 3000 * P31.chTries);
    });
}

function p31VotesClear() {
  if (P31.voteUnsub) { try { P31.voteUnsub(); } catch (e) {} P31.voteUnsub = null; }
  P31.votes = { a: 0, b: 0, total: 0, mine: null };
}

function p31VotesListen(cid) {
  if (P31.voteUnsub && P31.voteCid === cid) return;
  p31VotesClear();
  P31.voteCid = cid;
  P31.voteUnsub = db.collection('challenges').doc(cid).collection('votes')
    .onSnapshot(function (snap) {
      var a = 0, b = 0, mine = null;
      snap.forEach(function (d) {
        var o = d.data() || {};
        if (o.choice === 'a') a++; else if (o.choice === 'b') b++;
        if (d.id === state.uid) mine = o.choice;
      });
      P31.votes = { a: a, b: b, total: a + b, mine: mine };
      p31Paint();
    }, function () {});
}

/* ---------------- الكارت في الرئيسية ---------------- */
function p31Box() {
  var home = $('s-home');
  if (!home) return null;
  var box = $('ch-box');
  if (box) return box;
  box = document.createElement('div');
  box.id = 'ch-box';
  var before = $('p18-box') || $('p4-writers') || $('feed');
  if (before && before.parentNode === home) home.insertBefore(box, before);
  else home.appendChild(box);
  return box;
}

function p31Paint() {
  var box = p31Box();
  if (!box) return;
  var ch = P31.ch;
  if (!ch) {
    /* مفيش تحدي = سكوت. قراءة فشلت = رسالة وزرار محاولة، مش صندوق فاضي */
    if (P31.chErr) {
      box.innerHTML = '<div class="card ch-card" style="padding:14px;text-align:center">' +
        '<div style="font-family:Amiri,serif;font-size:15px;color:#E8CF7A;margin-bottom:6px">مش قادر أجيب التحدي دلوقتي</div>' +
        '<div class="ch-tiny" style="margin-bottom:10px">يمكن النت قطع. جرّب تاني.</div>' +
        '<button class="btn btn-ghost btn-sm" id="ch-retry" style="width:100%">جرّب تاني</button></div>';
      var rb = $('ch-retry');
      if (rb) rb.onclick = function () { P31.chErr = false; P31.chUnsub = null; p31Paint(); p31Listen(); };
    } else {
      box.innerHTML = '';
    }
    return;
  }
  var open = {};
  ['a', 'b'].forEach(function (sd) {
    var el = $('ch-txt-' + sd);
    if (el && el.classList.contains('show')) open[sd] = 1;
  });
  try {
    box.innerHTML = p31CardHTML(ch);
  } catch (e) {
    /* أي استثناء في الرسم بيبان، ومستحيل الكارت يختفي من غير أثر */
    P31.chErr = false;
    box.innerHTML = '<div class="card ch-card" style="padding:14px;text-align:center">' +
      '<div style="font-family:Amiri,serif;font-size:15px;color:#E8CF7A;margin-bottom:6px">حصلت مشكلة في عرض التحدي</div>' +
      '<div class="ch-tiny" style="margin-bottom:10px">' + esc(String((e && e.message) || e)) + '</div>' +
      '<button class="btn btn-ghost btn-sm" id="ch-reload" style="width:100%">حدّث الصفحة</button></div>';
    var rl = $('ch-reload');
    if (rl) rl.onclick = function () { location.reload(); };
    return;
  }
  p31Bind();
  ['a', 'b'].forEach(function (sd) {
    if (!open[sd]) return;
    var el = $('ch-txt-' + sd);
    if (el) el.classList.add('show');
  });
  for (var sd2 in P31.prog) if (P31.prog[sd2]) p31Clock(sd2, P31.prog[sd2]);
  p31TickProgress();
}

function p31SideHTML(ch, side) {
  var name = side === 'a' ? (ch.aName || 'المتحدي الأول') : (ch.bName || 'المتحدي التاني');
  var on = P31.playing === side ? ' on' : '';
  var act = P31.playing === side ? ' act' : '';
  var meta = ch[side + 'Audio'];
  var control;
  if (ch.type === 'khatera') {
    control = '<div class="ch-pl"><button class="ch-pbtn' + act + '" data-read="' + side + '" ' +
      'style="width:auto;border-radius:99px;padding:0 10px;height:27px;font-size:10.5px;font-weight:800">' +
      (on ? 'إخفاء' : 'اقرأ') + '</button></div>';
  } else if (meta && meta.chunks) {
    /* لمّا يدوس، الزرار يبان عليه إنه بيحمّل على طول (قبل أي نت) */
    var busy = !on && (P31.prog[side] || P31.want === side);
    /* الصف كله زرار: أي لمسة على المشغل أو المدة أو الشريط تشغّل وتوقف */
    control = '<div class="ch-pl" data-play="' + side + '">' +
      '<button class="ch-pbtn' + (busy ? ' act' : act) + '" data-play="' + side + '"' + (busy ? ' style="font-size:10px;letter-spacing:.5px"' : '') + '>' +
      (on ? '<svg viewBox="0 0 24 24" width="9" height="9" fill="currentColor"><rect x="6.5" y="6.5" width="11" height="11" rx="2"/></svg>'
          : busy ? '···'
          : '<svg viewBox="0 0 24 24" width="10" height="10" fill="currentColor"><path d="M8 5.5l11 6.5-11 6.5z"/></svg>') +
      '</button>' +
      '<div class="ch-trk"><i id="ch-trk-' + side + '"></i></div>' +
      '<span class="ch-t" dir="ltr" id="ch-t-' + side + '">' + p31Dur(meta.dur) + '</span></div>';
  } else {
    control = '<div class="ch-pl"><span class="ch-t" style="min-width:0">الصوت لسه بيترفع</span></div>';
  }
  var note = P31.note[side] || '';
  return '<div class="ch-side' + on + '"><div class="avatar big">' + esc((name || 'أ').charAt(0)) + '</div>' +
    '<b>' + esc(name) + '</b>' + control +
    '<div class="ch-note" data-note="' + side + '" style="font-size:9.5px;color:#ff9c9c;margin-top:4px;line-height:1.5;' +
    (note ? '' : 'display:none') + '">' + esc(note) + '</div></div>';
}

function p31CardHTML(ch) {
  var closed = p31Ms(ch.closeAt) && Date.now() > p31Ms(ch.closeAt);
  var v = P31.votes;
  var pa = v.total ? Math.round((v.a / v.total) * 100) : 0;
  var pb = v.total ? 100 - pa : 0;
  var h = '<div class="card ch-card">' +
    '<div class="row spread"><span class="ch-kick"><i></i> ' +
      (ch.status === 'announced' ? 'التحدي الأخير' : 'تحدي اليوم') + '</span>' +
      '<span class="tag">' + p31TypeName(ch.type) + '</span></div>' +
    '<div class="ch-duel">' + p31SideHTML(ch, 'a') +
      '<div class="ch-vs">VS</div>' + p31SideHTML(ch, 'b') + '</div>' +
    (ch.type === 'khatera'
      ? '<div class="ch-txt" id="ch-txt-a">' + esc(ch.aText || '') + '</div>' +
        '<div class="ch-txt" id="ch-txt-b">' + esc(ch.bText || '') + '</div>'
      : '');

  if (ch.status === 'announced') {
    var wname = ch.winner === 'b' ? (ch.bName || 'المتحدي التاني') : (ch.aName || 'المتحدي الأول');
    h += '<div class="ch-win">🏆 الفايز: ' + esc(wname) + '</div>';
  } else {
    h += '<div class="ch-clock" id="ch-clock">' + p31Left(p31Ms(ch.closeAt)) + '</div>';
  }

  if (!closed && ch.status !== 'announced') {
    var mineA = v.mine === 'a', mineB = v.mine === 'b';
    h += '<div class="ch-vrow">' +
      '<button class="ch-vote' + (mineA ? ' on' : (v.mine ? ' off' : '')) + '" data-vote="a">' +
        '<span class="ch-vc">' + (mineA ? '✓' : esc((ch.aName || 'أ').charAt(0))) + '</span> ' + esc(ch.aName || 'الأول') + '</button>' +
      '<button class="ch-vote' + (mineB ? ' on' : (v.mine ? ' off' : '')) + '" data-vote="b">' +
        '<span class="ch-vc">' + (mineB ? '✓' : esc((ch.bName || 'ب').charAt(0))) + '</span> ' + esc(ch.bName || 'التاني') + '</button>' +
      '</div>';
  }

  h += '<div class="ch-res">' +
    '<div class="ch-lab"><span>' + esc(ch.aName || 'الأول') + ' <b>' + ar(pa) + '٪</b></span>' +
      '<span><b>' + ar(pb) + '٪</b> ' + esc(ch.bName || 'التاني') + '</span></div>' +
    '<div class="ch-bar"><i class="a" style="width:' + pa + '%"></i><i class="b" style="width:' + pb + '%"></i></div>' +
    '<div class="ch-tot">' + (v.total
      ? ar(v.total) + ' صوت · ' + ar(v.a) + ' ل' + esc(ch.aName || 'الأول') + ' و' + ar(v.b) + ' ل' + esc(ch.bName || 'التاني')
      : (ch.status === 'announced' ? 'التحدي اتقفل' : 'مفيش أصوات لسه — دوس على اسم اللي عجبك')) + '</div>' +
    '</div>';

  h += '<button class="btn btn-gold" id="ch-sub">' +
    '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.7" ' +
    'stroke-linecap="round" stroke-linejoin="round"><path d="M20.5 11.6a8.4 8.4 0 0 1-12.6 7.3L3.5 20.4l1.6-4.2a8.4 8.4 0 1 1 15.4-4.6z"/>' +
    '<path d="M9 9.4c.4 2.4 2.2 4.2 4.6 4.6l1.2-1.5 1.8.7-.4 1.6c-2.9.5-6.3-2.9-5.8-5.8l1.6-.4.7 1.8L11.2 11"/></svg>' +
    ' ابعت مشاركتك على واتساب</button>' +
    '<div class="ch-tiny">اسمع الاتنين فوق · اضغط على الكارت لكل التفاصيل' +
      ' · <span style="opacity:.5;font-size:9px;letter-spacing:.5px">' + P31_BUILD + '</span></div>' +
    '</div>';
  return h;
}

function p31Bind() {
  var box = $('ch-box');
  if (!box) return;
  box.onclick = function (e) {
    var t = e.target;
    var pl = t.closest ? t.closest('[data-play]') : null;
    if (pl) { e.preventDefault(); p31PlayToggle(pl.getAttribute('data-play')); return; }
    var rd = t.closest ? t.closest('[data-read]') : null;
    if (rd) {
      e.preventDefault();
      var side = rd.getAttribute('data-read');
      var el = $('ch-txt-' + side);
      if (el) el.classList.toggle('show');
      return;
    }
    var nt = t.closest ? t.closest('[data-note]') : null;
    if (nt) { e.preventDefault(); p31Page(); return; }
    var vt = t.closest ? t.closest('[data-vote]') : null;
    if (vt) { e.preventDefault(); p31Vote(vt.getAttribute('data-vote')); return; }
    if (t.closest && t.closest('#ch-sub')) { e.preventDefault(); p31Page(); return; }
    if (t.closest && t.closest('.ch-card') && P31.ch) { p31Page(); }
  };
  /* على الموبايل: لو الإصبع اتحرك شوية، المتصفح بيلغي الـclick عشان يعتبره سكرول،
     فالزرار يبان ميت. بنمسك touchend بنفسنا ونشغّل منه. */
  box.addEventListener('touchend', function (e) {
    var t = e.target;
    var pl = t && t.closest ? t.closest('[data-play]') : null;
    if (!pl) return;
    var now = Date.now();
    if (P31.lastTouch && now - P31.lastTouch < 800) return;
    P31.lastTouch = now;
    if (e.cancelable) e.preventDefault();
    p31PlayToggle(pl.getAttribute('data-play'));
  }, { passive: false });
}

/* ---------------- الصوت ---------------- */
/* نغمة ساكنة قصيرة: بنشغّلها في نفس اللمسة عشان نحجز صلاحية التشغيل على العنصر */
var P31_SILENT = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=';

function p31El(side) {
  var a = P31.audio[side];
  if (a && a.el) return a;
  var el = new Audio();
  el.preload = 'auto';
  el.setAttribute('playsinline', '');
  el.addEventListener('timeupdate', p31TickProgress);
  el.addEventListener('ended', function () { if (P31.playing === side) p31Stop(); });
  el.addEventListener('error', function () {
    var b = P31.audio[side];
    if (b && b.url) p31Fail(side, 'الملف مش قابل للتشغيل — اسمعه من صفحة التحدي');
  });
  el.addEventListener('loadedmetadata', function () {
    var b = P31.audio[side];
    if (b && el.duration) b.dur = el.duration;
    p31TickProgress();
  });
  var meta = P31.ch && P31.ch[side + 'Audio'];
  P31.audio[side] = { el: el, url: null, blob: null, dur: (meta && meta.dur) || 0, loading: false, waiting: [] };
  return P31.audio[side];
}

function p31Fail(side, msg) {
  var a = P31.audio[side];
  if (a) a.loading = false;
  if (P31.prog) P31.prog[side] = null;
  if (P31.want === side) P31.want = null;
  if (P31.playing === side) {
    if (a && a.el) { try { a.el.pause(); } catch (e) {} }
    P31.playing = null;
  }
  p31ClockReset(side);
  P31.note[side] = msg;
  toast(msg);
  p31Paint();
}

/* تنزيل الأجزاء وبناء الملف. cb(err) بيتنادى مرة واحدة في الآخر */
function p31Load(side, cb) {
  var a = p31El(side);
  var meta = P31.ch && P31.ch[side + 'Audio'];
  if (!meta || !meta.chunks) { if (cb) cb('مفيش ملف صوت'); p31Fail(side, 'مفيش ملف صوت للتحدي ده'); return; }
  if (a.url) { if (cb) cb(null); return; }
  if (a.loading) { if (cb) a.waiting.push(cb); return; }
  a.loading = true;
  a.waiting = cb ? [cb] : [];
  P31.note[side] = null;
  P31.prog[side] = 'بنزّل الصوت…';
  p31Clock(side, P31.prog[side]);
  var parts = new Array(meta.chunks), left = meta.chunks, fails = 0;
  var guard = setTimeout(function () {
    if (!a.url && a.loading) { p31Fail(side, 'النت بطيء والملف مش نزل — جرّب تاني'); }
  }, 60000);
  function finish() {
    clearTimeout(guard);
    a.loading = false;
    var missing = fails > 0, j;
    for (j = 0; j < parts.length; j++) if (!parts[j]) missing = true;
    var cbs = a.waiting || []; a.waiting = [];
    if (missing) {
      P31.prog[side] = null;
      cbs.forEach(function (fn) { try { fn('الصوت مش قادر ينزل — جرّب تاني'); } catch (e) {} });
      p31Fail(side, 'الصوت مش قادر ينزل — جرّب تاني');
      return;
    }
    var total = 0, i;
    for (i = 0; i < parts.length; i++) total += parts[i].length;
    var all = new Uint8Array(total), off = 0;
    for (i = 0; i < parts.length; i++) { all.set(parts[i], off); off += parts[i].length; }
    a.blob = new Blob([all], { type: meta.mime || 'audio/mpeg' });
    a.url = URL.createObjectURL(a.blob);
    a.el.src = a.url;
    P31.prog[side] = null;
    p31ClockReset(side);
    cbs.forEach(function (fn) { try { fn(null); } catch (e) {} });
  }
  function step(bad) {
    if (bad) fails++;
    var got = 0;
    for (var k = 0; k < parts.length; k++) if (parts[k]) got++;
    P31.prog[side] = 'بنزّل ' + ar(got) + '/' + ar(meta.chunks);
    p31Clock(side, P31.prog[side]);
    if (--left === 0) finish();
  }
  for (var i = 0; i < meta.chunks; i++) {
    (function (idx) {
      db.collection('challenges').doc(P31.ch.id).collection('audio').doc(side + '_' + idx).get()
        .then(function (d) {
          if (d.exists) {
            var o = d.data() || {};
            if (o.b && o.b.toUint8Array) parts[idx] = o.b.toUint8Array();
          }
          step(false);
        }, function () { step(true); });
    })(i);
  }
}

function p31PlayNow(side) {
  var a = p31El(side);
  P31.playing = side;
  try { a.el.currentTime = 0; } catch (e) {}
  var pr = a.el.play();
  if (pr && pr.catch) pr.catch(function (e) {
    var blocked = e && (e.name === 'NotAllowedError' || e.name === 'NotSupportedError');
    P31.playing = null;
    p31Fail(side, blocked ? 'المتصفح منع التشغيل — دوس تاني أو اسمعه من صفحة التحدي'
                          : 'مش قادر أشغّل الصوت — اسمعه من صفحة التحدي');
  });
  if (P31.timer) clearInterval(P31.timer);
  P31.timer = setInterval(p31TickProgress, 250);
  p31Paint();
}

function p31PlayToggle(side) {
  if (P31.playing === side) { p31Stop(); return; }
  p31Stop();
  var a = p31El(side);
  P31.note[side] = null;
  if (a.url) { p31PlayNow(side); return; }
  P31.want = side;
  /* جوه نفس اللمسة: نشغّل نغمة ساكنة على نفس العنصر، فالمتصفح يفتكر إن التشغيل
     ده بإذن المستخدم، وبعدين نستبدل المصدر بالملف الحقيقي ونشغّل تاني. */
  try { a.el.src = P31_SILENT; } catch (e) {}
  var p0 = a.el.play();
  if (p0 && p0.catch) p0.catch(function () {});
  p31Load(side, function (err) {
    if (err) return;
    if (P31.want !== side) return;
    P31.want = null;
    p31PlayNow(side);
  });
  p31Paint();
}

function p31Stop() {
  if (P31.playing) {
    var a = P31.audio[P31.playing];
    if (a && a.el) { try { a.el.pause(); a.el.currentTime = 0; } catch (e) {} }
  }
  P31.playing = null;
  if (P31.timer) { clearInterval(P31.timer); P31.timer = null; }
  p31Paint();
}

function p31TickProgress() {
  var side = P31.playing;
  var clock = $('ch-clock');
  if (clock && P31.ch) clock.textContent = p31Left(p31Ms(P31.ch.closeAt));
  if (!side) return;
  var a = P31.audio[side];
  if (!a || !a.el) return;
  var dur = a.el.duration || a.dur || 0;
  var cur = a.el.currentTime || 0;
  var trk = $('ch-trk-' + side);
  if (trk && dur) trk.style.width = Math.min(100, (cur / dur) * 100) + '%';
  var t = $('ch-t-' + side);
  if (t) t.textContent = p31Dur(cur);
}

/* ---------------- التصويت ---------------- */
function p31Vote(side) {
  var ch = P31.ch;
  if (!ch) return;
  if (!state.uid) { toast('سجّل دخول الأول عشان تصوّت'); return; }
  if (ch.status === 'announced') { toast('التحدي ده اتقفل'); return; }
  if (p31Ms(ch.closeAt) && Date.now() > p31Ms(ch.closeAt)) { toast('التصويت قفل'); return; }
  if (P31.votes.mine) { toast('انت صوّت في التحدي ده خلاص'); return; }
  var btn = document.querySelector('.ch-vote[data-vote="' + side + '"]');
  if (btn) btn.classList.add('on');
  db.collection('challenges').doc(ch.id).collection('votes').doc(state.uid)
    .set({ choice: side, uid: state.uid, at: FS.serverTimestamp() })
    .then(function () { toast('تم تسجيل صوتك ✓'); })
    .catch(function (e) {
      p31Paint();
      toast(authErrText(e));
    });
}

/* ---------------- صفحة التحدي ---------------- */
function p31Page() {
  var ch = P31.ch;
  if (!ch) return;
  var o = $('ch-pg');
  if (!o) {
    o = document.createElement('div');
    o.id = 'ch-pg';
    o.className = 'ch-ov';
    document.body.appendChild(o);
  }
  var type = p31TypeName(ch.type);
  o.innerHTML =
    '<div class="ch-top"><b>تحدي اليوم</b><button class="btn btn-ghost btn-sm" id="ch-pg-x">رجوع</button></div>' +
    '<div class="ch-body">' +
      '<div class="card" style="background:linear-gradient(160deg,#221c0e,#1C1C26 70%);border:1px solid rgba(212,175,55,.3)">' +
        '<div class="row spread"><span class="ch-kick" style="font-size:16px"><i></i> ' +
          esc(ch.aName || 'الأول') + ' × ' + esc(ch.bName || 'التاني') + '</span>' +
          '<span class="tag">' + type + '</span></div>' +
        '<div class="ch-tot" style="margin-top:8px">' + p31Left(p31Ms(ch.closeAt)) + '</div>' +
      '</div>' +
      '<div class="card" style="padding:12px 14px">' +
        '<div style="font-family:Amiri,serif;font-size:15px;color:var(--gold);margin-bottom:8px">اسمع التحدي</div>' +
        '<div id="ch-pg-play"></div>' +
        '<div class="ch-tiny" style="margin-top:4px">المشغل ده بيشتغل جوه الصفحة — لو زرار الكارت مش شغال، استخدمه</div>' +
      '</div>' +
      '<div class="card" style="border:1.4px solid rgba(212,175,55,.45);background:linear-gradient(170deg,#221c0e,#1C1C26 65%)">' +
        '<div style="font-family:Amiri,serif;font-size:17px;color:var(--gold)">ابعت مشاركتك في تحدي النهارده</div>' +
        '<div class="ch-step"><i>١</i><span>لو <b style="color:#E8CF7A">شعر</b>: ابعت <b style="color:#E8CF7A">اسمك</b> + ' +
          '<b style="color:#E8CF7A">القصيدة بصوتك في ملف صوتي</b>.</span></div>' +
        '<div class="ch-step"><i>٢</i><span>ولو <b style="color:#E8CF7A">خاطرة</b>: ابعت <b style="color:#E8CF7A">اسمك</b> + ' +
          '<b style="color:#E8CF7A">الخاطرة مكتوبة</b>.</span></div>' +
        '<div class="ch-step"><i>٣</i><span>كل ده على <b style="color:#E8CF7A">واتساب</b> — اختار مؤسس من التلاتة اللي تحت.</span></div>' +
        '<div class="ch-flab">تواصل مع المؤسسين</div>' +
        p31FoundersRow('مشاركتي في تحدي أثر — اسمي: ') +
        '<div class="ch-tiny">الزرار بيفتحلك شات المؤسس على طول · من غير ما رقم حد يظهر</div>' +
        '<div class="ch-tiny">وعايز تنضم للتحدي؟ ابعت لنفس المؤسس واكتب «عايز أنضم».</div>' +
      '</div>' +
      '<div class="card" style="padding:12px 14px"><div class="row spread" style="font-size:11px;color:var(--muted);font-weight:600">' +
        '<span>آخر ميعاد لاستلام المشاركات</span><span style="color:#E8CF7A">' +
        (p31Ms(ch.closeAt) ? p31When(p31Ms(ch.closeAt)) : '—') + '</span></div></div>' +
      '<div class="ch-tiny">التحدي بيتغير كل يوم · تحدي جديد بين اتنين</div>' +
    '</div>';
  o.classList.add('show');
  $('ch-pg-x').onclick = function () { o.classList.remove('show'); };

  /* مشغل احتياطي: مشغل الصوت الأصلي في المتصفح (زرار تشغيل من المتصفح نفسه) */
  var box = $('ch-pg-play');
  if (box && ch.type === 'poem') {
    ['a', 'b'].forEach(function (side) {
      var meta = ch[side + 'Audio'];
      if (!meta || !meta.chunks) return;
      var nm = side === 'a' ? (ch.aName || 'الأول') : (ch.bName || 'التاني');
      var row = document.createElement('div');
      row.style.cssText = 'margin-bottom:8px';
      row.innerHTML = '<button class="btn btn-ghost btn-sm" style="width:100%" data-pgplay="' + side + '">جهّز صوت ' +
        esc(nm) + ' (' + p31Dur(meta.dur) + ')</button><div id="ch-pg-a-' + side + '"></div>';
      box.appendChild(row);
    });
    box.onclick = function (e) {
      var b = e.target.closest ? e.target.closest('[data-pgplay]') : null;
      if (!b || b.disabled) return;
      var side = b.getAttribute('data-pgplay');
      var label = b.textContent;
      b.disabled = true;
      b.textContent = 'بنزّل الصوت…';
      p31Load(side, function (err) {
        b.disabled = false;
        b.textContent = label;
        if (err) { b.textContent = 'مش قادر ينزّل — جرّب تاني'; return; }
        var a2 = P31.audio[side];
        var slot = $('ch-pg-a-' + side);
        if (slot && a2 && a2.url) {
          b.style.display = 'none';
          slot.innerHTML = '<audio controls preload="auto" src="' + a2.url + '" style="width:100%;margin-top:2px"></audio>' +
            '<a href="' + a2.url + '" target="_blank" rel="noopener" class="ch-tiny" ' +
            'style="display:inline-block;margin-top:7px;color:var(--gold);text-decoration:none">أو افتح الصوت في تاب جديد</a>';
        }
      });
    };
  }
}

function p31When(ms) {
  var d = new Date(ms);
  var h = d.getHours(), m = d.getMinutes();
  var ap = h >= 12 ? 'م' : 'ص';
  var hh = h % 12; if (!hh) hh = 12;
  return ar(d.getDate()) + '/' + ar(d.getMonth() + 1) + ' · ' + ar(hh) + ':' + (m < 10 ? '٠' + ar(m) : ar(m)) + ' ' + ap;
}

/* ---------------- شريط قناة واتساب فوق في الرئيسية ---------------- */
function p31Channel() {
  var home = $('s-home');
  if (!home) return;
  var old = $('menu-channel');
  if (old) old.style.display = 'none';
  if ($('ch-chan')) return;
  var bar = home.querySelector('.topbar');
  if (!bar) return;
  var a = document.createElement('a');
  a.id = 'ch-chan';
  a.className = 'ch-chan';
  a.href = P31_CHAN;
  a.target = '_blank';
  a.rel = 'noopener';
  a.innerHTML = '<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" ' +
    'stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M20.5 11.6a8.4 8.4 0 0 1-12.6 7.3L3.5 20.4l1.6-4.2a8.4 8.4 0 1 1 15.4-4.6z"/>' +
    '<path d="M9 9.4c.4 2.4 2.2 4.2 4.6 4.6l1.2-1.5 1.8.7-.4 1.6c-2.9.5-6.3-2.9-5.8-5.8l1.6-.4.7 1.8L11.2 11"/></svg>' +
    '<span>خش قناتنا على واتساب</span>';
  var word = bar.querySelector('.wordmark');
  if (word && word.nextSibling) bar.insertBefore(a, word.nextSibling);
  else bar.appendChild(a);
}


/* ============================================================
   أثر · إعلان المؤسس — كارت دهبي بيظهر لكل الأعضاء ١٠ ثواني
   meta/broadcast        = { id, text, link, btn, at, by }
   broadcast_seen/{key}  = { bid, uid, at }   key = bid + '_' + uid
   ============================================================ */
var P38 = { bid: null, timer: null, busy: false };

(function p38CSS() {
  if ($('p38-style')) return;
  var st = document.createElement('style');
  st.id = 'p38-style';
  st.textContent =
    '.p38c{border-radius:18px;padding:1.6px;background:linear-gradient(160deg,#D4AF37,#7a6420 55%,#D4AF37);margin:10px 12px 4px}' +
    '.p38c .in{border-radius:17px;background:linear-gradient(165deg,#2A2311,#1C1C26 70%);padding:13px 14px 12px}' +
    '.p38c .kick{display:flex;align-items:center;gap:7px;font-family:Cairo,sans-serif;font-size:10.5px;letter-spacing:.4px;color:#E8CF7A;font-weight:700}' +
    '.p38c .kick i{width:6px;height:6px;border-radius:50%;background:#D4AF37;box-shadow:0 0 0 3px rgba(212,175,55,.18)}' +
    '.p38c .m{font-family:Amiri,serif;font-size:15.5px;line-height:1.85;color:#F5F1E6;margin:7px 0 11px;white-space:pre-wrap;word-break:break-word}' +
    '.p38c .row{display:flex;gap:8px;align-items:center}' +
    '.p38c .b1{flex:1;display:flex;align-items:center;justify-content:center;gap:7px;background:#D4AF37;color:#14110A;' +
      'border-radius:12px;padding:10px;font-family:Cairo,sans-serif;font-weight:700;font-size:13px;text-decoration:none}' +
    '.p38c .x{width:38px;height:38px;border-radius:12px;border:1px solid rgba(212,175,55,.35);display:grid;place-items:center;' +
      'color:#B9AE93;background:none;font-family:Cairo,sans-serif;font-size:14px}' +
    '.p38c .x.wide{width:100%;height:38px;font-size:12.5px}' +
    '.p38c .prog{display:flex;align-items:center;gap:7px;margin-top:9px;font-family:Cairo,sans-serif;font-size:9.5px;color:#8a8478}' +
    '.p38c .prog .t{flex:1;height:2px;background:rgba(212,175,55,.2);border-radius:2px;overflow:hidden}' +
    '.p38c .prog .t i{display:block;height:100%;width:100%;background:#D4AF37;animation:p38drain 10s linear forwards}' +
    '@keyframes p38drain{from{width:100%}to{width:0%}}' +
    '.p38c .note{font-family:Cairo,sans-serif;font-size:9.5px;color:#7d776b;margin-top:7px;text-align:center}' +
    '.p38s{position:fixed;inset:0;z-index:392;background:rgba(5,5,7,.62);display:none;align-items:flex-end}' +
    '.p38s.on{display:flex}' +
    '.p38s .bx{width:100%;max-height:94vh;overflow-y:auto;background:#101014;border-radius:22px 22px 0 0;' +
      'border-top:1px solid rgba(212,175,55,.45);padding:14px 15px 26px}' +
    '.p38s .hd{display:flex;align-items:center;justify-content:space-between;margin-bottom:12px}' +
    '.p38s .hd b{font-family:Amiri,serif;font-size:19px;color:#D4AF37}' +
    '.p38s .lab{font-family:Cairo,sans-serif;font-size:11.5px;color:#9a9488;font-weight:700;margin:12px 0 6px}' +
    '.p38s textarea,.p38s input{width:100%;box-sizing:border-box;background:#1A1A22;border:1px solid #2c2c36;border-radius:14px;' +
      'padding:11px 12px;font-family:Cairo,sans-serif;font-size:13px;line-height:1.9;color:#F2EFE6;resize:none}' +
    '.p38s input{direction:ltr;text-align:left}' +
    '.p38s .cnt{font-family:Cairo,sans-serif;font-size:10px;color:#6f6a60;text-align:left;margin-top:5px}' +
    '.p38s .hint{font-family:Cairo,sans-serif;font-size:10.5px;color:#6f6a60;margin-top:6px;line-height:1.7}' +
    '.p38s .warn{display:flex;gap:8px;align-items:flex-start;background:rgba(212,175,55,.08);border:1px solid rgba(212,175,55,.35);' +
      'border-radius:14px;padding:10px 12px;margin-top:14px;font-family:Cairo,sans-serif;font-size:11.5px;line-height:1.8;color:#D9CFAF}' +
    '.p38s .prevlab{font-family:Cairo,sans-serif;font-size:10.5px;color:#8a8478;margin:16px 0 7px;text-align:center}' +
    '.p38s .send{width:100%;margin-top:16px;background:#D4AF37;color:#14110A;border:none;border-radius:14px;padding:14px;' +
      'font-family:Cairo,sans-serif;font-weight:800;font-size:14px}' +
    '.p38s .send[disabled]{opacity:.6}' +
    '.p38s .lk{margin-top:12px;text-align:center;font-family:Cairo,sans-serif;font-size:11.5px;color:#8a8478;' +
      'text-decoration:underline;text-underline-offset:3px}' +
    '.p38s .it{display:flex;align-items:center;gap:10px;padding:9px 2px;border-bottom:1px solid #202028;font-family:Cairo,sans-serif}' +
    '.p38s .av{width:32px;height:32px;border-radius:50%;background:rgba(212,175,55,.15);border:1px solid rgba(212,175,55,.45);' +
      'color:#E8CF7A;display:grid;place-items:center;font-size:12px;font-weight:700;flex:0 0 auto}' +
    '.p38s .nm{flex:1;font-size:13px;color:#F2EFE6}' +
    '.p38s .tm{font-size:10.5px;color:#8a8478}' +
    '.p38s .kpi{display:flex;gap:8px;margin:10px 0 14px}' +
    '.p38s .kpi div{flex:1;background:#1B1B23;border:1px solid #2a2a33;border-radius:14px;padding:10px 6px;text-align:center;font-family:Cairo,sans-serif}' +
    '.p38s .kpi b{display:block;font-family:Amiri,serif;font-size:19px;color:#F5F1E6}' +
    '.p38s .kpi span{font-size:10px;color:#8a8478}';
  document.head.appendChild(st);
})();

/* لينك آمن: http/https بس، ولو كتب الدومين لوحده بنكمّل https */
function p38Link(v) {
  var u = String(v || '').trim().slice(0, 300);
  if (!u) return '';
  if (!/^https?:\/\//i.test(u)) {
    if (/^[a-z0-9-]+(\.[a-z0-9-]+)+(\/|$)/i.test(u)) u = 'https://' + u;
    else return '';
  }
  return /^https?:\/\/[^\s<>"']+$/i.test(u) ? u : '';
}

function p38Hide() {
  if (P38.timer) { clearTimeout(P38.timer); P38.timer = null; }
  var c = $('p38-card');
  if (c && c.parentNode) c.parentNode.removeChild(c);
}

/* الكارت اللي بيشوفه العضو */
/* كلام الزرار: اللي كتبه المؤسس، ولو سابه فاضي «افتح اللينك» */
var P38_ARROW = '<svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2.1" ' +
  'stroke-linecap="round" stroke-linejoin="round"><path d="M7 17 17 7"/><path d="M9 7h8v8"/></svg>';

/* شكل الكارت — نفس الماركب للعضو وللمعاينة */
function p38CardHTML(d, prev) {
  var link = p38Link(d.link);
  var lbl = String(d.btn || '').trim().slice(0, 24) || 'افتح اللينك';
  var row;
  if (link && prev) {
    row = '<div class="row"><span class="b1">' + esc(lbl) + P38_ARROW + '</span><span class="x">✕</span></div>';
  } else if (link) {
    row = '<div class="row"><a class="b1" href="' + esc(link) + '" target="_blank" rel="noopener">' + esc(lbl) +
      P38_ARROW + '</a><button class="x" id="p38-x">✕</button></div>';
  } else if (prev) {
    row = '<div class="row"><span class="x wide">تم</span></div>';
  } else {
    row = '<div class="row"><button class="x wide" id="p38-x">تم</button></div>';
  }
  return '<div class="in">' +
    '<div class="kick"><i></i> رسالة من المؤسس</div>' +
    '<div class="m">' + esc(d.text) + '</div>' + row +
    '<div class="prog"><span>بتختفي بعد ١٠ ثواني</span><span class="t"><i' +
      (prev ? ' style="animation:none;width:64%"' : '') + '></i></span></div>' +
    '<div class="note">المؤسس بيشوف مين شاف الإعلان</div>' +
    '</div>';
}

function p38Show(d) {
  var home = $('s-home');
  if (!home) return;
  var tb = home.querySelector('.topbar');
  if (!tb) return;
  p38Hide();
  var card = document.createElement('div');
  card.id = 'p38-card';
  card.className = 'p38c';
  card.innerHTML = p38CardHTML(d, false);
  tb.parentNode.insertBefore(card, tb.nextSibling);
  var x = $('p38-x');
  if (x) x.onclick = p38Hide;
  P38.timer = setTimeout(p38Hide, 10000);
  try {
    db.collection('broadcast_seen').doc(d.id + '_' + state.uid)
      .set({ bid: d.id, uid: state.uid, at: FS.serverTimestamp() }).catch(function () {});
  } catch (e) {}
}

/* قراءة الإعلان الحالي — مرة واحدة لكل عضو */
function p38Load() {
  if (!state.uid || !db) return;
  db.collection('meta').doc('broadcast').get().then(function (s) {
    if (!s || !s.exists) return;
    var d = s.data() || {};
    if (!d.id || !d.text) return;
    if (P38.bid === d.id) return;
    P38.bid = d.id;
    db.collection('broadcast_seen').doc(d.id + '_' + state.uid).get().then(function (r) {
      if (r && r.exists) return;
      p38Show(d);
    }).catch(function () { p38Show(d); });
  }).catch(function () {});
}

/* ---------------- شاشة المؤسس ---------------- */
function p38Sheet() {
  var o = $('p38-sheet');
  if (o) return o;
  o = document.createElement('div');
  o.id = 'p38-sheet';
  o.className = 'p38s';
  o.innerHTML = '<div class="bx" id="p38-box"></div>';
  document.body.appendChild(o);
  o.addEventListener('click', function (e) { if (e.target === o) o.classList.remove('on'); });
  return o;
}

function p38Compose() {
  var o = p38Sheet();
  var b = $('p38-box');
  b.innerHTML =
    '<div class="hd"><b>إعلان لكل الأعضاء</b><button id="p38-back" style="width:auto;padding:6px 12px;' +
      'border-radius:10px;border:1px solid #2c2c36;background:none;color:#8a8478;font-family:Cairo,sans-serif;font-size:12px">رجوع</button></div>' +
    '<div class="lab">نص الرسالة</div>' +
    '<textarea id="p38-tx" rows="4" maxlength="300"></textarea>' +
    '<div class="cnt" id="p38-cnt">٠ حرف من ٣٠٠</div>' +
    '<div class="lab">لينك (اختياري)</div>' +
    '<input id="p38-ln" inputmode="url" autocomplete="off">' +
    '<div class="hint">لازم يبدأ بـ http أو https — أي لينك تاني هيترفض.</div>' +
    '<div id="p38-btw" style="display:none">' +
      '<div class="lab">كلام الزرار (اختياري)</div>' +
      '<input id="p38-bt" maxlength="24" autocomplete="off">' +
      '<div class="hint">لو سيبته فاضي هيظهر «افتح اللينك».</div>' +
    '</div>' +
    '<div class="warn"><svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" ' +
      'stroke-linecap="round" stroke-linejoin="round" style="flex:0 0 auto;margin-top:3px"><path d="M3 11v2a1 1 0 0 0 1 1h2l4 3V7L6 10H4a1 1 0 0 0-1 1z"/>' +
      '<path d="M13 8a4 4 0 0 1 0 8"/><path d="M16 5.5a8 8 0 0 1 0 13"/></svg>' +
      '<div>هتظهر لكل الأعضاء <b style="color:#E8CF7A">١٠ ثواني</b> فوق الشاشة الرئيسية أول ما يفتحوا التطبيق، مرة واحدة لكل عضو.</div></div>' +
    '<div class="prevlab">معاينة زي ما هتظهر للأعضاء</div>' +
    '<div id="p38-prev"></div>' +
    '<button class="send" id="p38-send">انشر لكل الأعضاء</button>' +
    '<div class="lk" id="p38-seenlink">مين شاف آخر إعلان</div>';
  o.classList.add('on');
  $('p38-back').onclick = function () { o.classList.remove('on'); };
  var tx = $('p38-tx'), ln = $('p38-ln'), bt = $('p38-bt');
  function paint() {
    var t = tx.value.trim();
    $('p38-cnt').textContent = ar(t.length) + ' حرف من ٣٠٠';
    $('p38-btw').style.display = p38Link(ln.value) ? '' : 'none';
    $('p38-prev').innerHTML = !t
      ? '<div class="hint" style="text-align:center;margin:4px 0 2px">هيظهر هنا أول ما تكتب الرسالة</div>'
      : '<div class="p38c" style="margin:0">' +
          p38CardHTML({ text: t, link: ln.value, btn: bt.value }, true) + '</div>';
  }
  tx.oninput = paint;
  ln.oninput = paint;
  bt.oninput = paint;
  paint();
  $('p38-seenlink').onclick = function () {
    db.collection('meta').doc('broadcast').get().then(function (s) {
      if (!s.exists || !s.data().id) { toast('لسه مفيش إعلان اتبعت'); return; }
      p38Seen(s.data().id);
    }).catch(function () { toast('تعذّر التحميل'); });
  };
  $('p38-send').onclick = function () {
    if (P38.busy) return;
    var t = tx.value.trim();
    var raw = ln.value.trim();
    if (t.length < 2) { toast('اكتب نص الرسالة الأول'); return; }
    if (t.length > 300) { toast('الرسالة طويلة — ٣٠٠ حرف بالكتير'); return; }
    if (raw && !p38Link(raw)) { toast('اللينك مش مظبوط — لازم يبدأ بـ http أو https'); return; }
    var id = 'b' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    var btn = $('p38-send');
    P38.busy = true; btn.disabled = true; btn.textContent = 'بنشر…';
    db.collection('meta').doc('broadcast').set({
      id: id, text: t, link: p38Link(raw),
      btn: p38Link(raw) ? bt.value.trim().slice(0, 24) : '',
      at: FS.serverTimestamp(), by: state.uid
    }).then(function () {
      P38.busy = false; btn.disabled = false; btn.textContent = 'انشر لكل الأعضاء';
      P38.bid = id;
      toast('الإعلان اتنشر لكل الأعضاء ✓');
      p38Seen(id);
    }).catch(function (e) {
      P38.busy = false; btn.disabled = false; btn.textContent = 'انشر لكل الأعضاء';
      toast(authErrText(e));
    });
  };
}

/* مين شاف الإعلان */
function p38Seen(bid) {
  var o = p38Sheet();
  var b = $('p38-box');
  b.innerHTML = '<div class="hd"><b>مين شاف الإعلان</b><button id="p38-back2" style="width:auto;padding:6px 12px;' +
    'border-radius:10px;border:1px solid #2c2c36;background:none;color:#8a8478;font-family:Cairo,sans-serif;font-size:12px">رجوع</button></div>' +
    '<div id="p38-seenbox"><div class="spinner" style="margin:24px auto"></div></div>';
  o.classList.add('on');
  $('p38-back2').onclick = p38Compose;
  db.collection('broadcast_seen').where('bid', '==', bid).get().then(function (s) {
    var rows = [];
    s.forEach(function (d) { var v = d.data() || {}; if (v.uid) rows.push(v); });
    rows.sort(function (a, b2) {
      var x = (a.at && a.at.seconds) || 0, y = (b2.at && b2.at.seconds) || 0;
      return y - x;
    });
    var names = {};
    var jobs = rows.slice(0, 60).map(function (r) {
      return db.collection('users').doc(r.uid).get().then(function (u) {
        if (u && u.exists) names[r.uid] = u.data().name || u.data().username || '';
      }).catch(function () {});
    });
    Promise.all(jobs).then(function () {
      var h = '<div class="kpi"><div><b>' + ar(rows.length) + '</b><span>شافوا</span></div></div>';
      h += rows.length
        ? rows.slice(0, 60).map(function (r) {
            var n = names[r.uid] || 'عضو';
            var when = r.at && r.at.seconds ? timeAgo(r.at) : '';
            return '<div class="it"><div class="av">' + esc(String(n).charAt(0)) + '</div>' +
              '<div class="nm">' + esc(n) + '</div><div class="tm">' + esc(when) + '</div></div>';
          }).join('')
        : '<div class="empty">لسه محد شاف الإعلان.</div>';
      if (rows.length > 60) h += '<div class="hint" style="text-align:center;padding-top:10px">و' + ar(rows.length - 60) + ' كمان</div>';
      $('p38-seenbox').innerHTML = h;
    });
  }).catch(function () { $('p38-seenbox').innerHTML = '<div class="empty">تعذّر التحميل.</div>'; });
}

/* زرار المؤسس في قائمة الملف */
function p38Menu() {
  var box = document.querySelector('#menu-sheet .sheetbox');
  if (!box || box.querySelector('#p38-menu')) return;
  if (typeof role !== 'function' || role() !== 'founder') return;
  var b = document.createElement('button');
  b.id = 'p38-menu';
  b.textContent = 'إعلان للأعضاء';
  var close = box.querySelector('#menu-close');
  if (close) box.insertBefore(b, close); else box.appendChild(b);
  b.onclick = function () {
    var ms = $('menu-sheet'); if (ms) ms.classList.remove('show');
    p38Compose();
  };
}

(function p38Boot() {
  var tries = 0;
  var t = setInterval(function () {
    tries++;
    if (state.uid && db) {
      clearInterval(t);
      p38Load();
      p38Menu();
      var ms = $('menu-sheet');
      if (ms && !ms.__p38) {
        ms.__p38 = true;
        new MutationObserver(function () {
          if (ms.classList.contains('show')) p38Menu();
        }).observe(ms, { attributes: true, attributeFilter: ['class'] });
      }
    } else if (tries > 60) clearInterval(t);
  }, 500);
})();


/* ============================================================
   أثر · الأرقام تبان لصاحبها بس + الإشعار بيفتح مكانه
   ١) عدد المشاهدات والتفاعل: صاحب المنشور هو اللي بيشوفه،
      أي عضو تاني مبيشوفش الأرقام (لا في استكشاف ولا في الرئيسية
      ولا في الملف ولا في صفحة المنشور).
   ٢) دوس على أي إشعار يوديك على مكانه: رسالة → الشات مع الشخص،
      تفاعل/تعليق → المنشور نفسه، متابعة → ملفه.
   ============================================================ */
var P37 = { notifs: [] };

/* ---------------- ١) الأرقام لصاحب المنشور بس ---------------- */
(function p37Counts() {
  if (typeof postCardHTML === 'function') {
    var p37Card0 = postCardHTML;
    postCardHTML = function (p, full) {
      var h = p37Card0.apply(null, arguments);
      if (!p || !h || p.uid === state.uid) return h;
      // شيل رقم كل تفاعل من أزرار التفاعل
      h = h.replace(/<button class="react-btn[\s\S]*?<\/button>/g, function (m) {
        return m.replace(/\s*<b>[\s\S]*?<\/b>/, '');
      });
      // شيل رقم التعليقات
      h = h.replace(/💬\s*[\d\u0660-\u0669\u06F0-\u06F9]+/g, '💬 تعليقات');
      return h;
    };
  }
})();

/* صفوف الاستكشاف: «N قراءة» تبان لصاحب العمل بس */
(function p37Shelf() {
  if (typeof p4PaintShelves !== 'function') return;
  var p37Shelf0 = p4PaintShelves;
  p4PaintShelves = function () {
    p37Shelf0.apply(null, arguments);
    var box = $('p4-shelves');
    if (!box) return;
    var by = {};
    (state.explorePosts || []).forEach(function (p) { by[p.id] = p; });
    var mins = box.querySelectorAll('.p4-mini');
    for (var i = 0; i < mins.length; i++) {
      var p = by[mins[i].getAttribute('data-openpost')];
      if (!p || p.uid === state.uid) continue;
      var v = mins[i].querySelector('.p4-views');
      if (v && v.parentNode) v.parentNode.removeChild(v);
    }
  };
})();

/* ---------------- ٢) الإشعارات ---------------- */
function p37NotifLine(n) {
  var nm = '<b>' + esc(n.fromName || 'حد') + '</b> ';
  if (n.type === 'like') return nm + 'أعجبه عملك' + (n.postTitle ? ' «' + esc(n.postTitle) + '»' : '');
  if (n.type === 'react') return nm + 'قال على عملك: «' + esc(n.text) + '»' + (n.postTitle ? ' — ' + esc(n.postTitle) : '');
  if (n.type === 'comment') return nm + 'علّق: «' + esc(n.text) + '»';
  if (n.type === 'follow') return nm + 'بدأ بمتابعتك';
  if (n.type === 'dm') {
    var t = String(n.text || '');
    if (!t) return nm + 'بعتلك رسالة';
    if (n.fromName && t.indexOf(n.fromName) === 0) return esc(t);
    return nm + 'بعتلك رسالة — ' + esc(t);
  }
  if (n.type === 'mod') return esc(n.text);
  return esc(n.text) || 'إشعار';
}

/* بندل العضو على المكان اللي هيوديه */
function p37Target(n) {
  if (!n) return '';
  if (n.type === 'dm') return 'افتح الشات';
  if (n.postId) return 'افتح العمل';
  if (n.fromUid) return 'افتح الملف';
  return '';
}

function p37Open(n) {
  if (!n) return;
  if (n.type === 'dm' && n.fromUid && typeof p5OpenChat === 'function') {
    p5OpenChat(n.fromUid, n.fromName);
    return;
  }
  if (n.postId) { go('post', n.postId); return; }
  if (n.fromUid) { go('user', n.fromUid); return; }
  toast('الإشعار ده مش مرتبط بحاجة');
}

function p37Notifs() {
  var box = $('notif-list');
  if (!box) return;
  box.innerHTML = '<div class="spinner"></div>';
  if (state.notifUnsub) state.notifUnsub();
  state.notifUnsub = db.collection('activity').where('toUid', '==', state.uid).limit(60)
    .onSnapshot(function (snap) {
      var arr = [];
      snap.forEach(function (d) { var o = d.data() || {}; o.id = d.id; arr.push(o); });
      arr.sort(function (a, b) {
        return ((b.createdAt && b.createdAt.seconds) || 0) - ((a.createdAt && a.createdAt.seconds) || 0);
      });
      if (!arr.length) {
        P37.notifs = [];
        box.innerHTML = '<div class="empty">مفيش إشعارات لسه.</div>';
        return;
      }
      P37.notifs = arr;
      box.innerHTML = arr.map(function (n, i) {
        var tgt = p37Target(n);
        return '<div class="card row p37-n' + (n.read ? '' : ' unread') + '" data-p37n="' + i + '" style="cursor:pointer">' +
          avatarHTML({ name: n.fromName, photoURL: n.fromPhoto }) +
          '<div class="grow">' +
            '<div style="font-size:14px">' + p37NotifLine(n) + '</div>' +
            '<div class="muted" style="font-size:12px">' + timeAgo(n.createdAt) +
              (tgt ? ' · <span style="color:var(--gold2)">' + tgt + '</span>' : '') + '</div>' +
          '</div>' +
          (n.read ? '' : '<span class="p37-dot" style="width:9px;height:9px;border-radius:50%;background:var(--gold);display:inline-block"></span>') +
          '</div>';
      }).join('');
    }, function (e) {
      box.innerHTML = '<div class="empty">' + esc(authErrText(e)) + '</div>';
    });
}
loadNotifs = p37Notifs;

document.addEventListener('click', function (e) {
  var el = e.target && e.target.closest ? e.target.closest('[data-p37n]') : null;
  if (!el) return;
  var n = P37.notifs[+el.getAttribute('data-p37n')];
  if (!n) return;
  e.preventDefault();
  e.stopPropagation();
  if (!n.read) {
    n.read = true;
    el.classList.remove('unread');
    var dot = el.querySelector('.p37-dot');
    if (dot) dot.style.display = 'none';
    try { db.collection('activity').doc(n.id).update({ read: true }).catch(function () {}); } catch (err) {}
  }
  p37Open(n);
}, true);


/* علامة إن النواة اتحمّلت — app-35 بيفحصها قبل ما يشتغل */
P31.core = true;
