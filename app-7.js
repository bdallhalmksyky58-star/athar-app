/* ============================================================
   أثر | ATHAR — الكتب الورقية — جزء 7
   ============================================================ */

var BK = { list: [], book: null, qty: 1, coverFile: null, orders: [], tab: 'new' };
var ORDER_STATUS = { new: 'جديد', contacted: 'اتواصلنا', done: 'اتباع', cancelled: 'ملغي' };

(function booksHTML() {
  var app = $('app');
  if (!app || $('s-books')) return;
  var d = document.createElement('div');
  d.innerHTML =
    '<section class="screen" id="s-books">' +
      '<div class="screenhead"><h2>الكتب الورقية</h2><button class="xbtn" id="bk-back">→</button></div>' +
      '<div class="muted small" style="margin:-8px 2px 14px">نسخ مطبوعة من أعمال أثر، توصلك لحد باب البيت.</div>' +
      '<div id="bk-admin" style="display:none;margin-bottom:14px">' +
        '<button class="btn btn-ghost btn-sm" id="bk-new">+ كتاب جديد</button> ' +
        '<button class="btn btn-ghost btn-sm" id="bk-orders">الطلبات</button></div>' +
      '<div id="bk-list"><div class="spinner"></div></div></section>' +
    '<section class="screen no-nav" id="s-book">' +
      '<div class="screenhead"><h2 id="bkd-title" style="font-size:22px">كتاب</h2>' +
      '<button class="xbtn" id="bkd-back">→</button></div><div id="bkd-body"></div></section>' +
    '<section class="screen no-nav" id="s-bookadmin">' +
      '<div class="screenhead"><h2 id="bka-title" style="font-size:22px">كتاب جديد</h2>' +
      '<button class="xbtn" id="bka-back">→</button></div>' +
      '<div class="chips" style="margin-bottom:16px">' +
        '<button class="chip on grow" id="bka-t-new">كتاب جديد</button>' +
        '<button class="chip grow" id="bka-t-orders">الطلبات</button></div>' +
      '<div id="bka-new">' +
        '<input class="field" id="bk-title" placeholder="اسم الكتاب">' +
        '<input class="field" id="bk-author" placeholder="اسم الكاتب">' +
        '<input class="field" id="bk-price" type="number" inputmode="numeric" placeholder="السعر بالجنيه">' +
        '<textarea class="field" id="bk-desc" rows="3" placeholder="وصف قصير: عدد الصفحات، ورق، تفاصيل"></textarea>' +
        '<div class="dashed" id="bk-coverbtn">+ صورة الغلاف</div>' +
        '<input type="file" id="bk-cover" accept="image/*" style="display:none">' +
        '<img class="preview" id="bk-preview" alt="">' +
        '<button class="btn btn-gold" id="bk-save">حفظ الكتاب</button></div>' +
      '<div id="bka-orders" style="display:none"><div class="spinner"></div></div></section>';
  while (d.firstChild) app.appendChild(d.firstChild);

  var home = $('s-home'), tb = home ? home.querySelector('.topbar') : null;
  if (tb) {
    var card = document.createElement('div');
    card.className = 'card row spread';
    card.id = 'bk-homecard';
    card.style.cursor = 'pointer';
    card.innerHTML = '<div><b>الكتب الورقية 📚</b><div class="muted small">اطلب نسخة مطبوعة توصلك</div></div>' +
      '<span class="gold" style="font-size:20px">←</span>';
    tb.parentNode.insertBefore(card, tb.nextSibling);
  }

  var box = document.querySelector('#menu-sheet .sheetbox');
  if (box && !$('menu-books')) {
    var b = document.createElement('button');
    b.id = 'menu-books';
    b.textContent = 'الكتب الورقية 📚';
    box.insertBefore(b, $('menu-close'));
  }

  $('bk-back').onclick = function () { go('home'); };
  $('bkd-back').onclick = function () { go('books'); };
  $('bka-back').onclick = function () { go('books'); };
  $('bk-homecard').onclick = function () { go('books'); };
  $('menu-books').onclick = function () { $('menu-sheet').classList.remove('show'); go('books'); };
  $('bk-new').onclick = function () { openBookAdmin('new'); };
  $('bk-orders').onclick = function () { openBookAdmin('orders'); };
  $('bka-t-new').onclick = function () { setBkTab('new'); };
  $('bka-t-orders').onclick = function () { setBkTab('orders'); };
  $('bk-coverbtn').onclick = function () { $('bk-cover').click(); };
  $('bk-cover').onchange = function (e) {
    var f = e.target.files && e.target.files[0];
    if (!f) return;
    BK.coverFile = f;
    var rd = new FileReader();
    rd.onload = function () { $('bk-preview').src = rd.result; $('bk-preview').style.display = 'block'; };
    rd.readAsDataURL(f);
  };
  $('bk-save').onclick = saveBook;
})();

