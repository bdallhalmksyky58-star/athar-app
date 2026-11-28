/* ============================================================
   أثر | ATHAR — منطق التطبيق — جزء 3 من 5
   يُحمَّل بالترتيب من index.html بعد firebase-config.js
   ============================================================ */

/* ---------------- profile / edit ---------------- */
function fillEdit() {
  var me = state.me || {};
  $('edit-name').value = me.name || '';
  $('edit-bio').value = me.bio || '';
  state.editFile = null;
  setAvatar($('edit-avatar'), $('edit-initial'), me);
}

function saveProfile() {
  var name = $('edit-name').value.trim();
  var bio = $('edit-bio').value.trim();
  if (name.length < 2) { toast('اكتب اسمك (حرفين على الأقل)'); return; }
  if (bio.length > 200) { toast('النبذة طويلة، ٢٠٠ حرف كحد أقصى'); return; }

  var btn = $('edit-save');
  btn.disabled = true;
  btn.textContent = '…';

  var chain = Promise.resolve(null);
  if (state.editFile) {
    btn.textContent = 'بجهّز الصورة…';
    chain = makeImage(state.editFile, 240, 30000).then(function (big) {
      return makeImage(state.editFile, 96, 6000).then(function (thumb) {
        return { photoURL: big, photoThumb: thumb };
      });
    });
  }

  chain.then(function (imgs) {
    var upd = { name: name, bio: bio };
    if (imgs) {
      upd.photoURL = imgs.photoURL;
      upd.photoThumb = imgs.photoThumb;
    }
    return db.collection('users').doc(state.uid).update(upd);
  }).then(function () {
    state.editFile = null;
    toast('تم الحفظ ✓');
    go('profile');
  }).catch(function (e) {
    toast(authErrText(e));
  }).then(function () {
    btn.disabled = false;
    btn.textContent = 'حفظ';
  });
}

/* ---------------- other user ---------------- */
function paintFollowBtn(following) {
  var b = $('btn-follow');
  if (!b) return;
  b.textContent = following ? 'تتابعه ✓' : 'تابع';
  b.classList.toggle('btn-gold', following);
  b.classList.toggle('btn-ghost', !following);
}

function openUser(uid) {
  if (!uid) { go('home'); return; }
  state.openUser = uid;
  if (uid === state.uid) { go('profile'); return; }
  $('u-posts-list').innerHTML = '<div class="spinner"></div>';

  db.collection('users').doc(uid).get().then(function (snap) {
    if (!snap.exists) { toast('المستخدم مش موجود'); go('home'); return; }
    var u = snap.data();
    u.uid = uid;
    state.openUserData = u;
    $('u-name').textContent = u.name || 'كاتب';
    setUsername($('u-username'), u.username);
    $('u-bio').textContent = u.bio || '—';
    setAvatar($('u-avatar'), $('u-initial'), u);
    var r = u.role || 'user';
    $('u-role').innerHTML = r === 'founder' ? '<span class="badge fill">المؤسس</span>'
      : (r === 'moderator' ? '<span class="badge">مشرف</span>' : '');
    $('btn-report-user').style.display = '';

    db.collection('follows').doc(state.uid + '_' + uid).get().then(function (f) {
      paintFollowBtn(f.exists);
    }).catch(function () {});

    db.collection('follows').where('following', '==', uid).limit(500).get().then(function (s) {
      $('u-followers').textContent = num(s.size);
    }).catch(function () {});

    db.collection('posts').where('uid', '==', uid).limit(30).get().then(function (s) {
      var arr = [];
      s.forEach(function (d) { var o = d.data(); o.id = d.id; arr.push(o); });
      arr.sort(function (a, b) {
        return ((b.createdAt && b.createdAt.seconds) || 0) - ((a.createdAt && a.createdAt.seconds) || 0);
      });
      $('u-posts').textContent = num(arr.length);
      var shown = arr.filter(function (p) { return !p.hidden || isMod(); });
      $('u-posts-list').innerHTML = shown.length
        ? shown.map(function (p) { return postCardHTML(p); }).join('')
        : '<div class="empty">مفيش أعمال منشورة.</div>';
    }).catch(function () {
      $('u-posts-list').innerHTML = '<div class="empty">تعذّر تحميل الأعمال.</div>';
    });
  }).catch(function (e) {
    toast(authErrText(e));
  });
}

function toggleFollow() {
  var uid = state.openUser;
  if (!uid || uid === state.uid) return;
  var ref = db.collection('follows').doc(state.uid + '_' + uid);
  ref.get().then(function (snap) {
    if (snap.exists) {
      return ref.delete().then(function () { paintFollowBtn(false); });
    }
    return ref.set({
      follower: state.uid,
      following: uid,
      createdAt: FS.serverTimestamp()
    }).then(function () {
      paintFollowBtn(true);
      addActivity(uid, 'follow', {});
    });
  }).catch(function (e) { toast(authErrText(e)); });
}

