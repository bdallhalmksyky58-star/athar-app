/* ============================================================
   أثر | ATHAR — منطق التطبيق — جزء 2 من 9
   المنشورات: العرض، التفاعلات (أثّر فيّ / وجع / صدقت / أبدعت)،
   «احتفظ بالأثر»، الوسوم، شارة التوثيق، النشر
   يُحمَّل بالترتيب من index.html بعد firebase-config.js
   ============================================================ */

/* ---------------- posts: helpers ---------------- */
function findPost(id) {
  var pools = [state.feed, state.explorePosts, state.myPosts];
  for (var i = 0; i < pools.length; i++) {
    var arr = pools[i] || [];
    for (var j = 0; j < arr.length; j++) if (arr[j].id === id) return arr[j];
  }
  if (state.openPost && state.openPost.id === id) return state.openPost;
  return null;
}

/* ---------------- التفاعلات ---------------- */
var REACTS = [
  { k: 'athar', label: 'أثّر فيّ', icon: '✦' },
  { k: 'waja', label: 'وجع', icon: '🖤' },
  { k: 'sadaq', label: 'صدقت', icon: '🤝' },
  { k: 'ibda', label: 'أبدعت', icon: '👑' }
];

function reactOf(k) {
  for (var i = 0; i < REACTS.length; i++) if (REACTS[i].k === k) return REACTS[i];
  return REACTS[0];
}

(function injectReactCSS() {
  var st = document.createElement('style');
  st.textContent =
    '.reactrow{display:flex;gap:6px;flex-wrap:wrap;margin:10px 0 2px}' +
    '.react-btn{display:inline-flex;align-items:center;gap:4px;background:none;border:1.5px solid var(--line);' +
    'color:var(--muted);border-radius:999px;padding:7px 12px;font-family:Cairo,sans-serif;font-size:12.5px;' +
    'cursor:pointer;transition:.15s;-webkit-tap-highlight-color:transparent}' +
    '.react-btn:active{transform:scale(.94)}' +
    '.react-btn b{color:var(--gold);font-weight:700}' +
    '.react-btn.on{border-color:var(--gold);color:var(--gold);background:rgba(212,175,55,.08)}' +
    '.vbadge{display:inline-block;background:#1D9BF0;color:#fff;border-radius:50%;width:16px;height:16px;' +
    'font-size:11px;line-height:16px;text-align:center;margin-right:5px;font-weight:700;vertical-align:-2px}' +
    '.save-btn.on{color:var(--gold)}';
  document.head.appendChild(st);
})();

/* ---------------- شارة التوثيق في الكروت ---------------- */
var vCache = {};

function authorVerified(uid) {
  return !!(uid && vCache[uid]);
}

function fetchVerifiedFor(posts, rerender) {
  if (!db || typeof verifiedNow !== 'function') return;
  var missing = [];
  (posts || []).forEach(function (p) {
    if (p && p.uid && !(p.uid in vCache) && missing.indexOf(p.uid) < 0) missing.push(p.uid);
  });
  if (!missing.length) return;
  missing.forEach(function (uid) { vCache[uid] = false; });
  var changed = false;
  var left = missing.length;
  missing.forEach(function (uid) {
    db.collection('users').doc(uid).get().then(function (s) {
      var u = s.exists ? s.data() : null;
      var v = !!(u && verifiedNow(u));
      if (v !== vCache[uid]) { vCache[uid] = v; changed = true; }
    }).catch(function () {}).then(function () {
      left--;
      if (left === 0 && changed && typeof rerender === 'function') rerender();
    });
  });
}

/* ---------------- علاماتي (تفاعلاتي ومحفوظاتي) ---------------- */
function loadMyMarks() {
  if (!state.uid || !db) return;
  if (state.marksFor === state.uid) return;
  state.marksFor = state.uid;
  state.myReacts = {};
  state.mySaves = {};
  db.collection('reactions').where('uid', '==', state.uid).limit(500).get().then(function (s) {
    s.forEach(function (d) { var o = d.data(); state.myReacts[o.postId] = o.type; });
    refreshPostCards();
  }).catch(function () {});
  db.collection('saves').where('uid', '==', state.uid).limit(500).get().then(function (s) {
    s.forEach(function (d) { var o = d.data(); state.mySaves[o.postId] = true; });
    refreshPostCards();
  }).catch(function () {});
}

