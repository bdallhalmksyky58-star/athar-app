/* ============================================================
   أثر · مين شاف حالتي (سجل خاص بصاحب الحالة بس)
   ============================================================ */
var P23_MIG = {};
function p23Key() { return 'p23seen_' + state.uid; }
function p23Seen() { try { return JSON.parse(localStorage.getItem(p23Key()) || '[]'); } catch (e) { return []; } }
function p23Mark(id) {
  var a = p23Seen();
  if (a.indexOf(id) < 0) { a.push(id); try { localStorage.setItem(p23Key(), JSON.stringify(a.slice(-300))); } catch (e) {} }
}
function p23Col(id) { return db.collection('stories').doc(id).collection('seen'); }

/* نقل الأسماء القديمة (من المصفوفة العلنية) لسجل خاص، بإذن صاحب الحالة، وبعدين تفضية المصفوفة */
function p23Migrate(s) {
  if (!s || !s.id || s.uid !== state.uid || !(s.views || []).length || P23_MIG[s.id]) return;
  P23_MIG[s.id] = 1;
  var old = (s.views || []).slice();
  p23Col(s.id).get().then(function (snap) {
    var have = {};
    snap.forEach(function (d) { have[d.id] = 1; });
    var jobs = old.filter(function (u) { return u && u !== state.uid && !have[u]; }).map(function (u) {
      return p23Col(s.id).doc(u).set({ uid: u, migrated: true });
    });
    return Promise.all(jobs);
  }).then(function () {
    return db.collection('stories').doc(s.id).update({ views: [] });
  }).catch(function () { delete P23_MIG[s.id]; });
}

var p23Grp = p18Group;
p18Group = function () {
  var me = state.uid, seen = p23Seen();
  (P18_ALL || []).forEach(function (s) {
    if (s.uid === me) { p23Migrate(s); return; }
    if (seen.indexOf(s.id) >= 0 && (s.views || []).indexOf(me) < 0) s.views = (s.views || []).concat([me]);
  });
  return p23Grp.apply(this, arguments);
};

function p23Cur() {
  var g = P18_VG[P18_V.g];
  return g ? { g: g, s: g.items[P18_V.i] } : null;
}

var p23Show = p18Show;
p18Show = function () {
  var c = p23Cur();
  if (c && c.s && c.g.uid !== state.uid && p18Live(c.s) && p23Seen().indexOf(c.s.id) < 0) {
    var id = c.s.id;
    p23Mark(id);
    if ((c.s.views || []).indexOf(state.uid) < 0) c.s.views = (c.s.views || []).concat([state.uid]);
    p23Col(id).doc(state.uid).set({ uid: state.uid, at: firebase.firestore.FieldValue.serverTimestamp() }).catch(function () {});
  }
  p23Show.apply(this, arguments);
  try {
    c = p23Cur();
    if (!c || !c.s) return;
    if (c.g.uid !== state.uid) { p24Bar(c); return; }
    var s = c.s, sm = document.querySelector('#p18-view .p18-vh small');
    if (!sm) return;
    sm.innerHTML = esc(timeAgo(s.createdAt)) + ' · <span id="p23-eye" style="text-decoration:underline;cursor:pointer;padding:6px 4px">👁 <span id="p23-n">…</span> · مين شاف؟</span>';
    p23Col(s.id).get().then(function (snap) {
      var n = $('p23-n');
      var k = 0; snap.forEach(function (d) { if (!p24Hid(d.id)) k++; });
      if (n) n.textContent = ar(k);
    }).catch(function () { var n = $('p23-n'); if (n) n.textContent = '؟'; });
    $('p23-eye').onclick = function (e) { e.stopPropagation(); p23Open(s); };
  } catch (e) {}
};

function p23Ms(v) {
  if (!v) return 0;
  if (v.toMillis) return v.toMillis();
  if (v.seconds) return v.seconds * 1000;
  return 0;
}

