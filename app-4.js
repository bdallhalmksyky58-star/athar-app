/* ============================================================
   أثر | ATHAR — منطق التطبيق — جزء 4 من 5
   يُحمَّل بالترتيب من index.html بعد firebase-config.js
   ============================================================ */

/* ---------------- moderation ---------------- */
function loadMod() {
  if (!isMod()) { toast('الصفحة دي للإدارة بس'); go('home'); return; }
  loadReports();
  loadModerators();
}

function loadReports() {
  var box = $('mod-reports');
  box.innerHTML = '<div class="spinner"></div>';
  db.collection('reports').where('status', '==', 'open').limit(60).get().then(function (snap) {
    var arr = [];
    snap.forEach(function (d) { var o = d.data(); o.id = d.id; arr.push(o); });
    arr.sort(function (a, b) {
      return ((b.createdAt && b.createdAt.seconds) || 0) - ((a.createdAt && a.createdAt.seconds) || 0);
    });
    if (!arr.length) { box.innerHTML = '<div class="empty">مفيش بلاغات مفتوحة. تمام 👌</div>'; return; }
    box.innerHTML = arr.map(function (r) {
      return '<div class="card">' +
        '<div class="row spread"><span class="tag">' + (r.targetType === 'user' ? 'حساب' : 'منشور') + '</span>' +
        '<span class="muted" style="font-size:12px">' + timeAgo(r.createdAt) + '</span></div>' +
        '<div style="margin:8px 0;font-weight:700">' + esc(r.reason) + '</div>' +
        (r.targetText ? '<div class="amiri small" style="line-height:1.9">' + esc(r.targetText) + '</div>' : '') +
        '<div class="muted" style="font-size:12px;margin-top:8px">المُبلِّغ: ' + esc(r.reporterName || 'مستخدم') +
        (r.targetName ? ' · صاحب المحتوى: ' + esc(r.targetName) : '') + '</div>' +
        '<div class="modrow">' +
        (r.targetType === 'post' && r.targetId ? '<button class="btn btn-danger btn-sm rep-del" data-report="' + esc(r.id) + '" data-post="' + esc(r.targetId) + '">حذف المنشور</button>' : '') +
        (r.targetOwnerUid ? '<button class="btn btn-danger btn-sm rep-ban" data-report="' + esc(r.id) + '" data-uid="' + esc(r.targetOwnerUid) + '" data-name="' + esc(r.targetName || '') + '">حظر الحساب</button>' : '') +
        '<button class="btn btn-ghost btn-sm rep-dismiss" data-report="' + esc(r.id) + '">تجاهل</button>' +
        '</div></div>';
    }).join('');
  }).catch(function (e) {
    box.innerHTML = '<div class="empty">' + esc(authErrText(e)) + '</div>';
  });
}

function resolveReport(reportId, action) {
  return db.collection('reports').doc(reportId).update({
    status: 'resolved',
    handledBy: state.uid,
    handledAt: FS.serverTimestamp(),
    action: action || ''
  });
}

function deletePostFromReport(reportId, postId) {
  if (!confirm('تأكيد حذف المنشور نهائيًا؟')) return;
  db.collection('posts').doc(postId).collection('media').doc('main').delete().catch(function () {}).then(function () {
    return db.collection('posts').doc(postId).delete();
  }).then(function () {
    return resolveReport(reportId, 'post_deleted');
  }).then(function () {
    toast('اتحذف المنشور ✓');
    loadReports();
  }).catch(function (e) { toast(authErrText(e)); });
}

function banUser(uid, reportId, name) {
  var reason = prompt('سبب الحظر (يظهر للمستخدم):', 'مخالفة قواعد المجتمع');
  if (reason === null) return;
  db.collection('users').doc(uid).update({
    banned: true,
    banReason: reason,
    bannedBy: state.uid,
    bannedAt: FS.serverTimestamp()
  }).then(function () {
    if (reportId) return resolveReport(reportId, 'user_banned');
  }).then(function () {
    toast('اتحظر الحساب' + (name ? ': ' + name : '') + ' ✓');
    loadReports();
    loadModerators();
  }).catch(function (e) { toast(authErrText(e)); });
}

function unbanUser(uid) {
  db.collection('users').doc(uid).update({
    banned: false,
    banReason: '',
    bannedAt: FS.serverTimestamp()
  }).then(function () {
    toast('اترفع الحظر ✓');
    loadModerators();
  }).catch(function (e) { toast(authErrText(e)); });
}