/* ---------------- posts: render ---------------- */
function reactChipHTML(p, r) {
  var on = state.myReacts && state.myReacts[p.id] === r.k;
  var n = (p.reactCounts && p.reactCounts[r.k]) || 0;
  return '<button class="react-btn' + (on ? ' on' : '') + '" data-post="' + esc(p.id) + '" data-react="' + r.k + '">' +
    r.icon + ' <span>' + r.label + '</span>' + (n > 0 ? ' <b>' + num(n) + '</b>' : '') + '</button>';
}

function postCardHTML(p, full) {
  var body = String(p.body || '');
  var cut = !full && body.length > 280;
  if (cut) body = body.slice(0, 280) + '…';
  var hiddenTag = (p.hidden && isMod()) ? '<div class="tag" style="margin-bottom:8px">مخفي بواسطة الإدارة</div>' : '';
  var saved = !!(state.mySaves && state.mySaves[p.id]);
  var vb = authorVerified(p.uid) ? '<span class="vbadge" title="حساب موثَّق">✓</span>' : '';
  return '' +
    '<div class="card" data-postcard="' + esc(p.id) + '">' +
    hiddenTag +
    '<div class="row" style="margin-bottom:10px">' +
      '<span data-user="' + esc(p.uid) + '" style="cursor:pointer">' + avatarHTML(p) + '</span>' +
      '<div class="grow">' +
        '<div data-user="' + esc(p.uid) + '" style="cursor:pointer;font-weight:700">' + esc(p.authorName || 'كاتب') + vb + '</div>' +
        '<div class="muted" style="font-size:12px">' + esc(p.type || 'عمل') +
          (p.tag ? ' · ' + esc(p.tag) : '') + ' · ' + timeAgo(p.createdAt) + '</div>' +
      '</div>' +
      '<button class="icobtn post-report" data-post="' + esc(p.id) + '">⋯</button>' +
    '</div>' +
    (p.title ? '<h3 style="font-size:19px;margin:6px 0 8px">' + esc(p.title) + '</h3>' : '') +
    (body ? '<p class="amiri" style="font-size:16.5px;line-height:2.1;margin:6px 0;white-space:pre-wrap">' + esc(body) + '</p>' : '') +
    (cut ? '<button class="icobtn post-open" data-post="' + esc(p.id) + '">اقرأ المزيد</button>' : '') +
    (p.imageThumb ? '<img class="postimg' + (full ? ' js-fullimg' : '') + '" src="' + esc(p.imageThumb) + '" alt="" loading="lazy">' : '') +
    '<div class="reactrow">' +
      REACTS.map(function (r) { return reactChipHTML(p, r); }).join('') +
    '</div>' +
    '<div class="postactions">' +
      '<button class="icobtn post-open" data-post="' + esc(p.id) + '">💬 ' + num(p.comments) + '</button>' +
      '<button class="icobtn save-btn' + (saved ? ' on' : '') + '" data-post="' + esc(p.id) + '">' +
        (saved ? '🔖 محفوظ' : '🔖 احتفظ بالأثر') + '</button>' +
      '<button class="icobtn post-share" data-post="' + esc(p.id) + '">↗ مشاركة</button>' +
    '</div>' +
    '</div>';
}

function refreshPostCards() {
  var feed = $('feed');
  if (feed && state.feed && state.feed.length) renderFeed();
  if ($('my-posts-list')) renderMyPosts();
  var ex = $('explore-list');
  if (ex && typeof renderExplore === 'function' &&
      ((state.exploreUsers || []).length || (state.explorePosts || []).length)) renderExplore();
  var pd = $('post-detail');
  if (pd && state.openPost && $('s-post') && $('s-post').classList.contains('active')) {
    pd.innerHTML = postCardHTML(state.openPost, true);
  }
}

function startFeed() {
  if (state.feedUnsub) state.feedUnsub();
  if (!state.feedLimit) state.feedLimit = 30;
  loadMyMarks();
  state.feedUnsub = db.collection('posts').orderBy('createdAt', 'desc').limit(state.feedLimit)
    .onSnapshot(function (snap) {
      var arr = [];
      snap.forEach(function (d) { var o = d.data(); o.id = d.id; arr.push(o); });
      state.feed = arr;
      renderFeed();
    }, function (e) {
      $('feed').innerHTML = '<div class="empty">تعذّر تحميل المنشورات.<br>' + esc(authErrText(e)) + '</div>';
    });
}

function renderFeed() {
  var box = $('feed');
  if (!box) return;
  var list = state.feed.filter(function (p) { return !p.hidden || isMod(); });
  if (!list.length) {
    box.innerHTML = '<div class="empty">لسه مفيش منشورات.<br>اضغط علامة + تحت وانشر أول عمل.</div>';
    return;
  }
  box.innerHTML = list.map(function (p) { return postCardHTML(p); }).join('') +
    (state.feed.length >= (state.feedLimit || 30)
      ? '<button class="btn btn-ghost" id="feed-more" style="margin-top:6px">حمّل منشورات أقدم</button>' : '');
  var more = $('feed-more');
  if (more) more.onclick = function () {
    state.feedLimit = (state.feedLimit || 30) + 30;
    startFeed();
  };
  fetchVerifiedFor(list, renderFeed);
}

