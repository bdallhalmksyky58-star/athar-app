var P6 = { list: [], access: {}, orders: {}, tab: 'free', cover: null, pdf: null };
var P6_MAX = 700000;

(function p6CSS() {
  if ($('p6-style')) return;
  var st = document.createElement('style');
  st.id = 'p6-style';
  st.textContent =
    '.p6-ov{position:fixed;inset:0;background:var(--bg);z-index:385;display:none;flex-direction:column}' +
    '.p6-top{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:14px 16px;border-bottom:1px solid var(--line)}' +
    '.p6-top b{font-family:Amiri,serif;font-size:20px;color:var(--gold)}' +
    '.p6-body{flex:1;overflow-y:auto;padding:14px 16px 40px;-webkit-overflow-scrolling:touch}' +
    '.p6-tabs{display:flex;gap:8px;margin-bottom:14px;flex-wrap:wrap}' +
    '.p6-card{display:flex;gap:12px;padding:12px;margin-bottom:12px;cursor:pointer;align-items:center}' +
    '.p6-cov{width:64px;height:88px;border-radius:8px;object-fit:cover;background:var(--card2,#222);flex:none;border:1px solid var(--line)}' +
    '.p6-price{font-family:Amiri,serif;color:var(--gold);font-size:16px}' +
    '.p6-free{color:#7bd88f;font-size:13px}' +
    '.p6-banners{display:flex;gap:10px;margin-bottom:14px}' +
    '.p6-bn{flex:1;text-align:right;padding:12px 14px;cursor:pointer;background:var(--card);border:1px solid var(--line);' +
    'border-radius:14px;color:var(--ivory);font-family:Cairo,sans-serif}' +
    '.p6-bn b{display:block;font-family:Amiri,serif;color:var(--gold);font-size:16px}' +
    '.p6-bn span{font-size:11.5px;color:var(--muted)}';
  document.head.appendChild(st);
})();

function p6Box(id, title, back) {
  var o = $(id);
  if (o) return o;
  o = document.createElement('div');
  o.id = id;
  o.className = 'p6-ov';
  o.innerHTML = '<div class="p6-top"><b id="' + id + '-t">' + title + '</b>' +
    '<button class="btn btn-ghost btn-sm" id="' + id + '-x">رجوع</button></div>' +
    '<div class="p6-body" id="' + id + '-b"></div>';
  document.body.appendChild(o);
  $(id + '-x').onclick = back;
  return o;
}
function p6Hide(id) { var o = $(id); if (o) o.style.display = 'none'; }

/* ---------------- الرف ---------------- */
function p6Load() {
  var jobs = [
    db.collection('ebooks').limit(80).get(),
    db.collection('ebook_access').where('uid', '==', state.uid).get().catch(function () { return null; }),
    db.collection('ebook_orders').where('uid', '==', state.uid).get().catch(function () { return null; })
  ];
  return Promise.all(jobs).then(function (r) {
    P6.list = [];
    r[0].forEach(function (d) { var o = d.data() || {}; o.id = d.id; P6.list.push(o); });
    P6.list.sort(function (a, b) { return ((b.createdAt && b.createdAt.seconds) || 0) - ((a.createdAt && a.createdAt.seconds) || 0); });
    P6.access = {}; P6.orders = {};
    if (r[1]) r[1].forEach(function (d) { var o = d.data() || {}; if (o.ebookId) P6.access[o.ebookId] = 1; });
    if (r[2]) r[2].forEach(function (d) { var o = d.data() || {}; if (o.ebookId) P6.orders[o.ebookId] = o.status || 'new'; });
  });
}

function p6Open() {
  var o = p6Box('p6-shelf', 'الكتب الإلكترونية', function () { p6Hide('p6-shelf'); });
  o.style.display = 'flex';
  $('p6-shelf-b').innerHTML = '<div class="spinner"></div>';
  p6Load().then(p6Paint).catch(function (e) { $('p6-shelf-b').innerHTML = '<div class="empty">تعذّر التحميل.</div>'; });
}

