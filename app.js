/* ============================================================
   أثر | ATHAR — منطق التطبيق
   قاعدة البيانات: Firebase (Auth + Firestore + Storage)
   ============================================================ */
(function () {
  'use strict';

  var CFG = window.ATHAR_CONFIG || {};
  var configured = !!(CFG.apiKey && CFG.projectId && String(CFG.apiKey).indexOf('PASTE') !== 0);

  /* ---------------- helpers ---------------- */
  function $(id) { return document.getElementById(id); }

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }

  var AR_DIGITS = '٠١٢٣٤٥٦٧٨٩';
  function ar(n) {
    return String(n == null ? 0 : n).replace(/\d/g, function (d) { return AR_DIGITS[+d]; });
  }

  var toastTimer = null;
  function toast(msg) {
    var t = $('toast');
    if (!t) return;
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove('show'); }, 2600);
  }

  function timeAgo(ts) {
    if (!ts) return 'الآن';
    var ms = ts.seconds ? ts.seconds * 1000 : (ts.toMillis ? ts.toMillis() : Date.parse(ts));
    if (!ms || isNaN(ms)) return 'الآن';
    var diff = Math.floor((Date.now() - ms) / 1000);
    if (diff < 0) return 'الآن';
    if (diff < 60) return 'الآن';
    if (diff < 3600) return 'قبل ' + ar(Math.floor(diff / 60)) + ' دقيقة';
    if (diff < 86400) return 'قبل ' + ar(Math.floor(diff / 3600)) + ' ساعة';
    if (diff < 172800) return 'أمس';
    if (diff < 2592000) return 'قبل ' + ar(Math.floor(diff / 86400)) + ' يوم';
    return 'قبل ' + ar(Math.floor(diff / 2592000)) + ' شهر';
  }

  function initialOf(u) {
    var n = (u && (u.name || u.authorName)) || '';
    n = n.trim();
    return n ? n.charAt(0) : 'أ';
  }

  function avatarHTML(u, cls) {
    var photo = u && (u.photoURL || u.authorPhoto || u.authorThumb);
    var c = 'avatar' + (cls ? ' ' + cls : '');
    return '<div class="' + c + '"><span>' + esc(initialOf(u)) + '</span>' +
      (photo ? '<img src="' + esc(photo) + '" alt="" loading="lazy" onerror="this.remove()">' : '') +
      '</div>';
  }

  function setAvatar(el, initialEl, u) {
    if (!el) return;
    var photo = u && u.photoURL;
    var old = el.querySelector('img');
    if (old) old.remove();
    if (initialEl) initialEl.textContent = initialOf(u);
    if (photo) {
      var img = document.createElement('img');
      img.src = photo;
      img.alt = '';
      img.onerror = function () { img.remove(); };
      el.appendChild(img);
    }
  }

  function num(n) { return ar(Number(n) || 0); }

  function setUsername(el, username) {
    if (!el) return;
    el.innerHTML = username ? '<span dir="ltr">@' + esc(username) + '</span>' : '';
  }

  /* ---------------- firebase ---------------- */
  var auth = null, db = null, FS = null;

  if (configured && typeof firebase !== 'undefined') {
    try {
      firebase.initializeApp(CFG);
      auth = firebase.auth();
      db = firebase.firestore();
      FS = firebase.firestore.FieldValue;
      try { db.enablePersistence({ synchronizeTabs: true }).catch(function () {}); } catch (e) {}
      auth.setPersistence(firebase.auth.Auth.Persistence.LOCAL).catch(function () {});
    } catch (e) {
      configured = false;
    }
  }

  var state = {
    uid: null,
    me: null,
    feed: [],
    explorePosts: [],
    exploreUsers: [],
    exploreTab: 'writers',
    modTab: 'reports',
    openPost: null,
    openUser: null,
    reportTarget: null,
    feedUnsub: null,
    meUnsub: null,
    myPostsUnsub: null,
    notifUnsub: null,
    started: false,
    signingUp: false,
    fallbackTried: false,
    pubType: 'قصيدة',
    pubFile: null,
    editFile: null
  };

  function role() { return (state.me && state.me.role) || 'user'; }
  function isMod() { return role() === 'moderator' || role() === 'founder'; }
  function isFounder() { return role() === 'founder'; }

  /* ---------------- screens / router ---------------- */
  var NAV_SCREENS = ['home', 'explore', 'notif', 'profile', 'user'];

  function showScreen(name) {
    var all = document.querySelectorAll('.screen');
    for (var i = 0; i < all.length; i++) {
      all[i].classList.toggle('active', all[i].id === 's-' + name);
    }
    var nav = $('bottomnav');
    if (nav) nav.style.display = NAV_SCREENS.indexOf(name) >= 0 ? 'flex' : 'none';
    var items = document.querySelectorAll('.navitem');
    for (var j = 0; j < items.length; j++) {
      items[j].classList.toggle('on', items[j].getAttribute('data-go') === name);
    }
    var ms = $('menu-sheet'); if (ms) ms.classList.remove('show');
    var rs = $('report-sheet'); if (rs) rs.classList.remove('show');
    window.scrollTo(0, 0);
  }

  function go(name, arg) {
    var h = '#/' + name + (arg ? '/' + arg : '');
    if (location.hash === h) route();
    else location.hash = h;
  }

  function route() {
    var raw = (location.hash || '').replace(/^#\/?/, '');
    var p = raw.split('/');
    var name = p[0] || '';
    var arg = p[1] || '';

    if (!state.uid) {
      showScreen(name === 'auth' ? 'auth' : 'splash');
      return;
    }
    if (state.me && state.me.banned) {
      $('ban-reason').textContent = state.me.banReason ? 'السبب: ' + state.me.banReason : '';
      showScreen('banned');
      return;
    }
    switch (name) {
      case 'explore': showScreen('explore'); loadExplore(); break;
      case 'publish': showScreen('publish'); break;
      case 'notif': showScreen('notif'); loadNotifs(); break;
      case 'profile': showScreen('profile'); paintMe(); break;
      case 'edit': showScreen('edit'); fillEdit(); break;
      case 'user': showScreen('user'); openUser(arg); break;
      case 'post': showScreen('post'); openPost(arg); break;
      case 'mod': showScreen('mod'); loadMod(); break;
      case 'auth': case 'splash': go('home'); break;
      default: showScreen('home'); paintMe();
    }
  }

  window.addEventListener('hashchange', route);

  /* ---------------- auth screens ---------------- */
  function authError(msg) {
    var b = $('auth-err');
    b.textContent = msg;
    b.classList.add('show');
    window.scrollTo(0, 0);
  }
  function authErrorClear() {
    var b = $('auth-err');
    b.textContent = '';
    b.classList.remove('show');
  }

  var AUTH_ERRORS = {
    'auth/invalid-credential': 'الإيميل أو كلمة المرور غلط. جرّب تاني.',
    'auth/wrong-password': 'كلمة المرور غلط. جرّب تاني.',
    'auth/user-not-found': 'مفيش حساب بالإيميل ده. اعمل حساب جديد.',
    'auth/invalid-email': 'الإيميل مش مكتوب صح.',
    'auth/email-already-in-use': 'الإيميل ده متسجل قبل كده. سجّل الدخول.',
    'auth/weak-password': 'كلمة المرور لازم ٦ حروف على الأقل.',
    'auth/too-many-requests': 'محاولات كتير. استنى شوية وجرّب تاني.',
    'auth/network-request-failed': 'النت واقف. اتأكد من الاتصال وجرّب تاني.',
    'auth/operation-not-allowed': 'تسجيل الدخول بالإيميل مش مفعّل في Firebase (Authentication ← Sign-in method ← Email/Password ← Enable).',
    'auth/unauthorized-domain': 'اللينك بتاع الموقع مش مضاف في Firebase (Authentication ← Settings ← Authorized domains).',
    'permission-denied': 'الصلاحيات مش مظبوطة في Firebase (Firestore Rules).'
  };

  function authErrText(e) {
    if (!e) return 'حصلت مشكلة. جرّب تاني.';
    var code = e.code || '';
    if (AUTH_ERRORS[code]) return AUTH_ERRORS[code];
    return 'حصلت مشكلة: ' + (e.message || code || 'غير معروف');
  }

  function cleanUsername(v) {
    return String(v || '').trim().toLowerCase().replace(/^@+/, '').replace(/[^a-z0-9_]/g, '');
  }

  function doSignup() {
    authErrorClear();
    var name = $('su-name').value.trim();
    var uname = cleanUsername($('su-user').value);
    var email = $('su-email').value.trim();
    var pass = $('su-pass').value;

    if (name.length < 2) return authError('اكتب اسمك (حرفين على الأقل).');
    if (uname.length < 3) return authError('المعرف لازم ٣ حروف إنجليزي على الأقل، بدون مسافات.');
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return authError('الإيميل مش مكتوب صح.');
    if (pass.length < 6) return authError('كلمة المرور لازم ٦ حروف على الأقل.');

    var btn = $('btn-signup');
    btn.disabled = true;
    btn.textContent = 'لحظة…';
    state.signingUp = true;

    var unameRef = db.collection('usernames').doc(uname);
    unameRef.get().then(function (snap) {
      if (snap.exists) throw new Error('USERNAME_TAKEN');
      return auth.createUserWithEmailAndPassword(email, pass);
    }).then(function (cred) {
      var uid = cred.user.uid;
      return cred.user.updateProfile({ displayName: name }).catch(function () {}).then(function () {
        return claimFounderIfFree(uid);
      }).then(function (roleName) {
        var batch = db.batch();
        batch.set(db.collection('users').doc(uid), {
          uid: uid,
          name: name,
          username: uname,
          usernameLower: uname,
          bio: '',
          photoURL: '',
          role: roleName,
          banned: false,
          createdAt: FS.serverTimestamp()
        });
        batch.set(unameRef, { uid: uid });
        return batch.commit();
      });
    }).then(function () {
      state.signingUp = false;
      toast('أهلًا بيك في أثر ✦');
      go('home');
    }).catch(function (e) {
      state.signingUp = false;
      if (e && e.message === 'USERNAME_TAKEN') authError('المعرف ده محجوز، جرّب معرف تاني.');
      else authError(authErrText(e));
    }).then(function () {
      btn.disabled = false;
      btn.textContent = 'إنشاء الحساب';
    });
  }

  function claimFounderIfFree(uid) {
    var ref = db.collection('meta').doc('founder');
    return ref.get().then(function (snap) {
      if (snap.exists) return 'user';
      return ref.set({ uid: uid, createdAt: FS.serverTimestamp() })
        .then(function () { return 'founder'; })
        .catch(function () { return 'user'; });
    }).catch(function () { return 'user'; });
  }

  function doLogin() {
    authErrorClear();
    var email = $('li-email').value.trim();
    var pass = $('li-pass').value;
    if (!email || !pass) return authError('اكتب الإيميل وكلمة المرور.');
    var btn = $('btn-login');
    btn.disabled = true;
    btn.textContent = 'لحظة…';
    auth.signInWithEmailAndPassword(email, pass).then(function () {
      go('home');
    }).catch(function (e) {
      authError(authErrText(e));
    }).then(function () {
      btn.disabled = false;
      btn.textContent = 'تسجيل الدخول';
    });
  }

  function doForgot() {
    var email = $('li-email').value.trim();
    if (!email) return authError('اكتب إيميلك الأول، وبعدين اضغط "نسيت كلمة المرور".');
    auth.sendPasswordResetEmail(email).then(function () {
      authErrorClear();
      toast('بعتنالك لينك تغيير كلمة المرور على الإيميل');
    }).catch(function (e) {
      authError(authErrText(e));
    });
  }

  /* ---------------- session ---------------- */
  function paintMe() {
    var me = state.me || {};
    $('my-name').textContent = me.name || 'كاتب';
    setUsername($('my-username'), me.username);
    $('my-bio').textContent = me.bio || '—';
    setAvatar($('my-avatar'), $('my-initial'), me);
    var r = me.role || 'user';
    $('my-role').innerHTML = r === 'founder' ? '<span class="badge fill">المؤسس</span>'
      : (r === 'moderator' ? '<span class="badge">مشرف</span>' : '');
    $('menu-mod').style.display = isMod() ? 'block' : 'none';
  }

  function onAuthUser(user) {
    state.uid = user ? user.uid : null;

    if (!user) {
      state.me = null;
      state.started = false;
      stopAll();
      showScreen('splash');
      return;
    }

    if (state.meUnsub) state.meUnsub();
    state.meUnsub = db.collection('users').doc(user.uid).onSnapshot(function (snap) {
      if (!snap.exists) {
        if (state.signingUp) return;          // الحساب لسه بيتسجل، استنى
        if (state.fallbackTried) return;
        state.fallbackTried = true;
        setTimeout(function () {
          db.collection('users').doc(user.uid).get().then(function (s2) {
            if (s2.exists) return;
            var uname = 'user' + user.uid.slice(0, 6).toLowerCase();
            return db.collection('users').doc(user.uid).set({
              uid: user.uid,
              name: user.displayName || 'كاتب',
              username: uname,
              usernameLower: uname,
              bio: '',
              photoURL: user.photoURL || '',
              role: 'user',
              banned: false,
              createdAt: FS.serverTimestamp()
            });
          }).catch(function () {});
        }, 1500);
        return;
      }
      state.fallbackTried = false;
      state.me = snap.data();
      paintMe();
      if (state.me.banned) {
        $('ban-reason').textContent = state.me.banReason ? 'السبب: ' + state.me.banReason : '';
        showScreen('banned');
        return;
      }
      if (!state.started) {
        state.started = true;
        startFeed();
        loadMyPosts();
        var cur = (location.hash || '').replace(/^#\/?/, '').split('/')[0];
        if (!cur || cur === 'splash' || cur === 'auth' || cur === 'boot') go('home');
        else route();
      }
    }, function (e) {
      toast(authErrText(e));
    });
  }

  function stopAll() {
    if (state.feedUnsub) { state.feedUnsub(); state.feedUnsub = null; }
    if (state.myPostsUnsub) { state.myPostsUnsub(); state.myPostsUnsub = null; }
    if (state.notifUnsub) { state.notifUnsub(); state.notifUnsub = null; }
  }

  function logout() {
    auth.signOut().then(function () { location.hash = '#/splash'; });
  }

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
    state.feedUnsub = db.collection('posts').orderBy('createdAt', 'desc').limit(20)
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
    box.innerHTML = list.map(function (p) { return postCardHTML(p); }).join('');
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
        box.innerHTML = '<div class="empty">مفيش مشرفين معيَّنين لسه.<br>ابحث بالمعرف وحدد مشرف.</div>';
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
      if (!snap.exists) { box.innerHTML = '<div class="empty">مفيش مستخدم بالمعرف «' + esc(q) + '».</div>'; return; }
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
 
