/* ============================================================
   أثر · مسوداتي على السيرفر (خاصة تمامًا) + فكرة اليوم
   ============================================================ */
var P29 = { list: [], cur: null, t: null, got: false, warned: false };

var P29_IDEAS = [
  'اكتب عن حاجة خسرتها ولحد دلوقتي بتفكرها مكسب.',
  'وصف بيتك القديم من غير ما تقول اسمه ولا مكانه.',
  'اكتب رسالة لنسخة منك عمرها عشر سنين.',
  'حاجة كنت خايف منها وبقيت بتضحك عليها.',
  'اكتب عن صوت مش بتنساه.',
  'وصف شخص من غير ما تقول شكله: بالحاجات اللي بيعملها.',
  'اكتب عن يوم كان عادي جدًا وبقى مهم.',
  'حاجة في البلد بتحبها ومش بتقولها لحد.',
  'اكتب قصيدة أول سطر فيها سؤال.',
  'وصف مطر من غير كلمة مطر.',
  'اكتب عن حد علّمك حاجة من غير ما يقصد.',
  'حاجة نفسك تقولها لأمك ومقولتهاش.',
  'اكتب عن مكان بتحس فيه إنك مش محتاج تتكلم.',
  'اكتب عن فكرة بتخاف تقولها بصوت عالي.',
  'وصف الانتظار: في محطة، في طابور، في علاقة.',
  'اكتب عن أول مرة حسّيت إنك كبير.',
  'حاجة صغيرة بتعملها كل يوم وبتغيّر يومك.',
  'اكتب عن حد راح وسايب أثر في البيت.',
  'وصف ليلة ما نمتش فيها: إيه اللي كان شاغلك؟',
  'اكتب قصيدة عن حاجة تافهة: كوباية، شباك، كرسي.',
  'حاجة تمنيتها وبعد ما جات مش عجبتك.',
  'اكتب عن طريق بتمشيه كل يوم وشوفه كأنك أول مرة.',
  'رسالة لشخص لن تبعتها له أبدًا.',
  'اكتب عن حاجة تعلمتها من طفل.'
];

function p29Idea() {
  var d = new Date();
  var day = Math.floor((d.getTime() - d.getTimezoneOffset() * 60000) / 86400000);
  return P29_IDEAS[((day % P29_IDEAS.length) + P29_IDEAS.length) % P29_IDEAS.length];
}

function p29Ms(t) {
  if (!t) return 0;
  if (typeof t.toMillis === 'function') return t.toMillis();
  if (typeof t.seconds === 'number') return t.seconds * 1000;
  var n = Date.parse(t);
  return isNaN(n) ? 0 : n;
}

/* ---------------- قراءة المسودات ---------------- */
function p29Fetch() {
  if (!state.uid || !db) return Promise.resolve([]);
  return db.collection('drafts').where('uid', '==', state.uid).limit(50).get().then(function (s) {
    var a = [];
    s.forEach(function (d) {
      var o = d.data() || {};
      o.id = d.id;
      a.push(o);
    });
    a.sort(function (x, y) { return p29Ms(y.updatedAt) - p29Ms(x.updatedAt); });
    P29.list = a;
    P29.got = true;
    if (typeof p20Buttons === 'function') p20Buttons();
    return a;
  }).catch(function () { return []; });
}

/* ---------------- الحفظ التلقائي ---------------- */
function p29Auto() {
  if (!state.uid || !db) return;
  var t = $('pub-title'), b = $('pub-body');
  if (!t || !b) return;
  var title = t.value, body = b.value;
  if (!title.trim() && !body.trim()) {
    if (P29.cur) {
      var gone = P29.cur;
      P29.cur = null;
      db.collection('drafts').doc(gone).delete().catch(function () {});
      P29.list = P29.list.filter(function (x) { return x.id !== gone; });
      if (typeof p20Buttons === 'function') p20Buttons();
    }
    return;
  }
  if (!P29.cur) P29.cur = db.collection('drafts').doc().id;
  var id = P29.cur;
  var rec = {
    uid: state.uid,
    title: String(title).slice(0, 140),
    body: String(body).slice(0, 5000),
    type: state.pubType || '',
    tag: state.pubTag || '',
    updatedAt: FS.serverTimestamp()
  };
  db.collection('drafts').doc(id).set(rec).then(function () {
    var found = false;
    for (var i = 0; i < P29.list.length; i++) {
      if (P29.list[i].id === id) { P29.list[i] = Object.assign({}, P29.list[i], rec); found = true; break; }
    }
    if (!found) { rec.id = id; P29.list.unshift(rec); }
    if (typeof p2SavedFlash === 'function') p2SavedFlash();
    if (typeof p20Buttons === 'function') p20Buttons();
  }).catch(function (e) {
    if (P29.warned) return;
    P29.warned = true;
    toast(authErrText(e));
  });
}

