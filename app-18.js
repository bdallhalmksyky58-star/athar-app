/* ============================================================
   أثر · الحالات (24 ساعة: نص أو صورة) + تعديل وحذف أعمالك
   ============================================================ */
var P18_BGS = [
  'linear-gradient(135deg,#1b1530,#3a2a6b)',
  'linear-gradient(135deg,#3b1d12,#b0762b)',
  'linear-gradient(135deg,#0f2a2a,#1d6b5e)',
  'linear-gradient(135deg,#2a0f1a,#8a2a4c)',
  'linear-gradient(135deg,#0D0D0D,#22222c)'
];
var P18_ALL = [], P18_SUB = null, P18_GROUPS = [], P18_VG = [], P18_TIMER = null;
function p18Live(s) { return Date.now() - p18Ms(s.createdAt) < 86400000; }
var P18_V = { g: 0, i: 0 }, P18_IMG = '', P18_BG = 0;

(function p18Css() {
  var st = document.createElement('style');
  st.textContent =
    '#p18-box{margin:0 0 14px}' +
    '#p18-box .p18-head{display:flex;align-items:center;justify-content:space-between;margin:4px 2px 10px}' +
    '#p18-box .p18-head b{font-family:Amiri,serif;font-size:17px;color:var(--gold)}' +
    '.p18-strip{display:flex;gap:14px;overflow-x:auto;padding:4px 2px 8px;-webkit-overflow-scrolling:touch}' +
    '.p18-strip::-webkit-scrollbar{display:none}' +
    '.p18-c{background:none;border:none;padding:0;width:62px;flex:none;display:flex;flex-direction:column;align-items:center;gap:6px;cursor:pointer;font-family:Cairo,sans-serif;color:var(--ivory)}' +
    '.p18-c .avatar{width:52px;height:52px;box-shadow:0 0 0 3px var(--bg),0 0 0 5px var(--gold)}' +
    '.p18-c.seen .avatar{box-shadow:0 0 0 3px var(--bg),0 0 0 5px #555}' +
    '.p18-c span.n{font-size:11.5px;max-width:62px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}' +
    '.p18-add{width:52px;height:52px;border-radius:50%;border:2px dashed var(--gold);color:var(--gold);display:flex;align-items:center;justify-content:center;font-size:26px;margin:3px 0}' +
    '.p18-ov{position:fixed;inset:0;background:var(--bg);z-index:420;display:none;flex-direction:column}' +
    '.p18-top{display:flex;align-items:center;justify-content:space-between;padding:14px 16px;border-bottom:1px solid var(--line)}' +
    '.p18-top b{font-family:Amiri,serif;font-size:19px;color:var(--gold)}' +
    '.p18-body{flex:1;overflow-y:auto;padding:14px 16px 24px}' +
    '.p18-prev{border-radius:18px;min-height:260px;display:flex;align-items:center;justify-content:center;padding:20px;text-align:center;' +
    'font-family:Amiri,serif;font-size:24px;line-height:2;color:#fff;white-space:pre-wrap;background-size:cover;background-position:center;overflow:hidden;word-break:break-word}' +
    '.p18-dots{display:flex;gap:10px;margin:12px 0}' +
    '.p18-dots i{width:34px;height:34px;border-radius:50%;border:2px solid transparent;cursor:pointer}' +
    '.p18-dots i.on{border-color:var(--gold)}' +
    '#p18-view{background:#000;z-index:430}' +
    '.p18-bars{display:flex;gap:4px;padding:10px 10px 0}' +
    '.p18-bars div{flex:1;height:3px;border-radius:2px;background:rgba(255,255,255,.3);overflow:hidden}' +
    '.p18-bars div i{display:block;height:100%;width:0;background:#fff}' +
    '.p18-bars div.done i{width:100%}' +
    '.p18-bars div.cur i{width:100%;transition:width linear}' +
    '.p18-vh{display:flex;align-items:center;gap:10px;padding:10px 14px;color:#fff;position:relative;z-index:3}' +
    '.p18-vh .avatar{width:38px;height:38px;font-size:18px}' +
    '.p18-vh .grow{flex:1;font-size:14px;font-weight:700}' +
    '.p18-vh small{display:block;font-weight:400;opacity:.7;font-size:11px}' +
    '.p18-vh button{background:rgba(255,255,255,.14);border:none;color:#fff;border-radius:999px;padding:7px 13px;font:600 13px Cairo,sans-serif;cursor:pointer}' +
    '.p18-stage{flex:1;position:relative;display:flex;align-items:center;justify-content:center;overflow:hidden}' +
    '.p18-stage img{max-width:100%;max-height:100%;object-fit:contain}' +
    '.p18-txt{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;padding:28px;text-align:center;color:#fff;' +
    'font-family:Amiri,serif;font-size:27px;line-height:2.1;white-space:pre-wrap;word-break:break-word}' +
    '.p18-txt.cap{inset:auto 0 0 0;background:linear-gradient(transparent,rgba(0,0,0,.75));font-size:19px;padding:30px 18px 26px}' +
    '.p18-tap{position:absolute;top:0;bottom:0;width:50%;z-index:2}' +
    '.p18-act{position:fixed;inset:0;background:rgba(0,0,0,.6);z-index:425;display:none;align-items:flex-end}' +
    '.p18-act div{width:100%;background:var(--card);border-radius:18px 18px 0 0;padding:14px 16px calc(16px + env(safe-area-inset-bottom));display:flex;flex-direction:column;gap:10px}';
  document.head.appendChild(st);
})();

