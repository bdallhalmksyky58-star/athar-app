/* ============================================================
   أثر | ATHAR — المرحلة ٤ (جزء 13)
   دوائر كتّاب أثر في الرئيسية · صفوف الاستكشاف ·
   كارت الكاتب بنبذة ومتابعين وزرار متابعة · عدّاد قراءات
   ============================================================ */

var P4_USERS = [];
var P4_FOLLOWS = {};
var P4_MINE = {};
var P4_VIEWED = {};

(function p4CSS() {
  if ($('p4-style')) return;
  var st = document.createElement('style');
  st.id = 'p4-style';
  st.textContent =
    '.p4-strip{display:flex;gap:14px;overflow-x:auto;padding:2px 2px 12px;-webkit-overflow-scrolling:touch}' +
    '.p4-strip::-webkit-scrollbar{display:none}' +
    '.p4-circle{background:none;border:none;display:flex;flex-direction:column;align-items:center;gap:6px;' +
    'width:66px;flex:none;cursor:pointer;padding:0}' +
    '.p4-cname{font-family:Cairo,sans-serif;font-size:11.5px;color:var(--ivory);max-width:66px;overflow:hidden;' +
    'text-overflow:ellipsis;white-space:nowrap}' +
    '.p4-head{display:flex;align-items:center;justify-content:space-between;margin:4px 2px 10px}' +
    '.p4-head b{font-family:Amiri,serif;font-size:17px;color:var(--gold)}' +
    '.p4-shelf{margin-bottom:18px}' +
    '.p4-shelfhead{font-family:Amiri,serif;font-size:17px;color:var(--gold);margin:0 2px 8px}' +
    '.p4-row{display:flex;gap:10px;overflow-x:auto;padding-bottom:8px;-webkit-overflow-scrolling:touch}' +
    '.p4-row::-webkit-scrollbar{display:none}' +
    '.p4-mini{flex:none;width:168px;text-align:right;background:var(--card);border:1px solid var(--line);' +
    'border-radius:14px;padding:12px;display:flex;flex-direction:column;gap:6px;cursor:pointer;' +
    'font-family:Cairo,sans-serif;color:var(--ivory)}' +
    '.p4-mini b{font-family:Amiri,serif;font-size:15.5px;color:var(--gold);line-height:1.5;' +
    'display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}' +
    '.p4-mini span{font-size:11.5px;color:var(--muted)}' +
    '.p4-mini .p4-views{color:var(--gold2)}' +
    '.p4-wcard{margin-bottom:12px}' +
    '.p4-bio{font-size:14px;line-height:1.9;margin:8px 0 10px;color:var(--ivory);opacity:.9}' +
    '.p4-follow{width:100%}' +
    '#p4-fl{position:fixed;inset:0;background:var(--bg);z-index:390;display:none;flex-direction:column}' +
    '#p4-fl .p4-fl-top{display:flex;align-items:center;justify-content:space-between;padding:16px 18px;' +
    'border-bottom:1px solid var(--line)}' +
    '#p4-fl .p4-fl-top b{font-family:Amiri,serif;font-size:19px;color:var(--gold)}' +
    '#p4-fl .p4-fl-body{flex:1;overflow-y:auto;padding:12px 16px 30px}' +
    '.p4-fl-row{display:flex;align-items:center;gap:12px;padding:10px 0;border-bottom:1px solid var(--line)}' +
    '.p4-fl-row .p4-follow{width:auto;padding:6px 16px;flex:none}';
  document.head.appendChild(st);
})();

/* ---------------- تحميل الكتّاب والمتابعات ---------------- */
var P4_WAIT = null;
function p4EnsureData(done) {
  if (P4_USERS.length) { if (done) done(); return; }
  if (P4_WAIT) { P4_WAIT.push(done); return; }
  P4_WAIT = [done];
  var all = function () { var w = P4_WAIT || []; P4_WAIT = null; w.forEach(function (f) { if (f) f(); }); };
  done = all;
  Promise.all([
    db.collection('users').limit(50).get().catch(function () { return null; }),
    db.collection('follows').limit(500).get().catch(function () { return null; }),
    db.collection('follows').where('follower', '==', state.uid).limit(300).get().catch(function () { return null; })
  ]).then(function (res) {
    var users = res[0], follows = res[1], mine = res[2];
    if (users) {
      users.forEach(function (d) { var o = d.data(); o.uid = d.id; P4_USERS.push(o); });
    }
    if (follows) {
      follows.forEach(function (d) {
        var o = d.data() || {};
        if (o.following) P4_FOLLOWS[o.following] = (P4_FOLLOWS[o.following] || 0) + 1;
      });
    }
    if (mine) mine.forEach(function (d) { var o = d.data() || {}; if (o.following) P4_MINE[o.following] = 1; });
    if (done) done();
  }).catch(function () { if (done) done(); });
}