/* ---------------- post detail + comments ---------------- */
function openPost(id) {
  var box = $('post-detail');
  if (!id) { box.innerHTML = '<div class="empty">العمل مش موجود.</div>'; return; }
  box.innerHTML = '<div class="spinner"></div>';
  if (state.postUnsub) { state.postUnsub(); state.postUnsub = null; }
  state.postUnsub = db.collection('posts').doc(id).onSnapshot(function (snap) {
    if (!snap.exists) { box.innerHTML = '<div class="empty">العمل اتحذف أو مش موجود.</div>'; return; }
    var p = snap.data();
    p.id = id;
    state.openPost = p;
    box.innerHTML = postCardHTML(p, true);
    loadComments(id);
    if (p.hasImage) loadFullImage(id);
  }, function (e) {
    box.innerHTML = '<div class="empty">' + esc(authErrText(e)) + '</div>';
  });
}

var fullImageCache = {};
function applyFullImage(dataUrl) {
  var el = document.querySelector('.js-fullimg');
  if (el && dataUrl) el.src = dataUrl;
}

function loadFullImage(postId) {
  if (fullImageCache[postId]) { applyFullImage(fullImageCache[postId]); return; }
  db.collection('posts').doc(postId).collection('media').doc('main').get().then(function (snap) {
    if (!snap.exists) return;
    var d = snap.data();
    if (!d || !d.data) return;
    fullImageCache[postId] = d.data;
    applyFullImage(d.data);
  }).catch(function () {});
}

function loadComments(postId) {
  var box = $('comments');
  if (state.commentsUnsub) { state.commentsUnsub(); state.commentsUnsub = null; }
  state.commentsUnsub = db.collection('posts').doc(postId).collection('comments')
    .orderBy('createdAt', 'asc').limit(100)
    .onSnapshot(function (snap) {
      if (snap.empty) { box.innerHTML = '<div class="empty">مفيش تعليقات. كن أول واحد.</div>'; return; }
      var html = '';
      snap.forEach(function (d) {
        var c = d.data();
        html += '<div class="card row" style="align-items:flex-start">' +
          avatarHTML({ name: c.name, photoURL: c.photoURL }) +
          '<div class="grow"><b style="font-size:14px">' + esc(c.name || 'قارئ') + '</b>' +
          '<div class="small" style="margin-top:4px">' + esc(c.text) + '</div>' +
          '<div class="muted" style="font-size:11.5px;margin-top:4px">' + timeAgo(c.createdAt) + '</div></div>' +
          '</div>';
      });
      box.innerHTML = html;
    }, function () {
      box.innerHTML = '<div class="empty">تعذّر تحميل التعليقات.</div>';
    });
}

function addComment() {
  var text = $('cm-text').value.trim();
  if (!text) return;
  var p = state.openPost;
  if (!p) { toast('افتح العمل الأول'); return; }
  if (text.length > 600) { toast('التعليق طويل، ٦٠٠ حرف كحد أقصى'); return; }
  var me = state.me || {};
  var ref = db.collection('posts').doc(p.id);
  ref.collection('comments').add({
    uid: state.uid,
    name: me.name || '',
    photoURL: me.photoThumb || me.photoURL || '',
    text: text,
    createdAt: FS.serverTimestamp()
  }).then(function () {
    $('cm-text').value = '';
    return ref.update({ comments: FS.increment(1) });
  }).then(function () {
    addActivity(p.uid, 'comment', { postId: p.id, postTitle: p.title || '', text: text.slice(0, 80) });
  }).catch(function (e) {
    toast(authErrText(e));
  });
}

/* ---------------- reports ---------------- */
function openReport(target) {
  state.reportTarget = target;
  $('report-sheet').classList.add('show');
}

function submitReport(reason) {
  var t = state.reportTarget;
  $('report-sheet').classList.remove('show');
  if (!t) return;
  var me = state.me || {};
  db.collection('reports').add({
    targetType: t.type || 'post',
    targetId: t.id || '',
    targetOwnerUid: t.ownerUid || '',
    targetName: t.name || '',
    targetText: String(t.text || '').slice(0, 140),
    reporterUid: state.uid,
    reporterName: me.name || '',
    reason: reason,
    status: 'open',
    action: '',
    handledBy: '',
    createdAt: FS.serverTimestamp()
  }).then(function () {
    toast('وصل البلاغ لفريق الإدارة');
  }).catch(function (e) {
    toast(authErrText(e));
  });
  state.reportTarget = null;
}

