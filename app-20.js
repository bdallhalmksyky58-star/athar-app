/* ============================================================
   أثر · حظر وكتم · مسودات متعددة · فحص الأصالة · مراجعة الأسلوب
   ============================================================ */
var P20 = { blocked: [], muted: [], loaded: false, cur: '' };

function p20Hidden(uid) { return !!uid && uid !== state.uid && (P20.blocked.indexOf(uid) >= 0 || P20.muted.indexOf(uid) >= 0); }
function p20Blocked(uid) { return !!uid && P20.blocked.indexOf(uid) >= 0; }
function p20Key(n) { return 'athar_' + n + '_' + (state.uid || 'guest'); }

function p20Refresh() {
  try { if (typeof refreshPostCards === 'function') refreshPostCards(); } catch (e) {}
  try { if (typeof p18Paint === 'function') p18Paint(); } catch (e) {}
  try { if (typeof p4PaintWriters === 'function') p4PaintWriters(); } catch (e) {}
  try { if (typeof p5Badge === 'function') p5Badge(); } catch (e) {}
}

function p20Load() {
  if (P20.loaded || !state.uid) return;
  var m = state.me || {}, b = [], mu = [];
  try {
    var raw = JSON.parse(localStorage.getItem(p20Key('bm')) || '{}');
    b = raw.b || []; mu = raw.m || [];
  } catch (e) {}
  (m.blocked || []).forEach(function (x) { if (b.indexOf(x) < 0) b.push(x); });
  (m.muted || []).forEach(function (x) { if (mu.indexOf(x) < 0) mu.push(x); });
  P20.blocked = b; P20.muted = mu; P20.loaded = true;
  p20Refresh();
}

function p20Save() {
  try { localStorage.setItem(p20Key('bm'), JSON.stringify({ b: P20.blocked, m: P20.muted })); } catch (e) {}
  if (state.uid && db) db.collection('users').doc(state.uid).update({ blocked: P20.blocked, muted: P20.muted }).catch(function () {});
  p20Refresh();
}

function p20Toggle(list, uid) {
  var i = P20[list].indexOf(uid);
  if (i >= 0) P20[list].splice(i, 1); else P20[list].push(uid);
  p20Save();
}

/* ---- إخفاء المنشورات والحالات والمحادثات ---- */
if (typeof postCardHTML === 'function') {
  var p20OrigCard = postCardHTML;
  postCardHTML = function (p, full) {
    if (!full && p && p20Hidden(p.uid)) return '';
    return p20OrigCard(p, full);
  };
}
if (typeof p18Live === 'function') {
  var p20OrigLive = p18Live;
  p18Live = function (s) { return p20OrigLive(s) && !(s && p20Hidden(s.uid)); };
}
if (typeof p5Sorted === 'function') {
  var p20OrigSorted = p5Sorted;
  p5Sorted = function () {
    return p20OrigSorted().filter(function (c) {
      var other = (c.members || []).filter(function (x) { return x !== state.uid; })[0];
      return !p20Blocked(other);
    });
  };
}
if (typeof p5Notify === 'function') {
  var p20OrigNotify = p5Notify;
  p5Notify = function (c) {
    var other = (c.members || []).filter(function (x) { return x !== state.uid; })[0];
    if (p20Hidden(other)) return;
    p20OrigNotify(c);
  };
}
if (typeof p5OpenChat === 'function') {
  var p20OrigChat = p5OpenChat;
  p5OpenChat = function (uid, name) {
    if (p20Blocked(uid)) { toast('أنت حاظر الحساب ده. ألغِ الحظر الأول'); return; }
    p20OrigChat(uid, name);
  };
}
if (typeof p4PaintWriters === 'function') {
  var p20OrigWriters = p4PaintWriters;
  p4PaintWriters = function () {
    p20OrigWriters();
    [].forEach.call(document.querySelectorAll('#p4-strip [data-user]'), function (b) {
      if (p20Hidden(b.getAttribute('data-user'))) b.remove();
    });
  };
}

