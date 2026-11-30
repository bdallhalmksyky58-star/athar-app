/* ============================================================
   أثر · خريطة الأثر (حرارة الأبيات) · إلقاء صوتي للكاتب
   ============================================================ */
var P21 = { on: false, pid: '', counts: {}, mine: {}, audioFor: '', rec: null, stream: null, chunks: [], t0: 0, timer: null, blob: null, mime: '' };

function p21Verses(p) {
  var out = [];
  String((p && p.body) || '').split('\n').forEach(function (l, i) { if (l.trim()) out.push({ i: i, t: l.trim() }); });
  return out;
}
function p21Media(pid) { return db.collection('posts').doc(pid).collection('media'); }

/* ---------------- خريطة الأثر ---------------- */
function p21Load(pid, cb) {
  p21Media(pid).where('kind', '==', 'v').limit(300).get().then(function (snap) {
    var byUid = {}, counts = {}, mine = {};
    snap.forEach(function (d) {
      var o = d.data() || {};
      if (!o.uid || byUid[o.uid]) return;
      byUid[o.uid] = 1;
      var arr = [];
      try { arr = JSON.parse(o.data || '[]'); } catch (e) {}
      arr.forEach(function (n) { if (typeof n === 'number') counts[n] = (counts[n] || 0) + 1; });
      if (o.uid === state.uid) arr.forEach(function (n) { mine[n] = 1; });
    });
    P21.counts = counts; P21.mine = mine;
    cb();
  }).catch(function () { toast('تعذّر تحميل الخريطة'); cb(); });
}

function p21Paint() {
  var pd = $('post-detail'), p = state.openPost;
  if (!pd || !p || !P21.on || P21.pid !== p.id) return;
  var host = pd.querySelector('p.amiri');
  if (!host) return;
  var vs = p21Verses(p), max = 0;
  vs.forEach(function (v) { if ((P21.counts[v.i] || 0) > max) max = P21.counts[v.i]; });
  host.style.whiteSpace = 'normal';
  host.innerHTML = vs.map(function (v) {
    var n = P21.counts[v.i] || 0, a = n ? (0.10 + 0.55 * n / Math.max(1, max)) : 0;
    return '<div data-p21v="' + v.i + '" style="padding:2px 10px;margin:3px 0;border-radius:10px;cursor:pointer;display:flex;gap:8px;align-items:center;' +
      'background:' + (n ? 'rgba(212,175,55,' + a.toFixed(2) + ')' : 'transparent') +
      ';box-shadow:' + (n ? '0 0 ' + Math.round(6 + 16 * n / Math.max(1, max)) + 'px rgba(212,175,55,' + (0.15 + 0.35 * n / Math.max(1, max)).toFixed(2) + ')' : 'none') +
      ';border-right:3px solid ' + (P21.mine[v.i] ? 'var(--gold)' : 'transparent') + '">' +
      '<span class="grow">' + esc(v.t) + '</span>' +
      (n ? '<b style="font-family:Cairo,sans-serif;font-size:12px;color:var(--gold2)">' + ar(n) + '</b>' : '') + '</div>';
  }).join('');
  var hint = $('p21-hint');
  if (hint) hint.style.display = 'block';
}

function p21Tap(i) {
  var p = state.openPost;
  if (!p || !state.uid) return;
  var was = !!P21.mine[i];
  if (was) { delete P21.mine[i]; P21.counts[i] = Math.max(0, (P21.counts[i] || 1) - 1); }
  else { P21.mine[i] = 1; P21.counts[i] = (P21.counts[i] || 0) + 1; }
  p21Paint();
  var arr = Object.keys(P21.mine).map(Number);
  p21Media(p.id).doc('v_' + state.uid).set({ uid: state.uid, kind: 'v', data: JSON.stringify(arr) })
    .catch(function (e) { toast(authErrText(e)); });
}