function p18Box(id, title, onBack, cls) {
  var o = $(id);
  if (o) return o;
  o = document.createElement('div');
  o.id = id;
  o.className = 'p18-ov';
  o.innerHTML = '<div class="p18-top"><b>' + title + '</b><button class="btn btn-ghost btn-sm" id="' + id + '-x">رجوع</button></div>' +
    '<div class="p18-body" id="' + id + '-b"></div>';
  document.body.appendChild(o);
  $(id + '-x').onclick = onBack;
  return o;
}

function p18Ms(t) {
  if (!t) return Date.now();
  return t.seconds ? t.seconds * 1000 : (t.toMillis ? t.toMillis() : 0);
}

function p18User(uid, name) {
  var u = { name: name || 'كاتب' };
  var arr = (typeof P4_USERS !== 'undefined' && P4_USERS) || [];
  for (var i = 0; i < arr.length; i++) if (arr[i].uid === uid) { u = arr[i]; break; }
  if (uid === state.uid && state.me) u = state.me;
  return u;
}

/* ---------------- الشريط ---------------- */
function p18Group() {
  var map = {}, order = [];
  P18_ALL.filter(p18Live).sort(function (a, b) { return p18Ms(a.createdAt) - p18Ms(b.createdAt); }).forEach(function (s) {
    if (!map[s.uid]) { map[s.uid] = { uid: s.uid, name: s.name, items: [] }; order.push(map[s.uid]); }
    map[s.uid].items.push(s);
  });
  order.forEach(function (g) {
    g.unseen = g.items.some(function (s) { return (s.views || []).indexOf(state.uid) < 0; });
  });
  var mine = order.filter(function (g) { return g.uid === state.uid; });
  var rest = order.filter(function (g) { return g.uid !== state.uid; }).sort(function (a, b) {
    return (b.unseen ? 1 : 0) - (a.unseen ? 1 : 0);
  });
  P18_GROUPS = mine.concat(rest);
}

function p18Paint() {
  var home = $('s-home');
  if (!home) return;
  var box = $('p18-box');
  if (!box) {
    box = document.createElement('div');
    box.id = 'p18-box';
    box.innerHTML = '<div class="p18-head"><b>حالات</b><span class="muted" style="font-size:12px">تختفي بعد ٢٤ ساعة</span></div><div class="p18-strip" id="p18-strip"></div>';
    var before = $('p4-writers') || $('feed');
    if (before && before.parentNode === home) home.insertBefore(box, before);
    else home.appendChild(box);
  }
  p18Group();
  var h = '<button class="p18-c" id="p18-new"><div class="p18-add">+</div><span class="n">حالتي</span></button>';
  P18_GROUPS.forEach(function (g, i) {
    var u = p18User(g.uid, g.name);
    h += '<button class="p18-c' + (g.unseen ? '' : ' seen') + '" data-p18g="' + i + '">' +
      avatarHTML({ name: u.name || g.name, photoURL: u.photoURL, authorThumb: u.authorThumb }) +
      '<span class="n">' + esc(g.uid === state.uid ? 'حالاتي' : String(g.name || 'كاتب').split(' ')[0]) + '</span></button>';
  });
  $('p18-strip').innerHTML = h;
}

