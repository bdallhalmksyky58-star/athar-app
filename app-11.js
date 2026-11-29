/*============================================================
   أثر | ATHAR — المرحلة ٣ / أ (جزء 11)
   تعديل اليوزر نيم والإيميل · لينكات التواصل في الملف ·
   قص وتدوير صورة البروفايل
   ============================================================ */

/* ---------------- أدوات ---------------- */
function p3Clean(v, domain) {
  v = String(v || '').trim();
  if (!v) return '';
  v = v.replace(/^https?:\/\//i, '').replace(/^www\./i, '').replace(/\/+$/, '');
  v = v.replace(new RegExp('^(' + domain + ')/', 'i'), '');
  v = v.replace(/^@/, '');
  return v.slice(0, 40);
}

function p3Url(kind, v) {
  if (!v) return '';
  if (kind === 'ig') return 'https://instagram.com/' + v;
  if (kind === 'tt') return 'https://tiktok.com/@' + v;
  if (kind === 'fb') return 'https://facebook.com/' + v;
  return '';
}

var P3_LINKS = [
  { k: 'ig', label: 'إنستجرام', dom: 'instagram\\.com' },
  { k: 'tt', label: 'تيك توك', dom: 'tiktok\\.com' },
  { k: 'fb', label: 'فيسبوك', dom: 'facebook\\.com' }
];

/* ---------------- حقول شاشة التعديل ---------------- */
(function p3EditFields() {
  var ed = $('s-edit');
  if (!ed || $('edit-user')) return;
  var save = $('edit-save');
  var bio = $('edit-bio');
  if (!save || !bio) return;

  var box = document.createElement('div');
  box.id = 'p3-fields';
  box.innerHTML =
    '<label class="flabel">اليوزر نيم</label>' +
    '<input class="field" id="edit-user" dir="ltr" placeholder="username" style="text-align:left">' +
    '<label class="flabel">الإيميل</label>' +
    '<input class="field" id="edit-email" dir="ltr" type="email" placeholder="you@mail.com" style="text-align:left">' +
    '<label class="flabel">لينكاتك (اختياري)</label>' +
    '<input class="field" id="edit-ig" dir="ltr" placeholder="instagram" style="text-align:left;margin-bottom:8px">' +
    '<input class="field" id="edit-tt" dir="ltr" placeholder="tiktok" style="text-align:left;margin-bottom:8px">' +
    '<input class="field" id="edit-fb" dir="ltr" placeholder="facebook" style="text-align:left">' +
    '<div class="muted small" style="margin:-6px 2px 14px;line-height:1.8">اكتب اسم الحساب بس، مثال: ali_writes — بدون @ ولا لينك كامل.</div>';
  bio.parentNode.insertBefore(box, save);
})();

/* ---------------- قص وتدوير الصورة ---------------- */
var p3Crop = { img: null, zoom: 1, rot: 0, px: 0, py: 0, size: 300 };

(function p3CropHTML() {
  if ($('crop-ov')) return;
  var st = document.createElement('style');
  st.textContent =
    '#crop-ov{position:fixed;inset:0;background:var(--bg);z-index:380;display:none;flex-direction:column;' +
    'align-items:center;justify-content:center;padding:18px}' +
    '#crop-ov.show{display:flex}' +
    '#crop-ov h3{font-size:18px;color:var(--gold);margin-bottom:14px}' +
    '#crop-cv{width:300px;height:300px;border-radius:50%;background:#000;touch-action:none;cursor:grab;' +
    'box-shadow:0 0 0 2px var(--gold),0 12px 30px rgba(0,0,0,.5)}' +
    '#crop-zoom{width:300px;margin:20px 0 6px;accent-color:#D4AF37}' +
    '#crop-ov .crow{display:flex;gap:10px;width:300px;margin-top:14px}' +
    '#crop-ov .crow button{flex:1}' +
    '#crop-ov .chint{color:var(--muted);font-size:12.5px;margin-top:10px;text-align:center;line-height:1.9}';
  document.head.appendChild(st);

  var d = document.createElement('div');
  d.id = 'crop-ov';
  d.innerHTML = '<h3>ظبط صورتك</h3>' +
    '<canvas id="crop-cv" width="300" height="300"></canvas>' +
    '<input type="range" id="crop-zoom" min="100" max="320" value="100">' +
    '<div class="chint">اسحب الصورة بإيدك عشان تحدد مكانها، وحرّك الشريط للتكبير</div>' +
    '<div class="crow">' +
      '<button class="btn btn-ghost" id="crop-rot">لف ٩٠°</button>' +
      '<button class="btn btn-ghost" id="crop-cancel">إلغاء</button>' +
    '</div>' +
    '<div class="crow"><button class="btn btn-gold" id="crop-ok">استخدم الصورة</button></div>';
  document.body.appendChild(d);

  var cv = $('crop-cv');
  var dragging = false, lx = 0, ly = 0;
  cv.addEventListener('pointerdown', function (e) {
    dragging = true; lx = e.clientX; ly = e.clientY;
    try { cv.setPointerCapture(e.pointerId); } catch (err) {}
  });
  cv.addEventListener('pointermove', function (e) {
    if (!dragging) return;
    p3Crop.px += e.clientX - lx;
    p3Crop.py += e.clientY - ly;
    lx = e.clientX; ly = e.clientY;
    p3Draw();
  });
  cv.addEventListener('pointerup', function () { dragging = false; });
  cv.addEventListener('pointercancel', function () { dragging = false; });

  $('crop-zoom').oninput = function () {
    p3Crop.zoom = Number(this.value) / 100;
    p3Draw();
  };
  $('crop-rot').onclick = function () { p3Crop.rot += 90; p3Draw(); };
  $('crop-cancel').onclick = function () { $('crop-ov').classList.remove('show'); };
  $('crop-ok').onclick = p3CropConfirm;
})();

function p3Draw() {
  var cv = $('crop-cv');
  if (!cv || !p3Crop.img) return;
  var size = cv.width;
  var ctx = cv.getContext('2d');
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, size, size);
  var img = p3Crop.img;
  var base = size / Math.min(img.naturalWidth || img.width, img.naturalHeight || img.height);
  var sc = base * p3Crop.zoom;
  ctx.save();
  ctx.translate(size / 2 + p3Crop.px, size / 2 + p3Crop.py);
  ctx.rotate(p3Crop.rot * Math.PI / 180);
  ctx.scale(sc, sc);
  ctx.drawImage(img, -(img.naturalWidth || img.width) / 2, -(img.naturalHeight || img.height) / 2);
  ctx.restore();
}

