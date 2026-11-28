/* ============================================================
   أثر | ATHAR — منطق التطبيق — جزء 2 من 5
   يُحمَّل بالترتيب من index.html بعد firebase-config.js
   ============================================================ */

/* ---------------- posts: render ---------------- */
function findPost(id) {
  var pools = [state.feed, state.explorePosts, state.myPosts];
  for (var i = 0; i < pools.length; i++) {
    var arr = pools[i] || [];
    for (var j = 0; j < arr.length; j++) if (arr[j].id === id) return arr[j];
  }
  if (state.openPost && state.openPost.id === id) return state.openPost;
  return null;
}

function postCardHTML(p, full) {
  var liked = (p.likedBy || []).indexOf(state.uid) >= 0;
  var body = String(p.body || '');
  var cut = !full && body.length > 280;
  if (cut) body = body.slice(0, 280) + '…';
  var hiddenTag = (p.hidden && isMod()) ? '<div class="tag" style="margin-bottom:8px">مخفي بواسطة الإدارة</div>' : '';
  return '' +
    '<div class="card" data-postcard="' + esc(p.id) + '">' +
    hiddenTag +
    '<div class="row" style="margin-bottom:10px">' +
      '<span data-user="' + esc(p.uid) + '" style="cursor:pointer">' + avatarHTML(p) + '</span>' +
      '<div class="grow">' +
        '<div data-user="' + esc(p.uid) + '" style="cursor:pointer;font-weight:700">' + esc(p.authorName || 'كاتب') + '</div>' +
        '<div class="muted" style="font-size:12px">' + esc(p.type || 'عمل') + ' · ' + timeAgo(p.createdAt) + '</div>' +
      '</div>' +
      '<button class="icobtn post-report" data-post="' + esc(p.id) + '">⋯</button>' +
    '</div>' +
    (p.title ? '<h3 style="font-size:19px;margin:6px 0 8px">' + esc(p.title) + '</h3>' : '') +
    (body ? '<p class="amiri" style="font-size:16.5px;line-height:2.1;margin:6px 0;white-space:pre-wrap">' + esc(body) + '</p>' : '') +
    (cut ? '<button class="icobtn post-open" data-post="' + esc(p.id) + '">اقرأ المزيد</button>' : '') +
    (p.imageThumb ? '<img class="postimg' + (full ? ' js-fullimg' : '') + '" src="' + esc(p.imageThumb) + '" alt="" loading="lazy">' : '') +
    '<div class="postactions">' +
      '<button class="icobtn like ' + (liked ? 'on' : '') + '" data-post="' + esc(p.id) + '">' + (liked ? '♥' : '♡') + ' ' + num(p.likes) + '</button>' +
      '<button class="icobtn post-open" data-post="' + esc(p.id) + '">💬 ' + num(p.comments) + '</button>' +
      '<button class="icobtn post-share" data-post="' + esc(p.id) + '">↗ مشاركة</button>' +
    '</div>' +
    '</div>';
}

function startFeed() {
  if (state.feedUnsub) state.feedUnsub();
  if (!state.feedLimit) state.feedLimit = 30;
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
  var box = $('my-posts-list');
  if (!box) return;
  var list = state.myPosts || [];
  if (!list.length) {
    box.innerHTML = '<div class="empty">لسه مفيش أعمال منشورة.</div>';
    return;
  }
  box.innerHTML = list.map(function (p) { return postCardHTML(p); }).join('');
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

/* ---------------- likes ---------------- */
function toggleLike(postId) {
  var p = findPost(postId);
  if (!p) return;
  var liked = (p.likedBy || []).indexOf(state.uid) >= 0;
  var ref = db.collection('posts').doc(postId);
  var data = {};
  data.likedBy = liked ? FS.arrayRemove(state.uid) : FS.arrayUnion(state.uid);
  data.likes = FS.increment(liked ? -1 : 1);
  ref.update(data).then(function () {
    if (!liked && p.uid !== state.uid) {
      addActivity(p.uid, 'like', { postId: postId, postTitle: p.title || '' });
    }
  }).catch(function (e) { toast(authErrText(e)); });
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

