/* ============================================================
   أثر · اسأل الكاتب — سؤال على بروفايل الكاتب، وهو يرد على اللي يعجبه
   ============================================================ */
var P30 = { to: '', name: '', newCount: 0, busy: false };

function p30Ms(t) {
  if (!t) return 0;
  if (typeof t.toMillis === 'function') return t.toMillis();
  if (typeof t.seconds === 'number') return t.seconds * 1000;
  var n = Date.parse(t);
  return isNaN(n) ? 0 : n;
}

/* ---------------- على بروفايل الكاتب ---------------- */
function p30Mount(uid) {
  var list = $('u-posts-list');
  if (!list || !list.parentNode) return;
  var w = $('p30-wrap');
  if (!w) {
    w = document.createElement('div');
    w.id = 'p30-wrap';
    w.style.cssText = 'margin:0 0 18px';
    w.innerHTML = '<button class="btn btn-ghost" id="p30-ask" style="width:100%;margin-bottom:12px">اسأل الكاتب ✉</button>' +
      '<div id="p30-list"></div>';
    list.parentNode.insertBefore(w, list);
  }
  var ask = $('p30-ask');
  if (ask) ask.style.display = (uid && uid !== state.uid) ? '' : 'none';
  p30LoadAnswered(uid);
}

function p30LoadAnswered(uid) {
  var box = $('p30-list');
  if (!box || !uid) return;
  box.innerHTML = '';
  db.collection('questions').where('toUid', '==', uid).where('answered', '==', true).limit(20).get()
    .then(function (s) {
      var a = [];
      s.forEach(function (d) { var o = d.data() || {}; o.id = d.id; a.push(o); });
      a.sort(function (x, y) { return p30Ms(y.answeredAt) - p30Ms(x.answeredAt); });
      if (!a.length) { box.innerHTML = ''; return; }
      box.innerHTML = '<div class="muted" style="font-size:12px;margin:0 2px 8px">أسئلة اتجاوب عليها ✦</div>' +
        a.map(function (q) {
          return '<div class="card" style="margin-bottom:10px">' +
            '<div style="font-size:14px;line-height:1.9;color:var(--ivory)">«' + esc(q.text || '') + '»</div>' +
            '<div style="height:1px;background:var(--line);margin:10px 0"></div>' +
            '<div class="amiri" style="font-size:15px;line-height:1.95;color:var(--gold2)">' + esc(q.answer || '') + '</div>' +
            '</div>';
        }).join('');
    }).catch(function () {});
}

/* ---------------- صندوق السؤال ---------------- */
function p30Ask(uid, name) {
  if (!uid || uid === state.uid) return;
  var o = p18Box('p30-ab', 'اسأل ' + (name || 'الكاتب'), function () { o.style.display = 'none'; });
  var b = $('p30-ab-b');
  b.innerHTML =
    '<div class="muted" style="font-size:12.5px;line-height:1.9;margin-bottom:10px">' +
    'اكتب سؤالك في سطرين. الكاتب هو اللي يقرر يرد عليه ولا لأ، ومش كل الأسئلة بتظهر للناس.</div>' +
    '<textarea class="field amiri" id="p30-t" rows="4" maxlength="300" placeholder="سؤالك…" ' +
    'style="font-size:16px;line-height:1.9;resize:none"></textarea>' +
    '<div class="row spread muted" style="font-size:11.5px;margin:6px 2px 14px">' +
    '<span>مش هيبان اسمك على السؤال</span><span id="p30-c">٠ / ٣٠٠</span></div>' +
    '<button class="btn btn-gold" id="p30-send" style="width:100%">ابعت السؤال</button>';
  o.style.display = 'flex';
  var t = $('p30-t');
  t.addEventListener('input', function () {
    var c = $('p30-c');
    if (c) c.textContent = ar(t.value.length) + ' / ٣٠٠';
  });
  $('p30-send').onclick = function () {
    var txt = String(t.value || '').trim();
    if (txt.length < 3) { toast('اكتب سؤالك الأول'); return; }
    if (P30.busy) return;
    P30.busy = true;
    var btn = $('p30-send');
    btn.disabled = true;
    btn.textContent = '…';
    db.collection('questions').add({
      fromUid: state.uid,
      toUid: uid,
      text: txt.slice(0, 300),
      answered: false,
      createdAt: FS.serverTimestamp()
    }).then(function () {
      P30.busy = false;
      o.style.display = 'none';
      toast('وصل سؤالك ✓');
    }).catch(function (e) {
      P30.busy = false;
      btn.disabled = false;
      btn.textContent = 'ابعت السؤال';
      toast(authErrText(e));
    });
  };
}