function p6Paint() {
  var b = $('p6-shelf-b');
  var tabs = [['free', 'مجانية'], ['paid', 'مدفوعة'], ['mine', 'كتبي']];
  if (isMod()) tabs.push(['review', 'للمراجعة']);
  if (isFounder()) tabs.push(['orders', 'طلبات الدفع']);
  var html = '<div class="p6-tabs">' + tabs.map(function (t) {
    return '<button class="chip' + (P6.tab === t[0] ? ' on' : '') + '" data-p6tab="' + t[0] + '">' + t[1] + '</button>';
  }).join('') + '<button class="btn btn-gold btn-sm" id="p6-new">+ انشر كتاب</button></div><div id="p6-list"></div>';
  b.innerHTML = html;
  $('p6-new').onclick = p6OpenForm;
  var lst = $('p6-list');
  if (P6.tab === 'orders') { p6PaintOrders(lst); return; }
  var items = P6.list.filter(function (e) {
    if (P6.tab === 'free') return e.approved && !(e.price > 0);
    if (P6.tab === 'paid') return e.approved && e.price > 0;
    if (P6.tab === 'mine') return e.uid === state.uid;
    return !e.approved;
  });
  if (!items.length) {
    lst.innerHTML = '<div class="empty">' + (P6.tab === 'mine' ? 'لسه منشرتش كتب.' : 'مفيش كتب هنا لسه.') + '</div>';
    return;
  }
  lst.innerHTML = items.map(function (e) {
    return '<div class="card p6-card" data-p6book="' + esc(e.id) + '">' +
      (e.cover ? '<img class="p6-cov" src="' + esc(e.cover) + '" alt="">' : '<div class="p6-cov"></div>') +
      '<div class="grow"><b style="font-family:Amiri,serif;font-size:17px">' + esc(e.title) + '</b>' +
      '<div class="muted" style="font-size:12.5px">' + esc(e.authorName || 'كاتب') + '</div>' +
      (e.price > 0 ? '<div class="p6-price">' + ar(e.price) + ' جنيه</div>' : '<div class="p6-free">مجاني</div>') +
      (!e.approved ? '<div class="muted" style="font-size:12px">مستني الموافقة</div>' : '') + '</div></div>';
  }).join('');
}

/* ---------------- تفاصيل الكتاب ---------------- */
function p6Detail(id) {
  var e = P6.list.filter(function (x) { return x.id === id; })[0];
  if (!e) return;
  var o = p6Box('p6-det', 'كتاب', function () { p6Hide('p6-det'); });
  o.style.display = 'flex';
  $('p6-det-t').textContent = e.title;
  var paid = e.price > 0;
  var can = !paid || P6.access[e.id] || e.uid === state.uid || isMod();
  var st = P6.orders[e.id];
  var h = (e.cover ? '<img src="' + esc(e.cover) + '" alt="" style="width:100%;max-height:300px;object-fit:cover;border-radius:14px;margin-bottom:14px">' : '') +
    '<div class="muted" style="font-size:13px" data-user="' + esc(e.uid) + '">' + esc(e.authorName || '') + '</div>' +
    (e.desc ? '<p class="muted" style="font-size:14px;line-height:2;white-space:pre-wrap">' + esc(e.desc) + '</p>' : '') +
    '<div class="card"><div class="row spread"><span class="muted small">السعر</span>' +
    (paid ? '<b class="gold" style="font-size:20px">' + ar(e.price) + ' جنيه</b>' : '<b class="p6-free" style="font-size:18px">مجاني</b>') + '</div></div>';
  if (!e.approved) h += '<p class="muted center">الكتاب مستني موافقة المشرف.</p>';
  if (can && e.approved || e.uid === state.uid || isMod()) {
    h += '<div id="p6-read"><button class="btn btn-gold" id="p6-load">فتح الكتاب (PDF)</button></div>';
  } else if (st === 'new') {
    h += '<div class="card center">طلبك وصل وبيتراجع. هتقدر تفتح الكتاب أول ما يتأكد التحويل.</div>';
  } else {
    h += '<div class="divider">الدفع</div>' +
      '<p class="muted" style="font-size:13.5px;line-height:2">حوّل ' + ar(e.price) + ' جنيه على اتصالات كاش للرقم ' +
      '<b dir="ltr" class="gold">' + PAY_NUMBER + '</b> ثم اكتب رقم الموبايل اللي حوّلت منه، وصاحب التطبيق هيفتحلك الكتاب بعد التأكد.' +
      (st === 'rejected' ? ' (الطلب اللي فات اتعذّر تأكيده، ممكن تبعت تاني.)' : '') + '</p>' +
      '<input class="field" id="p6-ref" dir="ltr" style="text-align:left" inputmode="tel" placeholder="رقم الموبايل اللي حوّلت منه">' +
      '<button class="btn btn-gold" id="p6-pay">حوّلت، ابعت الطلب</button>';
  }
  if (e.uid === state.uid || isMod()) h += '<button class="btn btn-ghost" id="p6-del" style="margin-top:12px">حذف الكتاب</button>';
  if (isMod() && !e.approved) h += '<button class="btn btn-gold" id="p6-ok" style="margin-top:12px">اعتماد ونشر</button>';
  $('p6-det-b').innerHTML = h;
  if ($('p6-load')) $('p6-load').onclick = function () { p6ReadFile(e); };
  if ($('p6-pay')) $('p6-pay').onclick = function () { p6Order(e); };
  if ($('p6-del')) $('p6-del').onclick = function () {
    if (!confirm('تحذف الكتاب؟')) return;
    db.collection('ebooks').doc(e.id).collection('file').doc('main').delete().catch(function () {}).then(function () {
      return db.collection('ebooks').doc(e.id).delete();
    }).then(function () { toast('اتحذف'); p6Hide('p6-det'); p6Open(); }).catch(function (x) { toast(authErrText(x)); });
  };
  if ($('p6-ok')) $('p6-ok').onclick = function () {
    db.collection('ebooks').doc(e.id).update({ approved: true }).then(function () {
      addActivity(e.uid, 'mod', { text: 'كتابك «' + e.title + '» اتنشر في الكتب الإلكترونية' });
      toast('اتنشر ✓'); p6Hide('p6-det'); p6Open();
    }).catch(function (x) { toast(authErrText(x)); });
  };
}

