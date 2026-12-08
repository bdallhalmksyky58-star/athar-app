/* ============================================================
   أثر | ATHAR — التحديات · الجزء 35 من 35 (الإدارة + التشغيل)
   لازم app-34.js يكون اتحمّل قبله. لو اتحمّل لوحده بيقف على طول
   ومش بيرسم أي حاجة ومش بيغير أي global.
   - التنسيقات (CSS)
   - إدارة التحديات من الإعدادات: نشر، رفع الصوت، إعلان الفايز
   - قائمة البروفايل + التشغيل (boot)
   آخر سطر في الملف: })();  ← لو مش موجود يبقى اللصق اتقطع.
   ============================================================ */

/* ---------------- التنسيقات ---------------- */
function p31CSS() {
  if ($('p31-style')) return;
  var st = document.createElement('style');
  st.id = 'p31-style';
  st.textContent =
    '.ch-card{position:relative;overflow:hidden;background:linear-gradient(165deg,#241d0c 0%,#1C1C26 62%);' +
      'border:1px solid rgba(212,175,55,.3);border-radius:16px;padding:15px;margin-bottom:13px}' +
    '.ch-kick{display:inline-flex;align-items:center;gap:7px;font-family:Amiri,serif;font-size:19px;' +
      'font-weight:700;color:#E8CF7A}' +
    '.ch-kick i{width:7px;height:7px;border-radius:50%;background:#D4AF37;box-shadow:0 0 0 3px rgba(212,175,55,.18)}' +
    '.ch-duel{display:flex;align-items:flex-start;justify-content:space-between;margin:14px 2px 10px}' +
    '.ch-side{display:flex;flex-direction:column;align-items:center;gap:7px;width:134px}' +
    '.ch-side b{font-size:13px;color:#F5F5ED}' +
    '.ch-side.on b{color:#E8CF7A}' +
    '.ch-side .avatar.big{width:64px;height:64px;font-size:30px}' +
    '.ch-side.on .avatar.big{box-shadow:0 0 0 3px #1C1C26,0 0 0 4.5px #D4AF37,0 0 24px rgba(212,175,55,.45)}' +
    '.ch-vs{margin-top:18px;width:44px;height:44px;border-radius:50%;border:1.3px solid rgba(212,175,55,.5);' +
      'background:#14141b;color:#E8CF7A;display:flex;align-items:center;justify-content:center;' +
      'font-size:13px;font-weight:800;letter-spacing:.5px}' +
    '.ch-pl{display:flex;align-items:center;gap:6px;width:100%;margin-top:1px}' +
    '.ch-pbtn{width:27px;height:27px;border-radius:50%;background:rgba(212,175,55,.13);border:1.2px solid rgba(212,175,55,.55);' +
      'color:#E8CF7A;display:flex;align-items:center;justify-content:center;flex:none;padding:0;cursor:pointer}' +
    '.ch-pbtn.act{background:#D4AF37;color:#15110a;border-color:#D4AF37}' +
    '.ch-trk{flex:1;height:4px;border-radius:99px;background:#2f2f3a;overflow:hidden}' +
    '.ch-trk i{display:block;height:100%;width:0;background:linear-gradient(90deg,#9A7420,#D4AF37);border-radius:99px}' +
    '.ch-t{font-size:9px;color:#9C9C8E;font-weight:700;direction:ltr;min-width:24px;text-align:left}' +
    '.ch-clock{display:flex;align-items:center;justify-content:center;gap:6px;font-size:11.5px;color:#E8CF7A;' +
      'background:rgba(212,175,55,.09);border:1px solid rgba(212,175,55,.18);border-radius:999px;' +
      'padding:6px 12px;margin:0 auto 11px;width:fit-content;font-weight:600}' +
    '.ch-vrow{display:flex;gap:9px;margin:0 0 11px}' +
    '.ch-vote{flex:1;display:flex;align-items:center;justify-content:center;gap:7px;background:#14141b;' +
      'border:1.4px solid rgba(212,175,55,.45);border-radius:12px;padding:9px 6px;color:#F5F5ED;' +
      'font-family:Cairo,sans-serif;font-size:12px;font-weight:700;cursor:pointer}' +
    '.ch-vote .ch-vc{width:21px;height:21px;border-radius:50%;background:#D4AF37;color:#15110a;flex:none;' +
      'display:flex;align-items:center;justify-content:center;font-family:Amiri,serif;font-size:11.5px;font-weight:700}' +
    '.ch-vote.on{background:#D4AF37;color:#15110a;border-color:#D4AF37}' +
    '.ch-vote.on .ch-vc{background:#15110a;color:#D4AF37}' +
    '.ch-vote.off{opacity:.45;border-color:#2b2b35}' +
    '.ch-res{margin:0 0 12px}' +
    '.ch-lab{display:flex;justify-content:space-between;font-size:10.5px;color:#9C9C8E;font-weight:700;margin-bottom:5px}' +
    '.ch-lab b{color:#E8CF7A;font-weight:800}' +
    '.ch-bar{height:7px;border-radius:99px;background:#2b2b35;overflow:hidden;display:flex}' +
    '.ch-bar i{display:block;height:100%}' +
    '.ch-bar i.a{background:linear-gradient(90deg,#9A7420,#D4AF37)}' +
    '.ch-bar i.b{background:#4a4a56}' +
    '.ch-tot{text-align:center;font-size:10px;color:#6f6f66;font-weight:600;margin-top:6px}' +
    '.ch-tiny{text-align:center;font-size:10px;color:#6f6f66;margin-top:9px;font-weight:600}' +
    '.ch-win{display:flex;align-items:center;justify-content:center;gap:8px;background:rgba(212,175,55,.12);' +
      'border:1px solid rgba(212,175,55,.45);border-radius:12px;padding:10px;margin-bottom:11px;' +
      'color:#E8CF7A;font-weight:800;font-size:13px}' +
    '.ch-txt{display:none;font-family:Amiri,serif;font-size:15px;line-height:2;color:#EDE9DC;' +
      'background:#14141b;border:1px solid #2b2b35;border-radius:12px;padding:10px 12px;margin-top:8px;' +
      'white-space:pre-wrap;text-align:right}' +
    '.ch-txt.show{display:block}' +
    /* صفحة التحدي وشاشة الإدارة */
    '.ch-ov{position:fixed;inset:0;background:var(--bg);z-index:392;display:none;flex-direction:column}' +
    '.ch-ov.show{display:flex}' +
    '.ch-top{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:14px 16px;' +
      'border-bottom:1px solid var(--line)}' +
    '.ch-top b{font-family:Amiri,serif;font-size:20px;color:var(--gold)}' +
    '.ch-body{flex:1;overflow-y:auto;padding:14px 16px 40px;-webkit-overflow-scrolling:touch}' +
    '.ch-step{display:flex;align-items:flex-start;gap:9px;font-size:12.5px;line-height:1.85;color:#DCD8CB;' +
      'font-weight:600;margin-top:9px}' +
    '.ch-step i{flex:none;width:17px;height:17px;border-radius:50%;background:rgba(212,175,55,.16);' +
      'color:#E8CF7A;font-style:normal;font-size:10px;font-weight:800;display:flex;align-items:center;' +
      'justify-content:center;margin-top:3px}' +
    '.ch-fl{font-size:11px;color:var(--muted);font-weight:700;margin:10px 2px 5px;display:block}' +
    '.ch-file{display:flex;align-items:center;gap:9px;background:var(--card2);border:1.2px solid var(--line);' +
      'border-radius:12px;padding:7px 10px}' +
    '.ch-file .n{font-size:11.5px;font-weight:700}' +
    '.ch-file .s{font-size:9.5px;color:var(--muted);font-weight:600;margin-top:1px}' +
    '.ch-up{display:flex;align-items:center;justify-content:center;gap:6px;border:1.2px dashed rgba(212,175,55,.45);' +
      'border-radius:11px;padding:9px;font-size:11px;color:#E8CF7A;font-weight:700;margin-top:6px;cursor:pointer}' +
    '.ch-req{display:flex;align-items:center;gap:9px;padding:9px 0;border-bottom:1px solid var(--line);font-size:12px}' +
    '.ch-req:last-child{border-bottom:none}' +
    '.ch-chan{display:inline-flex;align-items:center;gap:6px;border:1.2px solid rgba(212,175,55,.55);' +
      'background:rgba(212,175,55,.10);border-radius:999px;padding:6px 11px;color:var(--gold2);' +
      'font-size:10.5px;font-weight:700;text-decoration:none;white-space:nowrap}' +
    '.ch-chan svg{flex:none}';
  document.head.appendChild(st);
}