/* ---------------- صندوق الكاتب ---------------- */
function p30Inbox() {
  var o = p18Box('p30-in', 'أسئلة الناس', function () { o.style.display = 'none'; });
  var b = $('p30-in-b');
  b.innerHTML = '<div class="spinner"></div>';
  o.style.display = 'flex';
  db.collection('questions').where('toUid', '==', state.uid).limit(50).get().then(function (s) {
    var a = [];
    s.forEach(function (d) { var o2 = d.data() || {}; o2.id = d.id; a.push(o2); });
    var fresh = a.filter(function (q) { return !q.answered; });
    var done = a.filter(function (q) { return q.answered; });
    fresh.sort(function (x, y) { return p30Ms(y.createdAt) - p30Ms(x.createdAt); });
    done.sort(function (x, y) { return p30Ms(y.answeredAt) - p30Ms(x.answeredAt); });
    P30.newCount = fresh.length;
    p30Badge();
    if (!a.length) {
      b.innerHTML = '<div class="empty">لسه محدش سألك حاجة.<br>لما حد يسأل، السؤال هيوصلك هنا.</div>';
      return;
    }
    var html = '';
    if (fresh.length) {
      html += '<div class="muted" style="font-size:12px;margin:0 2px 8px">مستنية ردك (' + ar(fresh.length) + ')</div>';
      html += fresh.map(function (q) {
        return '<div class="card" style="margin-bottom:10px" data-p30q="' + esc(q.id) + '">' +
          '<div class="amiri" style="font-size:16px;line-height:1.95;color:var(--ivory)">«' + esc(q.text || '') + '»</div>' +
          '<textarea class="field" rows="3" data-p30ans="' + esc(q.id) + '" maxlength="1000" placeholder="اكتب ردك…" ' +
          'style="font-size:14.5px;line-height:1.9;resize:none;margin-top:10px"></textarea>' +
          '<div class="row" style="gap:8px;margin-top:8px">' +
          '<button class="btn btn-gold btn-sm" data-p30send="' + esc(q.id) + '">رد وانشر</button>' +
          '<button class="btn btn-ghost btn-sm" data-p30del="' + esc(q.id) + '">مسح</button></div></div>';
      }).join('');
    }
    if (done.length) {
      html += '<div class="muted" style="font-size:12px;margin:16px 2px 8px">اتجاوب عليها (' + ar(done.length) + ')</div>';
      html += done.map(function (q) {
        return '<div class="card" style="margin-bottom:10px">' +
          '<div style="font-size:14px;line-height:1.9;color:var(--ivory)">«' + esc(q.text || '') + '»</div>' +
          '<div class="amiri" style="font-size:15px;line-height:1.95;color:var(--gold2);margin-top:8px">' + esc(q.answer || '') + '</div>' +
          '<div style="margin-top:8px"><button class="btn btn-ghost btn-sm" data-p30del="' + esc(q.id) + '">مسح</button></div></div>';
      }).join('');
    }
    b.innerHTML = html;
  }).catch(function (e) {
    b.innerHTML = '<div class="empty">' + esc(authErrText(e)) + '</div>';
  });
}

function p30Answer(id) {
  var box = document.querySelector('[data-p30ans="' + id + '"]');
  var txt = box ? String(box.value || '').trim() : '';
  if (txt.length < 2) { toast('اكتب الرد الأول'); return; }
  db.collection('questions').doc(id).update({
    answer: txt.slice(0, 1000),
    answered: true,
    answeredAt: FS.serverTimestamp()
  }).then(function () {
    toast('اتنشر ردك ✓');
    p30Inbox();
  }).catch(function (e) { toast(authErrText(e)); });
}

function p30Delete(id) {
  if (!confirm('تمسح السؤال ده؟')) return;
  db.collection('questions').doc(id).delete().then(function () {
    toast('اتمسح');
    p30Inbox();
  }).catch(function (e) { toast(authErrText(e)); });
}

function p30Badge() {
  var b = $('menu-ask');
  if (b) b.textContent = 'أسئلة الناس 💬' + (P30.newCount ? ' (' + ar(P30.newCount) + ')' : '');
}

function p30Count() {
  if (!state.uid) return;
  db.collection('questions').where('toUid', '==', state.uid).limit(50).get().then(function (s) {
    var n = 0;
    s.forEach(function (d) { if (!d.data().answered) n++; });
    P30.newCount = n;
    p30Badge();
  }).catch(function () {});
}

/* ---------------- زرار في القائمة ---------------- */
(function p30Menu() {
  var n = 0;
  (function tick() {
    var box = document.querySelector('#menu-sheet .sheetbox');
    if (box && !$('menu-ask')) {
      var b = document.createElement('button');
      b.id = 'menu-ask';
      b.textContent = 'أسئلة الناس 💬';
      b.onclick = function () {
        $('menu-sheet').classList.remove('show');
        p30Inbox();
      };
      var close = $('menu-close');
      if (close && close.parentNode === box) box.insertBefore(b, close);
      else box.appendChild(b);
      p30Badge();
      return;
    }
    if (++n < 40) setTimeout(tick, 400);
  })();
})();

document.addEventListener('click', function (e) {
  var t = e.target;
  if (!t || !t.closest) return;
  var a = t.closest('#p30-ask');
  if (a) {
    e.preventDefault();
    p30Ask(state.openUser, (state.openUserData || {}).name || 'الكاتب');
    return;
  }
  var s = t.closest('[data-p30send]');
  if (s) { e.preventDefault(); p30Answer(s.getAttribute('data-p30send')); return; }
  var d = t.closest('[data-p30del]');
  if (d) { e.preventDefault(); p30Delete(d.getAttribute('data-p30del')); return; }
  var pm = t.closest('#profile-menu');
  if (pm) setTimeout(p30Count, 300);
}, true);

(function p30Wire() {
  if (typeof openUser !== 'function') return;
  var p30Open = openUser;
  openUser = function (uid) {
    p30Open.apply(null, arguments);
    setTimeout(function () { p30Mount(uid || state.openUser); }, 300);
  };
})();

(function p30Boot() {
  var n = 0;
  (function tick() {
    if (state.uid && n === 3) p30Count();
    if (++n < 40) setTimeout(tick, 800);
  })();
})();
