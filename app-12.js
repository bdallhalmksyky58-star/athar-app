/* ============================================================
   أثر | ATHAR — المرحلة ٣ / ب (جزء 12)
   الدخول بجوجل · إضافة وتبديل أكتر من حساب
   ============================================================ */

var P3_ACC = 'athar_accounts';

function p3AccList() {
  try {
    var v = JSON.parse(localStorage.getItem(P3_ACC) || '[]');
    return v && v.length ? v : [];
  } catch (e) { return []; }
}

function p3AccSave(list) {
  try { localStorage.setItem(P3_ACC, JSON.stringify(list.slice(0, 6))); } catch (e) {}
}

function p3Method() {
  var cu = auth && auth.currentUser;
  if (!cu || !cu.providerData) return 'password';
  for (var i = 0; i < cu.providerData.length; i++) {
    if (cu.providerData[i] && cu.providerData[i].providerId === 'google.com') return 'google';
  }
  return 'password';
}

function p3Remember() {
  if (!state.uid || !state.me) return;
  var list = p3AccList();
  var me = state.me;
  var old = null;
  for (var i = 0; i < list.length; i++) if (list[i].uid === state.uid) old = list[i];
  var acc = {
    uid: state.uid,
    name: me.name || '',
    username: me.username || '',
    photoThumb: me.photoThumb || me.photoURL || '',
    email: (auth && auth.currentUser && auth.currentUser.email) || (old && old.email) || '',
    method: p3Method()
  };
  var out = [];
  for (var j = 0; j < list.length; j++) if (list[j].uid !== state.uid) out.push(list[j]);
  out.unshift(acc);
  p3AccSave(out);
}

/* ---------------- زرار جوجل في شاشة الدخول ---------------- */
(function p3GoogleBtn() {
  var s = $('s-auth');
  if (!s || $('btn-google')) return;
  var chips = s.querySelector('.chips');
  if (!chips) return;
  var b = document.createElement('button');
  b.className = 'btn btn-ghost';
  b.id = 'btn-google';
  b.style.cssText = 'margin:0 0 18px;display:flex;align-items:center;justify-content:center;gap:10px';
  b.innerHTML = '<span style="font-weight:700;font-family:Cairo,sans-serif">الدخول بحساب جوجل</span>' +
    '<span style="background:#fff;color:#1a1a1a;border-radius:50%;width:24px;height:24px;display:inline-flex;' +
    'align-items:center;justify-content:center;font-weight:700;font-size:14px">G</span>';
  chips.parentNode.insertBefore(b, chips.nextSibling);
  b.onclick = p3Google;
})();

function p3Google() {
  if (!auth || !firebase.auth.GoogleAuthProvider) { toast('جوجل مش متاح'); return; }
  var provider = new firebase.auth.GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  toast('بنفتح جوجل…');
  auth.signInWithPopup(provider).then(function () {
    go('home');
  }).catch(function (e) {
    var c = (e && e.code) || '';
    if (c === 'auth/popup-blocked' || c === 'auth/operation-not-supported-in-this-environment' ||
        c === 'auth/cancelled-popup-request') {
      auth.signInWithRedirect(provider).catch(function (e2) { toast(authErrText(e2)); });
      return;
    }
    if (c === 'auth/account-exists-with-different-credential') {
      toast('الإيميل ده مسجل بكلمة مرور. سجّل دخول بكلمة المرور');
      return;
    }
    if (c === 'auth/operation-not-allowed') {
      toast('دخول جوجل مش مفعّل في Firebase (Authentication ← Sign-in method ← Google)');
      return;
    }
    toast(authErrText(e));
  });
}

/* ---------------- شاشة الحسابات ---------------- */
(function p3AccHTML() {
  var app = $('app');
  if (!app || $('s-accounts')) return;
  var d = document.createElement('section');
  d.className = 'screen no-nav';
  d.id = 's-accounts';
  d.innerHTML =
    '<div class="screenhead"><h2 style="font-size:22px">الحسابات</h2>' +
      '<button class="xbtn" id="acc-back">→</button></div>' +
    '<div id="acc-list"><div class="spinner"></div></div>' +
    '<button class="btn btn-gold" id="acc-add" style="margin-top:14px">إضافة حساب تاني</button>' +
    '<p class="muted small" style="margin-top:14px;line-height:1.9">الحسابات اللي دخلت بيها على الجهاز ده بتفضل محفوظة هنا. ' +
      'حساب جوجل بيتبدّل بضغطة، وحساب الإيميل وكلمة المرور بيطلب كلمة المرور كل مرة.</p>';
  app.appendChild(d);

  var box = document.querySelector('#menu-sheet .sheetbox');
  if (box && !$('menu-accounts')) {
    var b = document.createElement('button');
    b.id = 'menu-accounts';
    b.textContent = 'الحسابات (تبديل)';
    box.insertBefore(b, $('menu-close'));
    b.onclick = function () {
      $('menu-sheet').classList.remove('show');
      go('accounts');
    };
  }
  $('acc-back').onclick = function () { go('profile'); };
  $('acc-add').onclick = p3AddAccount;
})();

