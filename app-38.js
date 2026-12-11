/* ============================================================
   أثر · منشن للكل + ردود على التعليقات
   ١) «منشن للكل» في شاشة النشر: أي عضو، في المنشورات بس.
      علامة mentionAll بتتحفظ مع المنشور، والإشعارات بتقراها
      من المنشورات نفسها (مفيش إشعار لكل عضو = مفيش سبام ولا مصاريف).
   ٢) ردود على التعليقات: مستوى واحد تحت الكومنت، والرد بيبان
      متداخل تحته ومكتوب «ردًا على فلان».
   ============================================================ */
var P37B = { reply: null };

/* ---------------- التنسيقات ---------------- */
(function p37bCSS() {
  if ($('p37b-style')) return;
  var st = document.createElement('style');
  st.id = 'p37b-style';
  st.textContent =
    '#p37b-mrow{display:flex;gap:12px;align-items:flex-start;margin:14px 0 0;padding:12px 14px}' +
    '#p37b-mention{appearance:none;-webkit-appearance:none;width:46px;height:26px;border-radius:999px;' +
      'background:var(--line);position:relative;transition:.2s;flex:0 0 auto;cursor:pointer;border:none;outline:none;margin-top:2px}' +
    '#p37b-mention:checked{background:var(--gold)}' +
    '#p37b-mention::after{content:"";position:absolute;top:3px;left:3px;width:20px;height:20px;border-radius:50%;' +
      'background:#fff;transition:.2s}' +
    '#p37b-mention:checked::after{left:23px}' +
    '.p37b-kids{margin-top:8px;padding-right:12px;border-right:2px solid rgba(212,175,55,.32)}' +
    '.p37b-kids .card{background:#15151d}' +
    '.p37b-kids .avatar{width:30px;height:30px;font-size:13px}' +
    '.p37b-rep{color:var(--gold2);cursor:pointer;font-weight:700}' +
    '.p37b-in{display:flex;gap:8px;margin:8px 0 2px}' +
    '.p37b-in input{flex:1;margin:0}' +
    '.p37b-on{font-size:11.5px;color:var(--gold2)}';
  document.head.appendChild(st);
})();

/* ---------------- ١) منشن للكل ---------------- */
(function p37bToggle() {
  function inject() {
    var sc = $('s-publish');
    if (!sc || $('p37b-mrow')) return;
    var d = document.createElement('div');
    d.id = 'p37b-mrow';
    d.className = 'card';
    d.innerHTML =
      '<div class="grow"><b style="font-size:14px">منشن للكل</b>' +
        '<div class="muted" style="font-size:12px;line-height:1.85;margin-top:3px">' +
          'الإشعار بالمنشور ده هيوصل لكل الأعضاء، مش لمتابعينك بس.</div></div>' +
      '<input type="checkbox" id="p37b-mention">';
    var anchor = sc.querySelector('.row.spread.muted');
    if (anchor && anchor.parentNode) anchor.parentNode.insertBefore(d, anchor);
    else sc.appendChild(d);
  }
  inject();
  (function tick() { inject(); if (!$('p37b-mrow')) setTimeout(tick, 600); })();
})();

function p37bMentionOn() {
  var c = $('p37b-mention');
  return !!(c && c.checked);
}

function p37bMentionReset() {
  var c = $('p37b-mention');
  if (c) c.checked = false;
}

