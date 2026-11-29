/* ============================================================
   أثر | ATHAR — إضافات المرحلة ٢ (جزء 10)
   معاينة قبل النشر · مسودة تلقائية · مراجعة قبل النشر ·
   زر تثبيت التطبيق
   ============================================================ */

/* ---------------- المسودة التلقائية ---------------- */
function p2Key() { return 'athar_draft_' + (state.uid || 'guest'); }

function p2SavedFlash() {
  var el = $('pub-saved-msg');
  if (!el) return;
  el.style.opacity = '1';
  if (p2SavedFlash.t) clearTimeout(p2SavedFlash.t);
  p2SavedFlash.t = setTimeout(function () { el.style.opacity = '0'; }, 1500);
}

function p2SaveDraft() {
  if (!state.uid) return;
  var t = $('pub-title'), b = $('pub-body');
  if (!t || !b) return;
  try {
    if (!t.value.trim() && !b.value.trim()) localStorage.removeItem(p2Key());
    else localStorage.setItem(p2Key(), JSON.stringify({
      title: t.value, body: b.value,
      tag: state.pubTag || '', type: state.pubType || '', at: Date.now()
    }));
  } catch (e) { return; }
  p2SavedFlash();
}

var p2SaveTimer = null;
function p2SaveSoon() {
  if (p2SaveTimer) clearTimeout(p2SaveTimer);
  p2SaveTimer = setTimeout(p2SaveDraft, 600);
}

function p2ClearDraft() {
  try { localStorage.removeItem(p2Key()); } catch (e) {}
}

function p2MarkChips(boxId, val) {
  var box = $(boxId);
  if (!box) return;
  var chips = box.querySelectorAll('.chip');
  for (var i = 0; i < chips.length; i++) {
    var c = chips[i];
    c.classList.toggle('on', !!val &&
      (c.getAttribute('data-type') === val || c.getAttribute('data-tag') === val));
  }
}

function p2RestoreDraft() {
  if (!state.uid) return;
  var t = $('pub-title'), b = $('pub-body');
  if (!t || !b) return;
  if (t.value.trim() || b.value.trim()) return;
  var raw = null, d = null;
  try { raw = localStorage.getItem(p2Key()); } catch (e) {}
  if (!raw) return;
  try { d = JSON.parse(raw); } catch (e) { return; }
  if (!d || (!d.title && !d.body)) return;
  t.value = d.title || '';
  b.value = d.body || '';
  if (d.type) { state.pubType = d.type; p2MarkChips('pub-types', d.type); }
  if (d.tag) { state.pubTag = d.tag; p2MarkChips('pub-tags', d.tag); }
  if ($('pub-count')) $('pub-count').textContent = ar(b.value.length) + ' / ٥٠٠٠ حرف';
  toast('رجّعنا مسودتك المحفوظة');
}

/* ---------------- واجهة شاشة النشر ---------------- */
(function p2PubUI() {
  var pub = $('s-publish');
  if (!pub || $('pub-prev-btn')) return;
  var head = pub.querySelector('.screenhead .row');
  var btn = $('publish-btn');
  if (head && btn) {
    var pb = document.createElement('button');
    pb.className = 'btn btn-ghost btn-sm';
    pb.id = 'pub-prev-btn';
    pb.textContent = 'معاينة';
    head.insertBefore(pb, btn);
  }
  var note = pub.querySelector('.row.spread.muted');
  if (note) {
    var s = note.querySelector('span');
    if (s) s.id = 'pub-note';
    var msg = document.createElement('div');
    msg.id = 'pub-saved-msg';
    msg.className = 'muted small';
    msg.style.cssText = 'opacity:0;transition:.35s;margin-top:4px';
    msg.textContent = 'المسودة بتتحفظ لوحدها ✓';
    note.parentNode.insertBefore(msg, note.nextSibling);
  }
})();

function p2PubNote() {
  var s = $('pub-note');
  if (s) s.textContent = isMod() ? 'تنشر فورًا لأنك من الإدارة' : 'هيتراجع من الإدارة قبل ما ينشر';
}