/* ---------------- الإدارة (المؤسسين) ---------------- */
function p31Manage() {
  if (typeof isFounder === 'function' && !isFounder()) { toast('الشاشة دي للمؤسسين بس'); return; }
  var o = $('ch-mg');
  if (!o) {
    o = document.createElement('div');
    o.id = 'ch-mg';
    o.className = 'ch-ov';
    document.body.appendChild(o);
  }
  var ch = P31.ch;
  var head = '<div class="ch-top"><b>إدارة التحديات</b><button class="btn btn-ghost btn-sm" id="ch-mg-x">رجوع</button></div>' +
    '<div class="ch-body">';
  var statusCard = '';
  if (ch) {
    var wname = ch.winner === 'b' ? ch.bName : ch.aName;
    if (ch.status === 'announced') {
      statusCard = '<div class="card" style="border:1.3px solid rgba(212,175,55,.4)">' +
        '<div style="font-family:Amiri,serif;font-size:15px;color:var(--gold)">التحدي اتقفل</div>' +
        '<div class="ch-tot" style="margin-top:5px">الفايز: ' + esc(wname || '—') + ' · ' + ar(P31.votes.total) + ' صوت</div>' +
        '</div>';
    } else {
      statusCard = '<div class="card" style="border:1.3px solid rgba(212,175,55,.4);background:linear-gradient(160deg,#221c0e,#1C1C26 70%)">' +
        '<div style="font-family:Amiri,serif;font-size:15px;color:var(--gold)">تحدي النهارده شغال</div>' +
        '<div class="ch-tot" style="margin-top:5px">' + esc(ch.aName || '') + ' × ' + esc(ch.bName || '') +
          ' · ' + ar(P31.votes.total) + ' صوت · ' + p31Left(p31Ms(ch.closeAt)) + '</div>' +
        '<div class="ch-fl">مين الفايز؟</div>' +
        '<div class="row" style="gap:8px">' +
          '<button class="btn btn-gold btn-sm" data-win="a" style="flex:1">' + esc(ch.aName || 'الأول') + '</button>' +
          '<button class="btn btn-gold btn-sm" data-win="b" style="flex:1">' + esc(ch.bName || 'التاني') + '</button>' +
        '</div>' +
        '<div class="ch-tiny">لما تدوس، التحدي بيتقفل واسم الفايز بيظهر فوق في الرئيسية</div>' +
        '</div>';
    }
  }
  o.innerHTML = head + statusCard +
    '<div class="card">' +
      '<div style="font-family:Amiri,serif;font-size:15px;color:var(--gold)">تحدي جديد</div>' +
      '<span class="ch-fl">النوع</span>' +
      '<div class="chips" id="ch-type"><button class="chip on" data-type="poem">قصيدة بصوت</button>' +
        '<button class="chip" data-type="khatera">خاطرة</button></div>' +
      '<span class="ch-fl">المتحدي الأول</span>' +
      '<input class="field" id="ch-an" placeholder="اسم المتحدي الأول" style="margin-bottom:6px">' +
      '<div id="ch-aud-a"></div>' +
      '<span class="ch-fl">المتحدي التاني</span>' +
      '<input class="field" id="ch-bn" placeholder="اسم المتحدي التاني" style="margin-bottom:6px">' +
      '<div id="ch-aud-b"></div>' +
      '<span class="ch-fl">التصويت بيقفل امتى</span>' +
      '<input class="field" id="ch-close" type="datetime-local" style="margin-bottom:4px">' +
      '<button class="btn btn-gold" id="ch-pub" style="margin-top:12px">انشر التحدي في الرئيسية</button>' +
      '<div class="ch-tiny" id="ch-pubnote">تحدي واحد كل يوم · بيظهر لكل الناس</div>' +
    '</div>' +
    '</div>';
  o.classList.add('show');
  $('ch-mg-x').onclick = function () { o.classList.remove('show'); };

  /* النوع */
  var type = 'poem';
  var typeBox = $('ch-type');
  typeBox.onclick = function (e) {
    var b = e.target.closest('[data-type]');
    if (!b) return;
    type = b.getAttribute('data-type');
    var all = typeBox.querySelectorAll('button');
    for (var i = 0; i < all.length; i++) all[i].classList.toggle('on', all[i] === b);
    p31Fields(type);
  };

  /* وقت الإقفال الافتراضي: النهارده ١١:٥٩ م */
  var cl = $('ch-close');
  var d = new Date();
  d.setHours(23, 59, 0, 0);
  if (d.getTime() < Date.now()) d.setDate(d.getDate() + 1);
  cl.value = p31LocalISO(d);

  p31Fields(type);
  $('ch-pub').onclick = function () { p31Publish(type); };

  o.onclick = function (e) {
    var w = e.target.closest ? e.target.closest('[data-win]') : null;
    if (w) { e.preventDefault(); p31Announce(w.getAttribute('data-win')); }
  };
}