/* نفس مسار النشر القديم بالظبط + علامة المنشن */
function p37bPublish() {
  var title = $('pub-title').value.trim();
  var body = $('pub-body').value.trim();
  if (!title && !body) { toast('اكتب عنوان أو نص الأول'); return; }
  if (body.length > 5000) { toast('النص طويل جدًا (٥٠٠٠ حرف كحد أقصى)'); return; }
  if (!state.uid || !db) { toast('سجّل دخول الأول'); return; }

  var mention = p37bMentionOn();
  var btn = $('publish-btn');
  if (btn) { btn.disabled = true; btn.textContent = '…'; }
  var id = db.collection('posts').doc().id;
  var me = state.me || {};
  var mod = isMod();

  var chain = Promise.resolve({ thumb: '', full: '' });
  if (state.pubFile) {
    if (btn) btn.textContent = 'بجهّز الصورة…';
    chain = makeImage(state.pubFile, 480, 26000).then(function (thumb) {
      return makeImage(state.pubFile, 1000, 210000).then(function (full) {
        return { thumb: thumb, full: full };
      });
    });
  }

  chain.then(function (imgs) {
    if (btn) btn.textContent = '…';
    var base = {
      uid: state.uid,
      authorName: me.name || '',
      authorUsername: me.username || '',
      authorThumb: me.photoThumb || me.photoURL || '',
      type: state.pubType || 'خاطرة',
      title: title, body: body, tag: state.pubTag || '',
      imageThumb: imgs.thumb || '', hasImage: !!imgs.thumb,
      createdAt: FS.serverTimestamp()
    };
    if (mention) base.mentionAll = true;

    if (mod) {
      base.likedBy = []; base.likes = 0; base.comments = 0; base.hidden = false;
      return db.collection('posts').doc(id).set(base).then(function () {
        if (!imgs.full) return null;
        return db.collection('posts').doc(id).collection('media').doc('main').set({
          uid: state.uid, kind: 'image', data: imgs.full, createdAt: FS.serverTimestamp()
        });
      }).then(function () { p37bMentionReset(); p2Done('نُشر عملك ✓'); });
    }

    base.imageFull = imgs.full || '';
    base.status = 'pending';
    return db.collection('pending').doc(id).set(base).then(function () {
      return p2TellFounder(me.name || 'كاتب', title);
    }).then(function () {
      p37bMentionReset();
      p2Done('راح للمراجعة ✓ هننشره بعد الموافقة');
    });
  }).catch(function (e) {
    toast(authErrText(e));
  }).then(function () {
    if (btn) { btn.disabled = false; btn.textContent = 'نشر'; }
  });
}

/* الموافقة على منشور من قايمة المراجعة — بنفس منطق app-10 + المنشن */
function p37bApprove(id) {
  var p = (typeof p2Queue !== 'undefined' && p2Queue) ? p2Queue[id] : null;
  if (!p) { toast('حدّث القائمة وجرّب تاني'); return; }
  var post = {
    uid: p.uid,
    authorName: p.authorName || '',
    authorUsername: p.authorUsername || '',
    authorThumb: p.authorThumb || '',
    type: p.type || 'خاطرة',
    title: p.title || '',
    body: p.body || '',
    tag: p.tag || '',
    imageThumb: p.imageThumb || '',
    hasImage: !!p.imageThumb,
    likedBy: [], likes: 0, comments: 0, hidden: false,
    createdAt: FS.serverTimestamp()
  };
  if (p.mentionAll) post.mentionAll = true;
  db.collection('posts').doc(id).set(post).then(function () {
    if (!p.imageFull) return null;
    return db.collection('posts').doc(id).collection('media').doc('main').set({
      uid: p.uid, kind: 'image', data: p.imageFull, createdAt: FS.serverTimestamp()
    });
  }).then(function () {
    return db.collection('pending').doc(id).delete();
  }).then(function () {
    addActivity(p.uid, 'mod', { text: 'تمت الموافقة على «' + (p.title || 'عملك') + '» ونُشر في أثر ✓' });
    toast('نُشر ✓');
    loadPendingAll();
  }).catch(function (e) { toast(authErrText(e)); });
}

/* ---------------- ٢) الإشعارات: نشاط + منشن للكل ---------------- */
function p37bMentionLine(n) {
  return '<b>' + esc(n.authorName || 'كاتب') + '</b> عمل منشن للكل' +
    (n.title ? ': «' + esc(n.title) + '»' : '');
}

