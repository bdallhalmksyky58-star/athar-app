var P5_UNSUB = null;
var P5_CID = '';
var P5_OTHER = null;

(function p5CSS() {
  if ($('p5-style')) return;
  var st = document.createElement('style');
  st.id = 'p5-style';
  st.textContent =
    '.p5-ov{position:fixed;inset:0;background:var(--bg);z-index:395;display:none;flex-direction:column}' +
    '.p5-top{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:14px 16px;' +
    'border-bottom:1px solid var(--line)}' +
    '.p5-top b{font-family:Amiri,serif;font-size:19px;color:var(--gold)}' +
    '.p5-body{flex:1;overflow-y:auto;padding:12px 16px 20px;-webkit-overflow-scrolling:touch}' +
    '.p5-row{display:flex;align-items:center;gap:12px;padding:12px 0;border-bottom:1px solid var(--line);cursor:pointer}' +
    '.p5-row .p5-last{font-size:13px;color:var(--muted);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:60vw}' +
    '.p5-row.unread .p5-last{color:var(--ivory);font-weight:700}' +
    '.p5-dot{width:10px;height:10px;border-radius:50%;background:var(--gold);flex:none}' +
    '.p5-msgs{display:flex;flex-direction:column;gap:8px}' +
    '.p5-b{max-width:78%;padding:9px 13px;border-radius:16px;font-size:14.5px;line-height:1.8;white-space:pre-wrap;' +
    'word-wrap:break-word;background:var(--card);border:1px solid var(--line);color:var(--ivory);align-self:flex-end}' +
    '.p5-b.me{background:var(--gold);color:#1a1405;border-color:var(--gold);align-self:flex-start}' +
    '.p5-t{font-size:10.5px;opacity:.65;margin-top:2px}' +
    '.p5-send{display:flex;gap:8px;padding:10px 12px;border-top:1px solid var(--line);background:var(--bg)}' +
    '.p5-send textarea{flex:1;resize:none;height:44px;max-height:110px;border-radius:22px;padding:11px 16px;' +
    'background:var(--card);border:1px solid var(--line);color:var(--ivory);font-family:Cairo,sans-serif;font-size:14px}' +
    '.p5-envbtn{position:relative;background:none;border:none;padding:4px;cursor:pointer;display:flex}' +
    '.p5-envbtn i{position:absolute;top:1px;right:1px;width:9px;height:9px;border-radius:50%;background:var(--gold);display:none}';
  document.head.appendChild(st);
})();

var P5_ENV = '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#D4AF37" stroke-width="1.8" ' +
  'stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="3"/>' +
  '<path d="M3.5 7.5l8.5 6 8.5-6"/></svg>';

function p5Cid(a, b) { return a < b ? a + '_' + b : b + '_' + a; }
function p5Secs(t) { return (t && t.seconds) || 0; }

function p5Box(id, title, onBack) {
  var o = $(id);
  if (o) return o;
  o = document.createElement('div');
  o.id = id;
  o.className = 'p5-ov';
  o.innerHTML = '<div class="p5-top"><b id="' + id + '-t">' + title + '</b>' +
    '<button class="btn btn-ghost btn-sm" id="' + id + '-x">رجوع</button></div>' +
    '<div class="p5-body" id="' + id + '-b"></div>';
  document.body.appendChild(o);
  $(id + '-x').onclick = onBack;
  return o;
}

/* ---------------- الصندوق ---------------- */
function p5Unread(c) {
  return c.lastFrom && c.lastFrom !== state.uid && p5Secs(c.lastAt) > p5Secs(c['seen_' + state.uid]);
}

function p5LoadConvs() {
  return db.collection('conversations').where('members', 'array-contains', state.uid).limit(40).get().then(function (s) {
    var arr = [];
    s.forEach(function (d) {
      var o = d.data() || {};
      o.id = d.id;
      if (o.members && o.members.indexOf(state.uid) >= 0) arr.push(o);
    });
    arr.sort(function (a, b) { return p5Secs(b.lastAt) - p5Secs(a.lastAt); });
    return arr;
  });
}