/* ---------------- دوائر الكتّاب في الرئيسية ---------------- */
(function p4HomeBox() {
  var home = $('s-home');
  if (!home || $('p4-writers')) return;
  var d = document.createElement('div');
  d.id = 'p4-writers';
  d.style.display = 'none';
  d.innerHTML = '<div class="p4-head"><b>كتّاب أثر</b>' +
    '<span class="muted" style="font-size:12px">تابع اللي بيكتب حلو</span></div>' +
    '<div class="p4-strip" id="p4-strip"></div>';
  var feed = $('feed');
  if (feed && feed.parentNode) home.insertBefore(d, feed);
  else home.appendChild(d);
})();

function p4PaintWriters() {
  var box = $('p4-writers');
  if (!box) return;
  var list = P4_USERS.filter(function (u) { return u.uid !== state.uid; })
    .map(function (u) { return { u: u, n: P4_FOLLOWS[u.uid] || 0 }; })
    .sort(function (a, b) { return b.n - a.n; });
  var seenW = {};
  list = list.filter(function (x) {
    var k = String(x.u.name || '').replace(/\s+/g, ' ').trim().toLowerCase() || x.u.uid;
    if (seenW[k] || seenW[x.u.uid]) return false;
    seenW[k] = 1; seenW[x.u.uid] = 1;
    return true;
  }).slice(0, 14);
  if (!list.length) { box.style.display = 'none'; return; }
  box.style.display = 'block';
  $('p4-strip').innerHTML = list.map(function (x) {
    var first = String(x.u.name || 'كاتب').split(' ')[0];
    return '<button class="p4-circle" data-user="' + esc(x.u.uid) + '">' +
      avatarHTML(x.u, 'ring') +
      '<span class="p4-cname">' + esc(first) + '</span></button>';
  }).join('');
}

/* ---------------- صفوف الاستكشاف ---------------- */
(function p4ExploreBox() {
  var ex = $('s-explore');
  if (!ex || $('p4-shelves')) return;
  var d = document.createElement('div');
  d.id = 'p4-shelves';
  d.style.display = 'none';
  var chips = ex.querySelector('.chips');
  if (chips && chips.parentNode) ex.insertBefore(d, chips);
  else ex.appendChild(d);
})();

function p4PaintShelves() {
  var box = $('p4-shelves');
  if (!box) return;
  var q = ($('x-q') && $('x-q').value ? $('x-q').value : '').trim();
  if (q) { box.style.display = 'none'; return; }
  var posts = (state.explorePosts || []).filter(function (p) { return !p.hidden || isMod(); });
  if (!posts.length) { box.style.display = 'none'; return; }

  function secs(p) { return (p.createdAt && p.createdAt.seconds) || 0; }
  var rows = [
    { t: 'الأكثر قراءة', list: posts.slice().sort(function (a, b) { return (b.views || 0) - (a.views || 0); }) },
    { t: 'جديد', list: posts.slice().sort(function (a, b) { return secs(b) - secs(a); }) },
    { t: 'قصائد', list: posts.filter(function (p) { return p.type === 'قصيدة'; }) },
    { t: 'خواطر', list: posts.filter(function (p) { return p.type === 'خاطرة'; }) },
    { t: 'روايات', list: posts.filter(function (p) { return p.type === 'رواية'; }) }
  ];
  var html = '';
  for (var i = 0; i < rows.length; i++) {
    var list = rows[i].list.slice(0, 10);
    if (!list.length) continue;
    html += '<div class="p4-shelf"><div class="p4-shelfhead">' + rows[i].t + '</div><div class="p4-row">' +
      list.map(function (p) {
        return '<button class="p4-mini" data-openpost="' + esc(p.id) + '">' +
          '<b>' + esc(p.title || 'بدون عنوان') + '</b>' +
          '<span>' + esc(p.authorName || 'كاتب') + (p.tag ? ' · ' + esc(p.tag) : '') + '</span>' +
          '<span class="p4-views">' + (p.views ? ar(p.views) + ' قراءة' : 'جديد') + '</span>' +
          '</button>';
      }).join('') + '</div></div>';
  }
  box.innerHTML = html;
  box.style.display = html ? 'block' : 'none';
}