function p18Listen() {
  if (P18_SUB || !state.uid || !db) return;
  var since = firebase.firestore.Timestamp.fromMillis(Date.now() - 86400000);
  P18_SUB = db.collection('stories').where('createdAt', '>', since).orderBy('createdAt', 'desc').limit(80)
    .onSnapshot(function (snap) {
      var arr = [];
      snap.forEach(function (d) { var o = d.data() || {}; o.id = d.id; arr.push(o); });
      P18_ALL = arr;
      p18Paint();
    }, function () {});
  db.collection('stories').where('uid', '==', state.uid).limit(40).get().then(function (s) {
    s.forEach(function (d) {
      var c = p18Ms((d.data() || {}).createdAt);
      if (c && Date.now() - c > 86400000) d.ref.delete().catch(function () {});
    });
  }).catch(function () {});
}

/* ---------------- النشر ---------------- */
function p18Preview() {
  var p = $('p18-pv');
  if (!p) return;
  var t = $('p18-text').value;
  if (P18_IMG) {
    p.style.background = '#000 url(' + P18_IMG + ') center/contain no-repeat';
    p.textContent = '';
    p.style.fontSize = '18px';
    p.style.alignItems = 'flex-end';
    p.textContent = t;
  } else {
    p.style.background = P18_BGS[P18_BG];
    p.style.alignItems = 'center';
    p.style.fontSize = '24px';
    p.textContent = t || 'اكتب حالتك...';
  }
}

function p18OpenNew() {
  var o = p18Box('p18-new-ov', 'حالة جديدة', function () { o.style.display = 'none'; });
  var b = $('p18-new-ov-b');
  P18_IMG = ''; P18_BG = 0;
  b.innerHTML = '<div class="p18-prev" id="p18-pv"></div>' +
    '<div class="p18-dots" id="p18-dots">' + P18_BGS.map(function (g, i) {
      return '<i data-bg="' + i + '" style="background:' + g + '" class="' + (i === 0 ? 'on' : '') + '"></i>';
    }).join('') + '</div>' +
    '<textarea class="field" id="p18-text" maxlength="500" rows="3" placeholder="اكتب خاطرة أو كلمة..." style="width:100%;box-sizing:border-box"></textarea>' +
    '<div style="display:flex;gap:10px;margin-top:12px">' +
    '<button class="btn btn-ghost grow" id="p18-pick">📷 صورة</button>' +
    '<button class="btn btn-gold grow" id="p18-pub">انشر</button></div>' +
    '<input type="file" id="p18-file" accept="image/*" style="display:none">' +
    '<div class="muted" style="font-size:12px;margin-top:10px">الحالة تظهر ٢٤ ساعة وبعدها تختفي لوحدها.</div>';
  o.style.display = 'flex';
  p18Preview();
  $('p18-text').oninput = p18Preview;
  $('p18-dots').onclick = function (e) {
    var t = e.target;
    if (!t.getAttribute || t.getAttribute('data-bg') === null) return;
    P18_BG = +t.getAttribute('data-bg');
    P18_IMG = '';
    [].forEach.call($('p18-dots').children, function (x) { x.className = (x === t) ? 'on' : ''; });
    p18Preview();
  };
  $('p18-pick').onclick = function () { $('p18-file').click(); };
  $('p18-file').onchange = function () {
    var f = this.files && this.files[0];
    if (!f) return;
    toast('بجهّز الصورة...');
    makeImage(f, 900, 220000).then(function (url) { P18_IMG = url; p18Preview(); })
      .catch(function () { toast('تعذّر قراءة الصورة'); });
  };
  $('p18-pub').onclick = function () {
    var text = $('p18-text').value.trim();
    if (!text && !P18_IMG) { toast('اكتب حاجة أو اختار صورة'); return; }
    var btn = this;
    btn.disabled = true;
    var me = state.me || {};
    db.collection('stories').add({
      uid: state.uid,
      name: me.name || 'كاتب',
      text: text,
      img: P18_IMG || '',
      bg: String(P18_BG),
      createdAt: FS.serverTimestamp(),
      views: []
    }).then(function () {
      toast('اتنشرت الحالة ✓');
      o.style.display = 'none';
    }).catch(function (e) { btn.disabled = false; toast(authErrText(e)); });
  };
}

/* ---------------- العرض ---------------- */
function p18Close() {
  clearTimeout(P18_TIMER);
  var o = $('p18-view');
  if (o) o.style.display = 'none';
}