function p31LocalISO(d) {
  var p = function (n) { return (n < 10 ? '0' : '') + n; };
  return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + 'T' + p(d.getHours()) + ':' + p(d.getMinutes());
}

/* حقول الصوت أو النص حسب النوع */
function p31Fields(type) {
  ['a', 'b'].forEach(function (side) {
    var box = $('ch-aud-' + side);
    if (!box) return;
    if (type === 'khatera') {
      box.innerHTML = '<textarea class="field" id="ch-tx-' + side + '" rows="3" ' +
        'placeholder="نص الخاطرة بتاعت ' + (side === 'a' ? 'الأول' : 'التاني') + '"></textarea>';
    } else {
      box.innerHTML = '<div id="ch-file-' + side + '"></div>' +
        '<label class="ch-up" for="ch-in-' + side + '">+ ارفع ملف الصوت</label>' +
        '<input type="file" id="ch-in-' + side + '" accept="audio/*" style="display:none">';
      $('ch-in-' + side).onchange = function (e) { p31Pick(side, e.target.files[0]); };
    }
  });
}

/* اختيار ملف صوت: بنقرأ المدة وبنحفظ الملف في الذاكرة */
var P31_FILES = { a: null, b: null };

function p31Pick(side, file) {
  if (!file) return;
  if (file.size > P31_MAXBYTES) { toast('الملف كبير — خليه أقل من ١٢ ميجا'); return; }
  P31_FILES[side] = file;
  var url = URL.createObjectURL(file);
  var el = new Audio();
  el.preload = 'metadata';
  el.src = url;
  el.addEventListener('loadedmetadata', function () {
    P31_FILES[side + 'Dur'] = el.duration || 0;
    var box = $('ch-file-' + side);
    if (box) {
      box.innerHTML = '<div class="ch-file"><div class="ch-pbtn" style="background:#D4AF37;color:#15110a;border-color:#D4AF37">' +
        '<svg viewBox="0 0 24 24" width="10" height="10" fill="currentColor"><path d="M8 5.5l11 6.5-11 6.5z"/></svg></div>' +
        '<div class="grow"><div class="n">' + esc(file.name) + '</div>' +
        '<div class="s">' + p31Dur(el.duration) + ' · ' + (Math.round(file.size / 1024) / 1024).toFixed(1) + ' ميجا</div></div>' +
        '<span style="color:#ff9c9c;font-weight:800;font-size:12px;cursor:pointer" id="ch-del-' + side + '">✕</span></div>';
      var del = $('ch-del-' + side);
      if (del) del.onclick = function () {
        P31_FILES[side] = null; P31_FILES[side + 'Dur'] = 0;
        var b2 = $('ch-file-' + side); if (b2) b2.innerHTML = '';
      };
    }
  });
}