function p5Dot() {
  if (!state.uid) return;
  p5LoadConvs().then(function (arr) {
    var any = arr.some(p5Unread);
    var i = document.querySelector('#p5-env i');
    if (i) i.style.display = any ? 'block' : 'none';
  }).catch(function () {});
}

function p5OpenInbox() {
  var o = p5Box('p5-inbox', 'الرسايل', function () { o.style.display = 'none'; p5Dot(); });
  o.style.display = 'flex';
  var b = $('p5-inbox-b');
  b.innerHTML = '<div class="spinner"></div>';
  p5LoadConvs().then(function (arr) {
    if (!arr.length) {
      b.innerHTML = '<div class="empty">مفيش رسايل لسه. افتح ملف أي كاتب واضغط «مراسلة».</div>';
      return;
    }
    b.innerHTML = arr.map(function (c) {
      var other = c.members[0] === state.uid ? c.members[1] : c.members[0];
      var nm = (c.names && c.names[other]) || 'كاتب';
      var un = p5Unread(c);
      return '<div class="p5-row' + (un ? ' unread' : '') + '" data-p5c="' + esc(other) + '" data-p5n="' + esc(nm) + '">' +
        avatarHTML({ name: nm }) +
        '<div class="grow"><b>' + esc(nm) + '</b><div class="p5-last">' +
        (c.lastFrom === state.uid ? 'أنت: ' : '') + esc(c.lastText || '') + '</div></div>' +
        (un ? '<span class="p5-dot"></span>' : '<span class="muted" style="font-size:11px">' + timeAgo(c.lastAt) + '</span>') +
        '</div>';
    }).join('');
  }).catch(function () { b.innerHTML = '<div class="empty">تعذّر تحميل الرسايل.</div>'; });
}

/* ---------------- المحادثة ---------------- */
function p5CloseChat() {
  if (P5_UNSUB) { try { P5_UNSUB(); } catch (e) {} P5_UNSUB = null; }
  var o = $('p5-chat');
  if (o) o.style.display = 'none';
  p5Dot();
}

function p5MarkSeen() {
  if (!P5_CID) return;
  var upd = {};
  upd['seen_' + state.uid] = FS.serverTimestamp();
  db.collection('conversations').doc(P5_CID).update(upd).catch(function () {});
}

function p5OpenChat(uid, name) {
  if (!uid || uid === state.uid) return;
  var o = p5Box('p5-chat', '', p5CloseChat);
  if (!$('p5-send')) {
    var s = document.createElement('div');
    s.id = 'p5-send';
    s.className = 'p5-send';
    s.innerHTML = '<textarea id="p5-in" maxlength="1000" placeholder="اكتب رسالتك..."></textarea>' +
      '<button class="btn btn-gold btn-pill" id="p5-go">ابعت</button>';
    o.appendChild(s);
    $('p5-go').onclick = p5Send;
  }
  if (P5_UNSUB) { try { P5_UNSUB(); } catch (e) {} P5_UNSUB = null; }
  P5_OTHER = { uid: uid, name: name || 'كاتب' };
  P5_CID = p5Cid(state.uid, uid);
  $('p5-chat-t').textContent = P5_OTHER.name;
  $('p5-in').value = '';
  o.style.display = 'flex';
  var b = $('p5-chat-b');
  b.innerHTML = '<div class="spinner"></div>';
  var cid = P5_CID;
  P5_UNSUB = db.collection('conversations').doc(cid).collection('messages')
    .orderBy('createdAt', 'desc').limit(100).onSnapshot(function (snap) {
      if (cid !== P5_CID) return;
      var arr = [];
      snap.forEach(function (d) { var m = d.data() || {}; m.id = d.id; arr.push(m); });
      arr.reverse();
      if (!arr.length) {
        b.innerHTML = '<div class="empty">ابدأ المحادثة. اكتب أول رسالة.</div>';
        return;
      }
      b.innerHTML = '<div class="p5-msgs">' + arr.map(function (m) {
        return '<div class="p5-b' + (m.from === state.uid ? ' me' : '') + '">' + esc(m.text) +
          '<div class="p5-t">' + (m.createdAt ? timeAgo(m.createdAt) : '') + '</div></div>';
      }).join('') + '</div>';
      b.scrollTop = b.scrollHeight;
      p5MarkSeen();
    }, function () { b.innerHTML = '<div class="empty">تعذّر فتح المحادثة.</div>'; });
}