function p6ReadFile(e) {
  var box = $('p6-read');
  box.innerHTML = '<div class="spinner"></div>';
  db.collection('ebooks').doc(e.id).collection('file').doc('main').get().then(function (s) {
    var d = s.exists ? (s.data() || {}).data : '';
    if (!d) { box.innerHTML = '<div class="empty">الملف مش موجود.</div>'; return; }
    var parts = d.split(',');
    var bin = atob(parts[parts.length - 1]);
    var arr = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
    var url = URL.createObjectURL(new Blob([arr], { type: 'application/pdf' }));
    box.innerHTML = '<a class="btn btn-gold" style="display:block;text-align:center;text-decoration:none" target="_blank" href="' + url + '">اضغط هنا لقراءة الكتاب</a>' +
      '<a class="btn btn-ghost" style="display:block;text-align:center;text-decoration:none;margin-top:10px" download="' +
      esc(e.title) + '.pdf" href="' + url + '">تحميل على الجهاز</a>';
  }).catch(function (x) { box.innerHTML = '<div class="empty">' + esc(authErrText(x)) + '</div>'; });
}

function p6Order(e) {
  var ref = ($('p6-ref').value || '').trim();
  if (ref.length < 3) { toast('اكتب الرقم اللي حوّلت منه'); return; }
  var btn = $('p6-pay'); btn.disabled = true;
  var me = state.me || {};
  db.collection('ebook_orders').add({
    uid: state.uid, userName: me.name || '', ebookId: e.id, title: e.title, price: e.price,
    ref: ref.slice(0, 40), status: 'new', createdAt: FS.serverTimestamp()
  }).then(function () {
    P6.orders[e.id] = 'new';
    toast('الطلب اتبعت ✓');
    p6Detail(e.id);
  }).catch(function (x) { toast(authErrText(x)); btn.disabled = false; });
}

/* ---------------- طلبات الدفع (المؤسس) ---------------- */
function p6PaintOrders(lst) {
  lst.innerHTML = '<div class="spinner"></div>';
  db.collection('ebook_orders').where('status', '==', 'new').limit(50).get().then(function (s) {
    var arr = [];
    s.forEach(function (d) { var o = d.data() || {}; o.id = d.id; arr.push(o); });
    if (!arr.length) { lst.innerHTML = '<div class="empty">مفيش طلبات جديدة.</div>'; return; }
    lst.innerHTML = arr.map(function (o) {
      return '<div class="card" style="margin-bottom:12px"><b>' + esc(o.userName || 'قارئ') + '</b> طلب «' + esc(o.title) + '»' +
        '<div class="muted" style="font-size:12.5px;margin:4px 0 10px">' + ar(o.price) + ' جنيه · حوّل من <span dir="ltr">' + esc(o.ref) + '</span></div>' +
        '<div class="row" style="gap:8px"><button class="btn btn-gold btn-sm" data-p6ok="' + esc(o.id) + '">اتأكدت، افتح الكتاب</button>' +
        '<button class="btn btn-ghost btn-sm" data-p6no="' + esc(o.id) + '">رفض</button></div></div>';
    }).join('');
    P6.ordersData = arr;
  }).catch(function () { lst.innerHTML = '<div class="empty">تعذّر التحميل.</div>'; });
}