/* ---------------- كارت الكاتب بزرار متابعة ---------------- */
function p4MarkFollows() {
  var btns = document.querySelectorAll('.p4-follow');
  for (var i = 0; i < btns.length; i++) {
    var uid = btns[i].getAttribute('data-follow');
    var on = !!P4_MINE[uid];
    btns[i].textContent = on ? 'تتابعه ✓' : 'تابع';
    btns[i].className = 'btn btn-sm p4-follow ' + (on ? 'btn-ghost' : 'btn-gold');
  }
}

function p4ToggleFollow(uid) {
  if (!uid || uid === state.uid) return;
  var ref = db.collection('follows').doc(state.uid + '_' + uid);
  ref.get().then(function (s) {
    if (s.exists) {
      return ref.delete().then(function () {
        delete P4_MINE[uid];
        P4_FOLLOWS[uid] = Math.max(0, (P4_FOLLOWS[uid] || 1) - 1);
        p4MarkFollows();
        p4PaintWriters();
      });
    }
    return ref.set({
      follower: state.uid,
      following: uid,
      createdAt: FS.serverTimestamp()
    }).then(function () {
      P4_MINE[uid] = 1;
      P4_FOLLOWS[uid] = (P4_FOLLOWS[uid] || 0) + 1;
      p4MarkFollows();
      p4PaintWriters();
      addActivity(uid, 'follow', {});
    });
  }).catch(function (e) { toast(authErrText(e)); });
}


/* ---------------- قايمة المتابعين / يتابع ---------------- */
function p4FlBox() {
  var o = $('p4-fl');
  if (o) return o;
  o = document.createElement('div');
  o.id = 'p4-fl';
  o.innerHTML = '<div class="p4-fl-top"><b id="p4-fl-t"></b>' +
    '<button class="btn btn-ghost btn-sm" id="p4-fl-x">رجوع</button></div>' +
    '<div class="p4-fl-body" id="p4-fl-b"></div>';
  document.body.appendChild(o);
  $('p4-fl-x').onclick = function () { o.style.display = 'none'; };
  return o;
}

function p4ShowList(uid, kind) {
  if (!uid) return;
  var o = p4FlBox();
  o.style.display = 'flex';
  $('p4-fl-t').textContent = kind === 'followers' ? 'المتابِعون' : 'يتابع';
  var b = $('p4-fl-b');
  b.innerHTML = '<div class="spinner"></div>';
  var q = kind === 'followers'
    ? db.collection('follows').where('following', '==', uid).limit(60)
    : db.collection('follows').where('follower', '==', uid).limit(60);
  var field = kind === 'followers' ? 'follower' : 'following';
  Promise.all([q.get(), new Promise(function (r) { p4EnsureData(r); })]).then(function (res) {
    var ids = [];
    res[0].forEach(function (d) { var v = (d.data() || {})[field]; if (v && ids.indexOf(v) < 0) ids.push(v); });
    if (!ids.length) { b.innerHTML = '<div class="empty">لسه مفيش حد هنا.</div>'; return; }
    return Promise.all(ids.map(function (id) {
      return db.collection('users').doc(id).get().then(function (s) {
        if (!s.exists) return null;
        var u = s.data(); u.uid = id; return u;
      }).catch(function () { return null; });
    })).then(function (users) {
      users = users.filter(Boolean);
      if (!users.length) { b.innerHTML = '<div class="empty">لسه مفيش حد هنا.</div>'; return; }
      b.innerHTML = users.map(function (u) {
        var me = u.uid === state.uid;
        return '<div class="p4-fl-row">' +
          '<div class="row grow" data-flu="' + esc(u.uid) + '" style="cursor:pointer;gap:12px">' +
          avatarHTML(u) +
          '<div class="grow"><b>' + esc(u.name || 'كاتب') + '</b>' +
          '<div class="muted" style="font-size:12px"><span dir="ltr">@' + esc(u.username || '') + '</span></div></div></div>' +
          (me ? '' : '<button class="btn btn-sm p4-follow btn-gold" data-follow="' + esc(u.uid) + '">تابع</button>') +
          '</div>';
      }).join('');
      p4MarkFollows();
    });
  }).catch(function () { b.innerHTML = '<div class="empty">تعذّر التحميل.</div>'; });
}