function loadMyPosts() {
  if (state.myPostsUnsub) state.myPostsUnsub();
  state.myPostsUnsub = db.collection('posts').where('uid', '==', state.uid).limit(30)
    .onSnapshot(function (snap) {
      var arr = [];
      snap.forEach(function (d) { var o = d.data(); o.id = d.id; arr.push(o); });
      arr.sort(function (a, b) {
        return ((b.createdAt && b.createdAt.seconds) || 0) - ((a.createdAt && a.createdAt.seconds) || 0);
      });
      state.myPosts = arr;
      renderMyPosts();
      countMine();
    }, function () {});
}

function renderMyPosts() {
  if (state.profileTab && state.profileTab !== 'works') return;
  var box = $('my-posts-list');
  if (!box) return;
  var list = state.myPosts || [];
  if (!list.length) {
    box.innerHTML = '<div class="empty">لسه مفيش أعمال منشورة.</div>';
    return;
  }
  box.innerHTML = list.map(function (p) { return postCardHTML(p); }).join('');
  fetchVerifiedFor(list, function () {
    if (!state.profileTab || state.profileTab === 'works') renderMyPosts();
  });
}

function countMine() {
  $('my-posts').textContent = num((state.myPosts || []).length);
  db.collection('follows').where('following', '==', state.uid).limit(500).get().then(function (s) {
    $('my-followers').textContent = num(s.size);
  }).catch(function () {});
  db.collection('follows').where('follower', '==', state.uid).limit(500).get().then(function (s) {
    $('my-following').textContent = num(s.size);
  }).catch(function () {});
}

/* ---------------- التفاعل على منشور ---------------- */
function toggleReaction(postId, k) {
  if (!state.uid || !db) return;
  if (!reactOf(k) || REACTS.map(function (r) { return r.k; }).indexOf(k) < 0) return;
  var p = findPost(postId);
  state.myReacts = state.myReacts || {};
  var myNow = state.myReacts[postId] || null;
  var rref = db.collection('reactions').doc(postId + '_' + state.uid);
  var pref = db.collection('posts').doc(postId);

  if (myNow === k) {
    // شيل التفاعل
    delete state.myReacts[postId];
    if (p) {
      p.reactCounts = p.reactCounts || {};
      p.reactCounts[k] = Math.max(0, (p.reactCounts[k] || 0) - 1);
    }
    refreshPostCards();
    rref.delete().catch(function (e) { toast(authErrText(e)); });
    var dec = {};
    dec['reactCounts.' + k] = FS.increment(-1);
    pref.update(dec).catch(function () {});
    return;
  }

  state.myReacts[postId] = k;
  if (p) {
    p.reactCounts = p.reactCounts || {};
    if (myNow) p.reactCounts[myNow] = Math.max(0, (p.reactCounts[myNow] || 0) - 1);
    p.reactCounts[k] = (p.reactCounts[k] || 0) + 1;
  }
  refreshPostCards();

  if (myNow) {
    rref.update({ type: k }).catch(function (e) { toast(authErrText(e)); });
  } else {
    rref.set({
      postId: postId,
      uid: state.uid,
      type: k,
      createdAt: FS.serverTimestamp()
    }).catch(function (e) { toast(authErrText(e)); });
  }

  var upd = {};
  upd['reactCounts.' + k] = FS.increment(1);
  if (myNow) upd['reactCounts.' + myNow] = FS.increment(-1);
  pref.update(upd).catch(function () {});

  if (p && p.uid && p.uid !== state.uid && !myNow) {
    addActivity(p.uid, 'react', { postId: postId, postTitle: p.title || '', text: reactOf(k).label });
  }
}

/* ---------------- احتفظ بالأثر ---------------- */
function toggleSave(postId) {
  if (!state.uid || !db) return;
  state.mySaves = state.mySaves || {};
  var sid = state.uid + '_' + postId;
  if (state.mySaves[postId]) {
    delete state.mySaves[postId];
    refreshPostCards();
    db.collection('saves').doc(sid).delete().catch(function (e) { toast(authErrText(e)); });
    toast('شلته من محفوظاتك');
    return;
  }
  state.mySaves[postId] = true;
  refreshPostCards();
  db.collection('saves').doc(sid).set({
    postId: postId,
    uid: state.uid,
    createdAt: FS.serverTimestamp()
  }).catch(function (e) { toast(authErrText(e)); });
  toast('احتفظت بالأثر 🔖');
}