/* ---------------- المعاينة ---------------- */
(function p2PrevHTML() {
  if ($('prev-ov')) return;
  var st = document.createElement('style');
  st.textContent =
    '#prev-ov{position:fixed;inset:0;background:var(--bg);z-index:360;display:none;overflow:auto;padding:16px 14px 34px}' +
    '#prev-ov.show{display:block}#prev-ov .pwrap{max-width:480px;margin:0 auto}' +
    '#prev-ov .phead{display:flex;align-items:center;justify-content:space-between;margin-bottom:14px}' +
    '#prev-ov h3{font-size:19px;color:var(--gold)}#prev-ov .pnote{color:var(--muted);font-size:12.5px;margin:10px 2px 0;line-height:1.9}';
  document.head.appendChild(st);
  var d = document.createElement('div');
  d.id = 'prev-ov';
  d.innerHTML = '<div class="pwrap"><div class="phead"><h3>معاينة قبل النشر</h3>' +
    '<button class="xbtn" id="prev-x">✕</button></div><div id="prev-card"></div>' +
    '<p class="pnote" id="prev-note"></p>' +
    '<div class="row" style="gap:10px;margin-top:16px">' +
    '<button class="btn btn-gold grow" id="prev-pub">انشر الآن</button>' +
    '<button class="btn btn-ghost grow" id="prev-back">رجوع للتعديل</button></div></div>';
  document.body.appendChild(d);
  $('prev-x').onclick = p2ClosePrev;
  $('prev-back').onclick = p2ClosePrev;
  $('prev-pub').onclick = function () { p2ClosePrev(); p2Publish(); };
  $('prev-card').addEventListener('click', function (e) {
    e.preventDefault();
    e.stopPropagation();
  }, true);
})();

function p2ClosePrev() {
  var ov = $('prev-ov');
  if (ov) ov.classList.remove('show');
}

function p2OpenPrev() {
  var title = $('pub-title').value.trim();
  var body = $('pub-body').value.trim();
  if (!title && !body) { toast('اكتب عنوان أو نص الأول'); return; }
  var me = state.me || {};
  var pv = $('pub-preview');
  $('prev-card').innerHTML = postCardHTML({
    id: 'preview', uid: state.uid, authorName: me.name || 'كاتب',
    type: state.pubType || 'خاطرة', title: title, body: body, tag: state.pubTag || '',
    imageThumb: (pv && pv.style.display === 'block') ? pv.src : '',
    reactCounts: {}, likes: 0, comments: 0,
    createdAt: { seconds: Math.floor(Date.now() / 1000) }
  });
  $('prev-note').textContent = isMod()
    ? 'دي شكلها عند الناس. هتنشر على طول.'
    : 'دي شكلها عند الناس بعد ما الإدارة توافق عليها.';
  $('prev-ov').classList.add('show');
  $('prev-ov').scrollTop = 0;
}

/* ---------------- النشر ---------------- */
function p2Publish() {
  var title = $('pub-title').value.trim();
  var body = $('pub-body').value.trim();
  if (!title && !body) { toast('اكتب عنوان أو نص الأول'); return; }
  if (body.length > 5000) { toast('النص طويل جدًا (٥٠٠٠ حرف كحد أقصى)'); return; }
  if (!state.uid || !db) { toast('سجّل دخول الأول'); return; }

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

    if (mod) {
      base.likedBy = []; base.likes = 0; base.comments = 0; base.hidden = false;
      return db.collection('posts').doc(id).set(base).then(function () {
        if (!imgs.full) return null;
        return db.collection('posts').doc(id).collection('media').doc('main').set({
          uid: state.uid, kind: 'image', data: imgs.full, createdAt: FS.serverTimestamp()
        });
      }).then(function () { p2Done('نُشر عملك ✓'); });
    }

    base.imageFull = imgs.full || '';
    base.status = 'pending';
    return db.collection('pending').doc(id).set(base).then(function () {
      return p2TellFounder(me.name || 'كاتب', title);
    }).then(function () {
      p2Done('راح للمراجعة ✓ هننشره بعد الموافقة');
    });
  }).catch(function (e) {
    toast(authErrText(e));
  }).then(function () {
    if (btn) { btn.disabled = false; btn.textContent = 'نشر'; }
  });
}

function p2TellFounder(who, title) {
  return db.collection('meta').doc('founder').get().then(function (s) {
    if (!s.exists) return;
    var fuid = s.data().uid;
    if (!fuid || fuid === state.uid) return;
    addActivity(fuid, 'mod', { text: who + ' بعت «' + (title || 'عمل جديد') + '» مستني مراجعتك' });
  }).catch(function () {});
}