function p29SaveNow() {
  p29Auto();
  toast('اتحفظت في مسوداتي ✓');
}

/* ---------------- شاشة المسودات ---------------- */
function p29OpenList() {
  var o = p18Box('p29-dr', 'مسوداتي', function () { o.style.display = 'none'; });
  var b = $('p29-dr-b');
  if (b) b.innerHTML = '<div class="spinner"></div>';
  o.style.display = 'flex';
  p29Fetch().then(p29Paint);
}

function p29Paint() {
  var b = $('p29-dr-b');
  if (!b) return;
  if (!P29.list.length) {
    b.innerHTML = '<div class="empty">مفيش مسودات.<br>أي حاجة بتكتبها في شاشة النشر بتتحفظ هنا لوحدها.</div>';
    return;
  }
  b.innerHTML =
    '<div class="muted" style="font-size:12px;line-height:1.9;margin-bottom:12px">' +
    'مسوداتك خاصة: مش بتتنشر ولا بتتراجع، ومحدش — ولا الإدارة — يقدر يشوفها غيرك.</div>' +
    P29.list.map(function (d) {
      var first = String(d.body || '').split('\n')[0];
      var when = p29Ms(d.updatedAt);
      return '<div class="card" style="margin-bottom:10px;display:flex;gap:10px;align-items:center">' +
        '<div class="grow" data-p29d="' + esc(d.id) + '" style="cursor:pointer;min-width:0">' +
        '<b style="font-family:Amiri,serif;color:var(--gold);font-size:17px">' + esc(d.title || 'بدون عنوان') + '</b>' +
        '<div class="muted" style="font-size:12.5px;margin-top:4px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' +
        esc(first || '—') + '</div>' +
        '<div class="muted" style="font-size:11px;margin-top:4px">' +
        (when ? esc(fmtDate({ seconds: Math.floor(when / 1000) })) : '') + '</div></div>' +
        '<button class="btn btn-ghost btn-sm" data-p29x="' + esc(d.id) + '">مسح</button>' +
        '</div>';
    }).join('');
}

function p29Load(id) {
  if (!id) return;
  db.collection('drafts').doc(id).get().then(function (s) {
    if (!s.exists) { toast('المسودة مش موجودة'); return; }
    var d = s.data() || {};
    var t = $('pub-title'), b = $('pub-body');
    if (!t || !b) return;
    if ((t.value.trim() || b.value.trim()) && P29.cur !== id) {
      if (!confirm('هيتبدل اللي مكتوب دلوقتي بالمسودة. تكمل؟')) return;
    }
    t.value = d.title || '';
    b.value = d.body || '';
    if (d.type) { state.pubType = d.type; if (typeof p2MarkChips === 'function') p2MarkChips('pub-types', d.type); }
    if (d.tag) { state.pubTag = d.tag; if (typeof p2MarkChips === 'function') p2MarkChips('pub-tags', d.tag); }
    if ($('pub-count')) $('pub-count').textContent = ar(b.value.length) + ' / ٥٠٠٠ حرف';
    P29.cur = id;
    var dr = $('p29-dr');
    if (dr) dr.style.display = 'none';
    go('publish');
    toast('فتحنا المسودة');
  }).catch(function (e) { toast(authErrText(e)); });
}

function p29Delete(id) {
  if (!id) return;
  if (!confirm('تمسح المسودة دي؟')) return;
  db.collection('drafts').doc(id).delete().then(function () {
    P29.list = P29.list.filter(function (x) { return x.id !== id; });
    if (P29.cur === id) P29.cur = null;
    p29Paint();
    if (typeof p20Buttons === 'function') p20Buttons();
    toast('اتمسحت');
  }).catch(function (e) { toast(authErrText(e)); });
}