/* ---- قايمة حظر / كتم على بروفايل أي كاتب ---- */
function p20Sheet() {
  var uid = state.openUser;
  if (!uid || uid === state.uid) return;
  if (typeof P19_FU !== 'undefined' && uid === P19_FU) { toast('مينفعش تحظر المؤسس'); return; }
  var o = $('p20-act');
  if (!o) {
    o = document.createElement('div');
    o.id = 'p20-act';
    o.className = 'p18-act';
    document.body.appendChild(o);
    o.onclick = function (e) { if (e.target === o) o.style.display = 'none'; };
  }
  var mu = P20.muted.indexOf(uid) >= 0, bl = P20.blocked.indexOf(uid) >= 0;
  o.innerHTML = '<div>' +
    '<div class="muted" style="font-size:12.5px;line-height:1.8">الكتم: بيخفي أعماله وحالاته ومبتجيلكش إشعارات منه. الحظر: كمان بيخفي المحادثة ومينفعش تراسله. هو مش بيعرف.</div>' +
    '<button class="btn btn-ghost" id="p20-a-m">' + (mu ? 'إلغاء الكتم' : 'كتم') + '</button>' +
    '<button class="btn btn-ghost" id="p20-a-b" style="color:#e07070">' + (bl ? 'إلغاء الحظر' : 'حظر') + '</button>' +
    '<button class="btn btn-ghost" id="p20-a-c">إلغاء</button></div>';
  o.style.display = 'flex';
  $('p20-a-c').onclick = function () { o.style.display = 'none'; };
  $('p20-a-m').onclick = function () { o.style.display = 'none'; p20Toggle('muted', uid); toast(mu ? 'اتلغى الكتم' : 'اتكتم ✓'); };
  $('p20-a-b').onclick = function () { o.style.display = 'none'; p20Toggle('blocked', uid); toast(bl ? 'اتلغى الحظر' : 'اتحظر ✓'); };
}

/* ---------------- المسودات ---------------- */
function p20Drafts() {
  try { return JSON.parse(localStorage.getItem(p20Key('drafts')) || '[]') || []; } catch (e) { return []; }
}
function p20PutDrafts(a) {
  try { localStorage.setItem(p20Key('drafts'), JSON.stringify(a.slice(0, 30))); } catch (e) { toast('مفيش مساحة كفاية في الموبايل'); }
}

function p20SaveDraft() {
  var t = $('pub-title').value, b = $('pub-body').value;
  if (!t.trim() && !b.trim()) { toast('اكتب حاجة الأول'); return; }
  var a = p20Drafts(), id = P20.cur || ('d' + Date.now());
  a = a.filter(function (x) { return x.id !== id; });
  a.unshift({ id: id, title: t, body: b, type: state.pubType || '', tag: state.pubTag || '', at: Date.now() });
  P20.cur = id;
  p20PutDrafts(a);
  p20Buttons();
  toast('اتحفظت في مسوداتك ✓ (على الموبايل ده)');
}

function p20OpenDrafts() {
  var o = p18Box('p20-dr', 'مسوداتي', function () { o.style.display = 'none'; });
  var a = p20Drafts(), b = $('p20-dr-b');
  b.innerHTML = a.length ? a.map(function (d) {
    return '<div class="card" style="margin-bottom:10px;display:flex;gap:10px;align-items:center">' +
      '<div class="grow" data-p20d="' + esc(d.id) + '" style="cursor:pointer;min-width:0">' +
      '<b style="font-family:Amiri,serif;color:var(--gold)">' + esc(d.title || 'بدون عنوان') + '</b>' +
      '<div class="muted" style="font-size:12.5px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + esc(String(d.body || '').split('\n')[0]) + '</div>' +
      '<div class="muted" style="font-size:11px">' + esc(new Date(d.at).toLocaleDateString('ar-EG')) + '</div></div>' +
      '<button class="btn btn-ghost btn-sm" data-p20x="' + esc(d.id) + '">حذف</button></div>';
  }).join('') : '<div class="empty">مفيش مسودات محفوظة. اضغط «احفظ مسودة» وانت بتكتب.</div>';
  o.style.display = 'flex';
}

function p20LoadDraft(id) {
  var d = p20Drafts().filter(function (x) { return x.id === id; })[0];
  if (!d) return;
  var t = $('pub-title'), b = $('pub-body');
  if ((t.value.trim() || b.value.trim()) && !confirm('هيتبدل اللي مكتوب دلوقتي بالمسودة. تكمل؟')) return;
  t.value = d.title || ''; b.value = d.body || '';
  if (d.type) { state.pubType = d.type; if (typeof p2MarkChips === 'function') p2MarkChips('pub-types', d.type); }
  if (d.tag) { state.pubTag = d.tag; if (typeof p2MarkChips === 'function') p2MarkChips('pub-tags', d.tag); }
  if ($('pub-count')) $('pub-count').textContent = ar(b.value.length) + ' / ٥٠٠٠ حرف';
  P20.cur = d.id;
  $('p20-dr').style.display = 'none';
  toast('رجّعنا المسودة');
}

/* ---------------- تطبيع النص العربي ---------------- */
function p20Norm(s) {
  return String(s || '')
    .replace(/[\u064B-\u065F\u0670\u0640]/g, '')
    .replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه')
    .replace(/[^\u0621-\u064A0-9a-zA-Z\s]/g, ' ')
    .replace(/\s+/g, ' ').trim();
}
function p20Shingles(text, n) {
  var w = p20Norm(text).split(' ').filter(Boolean), out = {}, c = 0;
  for (var i = 0; i + n <= w.length; i++) { out[w.slice(i, i + n).join(' ')] = 1; c++; }
  return { set: out, count: c, words: w.length };
}