function p2Done(msg) {
  p2ClearDraft();
  $('pub-title').value = '';
  $('pub-body').value = '';
  if ($('pub-count')) $('pub-count').textContent = '٠ / ٥٠٠٠ حرف';
  state.pubFile = null;
  state.pubTag = '';
  p2MarkChips('pub-tags', '');
  var pv = $('pub-preview');
  if (pv) { pv.style.display = 'none'; pv.removeAttribute('src'); }
  toast(msg);
  go('profile');
  loadMyPending();
}

/* ---------------- مسوداتي عند المراجعة (الملف الشخصي) ---------------- */
(function p2MineHTML() {
  var prof = $('s-profile');
  if (!prof || $('my-pending')) return;
  var d = document.createElement('div');
  d.id = 'my-pending';
  d.style.display = 'none';
  d.style.marginBottom = '16px';
  var list = $('my-posts-list');
  if (list && list.parentNode) prof.insertBefore(d, list);
  else prof.appendChild(d);
  d.addEventListener('click', function (e) {
    var del = e.target.closest('.pend-del');
    if (del) {
      if (!confirm('تحذف المسودة دي؟')) return;
      db.collection('pending').doc(del.getAttribute('data-id')).delete().then(function () {
        toast('اتحذفت');
        loadMyPending();
      }).catch(function (err) { toast(authErrText(err)); });
      return;
    }
    var ed = e.target.closest('.pend-edit');
    if (ed) p2EditRejected(ed.getAttribute('data-id'));
  });
})();

function loadMyPending() {
  var box = $('my-pending');
  if (!box || !state.uid || !db) return;
  db.collection('pending').where('uid', '==', state.uid).limit(20).get().then(function (s) {
    var arr = [];
    s.forEach(function (d) { var o = d.data(); o.id = d.id; arr.push(o); });
    arr.sort(function (a, b) {
      return ((b.createdAt && b.createdAt.seconds) || 0) - ((a.createdAt && a.createdAt.seconds) || 0);
    });
    if (!arr.length) { box.style.display = 'none'; box.innerHTML = ''; return; }
    box.style.display = 'block';
    box.innerHTML = '<div class="muted small" style="margin:0 2px 8px">مسودات عند المراجعة</div>' +
      arr.map(function (p) {
        var rej = p.status === 'rejected';
        return '<div class="card" style="padding:12px 14px">' +
          '<div class="row spread"><b style="font-size:15px">' + esc(p.title || 'بدون عنوان') + '</b>' +
          (rej ? '<span style="color:#e07070;font-size:12.5px">مرفوض</span>'
               : '<span class="gold" style="font-size:12.5px">قيد المراجعة</span>') + '</div>' +
          (rej && p.reviewNote
            ? '<div class="muted small" style="margin-top:6px;line-height:1.8">سبب الرفض: ' + esc(p.reviewNote) + '</div>'
            : '') +
          '<div class="row" style="gap:8px;margin-top:10px">' +
          (rej ? '<button class="btn btn-gold btn-sm pend-edit" data-id="' + esc(p.id) + '">تعديل وإعادة إرسال</button>' : '') +
          '<button class="btn btn-ghost btn-sm pend-del" data-id="' + esc(p.id) + '">حذف</button>' +
          '</div></div>';
      }).join('');
  }).catch(function () {});
}

function p2EditRejected(id) {
  db.collection('pending').doc(id).get().then(function (s) {
    if (!s.exists) { toast('المسودة مش موجودة'); return; }
    var p = s.data() || {};
    return db.collection('pending').doc(id).delete().then(function () {
      $('pub-title').value = p.title || '';
      $('pub-body').value = p.body || '';
      if ($('pub-count')) $('pub-count').textContent = ar(($('pub-body').value || '').length) + ' / ٥٠٠٠ حرف';
      state.pubType = p.type || 'خاطرة';
      state.pubTag = p.tag || '';
      p2MarkChips('pub-types', state.pubType);
      p2MarkChips('pub-tags', state.pubTag);
      p2SaveDraft();
      go('publish');
      toast('عدّل اللي تحبه وبعدين انشر تاني');
    });
  }).catch(function (e) { toast(authErrText(e)); });
}

/* ---------------- المراجعة قبل النشر (للمشرفين) ---------------- */
var p2Queue = {};