function p3OpenCrop(file) {
  var url = URL.createObjectURL(file);
  var img = new Image();
  img.onload = function () {
    p3Crop.img = img;
    p3Crop.zoom = 1; p3Crop.rot = 0; p3Crop.px = 0; p3Crop.py = 0;
    $('crop-zoom').value = '100';
    $('crop-ov').classList.add('show');
    p3Draw();
  };
  img.onerror = function () { toast('الصورة مش مقروءة، جرّب صورة تانية'); };
  img.src = url;
}

function p3Render(size) {
  var img = p3Crop.img;
  var cv = document.createElement('canvas');
  cv.width = size; cv.height = size;
  var ctx = cv.getContext('2d');
  var k = size / 300;
  var base = size / Math.min(img.naturalWidth || img.width, img.naturalHeight || img.height);
  var sc = base * p3Crop.zoom;
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, size, size);
  ctx.save();
  ctx.translate(size / 2 + p3Crop.px * k, size / 2 + p3Crop.py * k);
  ctx.rotate(p3Crop.rot * Math.PI / 180);
  ctx.scale(sc, sc);
  ctx.drawImage(img, -(img.naturalWidth || img.width) / 2, -(img.naturalHeight || img.height) / 2);
  ctx.restore();
  return cv;
}

function p3CropConfirm() {
  if (!p3Crop.img) return;
  var big = p3Render(560);
  var q = 0.82;
  var url = big.toDataURL('image/jpeg', q);
  var tries = 0;
  while (url.length > 120000 && tries < 8) {
    tries++;
    q -= 0.1;
    if (q < 0.4) { q = 0.6; }
    url = big.toDataURL('image/jpeg', q);
  }
  var thumb = p3Render(96).toDataURL('image/jpeg', 0.7);
  state.editPhoto = { photoURL: url, photoThumb: thumb };
  state.editFile = null;
  var av = $('edit-avatar');
  if (av) {
    var old = av.querySelector('img');
    if (old) old.remove();
    var im = document.createElement('img');
    im.src = url;
    av.appendChild(im);
  }
  $('crop-ov').classList.remove('show');
  toast('الصورة جاهزة، اضغط حفظ');
}