function p23Open(s) {
  clearTimeout(P18_TIMER);
  var o = $('p23-vw');
  if (!o) {
    o = document.createElement('div');
    o.id = 'p23-vw';
    o.style.cssText = 'position:fixed;inset:0;z-index:460;background:rgba(0,0,0,.7);display:flex;align-items:flex-end';
    document.body.appendChild(o);
  }
  o.innerHTML = '<div style="width:100%;max-height:75vh;overflow:auto;background:var(--bg);border-radius:20px 20px 0 0;padding:16px;border-top:2px solid var(--gold)">' +
    '<div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:10px"><b style="font-size:17px" id="p23-t">👁 شافوا حالتك</b>' +
    '<button class="btn btn-ghost btn-sm" id="p23-x">رجوع</button></div>' +
    '<div id="p23-list"><div class="spinner"></div></div></div>';
  o.style.display = 'flex';
  $('p23-x').onclick = function () { o.style.display = 'none'; p18Show(); };
  p23Col(s.id).limit(300).get().then(function (snap) {
    var rows = [];
    snap.forEach(function (d) { if (p24Hid(d.id)) return; var x = d.data() || {}; rows.push({ uid: d.id, t: p23Ms(x.at), old: !!x.migrated, re: (x.react && x.react !== 'none') ? x.react : '' }); });
    rows.sort(function (a, b) { return (b.t - a.t); });
    $('p23-t').textContent = '👁 شافوا حالتك (' + ar(rows.length) + ')';
    var box = $('p23-list');
    if (!rows.length) { box.innerHTML = '<div class="empty">لسه محدش شاف الحالة دي.</div>'; return; }
    return Promise.all(rows.map(function (r) {
      return db.collection('users').doc(r.uid).get().then(function (d) { r.u = d.exists ? d.data() : null; }, function () { r.u = null; });
    })).then(function () {
      box.innerHTML = rows.map(function (r) {
        var u = r.u;
        return '<div data-p23u="' + esc(r.uid) + '" style="display:flex;gap:10px;align-items:center;padding:8px 0;border-bottom:1px solid rgba(255,255,255,.06);' + (u ? 'cursor:pointer' : '') + '">' +
          avatarHTML({ name: (u && u.name) || '؟', photoURL: u && u.photoURL, authorThumb: u && u.authorThumb }) +
          '<div class="grow"><div>' + esc(u ? (u.name || 'كاتب') : 'حساب محذوف') + '</div>' +
          (r.re ? '<span style="font-size:24px">' + (P24_E[r.re] || '') + '</span>' : '') + '<small class="muted">' + (r.t ? timeAgo({ toMillis: function () { return r.t; }, seconds: Math.floor(r.t / 1000) }) : 'من قبل التحديث · الوقت مش معروف') + '</small></div></div>';
      }).join('');
    });
  }).catch(function () { var b = $('p23-list'); if (b) b.innerHTML = '<div class="empty">تعذّر تحميل القائمة.</div>'; });
}

document.addEventListener('click', function (e) {
  var r = e.target.closest && e.target.closest('[data-p23u]');
  if (!r || !r.parentNode || r.parentNode.id !== 'p23-list') return;
  var uid = r.getAttribute('data-p23u');
  e.preventDefault(); e.stopPropagation();
  $('p23-vw').style.display = 'none';
  p18Close();
  go('user', uid);
}, true);


/* ---------------- رد وتفاعل على حالة حد تاني ---------------- */
function p24Hid(uid) { return typeof p20Hidden === 'function' && p20Hidden(uid); }
function p24Blk(uid) { return typeof p20Blocked === 'function' && p20Blocked(uid); }
var P24_E = { heart: '♥', like: '👍', laugh: '😂', meh: '😑' };
function p24Key() { return 'p24r_' + state.uid; }
function p24Map() { try { return JSON.parse(localStorage.getItem(p24Key()) || '{}'); } catch (e) { return {}; } }
function p24Save(m) {
  var k = Object.keys(m);
  if (k.length > 300) k.slice(0, k.length - 300).forEach(function (x) { delete m[x]; });
  try { localStorage.setItem(p24Key(), JSON.stringify(m)); } catch (e) {}
}

function p24Bar(c) {
  var o = $('p18-view'), s = c.s;
  if (!o || !state.uid || p24Hid(c.g.uid)) return;
  var old = $('p24-bar'); if (old) old.remove();
  var cur = p24Map()[s.id] || '';
  var b = document.createElement('div');
  b.id = 'p24-bar';
  b.style.cssText = 'position:absolute;left:0;right:0;bottom:0;z-index:6;padding:26px 12px calc(12px + env(safe-area-inset-bottom));background:linear-gradient(transparent,rgba(0,0,0,.78));direction:rtl';
  b.innerHTML = '<div style="display:flex;justify-content:center;gap:14px;margin-bottom:10px">' +
    Object.keys(P24_E).map(function (k) {
      return '<button data-p24r="' + k + '" style="width:46px;height:46px;border-radius:50%;border:2px solid ' + (cur === k ? 'var(--gold)' : 'rgba(255,255,255,.25)') +
        ';background:' + (cur === k ? 'rgba(212,175,55,.25)' : 'rgba(255,255,255,.1)') + ';font-size:24px;line-height:1;color:' + (k === 'heart' ? '#ff4d6d' : '#fff') + ';cursor:pointer">' + P24_E[k] + '</button>';
    }).join('') + '</div>' +
    '<div style="display:flex;gap:8px;align-items:center"><input id="p24-in" maxlength="800" placeholder="ردّ على الحالة…" autocomplete="off" enterkeyhint="send" ' +
    'style="flex:1;min-width:0;background:rgba(255,255,255,.12);border:1.5px solid rgba(255,255,255,.3);border-radius:999px;color:#fff;padding:11px 16px;font:16px Cairo,sans-serif">' +
    '<button id="p24-go" style="opacity:.45;background:var(--gold);color:#000;border:none;border-radius:999px;padding:11px 18px;font:700 14px Cairo,sans-serif;flex:none">إرسال</button></div>';
  o.appendChild(b);
  var inp = $('p24-in');
  inp.onfocus = function () { clearTimeout(P18_TIMER); };
  inp.oninput = function () { $('p24-go').style.opacity = inp.value.trim() ? '1' : '.45'; };
  inp.onkeydown = function (e) { if (e.key === 'Enter') { e.preventDefault(); p24Reply(c); } };
  $('p24-go').onclick = function () { p24Reply(c); };
  Array.prototype.forEach.call(b.querySelectorAll('[data-p24r]'), function (btn) {
    btn.onclick = function (e) { e.stopPropagation(); p24React(c, btn.getAttribute('data-p24r')); };
  });
}