function p37bNotifs() {
  var box = $('notif-list');
  if (!box) return;
  box.innerHTML = '<div class="spinner"></div>';
  if (state.notifUnsub) state.notifUnsub();

  var items = [];
  var gotActivity = false;
  var gotMentions = false;

  function paint() {
    if (!gotActivity || !gotMentions) return;
    if (!items.length) { box.innerHTML = '<div class="empty">مفيش إشعارات لسه.</div>'; P37B.items = []; return; }
    items.sort(function (a, b) { return (b.secs || 0) - (a.secs || 0); });
    P37B.items = items;
    box.innerHTML = items.map(function (n, i) {
      var tgt = n.mention ? 'افتح العمل' : p37Target(n);
      var line = n.mention ? p37bMentionLine(n) : p37NotifLine(n);
      return '<div class="card row' + (n.read ? '' : ' unread') + '" data-p37n="' + i + '" style="cursor:pointer">' +
        avatarHTML({ name: n.mention ? n.authorName : n.fromName, photoURL: n.mention ? n.authorThumb : n.fromPhoto }) +
        '<div class="grow">' +
          '<div style="font-size:14px">' + line + '</div>' +
          '<div class="muted" style="font-size:12px">' + timeAgo(n.createdAt) +
            (tgt ? ' · <span style="color:var(--gold2)">' + tgt + '</span>' : '') + '</div>' +
        '</div>' +
        (n.mention
          ? '<span class="p37b-on">منشن</span>'
          : (n.read ? '' : '<span class="p37-dot" style="width:9px;height:9px;border-radius:50%;background:var(--gold);display:inline-block"></span>')) +
        '</div>';
    }).join('');
  }

  state.notifUnsub = db.collection('activity').where('toUid', '==', state.uid).limit(60)
    .onSnapshot(function (snap) {
      items = items.filter(function (x) { return x.mention; });
      snap.forEach(function (d) {
        var o = d.data() || {}; o.id = d.id;
        o.secs = (o.createdAt && o.createdAt.seconds) || 0;
        items.push(o);
      });
      gotActivity = true;
      paint();
    }, function (e) {
      gotActivity = true;
      if (gotMentions) box.innerHTML = '<div class="empty">' + esc(authErrText(e)) + '</div>';
    });

  // آخر ٤٠ منشور، ونطلع منهم اللي فيه منشن للكل (أحدث ٨) — من غير أي index
  db.collection('posts').orderBy('createdAt', 'desc').limit(40).get().then(function (s) {
    var ms = [];
    s.forEach(function (d) {
      var o = d.data() || {};
      if (!o.mentionAll) return;
      if (o.hidden) return;
      o.id = d.id;
      o.mention = true;
      o.secs = (o.createdAt && o.createdAt.seconds) || 0;
      o.read = true;
      ms.push(o);
    });
    ms.sort(function (x, y) { return y.secs - x.secs; });
    ms.slice(0, 8).forEach(function (o) { items.push(o); });
    gotMentions = true;
    paint();
  }).catch(function () {
    gotMentions = true;
    paint();
  });
}

document.addEventListener('click', function (e) {
  var el = e.target && e.target.closest ? e.target.closest('[data-p37n]') : null;
  if (!el) return;
  var list = P37B.items || [];
  var n = list[+el.getAttribute('data-p37n')];
  if (!n) return;
  e.preventDefault();
  e.stopPropagation();
  if (n.mention) { go('post', n.id); return; }
  if (!n.read) {
    n.read = true;
    el.classList.remove('unread');
    var dot = el.querySelector('.p37-dot');
    if (dot) dot.style.display = 'none';
    try { db.collection('activity').doc(n.id).update({ read: true }).catch(function () {}); } catch (err) {}
  }
  if (n.type === 'reply' && n.postId) { go('post', n.postId); return; }
  p37Open(n);
}, true);

/* ---------------- ٣) ردود على التعليقات ---------------- */
function p37bCommentCard(c, replies, flat) {
  var canReply = !c.replyTo;
  var h = '<div class="card row" style="align-items:flex-start' + (c.replyTo ? ';background:#15151d' : '') + '">' +
    avatarHTML({ name: c.name, photoURL: c.photoURL }) +
    '<div class="grow"><b style="font-size:14px">' + esc(c.name || 'قارئ') + '</b>' +
      (c.replyTo && c.replyToName
        ? ' <span class="muted" style="font-size:11.5px">ردًا على ' + esc(c.replyToName) + '</span>' : '') +
      '<div class="small" style="margin-top:4px">' + esc(c.text) + '</div>' +
      '<div class="muted" style="font-size:11.5px;margin-top:4px">' + timeAgo(c.createdAt) +
        (canReply
          ? ' · <span class="p37b-rep" data-rep="' + esc(c.id) + '" data-uid="' + esc(c.uid || '') +
            '" data-name="' + esc(c.name || '') + '">رد</span>'
          : '') +
      '</div>' +
      (canReply ? '<div id="p37b-in-' + esc(c.id) + '"></div>' : '') +
    '</div></div>';

  if (canReply && replies && replies.length) {
    h += '<div class="p37b-kids">' + replies.map(function (r) {
      return p37bCommentCard(r, [], true);
    }).join('') + '</div>';
  }
  return h;
}