/* ---------------- browse ---------------- */
function loadBooks() {
  var box = $('bk-list');
  if (box) box.innerHTML = '<div class="spinner"></div>';
  $('bk-admin').style.display = isFounder() ? 'block' : 'none';
  db.collection('books').orderBy('createdAt', 'desc').limit(50).get().then(function (snap) {
    var arr = [];
    snap.forEach(function (x) { var o = x.data(); o.id = x.id; if (o.active !== false) arr.push(o); });
    BK.list = arr;
    renderBooks();
  }).catch(function (e) {
    if (box) box.innerHTML = '<div class="empty">تعذّر تحميل الكتب.<br>' + esc(authErrText(e)) + '</div>';
  });
}

function renderBooks() {
  var box = $('bk-list');
  if (!box) return;
  var list = BK.list || [];
  if (!list.length) {
    box.innerHTML = '<div class="empty">مفيش كتب معروضة لسه.' + (isFounder() ? '<br>اضغط "كتاب جديد" وتضيف أول كتاب.' : '') + '</div>';
    return;
  }
  box.innerHTML = list.map(function (b) {
    return '<div class="card" style="cursor:pointer" data-book="' + esc(b.id) + '">' +
      (b.cover ? '<img src="' + esc(b.cover) + '" alt="" style="width:100%;max-height:230px;object-fit:cover;border-radius:12px;margin-bottom:12px">' : '') +
      '<h3 style="font-size:19px">' + esc(b.title || 'كتاب') + '</h3>' +
      (b.author ? '<div class="muted small" style="margin-top:4px">' + esc(b.author) + '</div>' : '') +
      '<div class="row spread" style="margin-top:12px"><b class="gold" style="font-size:17px">' + ar(b.price || 0) + ' جنيه</b>' +
      '<button class="btn btn-gold btn-sm" data-order="' + esc(b.id) + '">اطلب</button></div></div>';
  }).join('');
}

function openBook(id) {
  var b = null, l = BK.list || [];
  for (var i = 0; i < l.length; i++) if (l[i].id === id) b = l[i];
  if (!b) { go('books'); return; }
  BK.book = b; BK.qty = 1;
  $('bkd-title').textContent = b.title || 'كتاب';
  paintBookDetail();
}

function paintBookDetail() {
  var b = BK.book || {}, me = state.me || {};
  $('bkd-body').innerHTML =
    (b.cover ? '<img src="' + esc(b.cover) + '" alt="" style="width:100%;max-height:300px;object-fit:cover;border-radius:14px;margin-bottom:14px">' : '') +
    (b.author ? '<div class="muted small">' + esc(b.author) + '</div>' : '') +
    (b.desc ? '<p class="muted" style="font-size:14px;line-height:2;white-space:pre-wrap">' + esc(b.desc) + '</p>' : '') +
    '<div class="card"><div class="row spread"><span class="muted small">السعر</span>' +
      '<b class="gold" style="font-size:20px">' + ar(b.price || 0) + ' جنيه</b></div>' +
      '<div class="row spread" style="margin-top:12px"><span class="muted small">العدد</span>' +
        '<div class="row" style="gap:8px"><button class="xbtn" id="bkd-minus">−</button>' +
        '<b id="bkd-qty" style="font-family:Amiri,serif;font-size:22px;min-width:34px;text-align:center">' + ar(BK.qty) + '</b>' +
        '<button class="xbtn" id="bkd-plus">+</button></div></div></div>' +
    '<div class="divider">بيانات التوصيل</div>' +
    '<input class="field" id="bkd-name" placeholder="الاسم" value="' + esc(me.name || '') + '">' +
    '<label class="flabel">رقم الموبايل</label>' +
    '<input class="field" id="bkd-phone" type="tel" inputmode="tel" dir="ltr" style="text-align:left" placeholder="01xxxxxxxxx">' +
    '<textarea class="field" id="bkd-addr" rows="2" placeholder="العنوان: المحافظة، الشارع، رقم العمارة"></textarea>' +
    '<input class="field" id="bkd-note" placeholder="ملاحظات (اختياري)">' +
    '<button class="btn btn-gold" id="bkd-send">اطلب الكتاب</button>' +
    '<p class="muted center" style="font-size:11.5px;line-height:1.9;margin-top:12px">الطلب بيوصل لصاحب التطبيق بس، وهو هيكلمك لتأكيد العنوان والدفع (كاش عند الاستلام أو تحويل).</p>';
  $('bkd-minus').onclick = function () { if (BK.qty > 1) { BK.qty--; $('bkd-qty').textContent = ar(BK.qty); } };
  $('bkd-plus').onclick = function () { if (BK.qty < 20) { BK.qty++; $('bkd-qty').textContent = ar(BK.qty); } };
  $('bkd-send').onclick = sendBookOrder;
}

