/* ============================================================
   أثر | ATHAR — منطق التطبيق — جزء 1 من 5
   يُحمَّل بالترتيب من index.html بعد firebase-config.js
   ============================================================ */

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
var NAV_SCREENS = ['home', 'explore', 'notif', 'profile', 'user', 'books'];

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
    case 'books': showScreen('books'); loadBooks(); break;
    case 'book': showScreen('book'); openBook(arg); break;
    case 'bookadmin': showScreen('bookadmin'); break;
    case 'settings': showScreen('settings'); paintSettings(); break;
    case 'stats': showScreen('stats'); loadStats(); break;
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
  if (uname.length < 3) return authError('اليوزر نيم لازم ٣ حروف إنجليزي على الأقل، بدون مسافات.');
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
    if (e && e.message === 'USERNAME_TAKEN') authError('اليوزر نيم ده محجوز، جرّب يوزر نيم تاني.');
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