/* ---------------- فحص الأصالة ---------------- */
function p20Plag() {
  var body = $('pub-body').value, mine = p20Shingles($('pub-title').value + ' ' + body, 4);
  if (mine.words < 10) { toast('النص قصير للفحص (١٠ كلمات على الأقل)'); return; }
  var o = p18Box('p20-pl', 'فحص الأصالة', function () { o.style.display = 'none'; });
  var b = $('p20-pl-b');
  b.innerHTML = '<div class="spinner"></div>';
  o.style.display = 'flex';
  db.collection('posts').orderBy('createdAt', 'desc').limit(300).get().then(function (snap) {
    var hits = [], total = 0;
    snap.forEach(function (d) {
      var p = d.data() || {};
      if (p.uid === state.uid || p.hidden) return;
      total++;
      var their = p20Shingles((p.title || '') + ' ' + (p.body || ''), 4), common = 0;
      Object.keys(mine.set).forEach(function (k) { if (their.set[k]) common++; });
      var pct = mine.count ? Math.round(common * 100 / mine.count) : 0;
      if (pct >= 25) hits.push({ pct: pct, name: p.authorName || 'كاتب', title: p.title || 'بدون عنوان' });
    });
    hits.sort(function (a, c) { return c.pct - a.pct; });
    var h = hits.length
      ? '<div style="color:#e0b070;margin-bottom:10px;line-height:1.9">لقينا تشابه مع ' + ar(hits.length) + ' عمل. راجع نصك:</div>' +
        hits.slice(0, 5).map(function (x) {
          return '<div class="card" style="margin-bottom:8px"><b>' + ar(x.pct) + '٪ تشابه</b><div class="muted" style="font-size:13px">«' + esc(x.title) + '» · ' + esc(x.name) + '</div></div>';
        }).join('')
      : '<div style="line-height:1.9">✓ مفيش تشابه ظاهر مع آخر ' + ar(total) + ' عمل في أثر.</div>';
    b.innerHTML = h + '<div class="muted" style="font-size:12px;margin-top:14px;line-height:1.8">الفحص بيقارن بآخر ٣٠٠ عمل في أثر بس، مش بالإنترنت، ومش دليل قاطع. ده مساعد بسيط.</div>';
  }).catch(function (e) { b.innerHTML = '<div class="empty">تعذّر الفحص. ' + esc(authErrText(e)) + '</div>'; });
}

/* ---------------- مراجعة الأسلوب ---------------- */
var P20_CLICHE = ['قلبي ينزف', 'قلبي يتمزق', 'القلب المكسور', 'قلبي المكسور', 'جروح القلب', 'جرح عميق', 'نار الشوق', 'نار الحب',
  'نار الفراق', 'بحر الحب', 'بحر الدموع', 'بحر من الدموع', 'دموع الفراق', 'دموع الحزن', 'ظلام الليل', 'ليل طويل', 'ليل حالك',
  'قلب من حجر', 'سراب الامل', 'ايام سوداء', 'طعنه في الظهر', 'عيونك بحر', 'سهام العيون', 'رياح الغربه', 'كسر قلبي'];
var P20_STOP = 'من في على الى عن ان انا انت هو هي ما لا لم لن كل قد ده دي دا ايه اللي كان كانت بس مع او ثم يا هذا هذه التي الذي';

function p20Rawi(line) {
  var w = p20Norm(line).split(' ').filter(Boolean);
  if (!w.length) return '';
  var last = w[w.length - 1];
  if (last.length > 3 && 'اويىه'.indexOf(last.slice(-1)) >= 0) last = last.slice(0, -1);
  return last.slice(-1);
}