function sendBookOrder() {
  var b = BK.book || {};
  var name = ($('bkd-name').value || '').trim();
  var phone = ($('bkd-phone').value || '').replace(/[^0-9]/g, '');
  var addr = ($('bkd-addr').value || '').trim();
  var note = ($('bkd-note').value || '').trim();
  if (name.length < 2) { toast('اكتب اسمك'); return; }
  if (phone.length < 9) { toast('اكتب رقم موبايل صح'); return; }
  if (addr.length < 6) { toast('اكتب العنوان بالتفصيل'); return; }
  var btn = $('bkd-send');
  btn.disabled = true; btn.textContent = 'بنرسل…';
  db.collection('book_orders').add({
    bookId: b.id, bookTitle: b.title || '', price: Number(b.price) || 0, qty: BK.qty,
    uid: state.uid, name: name, phone: phone, address: addr, note: note.slice(0, 200),
    status: 'new', createdAt: FS.serverTimestamp()
  }).then(function () {
    $('bkd-body').innerHTML = '<div class="card center" style="padding:30px 18px">' +
      '<div class="gold" style="font-size:44px">✓</div><h3 style="margin:10px 0">وصلك الطلب</h3>' +
      '<p class="muted small">هنكلمك على ' + esc(phone) + ' لتأكيد العنوان والدفع.<br>' +
      esc(b.title || '') + ' × ' + ar(BK.qty) + '</p>' +
      '<button class="btn btn-ghost" id="bkd-done" style="margin-top:16px">رجوع للكتب</button></div>';
    $('bkd-done').onclick = function () { go('books'); };
  }).catch(function (e) { btn.disabled = false; btn.textContent = 'اطلب الكتاب'; toast(authErrText(e)); });
}

/* ---------------- founder ---------------- */
function openBookAdmin(tab) {
  if (!isFounder()) { toast('دي شاشة صاحب التطبيق بس'); return; }
  BK.coverFile = null;
  $('bk-preview').style.display = 'none';
  $('bk-title').value = '';
  $('bk-author').value = (state.me && state.me.name) || '';
  $('bk-price').value = '';
  $('bk-desc').value = '';
  setBkTab(tab || 'new');
  go('bookadmin');
}

function setBkTab(tab) {
  BK.tab = tab;
  var isNew = tab !== 'orders';
  $('bka-new').style.display = isNew ? 'block' : 'none';
  $('bka-orders').style.display = isNew ? 'none' : 'block';
  $('bka-t-new').classList.toggle('on', isNew);
  $('bka-t-orders').classList.toggle('on', !isNew);
  $('bka-title').textContent = isNew ? 'كتاب جديد' : 'طلبات الكتب';
  if (!isNew) loadBookOrders();
}