/* رفع الأجزاء على Firestore */
function p31Upload(cid, side, file, onStep) {
  return new Promise(function (resolve, reject) {
    var reader = new FileReader();
    reader.onerror = function () { reject(new Error('مش قادر أقرا الملف')); };
    reader.onload = function () {
      var u8 = new Uint8Array(reader.result);
      var chunks = Math.ceil(u8.length / P31_CHUNK);
      var i = 0;
      function next() {
        if (i >= chunks) return resolve({ chunks: chunks, bytes: u8.length });
        var part = u8.slice(i * P31_CHUNK, (i + 1) * P31_CHUNK);
        var blob = firebase.firestore.Blob.fromUint8Array(part);
        db.collection('challenges').doc(cid).collection('audio').doc(side + '_' + i)
          .set({ b: blob, i: i, side: side })
          .then(function () { i++; if (onStep) onStep(i, chunks); next(); })
          .catch(reject);
      }
      next();
    };
    reader.readAsArrayBuffer(file);
  });
}

function p31Publish(type) {
  var an = ($('ch-an') && $('ch-an').value || '').trim();
  var bn = ($('ch-bn') && $('ch-bn').value || '').trim();
  var closeVal = $('ch-close') && $('ch-close').value;
  if (!an || !bn) { toast('اكتب اسم المتحديين'); return; }
  if (!closeVal) { toast('حدد وقت إغلاق التصويت'); return; }
  var closeMs = new Date(closeVal).getTime();
  if (!closeMs || closeMs < Date.now()) { toast('وقت الإغلاق لازم يكون في المستقبل'); return; }

  var doc = {
    type: type === 'khatera' ? 'khatera' : 'poem',
    aName: an, bName: bn,
    closeAt: firebase.firestore.Timestamp.fromMillis(closeMs),
    createdAt: FS.serverTimestamp(),
    createdBy: state.uid,
    status: 'draft'
  };
  if (type === 'khatera') {
    doc.aText = ($('ch-tx-a') && $('ch-tx-a').value || '').trim();
    doc.bText = ($('ch-tx-b') && $('ch-tx-b').value || '').trim();
    if (!doc.aText || !doc.bText) { toast('اكتب الخاطرتين'); return; }
  } else {
    if (!P31_FILES.a || !P31_FILES.b) { toast('ارفع ملف صوت لكل متحدي'); return; }
  }

  var note = $('ch-pubnote');
  var btn = $('ch-pub');
  if (btn) { btn.disabled = true; btn.textContent = 'بنشر…'; }
  function say(t) { if (note) note.textContent = t; }

  var ref;
  db.collection('challenges').add(doc).then(function (r) {
    ref = r;
    if (doc.type !== 'poem') return Promise.resolve();
    say('بنرفع صوت ' + an + '…');
    return p31Upload(ref.id, 'a', P31_FILES.a, function (i, n) { say('صوت ' + an + ': ' + ar(i) + '/' + ar(n)); })
      .then(function (m) {
        return ref.update({
          aAudio: {
            chunks: m.chunks, bytes: m.bytes, mime: P31_FILES.a.type || 'audio/mpeg',
            dur: Math.round(P31_FILES.aDur || 0)
          }
        });
      })
      .then(function () {
        say('بنرفع صوت ' + bn + '…');
        return p31Upload(ref.id, 'b', P31_FILES.b, function (i, n) { say('صوت ' + bn + ': ' + ar(i) + '/' + ar(n)); });
      })
      .then(function (m) {
        return ref.update({
          bAudio: {
            chunks: m.chunks, bytes: m.bytes, mime: P31_FILES.b.type || 'audio/mpeg',
            dur: Math.round(P31_FILES.bDur || 0)
          }
        });
      });
  }).then(function () {
    return ref.update({ status: 'live', publishedAt: FS.serverTimestamp() });
  }).then(function () {
    toast('التحدي اتنشر ✓');
    P31_FILES = { a: null, b: null };
    var o = $('ch-mg'); if (o) o.classList.remove('show');
    p31Listen();
  }).catch(function (e) {
    if (btn) { btn.disabled = false; btn.textContent = 'انشر التحدي في الرئيسية'; }
    say('حصلت مشكلة — جرّب تاني');
    toast(authErrText(e));
  });
}