/* ---------------- activity / notifications ---------------- */
function addActivity(toUid, type, extra) {
  if (!toUid || toUid === state.uid) return;
  var me = state.me || {};
  var doc = {
    toUid: toUid,
    fromUid: state.uid,
    fromName: me.name || '',
    fromPhoto: me.photoThumb || me.photoURL || '',
    type: type,
    text: (extra && extra.text) || '',
    postId: (extra && extra.postId) || '',
    postTitle: (extra && extra.postTitle) || '',
    read: false,
    createdAt: FS.serverTimestamp()
  };
  db.collection('activity').add(doc).catch(function () {});
}

function loadNotifs() {
  var box = $('notif-list');
  box.innerHTML = '<div class="spinner"></div>';
  if (state.notifUnsub) state.notifUnsub();
  state.notifUnsub = db.collection('activity').where('toUid', '==', state.uid).limit(60)
    .onSnapshot(function (snap) {
      var arr = [];
      snap.forEach(function (d) { var o = d.data(); o.id = d.id; arr.push(o); });
      arr.sort(function (a, b) {
        return ((b.createdAt && b.createdAt.seconds) || 0) - ((a.createdAt && a.createdAt.seconds) || 0);
      });
      if (!arr.length) {
        box.innerHTML = '<div class="empty">مفيش إشعارات لسه.</div>';
        return;
      }
      box.innerHTML = arr.map(function (n) {
        var line = '';
        if (n.type === 'like') line = '<b>' + esc(n.fromName) + '</b> أعجبه عملك' + (n.postTitle ? ' «' + esc(n.postTitle) + '»' : '');
        else if (n.type === 'react') line = '<b>' + esc(n.fromName) + '</b> قال على عملك: «' + esc(n.text) + '»' + (n.postTitle ? ' — ' + esc(n.postTitle) : '');
        else if (n.type === 'comment') line = '<b>' + esc(n.fromName) + '</b> علّق: «' + esc(n.text) + '»';
        else if (n.type === 'follow') line = '<b>' + esc(n.fromName) + '</b> بدأ بمتابعتك';
        else if (n.type === 'mod') line = esc(n.text);
        else line = esc(n.text) || 'إشعار';
        return '<div class="card row' + (n.read ? '' : ' unread') + '">' +
          avatarHTML({ name: n.fromName, photoURL: n.fromPhoto }) +
          '<div class="grow" data-post="' + esc(n.postId) + '" ' + (n.postId ? 'data-openpost="' + esc(n.postId) + '" style="cursor:pointer"' : '') + '>' +
          '<div style="font-size:14px">' + line + '</div>' +
          '<div class="muted" style="font-size:12px">' + timeAgo(n.createdAt) + '</div></div>' +
          (n.read ? '' : '<span style="width:9px;height:9px;border-radius:50%;background:var(--gold);display:inline-block"></span>') +
          '</div>';
      }).join('');
    }, function (e) {
      box.innerHTML = '<div class="empty">' + esc(authErrText(e)) + '</div>';
    });
}

function markAllRead() {
  db.collection('activity').where('toUid', '==', state.uid).where('read', '==', false).limit(50).get()
    .then(function (snap) {
      var batch = db.batch();
      snap.forEach(function (d) { batch.update(d.ref, { read: true }); });
      return batch.commit();
    }).then(function () { toast('تم تعليم الكل كمقروء'); loadNotifs(); })
    .catch(function () { toast('مش قادر أعدّل الإشعارات'); });
}