function saveBook() {
  if (!isFounder()) return;
  var title = ($('bk-title').value || '').trim();
  var author = ($('bk-author').value || '').trim();
  var price = Number($('bk-price').value);
  var desc = ($('bk-desc').value || '').trim();
  if (title.length < 2) { toast('اكتب اسم الكتاب'); return; }
  if (!price || price < 1 || price > 100000) { toast('اكتب سعر صحيح بالجنيه'); return; }
  var btn = $('bk-save');
  btn.disabled = true; btn.textContent = 'بنحفظ…';
  var chain = Promise.resolve('');
  if (BK.coverFile) { btn.textContent = 'بنجهّز الغلاف…'; chain = makeImage(BK.coverFile, 700, 45000).catch(function () { return ''; }); }
  chain.then(function (cover) {
    return db.collection('books').add({
      title: title, author: author, price: price, desc: desc.slice(0, 600), cover: cover || '',
      active: true, createdBy: state.uid, createdAt: FS.serverTimestamp()
    });
  }).then(function () {
    toast('اتحفظ الكتاب ✓'); BK.coverFile = null; go('books');
  }).catch(function (e) { toast(authErrText(e)); }).then(function () {
    btn.disabled = false; btn.textContent = 'حفظ الكتاب';
  });
}

function waLink(phone) {
  var p = String(phone || '').replace(/[^0-9]/g, '');
  if (p.indexOf('0') === 0) p = '20' + p.slice(1);
  return 'https://wa.me/' + p;
}

function loadBookOrders() {
  var box = $('bka-orders');
  if (!box) return;
  box.innerHTML = '<div class="spinner"></div>';
  db.collection('book_orders').orderBy('createdAt', 'desc').limit(60).get().then(function (snap) {
    var arr = [];
    snap.forEach(function (x) { var o = x.data(); o.id = x.id; arr.push(o); });
    BK.orders = arr;
    renderBookOrders();
  }).catch(function (e) { box.innerHTML = '<div class="empty">' + esc(authErrText(e)) + '</div>'; });
}

function renderBookOrders() {
  var box = $('bka-orders');
  if (!box) return;
  var list = BK.orders || [];
  if (!list.length) { box.innerHTML = '<div class="empty">مفيش طلبات لسه.</div>'; return; }
  box.innerHTML = list.map(function (o) {
    var total = (Number(o.price) || 0) * (Number(o.qty) || 1);
    return '<div class="card"><div class="row spread"><b>' + esc(o.bookTitle || 'كتاب') + '</b>' +
      '<span class="tag">' + esc(ORDER_STATUS[o.status] || o.status) + '</span></div>' +
      '<div class="muted small" style="margin-top:6px">' + ar(o.qty) + ' نسخة · ' + ar(total) + ' جنيه · ' + timeAgo(o.createdAt) + '</div>' +
      '<div style="margin-top:10px;font-size:14px;line-height:1.9">' + esc(o.name || '') + '<br>' +
      '<a href="tel:' + esc(o.phone) + '" dir="ltr">' + esc(o.phone || '') + '</a><br>' +
      '<span class="muted">' + esc(o.address || '') + '</span>' +
      (o.note ? '<br><span class="muted">ملاحظة: ' + esc(o.note) + '</span>' : '') + '</div>' +
      '<div class="modrow">' +
      '<a class="btn btn-ghost btn-sm" href="' + esc(waLink(o.phone)) + '" target="_blank" rel="noopener">واتساب</a>' +
      '<button class="btn btn-ok btn-sm" data-ord="' + esc(o.id) + '" data-st="contacted">اتواصلنا</button>' +
      '<button class="btn btn-gold btn-sm" data-ord="' + esc(o.id) + '" data-st="done">اتباع</button>' +
      '<button class="btn btn-danger btn-sm" data-ord="' + esc(o.id) + '" data-st="cancelled">إلغاء</button></div></div>';
  }).join('');
}

function setOrderStatus(id, st) {
  if (!isFounder()) return;
  db.collection('book_orders').doc(id).update({ status: st, handledBy: state.uid, handledAt: FS.serverTimestamp() })
    .then(function () { toast('اتحدّث الطلب ✓'); loadBookOrders(); })
    .catch(function (e) { toast(authErrText(e)); });
}

document.addEventListener('click', function (e) {
  var t = e.target;
  if (!t || !t.closest) return;
  var ord = t.closest('[data-order]');
  if (ord) { e.preventDefault(); go('book', ord.getAttribute('data-order')); return; }
  var card = t.closest('[data-book]');
  if (card) { go('book', card.getAttribute('data-book')); return; }
  var st = t.closest('[data-ord]');
  if (st) setOrderStatus(st.getAttribute('data-ord'), st.getAttribute('data-st'));
});