/* ---------------- تعديل الملف ---------------- */
function p3FillEdit() {
  var me = state.me || {};
  var links = me.links || {};
  if ($('edit-user')) $('edit-user').value = me.username || '';
  if ($('edit-email')) $('edit-email').value = (auth && auth.currentUser && auth.currentUser.email) || '';
  if ($('edit-ig')) $('edit-ig').value = links.ig || '';
  if ($('edit-tt')) $('edit-tt').value = links.tt || '';
  if ($('edit-fb')) $('edit-fb').value = links.fb || '';
  state.editPhoto = null;
}

function p3SaveUsername(newU) {
  var cur = (state.me && state.me.username) || '';
  if (!newU || newU === cur) return Promise.resolve();
  return db.collection('usernames').doc(newU).get().then(function (s) {
    if (s.exists && s.data().uid !== state.uid) throw new Error('TAKEN');
    if (s.exists) return null;
    return db.collection('usernames').doc(newU).set({ uid: state.uid });
  }).then(function () {
    return db.collection('users').doc(state.uid).update({ username: newU, usernameLower: newU });
  }).then(function () {
    if (cur) return db.collection('usernames').doc(cur).delete().catch(function () {});
  });
}

function p3SaveEmail(newEmail) {
  var cu = auth && auth.currentUser;
  if (!cu || !newEmail) return Promise.resolve();
  var old = cu.email || '';
  if (newEmail === old) return Promise.resolve();
  return cu.updateEmail(newEmail).catch(function (e) {
    if (!e || e.code !== 'auth/requires-recent-login') throw e;
    var pass = prompt('عشان تغيّر الإيميل لازم تأكّد إنه انت. اكتب كلمة المرور الحالية:');
    if (!pass) throw new Error('CANCELLED');
    var cred = firebase.auth.EmailAuthProvider.credential(old, pass);
    return cu.reauthenticateWithCredential(cred).then(function () {
      return cu.updateEmail(newEmail);
    });
  });
}

