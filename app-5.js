/* ============================================================
   أثر | ATHAR — منطق التطبيق — جزء 5 من 5
   يُحمَّل بالترتيب من index.html بعد firebase-config.js
   ============================================================ */

/* ---------------- global click handling ---------------- */
function globalClick(e) {
  var t = e.target;
  if (!t || !t.closest) return;

  var goEl = t.closest('[data-go]');
  if (goEl) { go(goEl.getAttribute('data-go')); return; }

  var likeEl = t.closest('.like');
  if (likeEl) { toggleLike(likeEl.getAttribute('data-post')); return; }

  var openEl = t.closest('.post-open') || t.closest('[data-openpost]');
  if (openEl) {
    var pid = openEl.getAttribute('data-post') || openEl.getAttribute('data-openpost');
    if (pid) { go('post', pid); return; }
  }

  var shareEl = t.closest('.post-share');
  if (shareEl) {
    var sp = findPost(shareEl.getAttribute('data-post'));
    if (sp) sharePost(sp);
    return;
  }

  var repEl = t.closest('.post-report');
  if (repEl) {
    var rp = findPost(repEl.getAttribute('data-post'));
    openReport({
      type: 'post',
      id: repEl.getAttribute('data-post'),
      ownerUid: rp ? rp.uid : '',
      name: rp ? (rp.authorName || '') : '',
      text: rp ? (rp.body || '') : ''
    });
    return;
  }

  var delEl = t.closest('.rep-del');
  if (delEl) { deletePostFromReport(delEl.getAttribute('data-report'), delEl.getAttribute('data-post')); return; }

  var banEl = t.closest('.rep-ban');
  if (banEl) { banUser(banEl.getAttribute('data-uid'), banEl.getAttribute('data-report'), banEl.getAttribute('data-name')); return; }

  var disEl = t.closest('.rep-dismiss');
  if (disEl) {
    resolveReport(disEl.getAttribute('data-report'), 'dismissed').then(function () {
      toast('اتجاهل البلاغ');
      loadReports();
    }).catch(function (err) { toast(authErrText(err)); });
    return;
  }

  var promoteEl = t.closest('.mod-promote');
  if (promoteEl) { setRole(promoteEl.getAttribute('data-uid'), 'moderator'); return; }

  var demoteEl = t.closest('.mod-demote');
  if (demoteEl) { setRole(demoteEl.getAttribute('data-uid'), 'user'); return; }

  var mbanEl = t.closest('.mod-ban');
  if (mbanEl) { banUser(mbanEl.getAttribute('data-uid'), null, mbanEl.getAttribute('data-name')); return; }

  var munbanEl = t.closest('.mod-unban');
  if (munbanEl) { unbanUser(munbanEl.getAttribute('data-uid')); return; }

  var userEl = t.closest('[data-user]');
  if (userEl) {
    var uid = userEl.getAttribute('data-user');
    if (uid) { go(uid === state.uid ? 'profile' : 'user', uid === state.uid ? null : uid); }
    return;
  }
}