(function p2ModTab() {
  var mod = $('s-mod');
  if (!mod || $('mtab-pending')) return;
  var chips = mod.querySelector('.chips');
  if (chips) {
    var b = document.createElement('button');
    b.className = 'chip grow';
    b.id = 'mtab-pending';
    b.style.padding = '10px';
    b.textContent = 'المراجعة';
    chips.appendChild(b);
  }
  var box = document.createElement('div');
  box.id = 'mod-pending';
  box.style.display = 'none';
  var rep = $('mod-reports');
  if (rep && rep.parentNode) mod.insertBefore(box, rep);
  else mod.appendChild(box);
  box.addEventListener('click', function (e) {
    var ok = e.target.closest('.pend-ok');
    if (ok) { p2Approve(ok.getAttribute('data-id')); return; }
    var no = e.target.closest('.pend-no');
    if (no) p2Reject(no.getAttribute('data-id'));
  });
})();

function p2ModTabShow(t) {
  state.modTab = t;
  var names = ['reports', 'users', 'pending'];
  for (var i = 0; i < names.length; i++) {
    var c = $('mtab-' + names[i]);
    if (c) c.classList.toggle('on', names[i] === t);
    var bx = $('mod-' + names[i]);
    if (bx) bx.style.display = (names[i] === t) ? 'block' : 'none';
  }
  if (t === 'reports') loadReports();
  else if (t === 'users') loadModerators();
  else loadPendingAll();
}

function p2PaintModCount(n) {
  var b = $('mtab-pending');
  if (b) b.textContent = n ? ('المراجعة (' + ar(n) + ')') : 'المراجعة';
}

function loadPendingAll() {
  var box = $('mod-pending');
  if (!box || !db) return;
  box.innerHTML = '<div class="spinner"></div>';
  db.collection('pending').where('status', '==', 'pending').limit(50).get().then(function (s) {
    var arr = [];
    p2Queue = {};
    s.forEach(function (d) { var o = d.data(); o.id = d.id; p2Queue[d.id] = o; arr.push(o); });
    arr.sort(function (a, b) {
      return ((a.createdAt && a.createdAt.seconds) || 0) - ((b.createdAt && b.createdAt.seconds) || 0);
    });
    p2PaintModCount(arr.length);
    if (!arr.length) {
      box.innerHTML = '<div class="empty">مفيش منشورات مستنية المراجعة. تمام 👌</div>';
      return;
    }
    box.innerHTML = arr.map(p2QueueCard).join('');
  }).catch(function (e) {
    box.innerHTML = '<div class="empty">' + esc(authErrText(e)) + '</div>';
  });
}

function p2QueueCard(p) {
  var body = String(p.body || '');
  if (body.length > 900) body = body.slice(0, 900) + '…';
  return '<div class="card">' +
    '<div class="row spread"><span class="tag">' + esc(p.type || 'عمل') +
      (p.tag ? ' · ' + esc(p.tag) : '') + '</span>' +
      '<span class="muted" style="font-size:12px">' + timeAgo(p.createdAt) + '</span></div>' +
    '<div class="row" style="margin:10px 0 4px">' +
      '<div class="avatar" style="width:32px;height:32px;font-size:14px">' +
        esc(String(p.authorName || 'ك').slice(0, 1)) + '</div>' +
      '<div class="grow"><b style="font-size:14.5px">' + esc(p.authorName || 'كاتب') + '</b>' +
        '<div class="muted" style="font-size:12px"><span dir="ltr">@' + esc(p.authorUsername || '') + '</span></div></div></div>' +
    (p.title ? '<h3 style="font-size:18px;margin:8px 0 6px">' + esc(p.title) + '</h3>' : '') +
    (body ? '<p class="amiri" style="font-size:16px;line-height:2;margin:4px 0;white-space:pre-wrap">' + esc(body) + '</p>' : '') +
    (p.imageThumb ? '<img class="postimg" src="' + esc(p.imageThumb) + '" alt="" loading="lazy">' : '') +
    '<div class="modrow">' +
      '<button class="btn btn-gold btn-sm pend-ok" data-id="' + esc(p.id) + '">نشر ✓</button>' +
      '<button class="btn btn-danger btn-sm pend-no" data-id="' + esc(p.id) + '">رفض ✗</button>' +
    '</div></div>';
}