function p5Send() {
  var inp = $('p5-in');
  var text = (inp.value || '').trim();
  if (!text || !P5_OTHER) return;
  if (text.length > 1000) text = text.slice(0, 1000);
  var other = P5_OTHER, cid = P5_CID;
  var me = state.me || {};
  var btn = $('p5-go');
  btn.disabled = true;
  var cref = db.collection('conversations').doc(cid);
  cref.get().then(function (s) {
    var prev = s.exists ? (s.data() || {}) : null;
    var names = Object.assign({}, prev && prev.names ? prev.names : {});
    names[state.uid] = me.name || 'كاتب';
    names[other.uid] = other.name;
    var last = text.slice(0, 200);
    var write;
    if (!prev) {
      var members = cid.split('_');
      var doc = { members: members, names: names, lastText: last, lastFrom: state.uid, lastAt: FS.serverTimestamp() };
      doc['seen_' + state.uid] = FS.serverTimestamp();
      write = cref.set(doc);
    } else {
      var upd = { names: names, lastText: last, lastFrom: state.uid, lastAt: FS.serverTimestamp() };
      upd['seen_' + state.uid] = FS.serverTimestamp();
      write = cref.update(upd);
    }
    var notify = !prev || prev.lastFrom === state.uid ? !prev : true;
    return write.then(function () {
      return cref.collection('messages').add({ from: state.uid, text: text, createdAt: FS.serverTimestamp() });
    }).then(function () {
      inp.value = '';
      if (notify) addActivity(other.uid, 'dm', { text: (me.name || 'حد') + ' بعتلك رسالة' });
    });
  }).catch(function (e) { toast(authErrText(e)); })
    .then(function () { btn.disabled = false; });
}

/* ---------------- أزرار الدخول ---------------- */
function p5Wire() {
  var top = document.querySelector('#s-home .topbar');
  if (top && !$('p5-env')) {
    var svg = top.querySelector('svg');
    var wrap = document.createElement('div');
    wrap.style.cssText = 'display:flex;align-items:center;gap:12px';
    var eb = document.createElement('button');
    eb.id = 'p5-env';
    eb.className = 'p5-envbtn';
    eb.setAttribute('aria-label', 'الرسايل');
    eb.innerHTML = P5_ENV + '<i></i>';
    wrap.appendChild(eb);
    if (svg) wrap.appendChild(svg);
    top.appendChild(wrap);
  }
  var fb = $('btn-follow');
  if (fb && !$('p5-msg-btn')) {
    var mb = document.createElement('button');
    mb.id = 'p5-msg-btn';
    mb.className = 'btn btn-ghost btn-pill';
    mb.textContent = 'مراسلة';
    fb.parentNode.insertBefore(mb, fb.nextSibling);
  }

  document.addEventListener('click', function (e) {
    var t = e.target;
    if (!t.closest) return;
    if (t.closest('#p5-env')) { e.preventDefault(); e.stopPropagation(); p5OpenInbox(); return; }
    if (t.closest('#p5-msg-btn')) {
      e.preventDefault(); e.stopPropagation();
      var u = state.openUserData || {};
      p5OpenChat(state.openUser, u.name);
      return;
    }
    var r = t.closest('[data-p5c]');
    if (r) {
      e.preventDefault(); e.stopPropagation();
      $('p5-inbox').style.display = 'none';
      p5OpenChat(r.getAttribute('data-p5c'), r.getAttribute('data-p5n'));
    }
  }, true);

  if (typeof go === 'function') {
    var og = go;
    go = function (n, a) {
      og(n, a);
      if (n === 'home') setTimeout(p5Dot, 400);
    };
  }
  var tries = 0;
  (function first() {
    if (state.uid) { p5Dot(); return; }
    if (++tries < 20) setTimeout(first, 500);
  })();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', function () { setTimeout(p5Wire, 0); });
} else {
  setTimeout(p5Wire, 0);
}