function p31Announce(side) {
  var ch = P31.ch;
  if (!ch) return;
  if (!confirm('تقفل التحدي وتعلن ' + (side === 'b' ? ch.bName : ch.aName) + ' فايز؟')) return;
  db.collection('challenges').doc(ch.id)
    .update({ status: 'announced', winner: side, announcedAt: FS.serverTimestamp() })
    .then(function () {
      toast('تم إعلان الفايز ✓');
      var o = $('ch-mg'); if (o) o.classList.remove('show');
    })
    .catch(function (e) { toast(authErrText(e)); });
}

/* ---------------- زرار الإدارة في الإعدادات + القائمة ---------------- */
function p31SettingsRow() {
  var set = $('s-settings');
  if (!set || $('ch-set-card')) return;
  if (typeof isFounder === 'function' && !isFounder()) return;
  var card = document.createElement('div');
  card.className = 'card';
  card.id = 'ch-set-card';
  card.style.marginTop = '14px';
  card.innerHTML =
    '<div style="font-family:Amiri,serif;font-size:14.5px;color:var(--gold)">لوحة المؤسس</div>' +
    '<div class="setrow"><span>المؤسسين</span><button class="btn btn-ghost btn-sm" id="ch-set-founders">فتح</button></div>' +
    '<div class="setrow"><span>التحديات</span><button class="btn btn-gold btn-sm" id="ch-set-open">فتح</button></div>';
  var ver = set.querySelector('#set-ver');
  var anchor = ver && ver.closest ? ver.closest('.card') : null;
  if (anchor && anchor.parentNode === set) set.insertBefore(card, anchor);
  else set.appendChild(card);
  $('ch-set-open').onclick = p31Manage;
  var f = $('ch-set-founders');
  if (f) f.onclick = function () { if (typeof p24Open === 'function') p24Open(); else toast('الشاشة دي للمؤسسين بس'); };
}