function loadAccounts() {
  var box = $('acc-list');
  if (!box) return;
  var list = p3AccList();
  if (!list.length) {
    box.innerHTML = '<div class="empty">مفيش حسابات محفوظة على الجهاز ده.</div>';
    return;
  }
  box.innerHTML = list.map(function (a) {
    var cur = a.uid === state.uid;
    var pic = a.photoThumb
      ? '<img src="' + esc(a.photoThumb) + '" style="width:46px;height:46px;border-radius:50%;object-fit:cover">'
      : '<div class="avatar" style="width:46px;height:46px;font-size:19px">' + esc(String(a.name || '؟').slice(0, 1)) + '</div>';
    return '<div class="card" style="padding:12px 14px">' +
      '<div class="row">' + pic +
        '<div class="grow">' +
          '<b style="font-size:15px">' + esc(a.name || 'حساب') + '</b>' +
          '<div class="muted" style="font-size:12px"><span dir="ltr">@' + esc(a.username || '') + '</span></div>' +
        '</div>' +
        (cur ? '<span class="badge fill">الحالي</span>'
             : '<button class="btn btn-gold btn-sm acc-sw" data-uid="' + esc(a.uid) + '">تبديل</button>') +
      '</div>' +
      (!cur ? '<button class="icobtn" style="margin-top:8px;color:#e07070" data-del="' + esc(a.uid) + '">حذف من الجهاز</button>' : '') +
    '</div>';
  }).join('');

  box.onclick = function (e) {
    var sw = e.target.closest('.acc-sw');
    if (sw) { p3Switch(sw.getAttribute('data-uid')); return; }
    var del = e.target.closest('[data-del]');
    if (del) {
      var uid = del.getAttribute('data-del');
      var list2 = p3AccList().filter(function (x) { return x.uid !== uid; });
      p3AccSave(list2);
      loadAccounts();
      return;
    }
  };
}

function p3AddAccount() {
  if (!auth) return;
  auth.signOut().then(function () {
    go('auth');
    setTimeout(function () {
      var b = $('btn-google');
      if (b) toast('سجّل دخول بالحساب التاني');
    }, 400);
  }).catch(function () { toast('تعذّر تسجيل الخروج'); });
}

function p3Switch(uid) {
  var list = p3AccList();
  var acc = null;
  for (var i = 0; i < list.length; i++) if (list[i].uid === uid) acc = list[i];
  if (!acc) { toast('الحساب مش موجود'); return; }
  if (acc.method === 'google') {
    toast('بنفتح جوجل… اختار ' + (acc.email || acc.name));
    p3Google();
    return;
  }
  p3AskPass(acc);
}

function p3AskPass(acc) {
  var ov = $('acc-pass');
  if (!ov) {
    ov = document.createElement('div');
    ov.id = 'acc-pass';
    ov.style.cssText = 'position:fixed;inset:0;background:var(--bg);z-index:390;display:flex;align-items:center;' +
      'justify-content:center;padding:24px';
    ov.innerHTML = '<div class="card" style="width:100%;max-width:360px;padding:20px">' +
      '<h3 style="font-size:18px;margin-bottom:6px">تبديل الحساب</h3>' +
      '<div class="muted small" id="acc-pass-mail" dir="ltr" style="margin-bottom:14px;text-align:left"></div>' +
      '<input class="field" id="acc-pass-in" type="password" dir="ltr" placeholder="كلمة المرور" style="text-align:left">' +
      '<div class="row" style="gap:10px;margin-top:14px">' +
        '<button class="btn btn-gold grow" id="acc-pass-ok">دخول</button>' +
        '<button class="btn btn-ghost grow" id="acc-pass-x">إلغاء</button>' +
      '</div></div>';
    document.body.appendChild(ov);
    $('acc-pass-x').onclick = function () { ov.style.display = 'none'; };
    $('acc-pass-ok').onclick = function () {
      var pass = $('acc-pass-in').value;
      var email = ov.getAttribute('data-email');
      if (!pass) { toast('اكتب كلمة المرور'); return; }
      auth.signInWithEmailAndPassword(email, pass).then(function () {
        $('acc-pass-in').value = '';
        ov.style.display = 'none';
        go('home');
        toast('أهلًا بيك تاني');
      }).catch(function (e) { toast(authErrText(e)); });
    };
  }
  ov.setAttribute('data-email', acc.email || '');
  $('acc-pass-mail').textContent = acc.email || acc.name || '';
  ov.style.display = 'flex';
}

/* ---------------- الربط ---------------- */
function p3bWire() {
  if (typeof go === 'function') {
    var og = go;
    go = function (n, a) {
      if (n === 'accounts') {
        showScreen('accounts'); loadAccounts();
        if (typeof p2PaintInstall === 'function') p2PaintInstall();
        return;
      }
      og(n, a);
    };
  }
  if (typeof paintMe === 'function') {
    var op = paintMe;
    paintMe = function () { op(); p3Remember(); };
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', function () { setTimeout(p3bWire, 0); });
} else {
  setTimeout(p3bWire, 0);
}