function p37bComments(postId) {
  var box = $('comments');
  if (!box) return;
  if (state.commentsUnsub) { state.commentsUnsub(); state.commentsUnsub = null; }
  state.commentsUnsub = db.collection('posts').doc(postId).collection('comments')
    .orderBy('createdAt', 'asc').limit(200)
    .onSnapshot(function (snap) {
      var arr = [];
      snap.forEach(function (d) { var c = d.data() || {}; c.id = d.id; arr.push(c); });
      if (!arr.length) { box.innerHTML = '<div class="empty">مفيش تعليقات. كن أول واحد.</div>'; return; }
      var tops = [], kids = {}, byId = {};
      arr.forEach(function (c) { byId[c.id] = c; });
      arr.forEach(function (c) {
        if (!c.replyTo) { tops.push(c); return; }
        if (!byId[c.replyTo]) { tops.push(c); return; }   // الكومنت الأصلي اتحذف
        (kids[c.replyTo] = kids[c.replyTo] || []).push(c);
      });
      box.innerHTML = tops.map(function (c) { return p37bCommentCard(c, kids[c.id] || []); }).join('');
    }, function () {
      box.innerHTML = '<div class="empty">تعذّر تحميل التعليقات.</div>';
    });
}

function p37bOpenReply(cid, uid, name) {
  var slot = $('p37b-in-' + cid);
  if (!slot) return;
  if (slot.getAttribute('data-open') === '1') { slot.innerHTML = ''; slot.removeAttribute('data-open'); return; }
  slot.setAttribute('data-open', '1');
  slot.innerHTML = '<div class="p37b-in">' +
    '<input class="field" id="p37b-tx-' + esc(cid) + '" maxlength="600" placeholder="اكتب ردك على ' + esc(name || 'التعليق') + '…">' +
    '<button class="btn btn-gold btn-sm" data-send="' + esc(cid) + '" data-uid="' + esc(uid || '') + '" data-name="' + esc(name || '') + '">رد</button>' +
    '</div>';
  var inp = $('p37b-tx-' + cid);
  if (inp) {
    inp.focus();
    inp.addEventListener('keydown', function (ev) {
      if (ev.key === 'Enter') { ev.preventDefault(); p37bSendReply(cid, uid, name); }
    });
  }
}

function p37bSendReply(cid, uid, name) {
  var inp = $('p37b-tx-' + cid);
  var text = (inp && inp.value || '').trim();
  if (!text) { toast('اكتب الرد الأول'); return; }
  if (text.length > 600) { toast('الرد طويل، ٦٠٠ حرف كحد أقصى'); return; }
  var p = state.openPost;
  if (!p) { toast('افتح العمل الأول'); return; }
  var me = state.me || {};
  var ref = db.collection('posts').doc(p.id);
  ref.collection('comments').add({
    uid: state.uid,
    name: me.name || '',
    photoURL: me.photoThumb || me.photoURL || '',
    text: text,
    replyTo: cid,
    replyToName: name || '',
    createdAt: FS.serverTimestamp()
  }).then(function () {
    return ref.update({ comments: FS.increment(1) });
  }).then(function () {
    if (uid && uid !== state.uid) {
      addActivity(uid, 'reply', { postId: p.id, postTitle: p.title || '', text: text.slice(0, 80) });
    }
  }).catch(function (e) {
    toast(authErrText(e));
  });
}

document.addEventListener('click', function (e) {
  var t = e.target;
  if (!t || !t.closest) return;
  var rep = t.closest('[data-rep]');
  if (rep) {
    e.preventDefault();
    p37bOpenReply(rep.getAttribute('data-rep'), rep.getAttribute('data-uid'), rep.getAttribute('data-name'));
    return;
  }
  var send = t.closest('[data-send]');
  if (send) {
    e.preventDefault();
    p37bSendReply(send.getAttribute('data-send'), send.getAttribute('data-uid'), send.getAttribute('data-name'));
  }
}, true);

/* ---------------- الربط ---------------- */
(function p37bWire() {
  loadNotifs = p37bNotifs;
  if (typeof loadComments === 'function') loadComments = p37bComments;
  if (typeof p2Approve === 'function') p2Approve = p37bApprove;
  if (typeof p2Publish === 'function') p2Publish = p37bPublish;
  if (typeof p2Wire === 'function') {
    var w = p2Wire;
    p2Wire = function () {
      w.apply(null, arguments);
      var b = $('publish-btn');
      if (b) b.onclick = p37bPublish;
    };
  }
  var b0 = $('publish-btn');
  if (b0) b0.onclick = p37bPublish;
  (function tick(n) {
    var b = $('publish-btn');
    if (b && b.onclick !== p37bPublish) b.onclick = p37bPublish;
    if (typeof p2Approve === 'function' && p2Approve !== p37bApprove) p2Approve = p37bApprove;
    if (typeof loadNotifs === 'function' && loadNotifs !== p37bNotifs) loadNotifs = p37bNotifs;
    if (typeof loadComments === 'function' && loadComments !== p37bComments) loadComments = p37bComments;
    if (n < 20) setTimeout(function () { tick(n + 1); }, 700);
  })(0);
})();