function p31Menu() {
  var box = document.querySelector('#menu-sheet .sheetbox');
  if (!box || $('menu-challenges')) return;
  var b = document.createElement('button');
  b.id = 'menu-challenges';
  b.textContent = 'التحديات 🏆';
  b.style.display = (typeof isFounder === 'function' && isFounder()) ? 'block' : 'none';
  b.onclick = function () {
    $('menu-sheet').classList.remove('show');
    p31Manage();
  };
  var mod = $('menu-founders') || $('menu-mod');
  var close = $('menu-close');
  if (mod && mod.parentNode === box) box.insertBefore(b, mod.nextSibling);
  else if (close && close.parentNode === box) box.insertBefore(b, close);
  else box.appendChild(b);
}

function p31RefreshMenu() {
  var b = $('menu-challenges');
  if (b) b.style.display = (typeof isFounder === 'function' && isFounder()) ? 'block' : 'none';
}

/* ---------------- التشغيل ---------------- */
function p31Boot() {
  p31SettingsRow();
  p31Menu();
  p31Channel();
  if (state.uid) { p31Listen(); p31Paint(); }
}

(function p31Start() {
  /* لازم app-34 يكون اتحمّل الأول: هو اللي بيعمل window.P31.
     لو اتحمّل لوحده: بنقف هنا، مفيش CSS ومفيش رسم ومفيش global جديد. */
  if (!window.P31 || !P31.core || P31.ui) return;
  P31.ui = true;
  p31CSS();

  var tries = 0;
  (function tick() {
    p31Boot();
    if (++tries < 60) setTimeout(tick, 500);
  })();

  /* إعادة الرسم لما الرئيسية تتفتح */
  if (typeof go === 'function') {
    var og = go;
    go = function (a, b) {
      og(a, b);
      if (a === 'home') setTimeout(function () { p31Listen(); p31Paint(); }, 300);
      if (a === 'settings') setTimeout(p31SettingsRow, 200);
    };
  }

  setInterval(function () {
    if (state.uid && $('s-home')) {
      if (!$('ch-box') || !$('ch-box').firstChild) { p31Listen(); p31Paint(); }
    }
    p31RefreshMenu();
  }, 20000);

  document.addEventListener('click', function (e) {
    var t = e.target;
    if (t && t.closest && t.closest('#profile-menu')) setTimeout(function () { p31Menu(); p31RefreshMenu(); }, 0);
  }, true);
})();