function p3Save() {
  var name = $('edit-name').value.trim();
  var bio = $('edit-bio').value.trim();
  var uname = cleanUsername($('edit-user') ? $('edit-user').value : (state.me || {}).username);
  var email = $('edit-email') ? $('edit-email').value.trim() : '';
  if (name.length < 2) { toast('اكتب اسمك (حرفين على الأقل)'); return; }
  if (bio.length > 200) { toast('النبذة طويلة، ٢٠٠ حرف كحد أقصى'); return; }
  if (uname.length < 3) { toast('اليوزر نيم لازم ٣ حروف إنجليزي على الأقل'); return; }
  if (email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) { toast('الإيميل مش مكتوب صح'); return; }

  var btn = $('edit-save');
  btn.disabled = true;
  btn.textContent = '…';

  var links = {
    ig: p3Clean($('edit-ig') ? $('edit-ig').value : '', 'instagram\\.com'),
    tt: p3Clean($('edit-tt') ? $('edit-tt').value : '', 'tiktok\\.com'),
    fb: p3Clean($('edit-fb') ? $('edit-fb').value : '', 'facebook\\.com')
  };

  var chain = Promise.resolve(null);
  if (state.editPhoto) {
    chain = Promise.resolve(state.editPhoto);
    state.editFile = null;
  } else if (state.editFile) {
    btn.textContent = 'بجهّز الصورة…';
    chain = makeImage(state.editFile, 240, 30000).then(function (big) {
      return makeImage(state.editFile, 96, 6000).then(function (thumb) {
        return { photoURL: big, photoThumb: thumb };
      });
    });
  }

  chain.then(function (imgs) {
    var upd = { name: name, bio: bio, links: links };
    if (imgs) { upd.photoURL = imgs.photoURL; upd.photoThumb = imgs.photoThumb; }
    return p3SaveUsername(uname).then(function () {
      return db.collection('users').doc(state.uid).update(upd);
    }).then(function () {
      return p3SaveEmail(email).catch(function (e) {
        if (e && e.message === 'CANCELLED') return;
        if (e && e.code === 'auth/email-already-in-use') toast('الإيميل ده مستخدم في حساب تاني');
        else if (e && e.code === 'auth/invalid-email') toast('الإيميل مش مكتوب صح');
        else toast('الملف اتحفظ، بس الإيميل ما اتغيّرش');
      });
    });
  }).then(function () {
    state.editFile = null;
    state.editPhoto = null;
    toast('تم الحفظ ✓');
    go('profile');
  }).catch(function (e) {
    if (e && e.message === 'TAKEN') toast('اليوزر نيم ده محجوز، جرّب يوزر نيم تاني');
    else toast(authErrText(e));
  }).then(function () {
    btn.disabled = false;
    btn.textContent = 'حفظ';
  });
}

/* ---------------- لينكات التواصل في الملف ---------------- */
function p3LinksHTML(links) {
  links = links || {};
  var out = '';
  for (var i = 0; i < P3_LINKS.length; i++) {
    var L = P3_LINKS[i];
    var v = links[L.k];
    if (!v) continue;
    out += '<a class="tag" href="' + p3Url(L.k, v) + '" target="_blank" rel="noopener" ' +
      'style="text-decoration:none;margin:0 4px 6px 0">' + L.label + '</a>';
  }
  return out ? '<div id="p3-links-row" style="margin:10px 0 2px">' + out + '</div>' : '';
}

function p3PaintLinks(boxId, links, afterId) {
  var box = $(boxId);
  var anchor = $(afterId);
  if (!box || !anchor) return;
  box.innerHTML = p3LinksHTML(links);
  if (box.parentNode !== anchor.parentNode) anchor.parentNode.insertBefore(box, anchor.nextSibling);
}

(function p3LinksBoxes() {
  var prof = $('s-profile'), user = $('s-user');
  if (prof && !$('my-links')) {
    var d1 = document.createElement('div');
    d1.id = 'my-links';
    var b1 = $('my-bio');
    if (b1) b1.parentNode.insertBefore(d1, b1.nextSibling);
  }
  if (user && !$('u-links')) {
    var d2 = document.createElement('div');
    d2.id = 'u-links';
    var b2 = $('u-bio');
    if (b2) b2.parentNode.insertBefore(d2, b2.nextSibling);
  }
})();

/* ---------------- الربط ---------------- */
function p3Wire() {
  if (typeof fillEdit === 'function') {
    var of = fillEdit;
    fillEdit = function () { of(); p3FillEdit(); };
  }
  var btn = $('edit-save');
  if (btn) btn.onclick = p3Save;

  var fi = $('edit-img');
  if (fi) {
    fi.addEventListener('change', function (e) {
      var f = e.target.files && e.target.files[0];
      if (f) p3OpenCrop(f);
    });
  }

  if (typeof paintMe === 'function') {
    var op = paintMe;
    paintMe = function () {
      op();
      p3PaintLinks('my-links', (state.me || {}).links, 'my-bio');
    };
  }

  if (typeof openUser === 'function') {
    var ou = openUser;
    openUser = function (uid) {
      ou(uid);
      setTimeout(function () {
        var u = state.openUserData || {};
        p3PaintLinks('u-links', u.links, 'u-bio');
      }, 700);
    };
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', function () { setTimeout(p3Wire, 0); });
} else {
  setTimeout(p3Wire, 0);
}