function p18Show() {
  clearTimeout(P18_TIMER);
  var g = P18_VG[P18_V.g];
  if (!g || !g.items.length) { p18Close(); return; }
  if (P18_V.i >= g.items.length) {
    if (P18_V.g + 1 < P18_VG.length) { P18_V.g++; P18_V.i = 0; return p18Show(); }
    return p18Close();
  }
  if (P18_V.i < 0) {
    if (P18_V.g > 0) { P18_V.g--; P18_V.i = 0; return p18Show(); }
    P18_V.i = 0;
  }
  var s = g.items[P18_V.i];
  if (!p18Live(s)) { P18_V.i++; return p18Show(); }
  var own = g.uid === state.uid;
  var o = $('p18-view');
  if (!o) {
    o = document.createElement('div');
    o.id = 'p18-view';
    o.className = 'p18-ov';
    document.body.appendChild(o);
  }
  var u = p18User(g.uid, g.name);
  var bars = g.items.map(function (x, k) {
    return '<div class="' + (k < P18_V.i ? 'done' : '') + '"><i id="p18-bar-' + k + '"></i></div>';
  }).join('');
  var stage;
  var bg = P18_BGS[+s.bg] || P18_BGS[0];
  if (s.img) {
    stage = '<img src="' + esc(s.img) + '" alt="">' + (s.text ? '<div class="p18-txt cap">' + esc(s.text) + '</div>' : '');
  } else {
    stage = '<div class="p18-txt" style="background:' + bg + '">' + esc(s.text) + '</div>';
  }
  o.innerHTML = '<div class="p18-bars">' + bars + '</div>' +
    '<div class="p18-vh">' + avatarHTML({ name: u.name || g.name, photoURL: u.photoURL, authorThumb: u.authorThumb }) +
    '<div class="grow">' + esc(g.name || 'كاتب') + '<small>' + timeAgo(s.createdAt) +
    (own ? ' · 👁 ' + ((s.views || []).length) : '') + '</small></div>' +
    (own ? '<button id="p18-del">حذف</button>' : '') +
    '<button id="p18-cl">✕</button></div>' +
    '<div class="p18-stage">' + stage +
    '<div class="p18-tap" id="p18-nx" style="left:0"></div><div class="p18-tap" id="p18-pv2" style="right:0"></div></div>';
  o.style.display = 'flex';
  $('p18-cl').onclick = p18Close;
  $('p18-nx').onclick = function () { P18_V.i++; p18Show(); };
  $('p18-pv2').onclick = function () { P18_V.i--; p18Show(); };
  if ($('p18-del')) $('p18-del').onclick = function () {
    if (!confirm('تحذف الحالة دي؟')) return;
    clearTimeout(P18_TIMER);
    db.collection('stories').doc(s.id).delete().then(function () {
      toast('اتحذفت');
      P18_ALL = P18_ALL.filter(function (x) { return x.id !== s.id; });
      g.items.splice(P18_V.i, 1);
      p18Group(); p18Paint();
      p18Show();
    }).catch(function (e) { toast(authErrText(e)); p18Show(); });
  };
  if (!own && (s.views || []).indexOf(state.uid) < 0) {
    s.views = (s.views || []).concat([state.uid]);
    db.collection('stories').doc(s.id).update({ views: firebase.firestore.FieldValue.arrayUnion(state.uid) }).catch(function () {});
  }
  var dur = Math.min(9000, 5000 + (s.text || '').length * 25);
  var bar = $('p18-bar-' + P18_V.i);
  if (bar) {
    bar.parentNode.className = 'cur';
    bar.style.transitionDuration = dur + 'ms';
    bar.style.width = '0';
    setTimeout(function () { bar.style.width = '100%'; }, 30);
  }
  P18_TIMER = setTimeout(function () { P18_V.i++; p18Show(); }, dur);
}