function p20Style() {
  var title = $('pub-title').value, body = $('pub-body').value;
  if (body.trim().length < 20) { toast('اكتب نص أطول شوية'); return; }
  var o = p18Box('p20-st', 'مراجعة الأسلوب', function () { o.style.display = 'none'; });
  var items = [];
  var nb = p20Norm(title + '\n' + body);
  P20_CLICHE.forEach(function (c) { if (nb.indexOf(p20Norm(c)) >= 0) items.push('عبارة مستهلكة: «' + c + '». جرّب صورة أقرب لتجربتك إنت.'); });
  var lines = body.split('\n').map(function (x) { return x.trim(); }).filter(Boolean);
  if (lines.length >= 4) {
    var cnt = {}, keys = lines.map(p20Rawi);
    keys.forEach(function (k) { if (k) cnt[k] = (cnt[k] || 0) + 1; });
    var best = '', bn = 0;
    Object.keys(cnt).forEach(function (k) { if (cnt[k] > bn) { bn = cnt[k]; best = k; } });
    if (bn >= lines.length * 0.5 && bn < lines.length) {
      keys.forEach(function (k, i) {
        if (k !== best) items.push('القافية: السطر ' + ar(i + 1) + ' بينتهي بحرف «' + (k || '؟') + '» والغالب «' + best + '». لو قصدك قافية موحدة راجعه.');
      });
    } else if (bn < lines.length * 0.5) {
      items.push('مفيش قافية موحدة واضحة في الأسطر. لو ده شعر حر عادي، تجاهل الملاحظة.');
    }
  }
  var freq = {};
  p20Norm(body).split(' ').forEach(function (w) {
    if (w.length >= 3 && (' ' + P20_STOP + ' ').indexOf(' ' + w + ' ') < 0) freq[w] = (freq[w] || 0) + 1;
  });
  Object.keys(freq).filter(function (w) { return freq[w] >= 4; }).slice(0, 4).forEach(function (w) {
    items.push('كلمة «' + w + '» اتكررت ' + ar(freq[w]) + ' مرات. شوف لو في بديل.');
  });
  var b = $('p20-st-b');
  b.innerHTML = (items.length
    ? items.map(function (x) { return '<div class="card" style="margin-bottom:8px;line-height:1.9;font-size:14px">' + esc(x) + '</div>'; }).join('')
    : '<div style="line-height:1.9">✓ مفيش ملاحظات واضحة.</div>') +
    '<div class="muted" style="font-size:12px;margin-top:14px;line-height:1.8">دي اقتراحات تقريبية مش أخطاء، ومبنغيرش في كلامك. القرار ليك.</div>';
  o.style.display = 'flex';
}

/* ---------------- ربط الواجهة ---------------- */
function p20Buttons() {
  var img = $('pub-imgbtn');
  if (img && !$('p20-tools')) {
    var d = document.createElement('div');
    d.id = 'p20-tools';
    d.style.cssText = 'display:flex;flex-wrap:wrap;gap:8px;margin:12px 0';
    d.innerHTML = '<button class="btn btn-ghost btn-sm" id="p20-save">💾 احفظ مسودة</button>' +
      '<button class="btn btn-ghost btn-sm" id="p20-list">📂 مسوداتي</button>' +
      '<button class="btn btn-ghost btn-sm" id="p20-plag">🔍 فحص الأصالة</button>' +
      '<button class="btn btn-ghost btn-sm" id="p20-style">✍ مراجعة الأسلوب</button>';
    img.parentNode.insertBefore(d, img.nextSibling);
  }
  var l = $('p20-list');
  if (l) l.textContent = '📂 مسوداتي (' + ar(p20Drafts().length) + ')';
  var fb = $('btn-follow');
  if (fb && !$('p20-bm') && state.openUser && state.openUser !== state.uid) {
    var m = document.createElement('button');
    m.id = 'p20-bm';
    m.className = 'btn btn-ghost btn-pill';
    m.textContent = 'كتم / حظر';
    fb.parentNode.insertBefore(m, fb.nextSibling);
  }
  var bm = $('p20-bm');
  if (bm) {
    bm.style.display = (state.openUser && state.openUser !== state.uid) ? '' : 'none';
    bm.textContent = p20Blocked(state.openUser) ? 'محظور' : (P20.muted.indexOf(state.openUser) >= 0 ? 'مكتوم' : 'كتم / حظر');
  }
}

document.addEventListener('click', function (e) {
  var t = e.target;
  if (!t.closest) return;
  var map = { '#p20-save': p20SaveDraft, '#p20-list': p20OpenDrafts, '#p20-plag': p20Plag, '#p20-style': p20Style, '#p20-bm': p20Sheet };
  for (var k in map) {
    if (t.closest(k)) { e.preventDefault(); e.stopPropagation(); map[k](); return; }
  }
  var d = t.closest('[data-p20d]');
  if (d) { e.preventDefault(); e.stopPropagation(); p20LoadDraft(d.getAttribute('data-p20d')); return; }
  var x = t.closest('[data-p20x]');
  if (x) {
    e.preventDefault(); e.stopPropagation();
    var id = x.getAttribute('data-p20x');
    p20PutDrafts(p20Drafts().filter(function (z) { return z.id !== id; }));
    p20OpenDrafts(); p20Buttons();
  }
}, true);

(function p20Boot() {
  var n = 0;
  (function tick() {
    if (state.uid) p20Load();
    p20Buttons();
    if (++n < 400) setTimeout(tick, n < 30 ? 700 : 2000);
  })();
})();