function setRole(uid, newRole) {
  if (!isFounder()) { toast('تعيين المشرفين للمؤسس بس'); return; }
  db.collection('users').doc(uid).update({ role: newRole }).then(function () {
    toast(newRole === 'moderator' ? 'بقى مشرف ✓' : 'اتشال من الإشراف ✓');
    loadModerators();
  }).catch(function (e) { toast(authErrText(e)); });
}

function loadModerators() {
  var box = $('mod-users-list');
  if (!box) return;
  if (!box.innerHTML || box.innerHTML.indexOf('mod-loading') >= 0) {
    box.innerHTML = '<div class="spinner mod-loading"></div>';
  }
  db.collection('users').where('role', '==', 'moderator').limit(50).get().then(function (snap) {
    var arr = [];
    snap.forEach(function (d) { var o = d.data(); o.uid = d.id; arr.push(o); });
    if (!arr.length) {
      box.innerHTML = '<div class="empty">مفيش مشرفين معيَّنين لسه.<br>ابحث باليوزر نيم وحدد مشرف.</div>';
      return;
    }
    box.innerHTML = arr.map(function (u) { return modUserRow(u); }).join('');
  }).catch(function () {});
}

function modUserRow(u) {
  var founder = isFounder();
  var r = u.role || 'user';
  return '<div class="card">' +
    '<div class="row">' + avatarHTML(u) +
    '<div class="grow"><b>' + esc(u.name || 'كاتب') + '</b>' +
    '<div class="muted" style="font-size:12px"><span dir="ltr">@' + esc(u.username || '') + '</span></div></div>' +
    (r === 'founder' ? '<span class="badge fill">المؤسس</span>' : (r === 'moderator' ? '<span class="badge">مشرف</span>' : '')) +
    '</div>' +
    (u.banned ? '<div class="tag" style="margin-top:8px;color:#ff9c9c">محظور' + (u.banReason ? ': ' + esc(u.banReason) : '') + '</div>' : '') +
    '<div class="modrow">' +
    (founder && r === 'moderator' ? '<button class="btn btn-ghost btn-sm mod-demote" data-uid="' + esc(u.uid) + '">إزالة الإشراف</button>' : '') +
    (founder && r === 'user' ? '<button class="btn btn-ok btn-sm mod-promote" data-uid="' + esc(u.uid) + '">تعيين مشرف</button>' : '') +
    (u.banned ? '<button class="btn btn-ok btn-sm mod-unban" data-uid="' + esc(u.uid) + '">رفع الحظر</button>'
      : (r !== 'founder' ? '<button class="btn btn-danger btn-sm mod-ban" data-uid="' + esc(u.uid) + '" data-name="' + esc(u.name || '') + '">حظر</button>' : '')) +
    '</div></div>';
}

function modFind() {
  var q = cleanUsername($('mod-search').value);
  var box = $('mod-users-list');
  if (!q) return;
  box.innerHTML = '<div class="spinner"></div>';
  db.collection('usernames').doc(q).get().then(function (snap) {
    if (!snap.exists) { box.innerHTML = '<div class="empty">مفيش مستخدم باليوزر نيم «' + esc(q) + '».</div>'; return; }
    return db.collection('users').doc(snap.data().uid).get();
  }).then(function (u) {
    if (!u || !u.exists) return;
    var d = u.data();
    d.uid = u.id;
    box.innerHTML = modUserRow(d);
  }).catch(function (e) {
    box.innerHTML = '<div class="empty">' + esc(authErrText(e)) + '</div>';
  });
}

/* ---------------- explore ---------------- */
function loadExplore() {
  renderExplore();
  if (!state.exploreUsers.length) {
    db.collection('users').limit(30).get().then(function (s) {
      var arr = [];
      s.forEach(function (d) { var o = d.data(); o.uid = d.id; arr.push(o); });
      state.exploreUsers = arr;
      renderExplore();
    }).catch(function () {});
  }
  if (!state.explorePosts.length) {
    db.collection('posts').orderBy('createdAt', 'desc').limit(30).get().then(function (s) {
      var arr = [];
      s.forEach(function (d) { var o = d.data(); o.id = d.id; arr.push(o); });
      state.explorePosts = arr;
      renderExplore();
    }).catch(function () {});
  }
}

function renderExplore() {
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
      return '<div class="row" style="margin-bottom:16px" data-user="' + esc(u.uid) + '">' +
        avatarHTML(u) +
        '<div class="grow"><b>' + esc(u.name || 'كاتب') + '</b>' +
        '<div class="muted" style="font-size:12px"><span dir="ltr">@' + esc(u.username || '') + '</span></div></div>' +
        '<span class="tag">عرض</span></div>';
    }).join('');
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