/* ---------------- wiring ---------------- */
function init() {
  if (!configured) { showScreen('setup'); return; }

  $('splash-start').onclick = function () { go('auth'); };

  $('tab-signup').onclick = function () {
    $('tab-signup').classList.add('on');
    $('tab-login').classList.remove('on');
    $('form-signup').style.display = 'block';
    $('form-login').style.display = 'none';
    authErrorClear();
  };
  $('tab-login').onclick = function () {
    $('tab-login').classList.add('on');
    $('tab-signup').classList.remove('on');
    $('form-login').style.display = 'block';
    $('form-signup').style.display = 'none';
    authErrorClear();
  };
  $('btn-signup').onclick = doSignup;
  $('btn-login').onclick = doLogin;
  $('btn-forgot').onclick = doForgot;
  $('li-pass').addEventListener('keydown', function (e) { if (e.key === 'Enter') doLogin(); });

  $('pub-close').onclick = function () { go('home'); };
  $('publish-btn').onclick = doPublish;
  $('pub-body').addEventListener('input', function () {
    $('pub-count').textContent = ar($('pub-body').value.length) + ' / ٥٠٠٠ حرف';
  });
  $('pub-types').addEventListener('click', function (e) {
    var c = e.target.closest('.chip');
    if (!c) return;
    var chips = $('pub-types').querySelectorAll('.chip');
    for (var i = 0; i < chips.length; i++) chips[i].classList.remove('on');
    c.classList.add('on');
    state.pubType = c.getAttribute('data-type') || 'قصيدة';
  });
  $('pub-imgbtn').onclick = function () { $('pub-img').click(); };
  $('pub-img').addEventListener('change', function (e) {
    var f = e.target.files && e.target.files[0];
    if (!f) return;
    state.pubFile = f;
    var prev = $('pub-preview');
    prev.src = URL.createObjectURL(f);
    prev.style.display = 'block';
  });

  $('mark-read').onclick = markAllRead;

  $('profile-menu').onclick = function () { $('menu-sheet').classList.add('show'); };
  $('menu-close').onclick = function () { $('menu-sheet').classList.remove('show'); };
  $('menu-edit').onclick = function () { $('menu-sheet').classList.remove('show'); go('edit'); };
  $('menu-mod').onclick = function () { $('menu-sheet').classList.remove('show'); go('mod'); };
  $('btn-edit').onclick = function () { go('edit'); };
  $('my-avatar').onclick = function () { go('edit'); };

  $('edit-close').onclick = function () { go('profile'); };
  $('edit-avatar').onclick = function () { $('edit-img').click(); };
  $('edit-img').addEventListener('change', function (e) {
    var f = e.target.files && e.target.files[0];
    if (!f) return;
    state.editFile = f;
    var el = $('edit-avatar');
    var old = el.querySelector('img');
    if (old) old.remove();
    var img = document.createElement('img');
    img.src = URL.createObjectURL(f);
    el.appendChild(img);
  });
  $('edit-save').onclick = saveProfile;
  $('edit-logout').onclick = logout;

  $('user-back').onclick = function () { go('home'); };
  $('btn-follow').onclick = toggleFollow;
  $('btn-report-user').onclick = function () {
    var u = state.openUserData || {};
    openReport({
      type: 'user',
      id: state.openUser,
      ownerUid: state.openUser,
      name: u.name || '',
      text: u.bio || ''
    });
  };

  $('post-back').onclick = function () { go('home'); };
  $('cm-send').onclick = addComment;
  $('cm-text').addEventListener('keydown', function (e) { if (e.key === 'Enter') addComment(); });

  $('mod-back').onclick = function () { go('profile'); };
  $('mtab-reports').onclick = function () {
    state.modTab = 'reports';
    $('mtab-reports').classList.add('on');
    $('mtab-users').classList.remove('on');
    $('mod-reports').style.display = 'block';
    $('mod-users').style.display = 'none';
    loadReports();
  };
  $('mtab-users').onclick = function () {
    state.modTab = 'users';
    $('mtab-users').classList.add('on');
    $('mtab-reports').classList.remove('on');
    $('mod-users').style.display = 'block';
    $('mod-reports').style.display = 'none';
    loadModerators();
  };
  $('mod-find').onclick = modFind;
  $('mod-search').addEventListener('keydown', function (e) { if (e.key === 'Enter') modFind(); });

  $('ban-logout').onclick = logout;

  var reasons = document.querySelectorAll('.report-reason');
  for (var i = 0; i < reasons.length; i++) {
    reasons[i].onclick = function () { submitReport(this.getAttribute('data-reason')); };
  }
  $('report-cancel').onclick = function () {
    $('report-sheet').classList.remove('show');
    state.reportTarget = null;
  };
  $('report-sheet').addEventListener('click', function (e) {
    if (e.target.id === 'report-sheet') {
      e.target.classList.remove('show');
      state.reportTarget = null;
    }
  });
  $('menu-sheet').addEventListener('click', function (e) {
    if (e.target.id === 'menu-sheet') e.target.classList.remove('show');
  });

  $('xtab-writers').onclick = function () {
    state.exploreTab = 'writers';
    $('xtab-writers').classList.add('on');
    $('xtab-posts').classList.remove('on');
    renderExplore();
  };
  $('xtab-posts').onclick = function () {
    state.exploreTab = 'posts';
    $('xtab-posts').classList.add('on');
    $('xtab-writers').classList.remove('on');
    renderExplore();
  };
  $('x-q').addEventListener('input', renderExplore);

  document.addEventListener('click', globalClick);

  auth.onAuthStateChanged(onAuthUser);
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