function p21Toggle() {
  var p = state.openPost;
  if (!p) return;
  if (P21.on && P21.pid === p.id) {
    P21.on = false;
    var hh = $('post-detail') && $('post-detail').querySelector('p.amiri');
    if (hh) { hh.style.whiteSpace = 'pre-wrap'; hh.textContent = String(p.body || ''); }
    var h = $('p21-hint'); if (h) h.style.display = 'none';
    $('p21-heat-btn').textContent = '🔥 خريطة الأثر';
    return;
  }
  P21.on = true; P21.pid = p.id; P21.counts = {}; P21.mine = {};
  $('p21-heat-btn').textContent = 'إخفاء خريطة الأثر';
  p21Load(p.id, p21Paint);
}

/* ---------------- الإلقاء الصوتي ---------------- */
function p21Mime() {
  var c = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg;codecs=opus'];
  if (!window.MediaRecorder) return '';
  for (var i = 0; i < c.length; i++) { try { if (MediaRecorder.isTypeSupported(c[i])) return c[i]; } catch (e) {} }
  return '';
}

function p21Stop() {
  clearInterval(P21.timer);
  try { if (P21.rec && P21.rec.state !== 'inactive') P21.rec.stop(); } catch (e) {}
  try { if (P21.stream) P21.stream.getTracks().forEach(function (t) { t.stop(); }); } catch (e) {}
}

function p21OpenRec() {
  var p = state.openPost;
  if (!p || p.uid !== state.uid) return;
  if (!navigator.mediaDevices || !window.MediaRecorder) { toast('المتصفح ده مش بيدعم التسجيل'); return; }
  var o = p18Box('p21-rec', 'إلقاء صوتي', function () { p21Stop(); o.style.display = 'none'; });
  o.style.display = 'flex';
  P21.blob = null;
  $('p21-rec-b').innerHTML = '<div class="muted" style="line-height:1.9;margin-bottom:14px">سجّل إلقاءك للعمل ده (حتى ٤٥ ثانية). هيظهر لكل اللي يفتح العمل.</div>' +
    '<div id="p21-time" style="font:700 34px Cairo,sans-serif;color:var(--gold);text-align:center;margin:18px 0">٠:٠٠</div>' +
    '<button class="btn btn-gold" id="p21-go" style="width:100%">🎙 ابدأ التسجيل</button>' +
    '<audio id="p21-prev" controls style="display:none;width:100%;margin-top:14px"></audio>' +
    '<button class="btn btn-gold" id="p21-save" style="display:none;width:100%;margin-top:12px">احفظ الإلقاء</button>';
  $('p21-go').onclick = function () {
    if (P21.rec && P21.rec.state === 'recording') { p21Stop(); return; }
    navigator.mediaDevices.getUserMedia({ audio: true }).then(function (st) {
      P21.stream = st; P21.chunks = []; P21.mime = p21Mime();
      var opt = { audioBitsPerSecond: 24000 };
      if (P21.mime) opt.mimeType = P21.mime;
      var r = new MediaRecorder(st, opt);
      P21.rec = r;
      r.ondataavailable = function (e) { if (e.data && e.data.size) P21.chunks.push(e.data); };
      r.onstop = function () {
        P21.blob = new Blob(P21.chunks, { type: P21.mime || 'audio/webm' });
        var a = $('p21-prev');
        if (a) { a.src = URL.createObjectURL(P21.blob); a.style.display = 'block'; }
        if ($('p21-save')) $('p21-save').style.display = 'block';
        if ($('p21-go')) $('p21-go').textContent = '🎙 سجّل من جديد';
      };
      r.start();
      P21.t0 = Date.now();
      $('p21-go').textContent = '⏹ إيقاف';
      $('p21-prev').style.display = 'none'; $('p21-save').style.display = 'none';
      P21.timer = setInterval(function () {
        var s = Math.floor((Date.now() - P21.t0) / 1000);
        if ($('p21-time')) $('p21-time').textContent = ar(Math.floor(s / 60)) + ':' + ar(String(s % 60).length < 2 ? '0' + (s % 60) : s % 60);
        if (s >= 45) p21Stop();
      }, 250);
    }).catch(function () { toast('اسمح للتطبيق باستخدام المايك'); });
  };
  $('p21-save').onclick = function () {
    if (!P21.blob) return;
    var btn = this; btn.disabled = true;
    var fr = new FileReader();
    fr.onload = function () {
      var url = String(fr.result || '');
      if (url.length > 300000) { btn.disabled = false; toast('التسجيل طويل، اقصره'); return; }
      var dur = Math.min(45, Math.round((Date.now() - P21.t0) / 1000));
      p21Media(p.id).doc('audio').set({ uid: state.uid, kind: 'a', data: url, dur: dur }).then(function () {
        toast('اتحفظ الإلقاء ✓');
        o.style.display = 'none';
        P21.audioFor = '';
        p21Inject();
      }).catch(function (e) { btn.disabled = false; toast(authErrText(e)); });
    };
    fr.readAsDataURL(P21.blob);
  };
}