/* ---------------- استكشاف: نسخة موسّعة ---------------- */
function p4RenderExplore() {
  var box = $('explore-list');
  if (!box) return;
  var q = ($('x-q') && $('x-q').value ? $('x-q').value : '').trim().toLowerCase();

  if (state.exploreTab === 'writers') {
    var users = (state.exploreUsers || []).filter(function (u) {
      if (u.uid === state.uid) return false;
      if (!q) return true;
      return (u.name || '').toLowerCase().indexOf(q) >= 0 || (u.username || '').toLowerCase().indexOf(q) >= 0;
    });
    if (!users.length) { box.innerHTML = '<div class="empty">مفيش كُتّاب مطابقين لسه.</div>'; return; }
    box.innerHTML = users.map(function (u) {
      var n = P4_FOLLOWS[u.uid] || 0;
      return '<div class="card p4-wcard">' +
        '<div class="row" data-user="' + esc(u.uid) + '" style="cursor:pointer">' +
          avatarHTML(u) +
          '<div class="grow"><b>' + esc(u.name || 'كاتب') + '</b>' +
            '<div class="muted" style="font-size:12px"><span dir="ltr">@' + esc(u.username || '') + '</span>' +
              (n ? ' · ' + ar(n) + ' متابع' : '') + '</div></div>' +
        '</div>' +
        (u.bio ? '<p class="amiri p4-bio">' + esc(u.bio) + '</p>' : '') +
        '<button class="btn btn-gold btn-sm p4-follow" data-follow="' + esc(u.uid) + '">تابع</button>' +
      '</div>';
    }).join('');
    p4MarkFollows();
    return;
  }

  var posts = (state.explorePosts || []).filter(function (p) {
    if (p.hidden && !isMod()) return false;
    if (!q) return true;
    return (p.title || '').toLowerCase().indexOf(q) >= 0 || (p.body || '').toLowerCase().indexOf(q) >= 0 ||
      (p.authorName || '').toLowerCase().indexOf(q) >= 0;
  });
  if (!posts.length) { box.innerHTML = '<div class="empty">مفيش منشورات مطابقة.</div>'; return; }
  box.innerHTML = posts.map(function (p) { return postCardHTML(p); }).join('');
}

/* ---------------- عدّاد القراءات ---------------- */
function p4CountView(id) {
  if (!id || P4_VIEWED[id]) return;
  P4_VIEWED[id] = 1;
  db.collection('posts').doc(id).update({ views: FS.increment(1) }).catch(function () {});
}

/* ---------------- الربط ---------------- */
function p4Wire() {
  if (typeof renderExplore === 'function') renderExplore = p4RenderExplore;

  if (typeof loadExplore === 'function') {
    var ol = loadExplore;
    loadExplore = function () {
      ol();
      setTimeout(p4PaintShelves, 900);
    };
  }

  if (typeof openPost === 'function') {
    var op = openPost;
    openPost = function (id) {
      op(id);
      setTimeout(function () { p4CountView(id); }, 300);
    };
  }

  document.addEventListener('click', function (e) {
    var f = e.target.closest ? e.target.closest('.p4-follow') : null;
    if (f) {
      e.preventDefault();
      e.stopPropagation();
      p4ToggleFollow(f.getAttribute('data-follow'));
      return;
    }
    var fu = e.target.closest ? e.target.closest('[data-flu]') : null;
    if (fu) {
      e.preventDefault();
      e.stopPropagation();
      $('p4-fl').style.display = 'none';
      go('user', fu.getAttribute('data-flu'));
      return;
    }
    var stat = null, kind = '', suid = '';
    ['my-followers', 'u-followers', 'my-following', 'u-following'].forEach(function (id) {
      var el = $(id);
      if (el && e.target.closest && el.parentNode && el.parentNode.contains(e.target)) {
        stat = el;
        kind = id.indexOf('following') >= 0 ? 'following' : 'followers';
        suid = id.indexOf('my-') === 0 ? state.uid : state.openUser;
      }
    });
    if (stat) {
      e.preventDefault();
      e.stopPropagation();
      p4ShowList(suid, kind);
      return;
    }
    var mini = e.target.closest ? e.target.closest('.p4-mini') : null;
    if (mini) {
      e.preventDefault();
      e.stopPropagation();
      go('post', mini.getAttribute('data-openpost'));
    }
  }, true);

  if (typeof paintMe === 'function') {
    var opm = paintMe;
    paintMe = function () { opm(); p4EnsureData(p4PaintWriters); };
  }

  var xq = $('x-q');
  if (xq) xq.addEventListener('input', function () { p4PaintShelves(); });

  if (typeof go === 'function') {
    var og = go;
    go = function (n, a) {
      og(n, a);
      if (n === 'home') p4EnsureData(p4PaintWriters);
      if (n === 'explore') {
        p4EnsureData(function () {});
        setTimeout(p4PaintShelves, 700);
      }
    };
  }

  var tries = 0;
  (function first() {
    if (state.uid) { p4EnsureData(p4PaintWriters); return; }
    if (++tries < 20) setTimeout(first, 500);
  })();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', function () { setTimeout(p4Wire, 0); });
} else {
  setTimeout(p4Wire, 0);
}