/* ---------------- images: data URLs (no Firebase Storage) ---------------- */
function loadImageFile(file) {
  return new Promise(function (resolve, reject) {
    if (!file || !/^image\//.test(file.type || '')) { reject(new Error('الملف مش صورة')); return; }
    var url = URL.createObjectURL(file);
    var img = new Image();
    img.onload = function () { URL.revokeObjectURL(url); resolve(img); };
    img.onerror = function () { URL.revokeObjectURL(url); reject(new Error('الصورة مش مقروءة، جرّب صورة تانية')); };
    img.src = url;
  });
}

function dataUrlBytes(dataUrl) {
  var i = dataUrl.indexOf(',');
  if (i < 0) return 0;
  return Math.round((dataUrl.length - i - 1) * 3 / 4);
}

function renderJpeg(img, w, h, q) {
  var cv = document.createElement('canvas');
  cv.width = w;
  cv.height = h;
  var ctx = cv.getContext('2d');
  ctx.fillStyle = '#1C1C26';
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(img, 0, 0, w, h);
  return cv.toDataURL('image/jpeg', q);
}

// يصغّر الصورة ويقلّل الجودة لحد ما حجمها ينزل تحت الحد
function makeImage(file, maxSide, maxBytes) {
  return loadImageFile(file).then(function (img) {
    var w0 = img.naturalWidth || img.width;
    var h0 = img.naturalHeight || img.height;
    var scale = Math.min(1, maxSide / Math.max(w0, h0));
    var w = Math.max(1, Math.round(w0 * scale));
    var h = Math.max(1, Math.round(h0 * scale));
    var q = 0.82;
    var url = renderJpeg(img, w, h, q);
    var tries = 0;
    while (dataUrlBytes(url) > maxBytes && tries < 12) {
      tries++;
      if (q > 0.5) {
        q -= 0.1;
      } else {
        w = Math.max(80, Math.round(w * 0.8));
        h = Math.max(80, Math.round(h * 0.8));
        q = 0.6;
      }
      url = renderJpeg(img, w, h, q);
    }
    return url;
  });
}

/* ---------------- publish ---------------- */
function doPublish() {
  var title = $('pub-title').value.trim();
  var body = $('pub-body').value.trim();
  if (!title && !body) { toast('اكتب عنوان أو نص الأول'); return; }
  if (body.length > 5000) { toast('النص طويل جدًا (٥٠٠٠ حرف كحد أقصى)'); return; }

  var btn = $('publish-btn');
  btn.disabled = true;
  btn.textContent = '…';

  var id = db.collection('posts').doc().id;
  var me = state.me || {};

  var chain = Promise.resolve({ thumb: '', full: '' });
  if (state.pubFile) {
    btn.textContent = 'بجهّز الصورة…';
    chain = makeImage(state.pubFile, 480, 26000).then(function (thumb) {
      return makeImage(state.pubFile, 1000, 210000).then(function (full) {
        return { thumb: thumb, full: full };
      });
    });
  }

  chain.then(function (imgs) {
    btn.textContent = '…';
    var post = {
      uid: state.uid,
      authorName: me.name || '',
      authorUsername: me.username || '',
      authorThumb: me.photoThumb || me.photoURL || '',
      type: state.pubType,
      tag: state.pubTag || '',
      title: title,
      body: body,
      imageThumb: imgs.thumb || '',
      hasImage: !!imgs.thumb,
      likedBy: [],
      likes: 0,
      comments: 0,
      hidden: false,
      createdAt: FS.serverTimestamp()
    };
    return db.collection('posts').doc(id).set(post).then(function () {
      if (!imgs.full) return null;
      return db.collection('posts').doc(id).collection('media').doc('main').set({
        uid: state.uid,
        kind: 'image',
        data: imgs.full,
        createdAt: FS.serverTimestamp()
      });
    });
  }).then(function () {
    $('pub-title').value = '';
    $('pub-body').value = '';
    $('pub-count').textContent = '٠ / ٥٠٠٠ حرف';
    state.pubFile = null;
    state.pubTag = '';
    var tchips = document.querySelectorAll('#pub-tags .chip');
    for (var i = 0; i < tchips.length; i++) tchips[i].classList.remove('on');
    $('pub-preview').style.display = 'none';
    $('pub-preview').removeAttribute('src');
    toast('نُشر عملك ✓');
    go('profile');
  }).catch(function (e) {
    toast(authErrText(e));
  }).then(function () {
    btn.disabled = false;
    btn.textContent = 'نشر';
  });
}

function sharePost(p) {
  var url = location.origin + location.pathname + '#/post/' + p.id;
  var text = (p.title || 'عمل على أثر') + ' — ' + (p.body || '').slice(0, 60);
  if (navigator.share) {
    navigator.share({ title: p.title || 'أثر', text: text, url: url }).catch(function () {});
    return;
  }
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(url).then(function () { toast('اتنسخ اللينك'); });
  } else {
    window.prompt('انسخ اللينك:', url);
  }
}

/* ---------------- أزرار التفاعل والحفظ (تفويض نقرات) ---------------- */
document.addEventListener('click', function (e) {
  var t = e.target;
  if (!t || !t.closest) return;
  var rEl = t.closest('.react-btn');
  if (rEl) {
    toggleReaction(rEl.getAttribute('data-post'), rEl.getAttribute('data-react'));
    return;
  }
  var sEl = t.closest('.save-btn');
  if (sEl) {
    toggleSave(sEl.getAttribute('data-post'));
    return;
  }
});