function p21ShowAudio(p) {
  var pd = $('post-detail');
  if (!pd || !p || P21.audioFor === p.id) return;
  P21.audioFor = p.id;
  p21Media(p.id).doc('audio').get().then(function (d) {
    var box = $('p21-audio');
    if (!box || !d.exists) return;
    var o = d.data() || {};
    if (o.uid !== p.uid || String(o.data || '').indexOf('data:audio') !== 0) return;
    box.innerHTML = '<div class="muted small" style="margin-bottom:4px">🎧 إلقاء الكاتب</div><audio controls preload="none" style="width:100%" src="' + esc(o.data) + '"></audio>';
    box.style.display = 'block';
  }).catch(function () {});
}

/* ---------------- حقن الأزرار في صفحة العمل ---------------- */
function p21Inject() {
  var pd = $('post-detail'), p = state.openPost, hostP = pd && pd.querySelector('p.amiri');
  if (!pd || !p || pd.querySelector('.spinner') || !hostP) return;
  if (!$('p21-bar')) {
    var bar = document.createElement('div');
    bar.id = 'p21-bar';
    bar.style.cssText = 'margin:10px 0 14px';
    bar.innerHTML = '<div id="p21-audio" style="display:none;margin-bottom:10px"></div>' +
      '<button class="btn btn-ghost" id="p21-heat-btn" style="width:100%">🔥 خريطة الأثر</button>' +
      '<div id="p21-hint" class="muted small" style="display:none;margin-top:6px">اضغط على البيت اللي أثّر فيك. كل ما زاد عدد اللي أثّر فيهم، كل ما نوّر أكتر.</div>' +
      (p.uid === state.uid ? '<button class="btn btn-ghost" id="p21-rec-btn" style="width:100%;margin-top:8px">🎙 سجّل إلقاءك</button>' : '');
    hostP.parentNode.insertBefore(bar, hostP.nextSibling);
  }
  p21ShowAudio(p);
  if (P21.on && P21.pid === p.id) p21Paint();
  else if ($('p21-heat-btn')) $('p21-heat-btn').textContent = '🔥 خريطة الأثر';
}

document.addEventListener('click', function (e) {
  var t = e.target;
  if (!t.closest) return;
  if (t.closest('#p21-heat-btn')) { e.preventDefault(); e.stopPropagation(); p21Toggle(); return; }
  if (t.closest('#p21-rec-btn')) { e.preventDefault(); e.stopPropagation(); p21OpenRec(); return; }
  var v = t.closest('[data-p21v]');
  if (v) { e.preventDefault(); e.stopPropagation(); p21Tap(Number(v.getAttribute('data-p21v'))); }
}, true);

(function p21Boot() {
  var n = 0;
  (function tick() {
    var pd = $('post-detail');
    if (pd && window.MutationObserver && !pd.getAttribute('data-p21')) {
      pd.setAttribute('data-p21', '1');
      new MutationObserver(function () { setTimeout(p21Inject, 60); }).observe(pd, { childList: true });
    }
    if (!pd && ++n < 40) setTimeout(tick, 500);
  })();
})();