/* ---------------- استبدال المسودات القديمة (على الموبايل) ---------------- */
function p29Migrate() {
  var key = 'athar_drafts_' + (state.uid || 'guest');
  var flag = 'athar_drafts_moved_' + (state.uid || 'guest');
  if (localStorage.getItem(flag)) return Promise.resolve();
  var old = [];
  try { old = JSON.parse(localStorage.getItem(key) || '[]') || []; } catch (e) { old = []; }
  var one = null;
  try { one = JSON.parse(localStorage.getItem('athar_draft_' + state.uid) || 'null'); } catch (e) { one = null; }
  var jobs = [];
  old.slice(0, 30).forEach(function (d) {
    if (!d || (!d.title && !d.body)) return;
    var id = db.collection('drafts').doc().id;
    jobs.push(db.collection('drafts').doc(id).set({
      uid: state.uid,
      title: String(d.title || '').slice(0, 140),
      body: String(d.body || '').slice(0, 5000),
      type: d.type || '',
      tag: d.tag || '',
      updatedAt: FS.serverTimestamp()
    }).catch(function () {}));
  });
  if (one && (one.title || one.body)) {
    var id2 = db.collection('drafts').doc().id;
    jobs.push(db.collection('drafts').doc(id2).set({
      uid: state.uid,
      title: String(one.title || '').slice(0, 140),
      body: String(one.body || '').slice(0, 5000),
      type: one.type || '',
      tag: one.tag || '',
      updatedAt: FS.serverTimestamp()
    }).catch(function () {}));
  }
  return Promise.all(jobs).then(function () {
    try {
      localStorage.removeItem(key);
      localStorage.removeItem('athar_draft_' + state.uid);
      localStorage.setItem(flag, '1');
    } catch (e) {}
    if (jobs.length) toast('نقلنا مسوداتك القديمة لحسابك ✓');
    return p29Fetch();
  });
}

/* ---------------- وصل الملف بالنشر ---------------- */
(function p29Wire() {
  if (typeof p2SaveDraft === 'function') p2SaveDraft = p29Auto;
  if (typeof p2RestoreDraft === 'function') p2RestoreDraft = function () {};
  if (typeof p20Drafts === 'function') p20Drafts = function () { return P29.list; };
  if (typeof p20PutDrafts === 'function') p20PutDrafts = function () {};
  if (typeof p20SaveDraft === 'function') p20SaveDraft = p29SaveNow;
  if (typeof p20OpenDrafts === 'function') p20OpenDrafts = p29OpenList;
  if (typeof p20LoadDraft === 'function') p20LoadDraft = p29Load;

  if (typeof p2Done === 'function') {
    var p29Done = p2Done;
    p2Done = function () {
      var id = P29.cur;
      P29.cur = null;
      if (id) {
        db.collection('drafts').doc(id).delete().catch(function () {});
        P29.list = P29.list.filter(function (x) { return x.id !== id; });
      }
      var h = $('p29-hint');
      if (h) h.remove();
      if (typeof p20Buttons === 'function') p20Buttons();
      return p29Done.apply(null, arguments);
    };
  }

  document.addEventListener('click', function (e) {
    var t = e.target;
    if (!t || !t.closest) return;
    var d = t.closest('[data-p29d]');
    if (d) { e.preventDefault(); p29Load(d.getAttribute('data-p29d')); return; }
    var x = t.closest('[data-p29x]');
    if (x) { e.preventDefault(); p29Delete(x.getAttribute('data-p29x')); }
  }, true);
})();

/* ---------------- فكرة اليوم ---------------- */
function p29Hint() {
  var pub = $('s-publish');
  if (!pub || $('p29-hint')) return;
  var t = $('pub-title');
  if (!t) return;
  var d = document.createElement('div');
  d.id = 'p29-hint';
  d.style.cssText = 'font-size:12.5px;line-height:1.9;margin:0 2px 10px;color:var(--gold2)';
  d.innerHTML = '✦ فكرة اليوم: ' + esc(p29Idea()) +
    ' <button class="btn btn-ghost btn-sm" id="p29-hint-x" style="padding:2px 12px;font-size:11px">شيل</button>';
  t.parentNode.insertBefore(d, t);
  var x = $('p29-hint-x');
  if (x) x.onclick = function () { d.remove(); };
}

function p29IdeaCard() {
  var home = $('s-home');
  if (!home || $('p29-idea')) return;
  var anchor = $('bk-homecard') || home.querySelector('.topbar');
  if (!anchor || !anchor.parentNode) return;
  var card = document.createElement('div');
  card.id = 'p29-idea';
  card.className = 'card';
  card.innerHTML =
    '<div class="muted" style="font-size:12px;margin-bottom:6px">فكرة اليوم ✦</div>' +
    '<div class="amiri" style="font-size:17px;line-height:1.95;color:var(--ivory)">' + esc(p29Idea()) + '</div>' +
    '<button class="btn btn-ghost btn-sm" id="p29-go" style="margin-top:10px">اكتب عنها</button>';
  anchor.parentNode.insertBefore(card, anchor.nextSibling);
  $('p29-go').onclick = function () {
    go('publish');
    setTimeout(p29Hint, 260);
  };
}

(function p29Boot() {
  var n = 0;
  (function tick() {
    if (state.uid) {
      if (!P29.got) {
        P29.got = true;
        p29Migrate().then(function () { p29Fetch(); });
      }
      if (typeof p20Buttons === 'function') p20Buttons();
    }
    p29IdeaCard();
    if (++n < 60) setTimeout(tick, n < 20 ? 700 : 3000);
  })();
})();