function p6Decide(id, ok) {
  var o = (P6.ordersData || []).filter(function (x) { return x.id === id; })[0];
  if (!o) return;
  var upd = db.collection('ebook_orders').doc(id).update({ status: ok ? 'approved' : 'rejected', handledBy: state.uid, handledAt: FS.serverTimestamp() });
  var chain = upd;
  if (ok) {
    chain = upd.then(function () {
      return db.collection('ebook_access').doc(o.uid + '_' + o.ebookId).set({ uid: o.uid, ebookId: o.ebookId, createdAt: FS.serverTimestamp() });
    }).then(function () { addActivity(o.uid, 'mod', { text: 'اتفتح لك كتاب «' + o.title + '»، تقدر تقراه دلوقتي' }); });
  } else {
    chain = upd.then(function () { addActivity(o.uid, 'mod', { text: 'تعذّر تأكيد دفع كتاب «' + o.title + '»' }); });
  }
  chain.then(function () { toast(ok ? 'اتفتح للقارئ ✓' : 'اترفض'); p6PaintOrders($('p6-list')); })
    .catch(function (x) { toast(authErrText(x)); });
}

/* ---------------- نشر كتاب ---------------- */
function p6OpenForm() {
  var o = p6Box('p6-form', 'انشر كتاب', function () { p6Hide('p6-form'); });
  o.style.display = 'flex';
  P6.cover = null; P6.pdf = null;
  var founder = isFounder();
  $('p6-form-b').innerHTML =
    '<input class="field" id="p6-title" maxlength="120" placeholder="اسم الكتاب">' +
    '<textarea class="field" id="p6-desc" rows="4" maxlength="1000" placeholder="نبذة عن الكتاب"></textarea>' +
    (founder
      ? '<label class="flabel">السعر بالجنيه (صفر = مجاني)</label><input class="field" id="p6-price" type="number" inputmode="numeric" value="0">'
      : '<p class="muted" style="font-size:12.5px">الكتب اللي بينشرها الكتّاب مجانية. الكتب المدفوعة لصاحب التطبيق بس.</p>') +
    '<label class="flabel">الغلاف (صورة)</label><input type="file" id="p6-cov" accept="image/*" class="field">' +
    '<label class="flabel">ملف الكتاب (PDF، لحد ٧٠٠ كيلو)</label><input type="file" id="p6-pdf" accept="application/pdf" class="field">' +
    '<div class="muted" id="p6-fmsg" style="font-size:12.5px;margin:6px 0"></div>' +
    '<button class="btn btn-gold" id="p6-save">' + (isMod() ? 'نشر' : 'ابعت للمراجعة') + '</button>';
  $('p6-cov').onchange = function () { P6.cover = this.files && this.files[0] || null; };
  $('p6-pdf').onchange = function () {
    var f = this.files && this.files[0] || null;
    if (f && f.size > P6_MAX) { toast('الملف أكبر من ٧٠٠ كيلو، صغّره الأول'); this.value = ''; f = null; }
    P6.pdf = f;
    $('p6-fmsg').textContent = f ? 'الحجم: ' + Math.round(f.size / 1024) + ' كيلو' : '';
  };
  $('p6-save').onclick = p6Save;
}