function p24Pop(emoji) {
  var o = $('p18-view'); if (!o) return;
  var d = document.createElement('div');
  d.textContent = emoji;
  d.style.cssText = 'position:absolute;z-index:7;left:50%;bottom:90px;font-size:56px;transition:all 900ms ease-out;transform:translateX(-50%);opacity:1;pointer-events:none';
  o.appendChild(d);
  setTimeout(function () { d.style.bottom = '55%'; d.style.opacity = '0'; }, 30);
  setTimeout(function () { d.remove(); }, 1000);
}

function p24React(c, key) {
  if (p24Blk(c.g.uid)) { toast('أنت حاظر الحساب ده. ألغِ الحظر الأول'); return; }
  var s = c.s, m = p24Map(), prev = m[s.id] || '';
  var next = prev === key ? 'none' : key;
  var col = p23Col(s.id).doc(state.uid);
  var up = function () { return col.update({ react: next }); };
  m[s.id] = next === 'none' ? '' : next;
  p24Save(m);
  if (next !== 'none') p24Pop(P24_E[next]);
  p24Bar(c);
  up().catch(function () {
    return col.set({ uid: state.uid, at: firebase.firestore.FieldValue.serverTimestamp() }).catch(function () {}).then(up);
  }).catch(function (e) { toast(authErrText(e)); });
}

function p24Reply(c) {
  var inp = $('p24-in'), s = c.s;
  var text = inp ? inp.value.trim() : '';
  if (!text) return;
  if (p24Blk(c.g.uid)) { toast('أنت حاظر الحساب ده. ألغِ الحظر الأول'); return; }
  if (text.length > 800) text = text.slice(0, 800);
  var uid = c.g.uid, me = state.me || {}, btn = $('p24-go');
  if (btn) btn.disabled = true;
  var prevTxt = s.img && !s.text ? 'صورة' : String(s.text || '').replace(/\s+/g, ' ').slice(0, 50);
  var body = '↩ ردّ على حالتك «' + prevTxt + '»\n' + text;
  var cid = p5Cid(state.uid, uid), cref = db.collection('conversations').doc(cid);
  cref.get().then(function (d) {
    var prev = d.exists ? (d.data() || {}) : null;
    var names = Object.assign({}, prev && prev.names ? prev.names : {});
    names[state.uid] = me.name || 'كاتب';
    names[uid] = c.g.name || 'كاتب';
    var last = ('↩ ' + text).slice(0, 200), write;
    if (!prev) {
      var doc = { members: cid.split('_'), names: names, lastText: last, lastFrom: state.uid, lastAt: firebase.firestore.FieldValue.serverTimestamp() };
      doc['seen_' + state.uid] = firebase.firestore.FieldValue.serverTimestamp();
      write = cref.set(doc);
    } else {
      var upd = { names: names, lastText: last, lastFrom: state.uid, lastAt: firebase.firestore.FieldValue.serverTimestamp() };
      upd['seen_' + state.uid] = firebase.firestore.FieldValue.serverTimestamp();
      write = cref.update(upd);
    }
    var notify = !prev || prev.lastFrom !== state.uid;
    return write.then(function () {
      return cref.collection('messages').add({ from: state.uid, text: body, createdAt: firebase.firestore.FieldValue.serverTimestamp() });
    }).then(function () {
      if (notify) addActivity(uid, 'dm', { text: (me.name || 'حد') + ' ردّ على حالتك' });
      toast('اتبعت الرد ✓');
      p18Show();
    });
  }).catch(function (e) { toast(authErrText(e)); if (btn) btn.disabled = false; });
}