/* ---------------- تعديل وحذف عملك ---------------- */
function p18Act(id) {
  var p = findPost(id);
  var o = $('p18-act');
  if (!o) {
    o = document.createElement('div');
    o.id = 'p18-act';
    o.className = 'p18-act';
    o.innerHTML = '<div><button class="btn btn-gold" id="p18-a-e">تعديل</button>' +
      '<button class="btn btn-ghost" id="p18-a-d" style="color:#e07070">حذف</button>' +
      '<button class="btn btn-ghost" id="p18-a-c">إلغاء</button></div>';
    document.body.appendChild(o);
    o.onclick = function (e) { if (e.target === o) o.style.display = 'none'; };
    $('p18-a-c').onclick = function () { o.style.display = 'none'; };
  }
  o.style.display = 'flex';
  $('p18-a-e').onclick = function () { o.style.display = 'none'; p18Edit(id); };
  $('p18-a-d').onclick = function () {
    o.style.display = 'none';
    if (!confirm('تحذف العمل ده نهائيًا؟')) return;
    var pr = db.collection('posts').doc(id);
    pr.collection('media').doc('main').delete().catch(function () {}).then(function () { return pr.delete(); })
      .then(function () {
        toast('اتحذف العمل ✓');
        [].forEach.call(document.querySelectorAll('[data-postcard="' + id + '"]'), function (n) { n.remove(); });
        ['feed', 'explorePosts', 'myPosts'].forEach(function (k) {
          if (state[k]) state[k] = state[k].filter(function (x) { return x.id !== id; });
        });
      }).catch(function (e) { toast(authErrText(e)); });
  };
}

function p18Edit(id) {
  var p = findPost(id) || {};
  var o = p18Box('p18-ed', 'تعديل العمل', function () { o.style.display = 'none'; });
  $('p18-ed-b').innerHTML = '<input class="field" id="p18-et" maxlength="140" placeholder="العنوان" style="width:100%;box-sizing:border-box;margin-bottom:10px">' +
    '<textarea class="field" id="p18-eb" maxlength="5000" rows="12" placeholder="النص" style="width:100%;box-sizing:border-box"></textarea>' +
    '<button class="btn btn-gold" id="p18-es" style="width:100%;margin-top:12px">حفظ التعديل</button>';
  $('p18-et').value = p.title || '';
  $('p18-eb').value = p.body || '';
  o.style.display = 'flex';
  $('p18-es').onclick = function () {
    var t = $('p18-et').value.trim(), b = $('p18-eb').value.trim();
    if (!t && !b) { toast('اكتب عنوان أو نص'); return; }
    var btn = this; btn.disabled = true;
    db.collection('posts').doc(id).update({ title: t, body: b }).then(function () {
      p.title = t; p.body = b;
      toast('اتعدل ✓');
      o.style.display = 'none';
      if (typeof renderFeed === 'function') { try { renderFeed(); } catch (e) {} }
    }).catch(function (e) { btn.disabled = false; toast(authErrText(e)); });
  };
}

/* ---------------- الربط ---------------- */
document.addEventListener('click', function (e) {
  var t = e.target;
  if (!t.closest) return;
  if (t.closest('#p18-new')) { e.preventDefault(); e.stopPropagation(); p18OpenNew(); return; }
  var c = t.closest('[data-p18g]');
  if (c) {
    e.preventDefault(); e.stopPropagation();
    P18_VG = P18_GROUPS.map(function (x) { return { uid: x.uid, name: x.name, items: x.items.slice() }; });
    P18_V.g = +c.getAttribute('data-p18g');
    var g = P18_VG[P18_V.g];
    P18_V.i = 0;
    if (g) for (var k = 0; k < g.items.length; k++) {
      if ((g.items[k].views || []).indexOf(state.uid) < 0) { P18_V.i = k; break; }
    }
    p18Show();
    return;
  }
  var r = t.closest('.post-report');
  if (r) {
    var id = r.getAttribute('data-post'), p = findPost(id);
    if (p && p.uid === state.uid) { e.preventDefault(); e.stopPropagation(); p18Act(id); }
  }
}, true);

(function p18Boot() {
  var n = 0;
  (function tick() {
    if (state.uid && $('s-home')) { p18Listen(); p18Paint(); }
    if (++n < 60) setTimeout(tick, n < 20 ? 500 : 2000);
  })();
  setInterval(function () { if (state.uid && $('p18-strip')) p18Paint(); }, 60000);
  function resub() { if (P18_SUB) { try { P18_SUB(); } catch (e) {} P18_SUB = null; } p18Listen(); }
  setInterval(resub, 1800000);
  document.addEventListener('visibilitychange', function () { if (!document.hidden && state.uid) resub(); });
  if (typeof go === 'function') {
    var og = go;
    go = function (a, b) { og(a, b); if (a === 'home') setTimeout(function () { p18Listen(); p18Paint(); }, 300); };
  }
})();