function p6Save() {
  var title = ($('p6-title').value || '').trim();
  var price = $('p6-price') ? Number($('p6-price').value) || 0 : 0;
  if (title.length < 2) { toast('اكتب اسم الكتاب'); return; }
  if (!P6.pdf) { toast('اختار ملف PDF'); return; }
  if (price < 0 || price > 5000) { toast('سعر غير صحيح'); return; }
  var btn = $('p6-save'); btn.disabled = true; btn.textContent = 'بنرفع…';
  var me = state.me || {};
  var coverP = P6.cover ? makeImage(P6.cover, 500, 40000).catch(function () { return ''; }) : Promise.resolve('');
  var pdfP = new Promise(function (res, rej) {
    var fr = new FileReader();
    fr.onload = function () { res(fr.result); };
    fr.onerror = function () { rej(new Error('read')); };
    fr.readAsDataURL(P6.pdf);
  });
  Promise.all([coverP, pdfP]).then(function (r) {
    var ref = db.collection('ebooks').doc();
    return ref.set({
      uid: state.uid, authorName: me.name || 'كاتب', title: title, desc: ($('p6-desc').value || '').trim().slice(0, 1000),
      price: price, approved: isMod(), cover: r[0] || '', fileSize: P6.pdf.size, createdAt: FS.serverTimestamp()
    }).then(function () {
      return ref.collection('file').doc('main').set({ uid: state.uid, data: r[1] });
    });
  }).then(function () {
    toast(isMod() ? 'اتنشر ✓' : 'اتبعت للمراجعة ✓');
    p6Hide('p6-form'); P6.tab = isMod() ? (price > 0 ? 'paid' : 'free') : 'mine'; p6Open();
  }).catch(function (e) { toast(authErrText(e)); btn.disabled = false; btn.textContent = 'نشر'; });
}

/* ---------------- بانرات الرئيسية والقايمة ---------------- */
function p6Wire() {
  var paper = $('bk-homecard');
  if (paper && !$('p6-banners')) {
    paper.style.display = 'none';
    var row = document.createElement('div');
    row.id = 'p6-banners';
    row.className = 'p6-banners';
    row.innerHTML = '<button class="p6-bn" id="p6-bn-paper"><b>الكتب الورقية</b><span>اطلب نسخة توصلك</span></button>' +
      '<button class="p6-bn" id="p6-bn-ebook"><b>الكتب الإلكترونية</b><span>مجاني ومدفوع</span></button>';
    paper.parentNode.insertBefore(row, paper);
  }
  var box = document.querySelector('#menu-sheet .sheetbox');
  if (box && !$('menu-ebooks')) {
    var m = document.createElement('button');
    m.id = 'menu-ebooks';
    m.textContent = 'الكتب الإلكترونية';
    var close = $('menu-close');
    if (close) box.insertBefore(m, close); else box.appendChild(m);
  }
  if (!P6.wired) {
    P6.wired = true;
    document.addEventListener('click', function (e) {
      var t = e.target;
      if (!t.closest) return;
      if (t.closest('#p6-bn-paper')) { e.preventDefault(); e.stopPropagation(); go('books'); return; }
      if (t.closest('#p6-bn-ebook')) { e.preventDefault(); e.stopPropagation(); P6.tab = 'free'; p6Open(); return; }
      if (t.closest('#menu-ebooks')) {
        e.preventDefault(); e.stopPropagation();
        $('menu-sheet').classList.remove('show');
        P6.tab = 'free'; p6Open(); return;
      }
      var tb = t.closest('[data-p6tab]');
      if (tb) { e.preventDefault(); e.stopPropagation(); P6.tab = tb.getAttribute('data-p6tab'); p6Paint(); return; }
      var bk = t.closest('[data-p6book]');
      if (bk) { e.preventDefault(); e.stopPropagation(); p6Detail(bk.getAttribute('data-p6book')); return; }
      var ok = t.closest('[data-p6ok]');
      if (ok) { e.preventDefault(); e.stopPropagation(); p6Decide(ok.getAttribute('data-p6ok'), true); return; }
      var no = t.closest('[data-p6no]');
      if (no) { e.preventDefault(); e.stopPropagation(); p6Decide(no.getAttribute('data-p6no'), false); return; }
      var au = t.closest('#p6-det [data-user]');
      if (au) { e.preventDefault(); e.stopPropagation(); p6Hide('p6-det'); p6Hide('p6-shelf'); go('user', au.getAttribute('data-user')); }
    }, true);
  }
}

(function p6Boot() {
  var n = 0;
  (function tick() {
    p6Wire();
    if ((!$('p6-banners') || !$('menu-ebooks')) && ++n < 20) setTimeout(tick, 400);
  })();
})();

(function loadMore() {
  var files = ['app-16.js', 'app-17.js', 'app-18.js', 'app-19.js', 'app-20.js','app-21.js','app-23.js','app-24.js','app-26.js','app-27.js','app-28.js','app-32.js','app-29.js','app-30.js','app-31.js','app-33.js','app-36.js','app-35.js','app-37.js','app-38.js'];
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