function p2Approve(id) {
  var p = p2Queue[id];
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

function p2Reject(id) {
  var p = p2Queue[id];
  if (!p) { toast('حدّث القائمة وجرّب تاني'); return; }
  var note = prompt('سبب الرفض (اختياري، هيتبعت للكاتب):', '');
  if (note === null) return;
  note = String(note).slice(0, 200);
  db.collection('pending').doc(id).update({
    status: 'rejected', reviewNote: note,
    reviewedBy: state.uid, reviewedAt: FS.serverTimestamp()
  }).then(function () {
    addActivity(p.uid, 'mod', {
      text: 'تم رفض «' + (p.title || 'عملك') + '»' + (note ? ' — السبب: ' + note : '')
    });
    toast('اترفض، والكاتب هيتبلغ');
    loadPendingAll();
  }).catch(function (e) { toast(authErrText(e)); });
}

/* ---------------- زر تثبيت التطبيق ---------------- */
var P2_DEFERRED = null;
var P2_INSTALLED = false;

function p2Standalone() {
  try {
    if (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) return true;
    if (window.matchMedia && window.matchMedia('(display-mode: minimal-ui)').matches) return true;
  } catch (e) {}
  return !!navigator.standalone;
}

function p2InstallOff() {
  try {
    var t = Number(localStorage.getItem('athar_inst_x') || 0);
    if (t && (Date.now() - t) < 10 * 86400000) return true;
  } catch (e) {}
  return false;
}

(function p2InstallHTML() {
  if ($('inst-bar')) return;
  var st = document.createElement('style');
  st.textContent =
    '#inst-bar{position:fixed;left:50%;transform:translateX(-50%);bottom:calc(78px + env(safe-area-inset-bottom));' +
    'width:min(440px,calc(100% - 24px));display:none;align-items:center;gap:6px;z-index:70;' +
    'background:var(--card);border:1px solid var(--gold);border-radius:16px;padding:9px 12px;' +
    'box-shadow:0 10px 28px rgba(0,0,0,.45)}' +
    '#inst-bar.show{display:flex}' +
    '#inst-go{flex:1;background:none;border:none;color:var(--gold);font-family:Cairo,sans-serif;' +
    'font-size:14px;font-weight:700;text-align:right;cursor:pointer;padding:4px 2px}' +
    '#inst-go small{display:block;color:var(--muted);font-size:11.5px;font-weight:500;margin-top:3px}' +
    '#inst-x{background:none;border:none;color:var(--muted);font-size:15px;cursor:pointer;padding:6px}' +
    '#inst-help{position:fixed;inset:0;background:var(--bg);z-index:370;display:none;' +
    'align-items:center;justify-content:center;padding:24px}' +
    '#inst-help.show{display:flex}' +
    '#inst-help .ibox{background:var(--card);border:1px solid var(--line);border-radius:18px;' +
    'padding:22px 20px;max-width:360px;width:100%}' +
    '#inst-help h3{font-size:19px;margin-bottom:12px}' +
    '#inst-steps{color:var(--ivory);font-size:14.5px;line-height:2;margin:0}' +
    '#inst-help .inote{color:var(--muted);font-size:12.5px;line-height:1.9;margin-top:14px}';
  document.head.appendChild(st);

  var bar = document.createElement('div');
  bar.id = 'inst-bar';
  bar.innerHTML = '<button id="inst-go">ثبّت أثر على شاشتك' +
    '<small>يفتح أسرع وزي أي تطبيق عندك</small></button>' +
    '<button id="inst-x" aria-label="إغلاق">✕</button>';
  document.body.appendChild(bar);

  var help = document.createElement('div');
  help.id = 'inst-help';
  help.innerHTML = '<div class="ibox"><h3>تثبيت أثر على الشاشة</h3><div id="inst-steps"></div>' +
    '<p class="inote" id="inst-note"></p>' +
    '<button class="btn btn-gold" id="inst-help-close" style="margin-top:16px;width:100%">تمام</button></div>';
  document.body.appendChild(help);

  $('inst-x').onclick = function () {
    try { localStorage.setItem('athar_inst_x', String(Date.now())); } catch (e) {}
    p2PaintInstall();
  };
  $('inst-go').onclick = p2AskInstall;
  $('inst-help-close').onclick = function () { $('inst-help').classList.remove('show'); };
})();

function p2PaintInstall() {
  var bar = $('inst-bar');
  if (!bar) return;
  var home = $('s-home');
  var onHome = home ? home.classList.contains('active') : false;
  bar.classList.toggle('show',
    !p2Standalone() && !P2_INSTALLED && !p2InstallOff() && !!state.uid && onHome);
}

function p2AskInstall() {
  if (P2_DEFERRED) {
    var d = P2_DEFERRED;
    P2_DEFERRED = null;
    d.prompt();
    if (d.userChoice && d.userChoice.then) {
      d.userChoice.then(function (res) {
        if (res && res.outcome === 'accepted') {
          P2_INSTALLED = true;
          try { localStorage.setItem('athar_installed', '1'); } catch (e) {}
        } else {
          try { localStorage.setItem('athar_inst_x', String(Date.now())); } catch (e) {}
        }
        p2PaintInstall();
      }).catch(function () { p2PaintInstall(); });
    } else p2PaintInstall();
    return;
  }
  p2InstallHelp();
}

function p2InstallHelp() {
  var ua = navigator.userAgent || '';
  var ios = /iphone|ipad|ipod/i.test(ua);
  var inApp = /FBAN|FBAV|Instagram|WhatsApp|Twitter/i.test(ua);
  var steps = ios
    ? ['افتح الموقع في سفاري (مش من جوه واتساب أو فيسبوك)',
       'دوس زر المشاركة ⤴ تحت في الشريط',
       'اختار «إضافة إلى الشاشة الرئيسية»',
       'دوس «إضافة» فوق']
    : ['دوس على النقطتين ⋮ فوق يمين المتصفح',
       'اختار «تثبيت التطبيق» أو «إضافة إلى الشاشة الرئيسية»',
       'أكّد «تثبيت»'];
  $('inst-steps').innerHTML = steps.map(function (s, i) {
    return '<div style="margin-bottom:8px">' + ar(i + 1) + '. ' + esc(s) + '</div>';
  }).join('');
  $('inst-note').textContent = inApp
    ? 'انت فاتح الرابط من جوه تطبيق تاني، والتثبيت مش بيشتغل من جوه. افتحه في كروم أو سفاري الأول.'
    : 'بعد التثبيت هتلاقي أيقونة «أثر» مع تطبيقاتك، والزر ده هيختفي لوحده.';
  $('inst-help').classList.add('show');
}

window.addEventListener('beforeinstallprompt', function (e) {
  e.preventDefault();
  P2_DEFERRED = e;
  p2PaintInstall();
});

window.addEventListener('appinstalled', function () {
  P2_INSTALLED = true;
  P2_DEFERRED = null;
  try { localStorage.setItem('athar_installed', '1'); } catch (e) {}
  p2PaintInstall();
});

/* ---------------- الربط ---------------- */
(function p2HookGo() {
  if (typeof go !== 'function') return;
  var origGo = go;
  go = function (name, arg) {
    origGo(name, arg);
    if (name === 'publish') { p2PubNote(); setTimeout(p2RestoreDraft, 60); }
    if (name === 'profile') setTimeout(loadMyPending, 400);
    setTimeout(p2PaintInstall, 250);
  };
})();

function p2Wire() {
  var btn = $('publish-btn');
  if (btn) btn.onclick = p2Publish;
  var pv = $('pub-prev-btn');
  if (pv) pv.onclick = p2OpenPrev;

  var t = $('pub-title'), b = $('pub-body'), tags = $('pub-tags');
  if (t) t.addEventListener('input', p2SaveSoon);
  if (b) b.addEventListener('input', p2SaveSoon);
  if (tags) tags.addEventListener('click', p2SaveSoon);

  if ($('mtab-pending')) {
    $('mtab-pending').onclick = function () { p2ModTabShow('pending'); };
    $('mtab-reports').onclick = function () { p2ModTabShow('reports'); };
    $('mtab-users').onclick = function () { p2ModTabShow('users'); };
  }

  if (typeof loadMod === 'function') {
    var origLoadMod = loadMod;
    loadMod = function () {
      origLoadMod();
      if (!isMod()) return;
      db.collection('pending').where('status', '==', 'pending').limit(50).get().then(function (s) {
        p2PaintModCount(s.size);
        p2ModTabShow(s.size ? 'pending' : 'reports');
      }).catch(function () { p2ModTabShow('reports'); });
    };
  }

  p2PubNote();
  p2PaintInstall();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', function () { setTimeout(p2Wire, 0); });
} else {
  setTimeout(p2Wire, 0);
}

/* ============================================================
   تحميل ملفات المراحل الجاية (١١، ١٢، ١٣، ١٤، ١٥)
   ============================================================ */
(function loadLater() {
  var files = ['app-11.js', 'app-12.js', 'app-13.js', 'app-14.js', 'app-15.js'];
  var i = 0;
  function next() {
    if (i >= files.length) return;
    var s = document.createElement('script');
    s.src = files[i++];
    s.async = false;
    s.onload = next;
    s.onerror = next;
    document.body.appendChild(s);
  }
  next();
})();
