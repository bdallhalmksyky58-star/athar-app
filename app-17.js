var P8 = { cols: {}, decor: { bg: 0, font: 0 } };

(function p8CSS() {
  if ($('p8-style')) return;
  var st = document.createElement('style');
  st.id = 'p8-style';
  st.textContent =
    '.p8-ov{position:fixed;inset:0;background:var(--bg);z-index:387;display:none;flex-direction:column}' +
    '.p8-top{display:flex;align-items:center;justify-content:space-between;padding:14px 16px;border-bottom:1px solid var(--line)}' +
    '.p8-top b{font-family:Amiri,serif;font-size:20px;color:var(--gold)}' +
    '.p8-body{flex:1;overflow-y:auto;padding:14px 16px 40px}' +
    '.p8-col{display:flex;align-items:center;gap:10px;padding:10px 0;border-bottom:1px solid var(--line);cursor:pointer}' +
    '.p8-pick{display:flex;align-items:center;gap:10px;padding:9px 0;border-bottom:1px solid var(--line)}' +
    '.p8-sw{width:44px;height:44px;border-radius:50%;border:2px solid var(--line);cursor:pointer;flex:none}' +
    '.p8-sw.on{border-color:var(--gold);box-shadow:0 0 0 2px var(--gold)}' +
    '#p8-cv{width:100%;border-radius:14px;border:1px solid var(--line);display:block;margin-bottom:14px}';
  document.head.appendChild(st);
})();

function p8Box(id, title) {
  var o = $(id);
  if (o) return o;
  o = document.createElement('div');
  o.id = id;
  o.className = 'p8-ov';
  o.innerHTML = '<div class="p8-top"><b>' + title + '</b><button class="btn btn-ghost btn-sm" id="' + id + '-x">رجوع</button></div>' +
    '<div class="p8-body" id="' + id + '-b"></div>';
  document.body.appendChild(o);
  $(id + '-x').onclick = function () { o.style.display = 'none'; };
  return o;
}

/* ---------------- السلاسل والدواوين ---------------- */
function p8Profile(uid, kind) {
  var anchor = kind === 'my' ? $('my-posts-list') : $('u-posts-list');
  if (!anchor || !uid) return;
  var id = 'p8-cols-' + kind;
  var card = $(id);
  if (!card) {
    card = document.createElement('div');
    card.id = id;
    card.className = 'card';
    card.style.cssText = 'margin-bottom:14px;display:none';
    var chips = anchor.previousElementSibling;
    var target = kind === 'my' && chips ? chips : anchor;
    target.parentNode.insertBefore(card, target);
  }
  db.collection('collections').where('uid', '==', uid).limit(30).get().then(function (s) {
    var arr = [];
    s.forEach(function (d) { var o = d.data() || {}; o.id = d.id; arr.push(o); P8.cols[d.id] = o; });
    if (!arr.length && kind !== 'my') { card.style.display = 'none'; return; }
    card.style.display = 'block';
    card.innerHTML = '<div class="row spread"><b style="font-family:Amiri,serif;color:var(--gold);font-size:17px">السلاسل والدواوين</b>' +
      (kind === 'my' ? '<button class="btn btn-gold btn-sm" id="p8-new">+ جديد</button>' : '') + '</div>' +
      (arr.length ? arr.map(function (c) {
        return '<div class="p8-col" data-p8col="' + esc(c.id) + '"><span class="tag">' + esc(c.kind) + '</span>' +
          '<b class="grow">' + esc(c.title) + '</b><span class="muted" style="font-size:12px">' + ar((c.postIds || []).length) + ' عمل</span></div>';
      }).join('') : '<div class="muted" style="font-size:13px;margin-top:8px">اجمع أعمالك في سلسلة أو ديوان.</div>');
    if ($('p8-new')) $('p8-new').onclick = p8OpenForm;
  }).catch(function () {});
}

function p8OpenCol(id) {
  var c = P8.cols[id];
  if (!c) return;
  var o = p8Box('p8-col', 'سلسلة');
  o.style.display = 'flex';
  var b = $('p8-col-b');
  b.innerHTML = '<div class="spinner"></div>';
  Promise.all((c.postIds || []).map(function (pid) {
    return db.collection('posts').doc(pid).get().then(function (s) {
      if (!s.exists) return null;
      var p = s.data(); p.id = pid; return p.hidden ? null : p;
    }).catch(function () { return null; });
  })).then(function (list) {
    list = list.filter(Boolean);
    var h = '<div class="card"><span class="tag">' + esc(c.kind) + '</span> <b style="font-family:Amiri,serif;font-size:20px;color:var(--gold)">' +
      esc(c.title) + '</b>' + (c.desc ? '<p class="muted" style="font-size:13.5px;line-height:2">' + esc(c.desc) + '</p>' : '') + '</div>';
    h += list.length ? list.map(function (p, i) {
      return '<div class="card row" style="margin-bottom:10px;cursor:pointer;gap:12px" data-p8post="' + esc(p.id) + '">' +
        '<b class="gold" style="font-size:20px;min-width:26px">' + ar(i + 1) + '</b>' +
        '<div class="grow"><b>' + esc(p.title || 'بدون عنوان') + '</b><div class="muted" style="font-size:12.5px">' + esc(p.type || '') + '</div></div></div>';
    }).join('') : '<div class="empty">الأعمال دي مش متاحة دلوقتي.</div>';
    if (c.uid === state.uid || isMod()) h += '<button class="btn btn-ghost" id="p8-del" style="margin-top:12px">حذف ' + esc(c.kind) + '</button>';
    b.innerHTML = h;
    if ($('p8-del')) $('p8-del').onclick = function () {
      if (!confirm('تحذف ' + c.kind + '؟ الأعمال نفسها مش هتتمسح.')) return;
      db.collection('collections').doc(id).delete().then(function () {
        toast('اتحذفت'); o.style.display = 'none'; p8Profile(state.uid, 'my');
      }).catch(function (e) { toast(authErrText(e)); });
    };
  });
}

function p8OpenForm() {
  var o = p8Box('p8-form', 'سلسلة / ديوان جديد');
  o.style.display = 'flex';
  var b = $('p8-form-b');
  b.innerHTML = '<div class="spinner"></div>';
  db.collection('posts').where('uid', '==', state.uid).limit(60).get().then(function (s) {
    var arr = [];
    s.forEach(function (d) { var p = d.data() || {}; p.id = d.id; if (!p.hidden) arr.push(p); });
    arr.sort(function (a, c) { return ((c.createdAt && c.createdAt.seconds) || 0) - ((a.createdAt && a.createdAt.seconds) || 0); });
    if (!arr.length) { b.innerHTML = '<div class="empty">انشر أعمال الأول وبعدين اجمعها هنا.</div>'; return; }
    b.innerHTML =
      '<div class="chips" style="margin-bottom:12px"><button class="chip on" data-p8kind="سلسلة">سلسلة</button>' +
      '<button class="chip" data-p8kind="ديوان">ديوان</button></div>' +
      '<input class="field" id="p8-title" maxlength="80" placeholder="الاسم">' +
      '<textarea class="field" id="p8-desc" rows="2" maxlength="400" placeholder="نبذة (اختياري)"></textarea>' +
      '<div class="divider">اختار الأعمال بالترتيب</div>' +
      arr.map(function (p) {
        return '<label class="p8-pick"><input type="checkbox" value="' + esc(p.id) + '"><span>' + esc(p.title || 'بدون عنوان') + '</span></label>';
      }).join('') +
      '<button class="btn btn-gold" id="p8-save" style="margin-top:14px">حفظ</button>';
    P8.kind = 'سلسلة';
    $('p8-save').onclick = function () {
      var title = ($('p8-title').value || '').trim();
      var ids = [].slice.call(b.querySelectorAll('input[type=checkbox]:checked')).map(function (x) { return x.value; });
      if (title.length < 2) { toast('اكتب الاسم'); return; }
      if (!ids.length) { toast('اختار عمل واحد على الأقل'); return; }
      if (ids.length > 40) { toast('لحد ٤٠ عمل'); return; }
      $('p8-save').disabled = true;
      db.collection('collections').add({
        uid: state.uid, authorName: (state.me && state.me.name) || '', kind: P8.kind, title: title,
        desc: ($('p8-desc').value || '').trim().slice(0, 400), postIds: ids, createdAt: FS.serverTimestamp()
      }).then(function () { toast('اتحفظت ✓'); o.style.display = 'none'; p8Profile(state.uid, 'my'); })
        .catch(function (e) { toast(authErrText(e)); $('p8-save').disabled = false; });
    };
  }).catch(function () { b.innerHTML = '<div class="empty">تعذّر التحميل.</div>'; });
}

/* ---------------- ديكور النص: صورة للمشاركة ---------------- */
var P8_BG = [
  ['#15120a', '#2a2208', '#D4AF37', '#f3e7bd'],
  ['#0b0b0b', '#1c1c1c', '#D4AF37', '#ffffff'],
  ['#0c1a2e', '#16345c', '#9fc4ff', '#ffffff'],
  ['#0e2218', '#1d4a33', '#9fe3bd', '#ffffff'],
  ['#2a0d14', '#5a1a2a', '#f2b8c6', '#ffffff'],
  ['#f4ecd8', '#e2d3ac', '#6b4e0e', '#1d1708']
];
var P8_FONTS = [['Amiri', 'أميري'], ['Cairo', 'كايرو'], ['serif', 'نسخ']];

function p8Wrap(ctx, text, maxW) {
  var out = [];
  text.split('\n').forEach(function (para) {
    var words = para.split(/\s+/), line = '';
    words.forEach(function (w) {
      var t = line ? line + ' ' + w : w;
      if (ctx.measureText(t).width > maxW && line) { out.push(line); line = w; } else line = t;
    });
    out.push(line);
  });
  return out;
}

function p8Draw() {
  var p = state.openPost || {};
  var cv = $('p8-cv');
  if (!cv) return;
  var W = 1080, H = 1350;
  cv.width = W; cv.height = H;
  var ctx = cv.getContext('2d');
  var c = P8_BG[P8.decor.bg], fam = P8_FONTS[P8.decor.font][0];
  var g = ctx.createLinearGradient(0, 0, W, H);
  g.addColorStop(0, c[0]); g.addColorStop(1, c[1]);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = c[2]; ctx.globalAlpha = 0.5; ctx.lineWidth = 3;
  ctx.strokeRect(50, 50, W - 100, H - 100); ctx.globalAlpha = 1;
  ctx.direction = 'rtl'; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
  var title = p.title || '';
  var body = String(p.body || '').trim().slice(0, 700);
  ctx.fillStyle = c[2];
  ctx.font = 'bold 58px ' + fam + ', serif';
  ctx.fillText(title.slice(0, 40), W / 2, 190);
  var size = 56, lines = [];
  while (size > 26) {
    ctx.font = size + 'px ' + fam + ', serif';
    lines = p8Wrap(ctx, body, W - 220);
    if (lines.length * size * 1.75 <= H - 520) break;
    size -= 3;
  }
  ctx.fillStyle = c[3];
  var y = 300 + Math.max(0, (H - 520 - lines.length * size * 1.75) / 2);
  lines.forEach(function (l) { ctx.fillText(l, W / 2, y); y += size * 1.75; });
  ctx.fillStyle = c[2];
  ctx.font = '40px ' + fam + ', serif';
  ctx.fillText('— ' + (p.authorName || ''), W / 2, H - 150);
  ctx.globalAlpha = 0.8;
  ctx.font = 'bold 34px Amiri, serif';
  ctx.fillText('أثر | اترك أثرًا لا يمحوه الزمن', W / 2, H - 90);
  ctx.globalAlpha = 1;
}

function p8OpenDecor() {
  var p = state.openPost;
  if (!p) return;
  var o = p8Box('p8-decor', 'صورة للمشاركة');
  o.style.display = 'flex';
  $('p8-decor-b').innerHTML =
    '<canvas id="p8-cv" width="1080" height="1350"></canvas>' +
    '<div class="muted small" style="margin-bottom:6px">الخلفية</div>' +
    '<div class="row" style="gap:10px;margin-bottom:14px;flex-wrap:wrap">' + P8_BG.map(function (c, i) {
      return '<div class="p8-sw' + (i === P8.decor.bg ? ' on' : '') + '" data-p8bg="' + i + '" style="background:linear-gradient(135deg,' + c[0] + ',' + c[1] + ')"></div>';
    }).join('') + '</div>' +
    '<div class="muted small" style="margin-bottom:6px">الخط</div>' +
    '<div class="chips" style="margin-bottom:16px">' + P8_FONTS.map(function (f, i) {
      return '<button class="chip' + (i === P8.decor.font ? ' on' : '') + '" data-p8font="' + i + '">' + f[1] + '</button>';
    }).join('') + '</div>' +
    '<button class="btn btn-gold" id="p8-share">مشاركة الصورة</button>' +
    '<button class="btn btn-ghost" id="p8-dl" style="margin-top:10px">تحميل الصورة</button>';
  var fonts = document.fonts && document.fonts.load ? Promise.all([document.fonts.load('40px Amiri'), document.fonts.load('40px Cairo')]).catch(function () {}) : Promise.resolve();
  fonts.then(p8Draw);
  $('p8-share').onclick = function () {
    $('p8-cv').toBlob(function (blob) {
      if (!blob) { toast('تعذّر إنشاء الصورة'); return; }
      var f = new File([blob], 'athar.png', { type: 'image/png' });
      if (navigator.canShare && navigator.canShare({ files: [f] })) {
        navigator.share({ files: [f], title: p.title || 'أثر' }).catch(function () {});
      } else { p8Download(blob); }
    }, 'image/png');
  };
  $('p8-dl').onclick = function () { $('p8-cv').toBlob(function (blob) { if (blob) p8Download(blob); }, 'image/png'); };
}

function p8Download(blob) {
  var a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'athar.png';
  document.body.appendChild(a);
  a.click();
  setTimeout(function () { a.remove(); }, 500);
  toast('اتحمّلت الصورة');
}

function p8AddDecorBtn() {
  var box = $('post-detail');
  if (!box || !state.openPost || $('p8-decor-btn') || !box.querySelector('.card, .post, div')) return;
  if (box.querySelector('.spinner')) return;
  var b = document.createElement('button');
  b.id = 'p8-decor-btn';
  b.className = 'btn btn-ghost';
  b.style.cssText = 'margin:10px 0 14px;width:100%';
  b.textContent = 'حوّل النص لصورة للمشاركة';
  box.appendChild(b);
}

/* ---------------- ربط ---------------- */
function p8Wire() {
  document.addEventListener('click', function (e) {
    var t = e.target;
    if (!t.closest) return;
    var cl = t.closest('[data-p8col]');
    if (cl) { e.preventDefault(); e.stopPropagation(); p8OpenCol(cl.getAttribute('data-p8col')); return; }
    var pp = t.closest('[data-p8post]');
    if (pp) { e.preventDefault(); e.stopPropagation(); $('p8-col').style.display = 'none'; go('post', pp.getAttribute('data-p8post')); return; }
    var kd = t.closest('[data-p8kind]');
    if (kd) {
      e.preventDefault(); e.stopPropagation();
      P8.kind = kd.getAttribute('data-p8kind');
      [].forEach.call(document.querySelectorAll('[data-p8kind]'), function (x) { x.classList.toggle('on', x === kd); });
      return;
    }
    if (t.closest('#p8-decor-btn')) { e.preventDefault(); e.stopPropagation(); p8OpenDecor(); return; }
    var bg = t.closest('[data-p8bg]');
    if (bg) {
      e.preventDefault(); e.stopPropagation();
      P8.decor.bg = Number(bg.getAttribute('data-p8bg'));
      [].forEach.call(document.querySelectorAll('[data-p8bg]'), function (x) { x.classList.toggle('on', x === bg); });
      p8Draw(); return;
    }
    var ft = t.closest('[data-p8font]');
    if (ft) {
      e.preventDefault(); e.stopPropagation();
      P8.decor.font = Number(ft.getAttribute('data-p8font'));
      [].forEach.call(document.querySelectorAll('[data-p8font]'), function (x) { x.classList.toggle('on', x === ft); });
      p8Draw();
    }
  }, true);

  var pd = $('post-detail');
  if (pd && window.MutationObserver) {
    new MutationObserver(function () { setTimeout(p8AddDecorBtn, 50); }).observe(pd, { childList: true });
  }
  if (typeof paintMe === 'function') {
    var opm = paintMe;
    paintMe = function () { opm(); setTimeout(function () { p8Profile(state.uid, 'my'); }, 700); };
  }
  if (typeof openUser === 'function') {
    var ou = openUser;
    openUser = function (uid) { ou(uid); setTimeout(function () { p8Profile(uid, 'u'); }, 700); };
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', function () { setTimeout(p8Wire, 0); });
} else {
  setTimeout(p8Wire, 0);
}

/* ---------------- مساعد أثر (ردود جاهزة، من غير ذكاء اصطناعي) ---------------- */
var BOT_QA = [
  { t: 'إزاي أنشر؟', k: ['انشر', 'نشر', 'بوست', 'اكتب', 'منشور', 'اضيف'],
    a: 'اضغط زر + الدهبي في النص تحت، اكتب نصك واختار النوع وانشر. لو حسابك عادي، بوستك بيتراجع من الإدارة الأول وبعدين يظهر. المشرفين والمؤسس بينشروا على طول.' },
  { t: 'إزاي أعدل بروفايلي؟', k: ['بروفايل', 'ملفي', 'صوره', 'اسمي', 'نبذه', 'تعديل', 'يوزر', 'اسم'],
    a: 'افتح «ملفي» من تحت، واضغط «تعديل الملف». تقدر تغير الاسم والصورة والنبذة.' },
  { t: 'إزاي أتابع حد؟', k: ['تابع', 'متابعه', 'فولو', 'اتابع', 'متابعين'],
    a: 'افتح بروفايل الشخص (اضغط على اسمه) واضغط «تابع». بوستاته هتظهر في الرئيسية.' },
  { t: 'إزاي أبعت رسالة؟', k: ['رساله', 'رسايل', 'مراسله', 'شات', 'كلم', 'ابعت'],
    a: 'افتح ملف الشخص واضغط «مراسلة». كل محادثاتك بتلاقيها في أيقونة الرسايل فوق.' },
  { t: 'الكتب الإلكترونية', k: ['كتاب', 'كتب', 'ايبوك', 'الكترونيه', 'pdf', 'اقرا'],
    a: 'من الرئيسية اضغط «الكتب الإلكترونية»، أو من قايمة ⋯ . فيه كتب مجانية ومدفوعة. الكاتب بيقدم كتابه، وصاحب التطبيق بيراجعه وينشره.' },
  { t: 'إزاي أشتري كتاب مدفوع؟', k: ['اشتري', 'شراء', 'ادفع', 'دفع', 'سعر', 'فلوس', 'تحويل', 'اتصالات', 'مدفوع', 'كاش'],
    a: 'افتح الكتاب واضغط شراء، وحوّل المبلغ على رقم اتصالات كاش اللي هيظهرلك واكتب رقم موبايلك اللي حوّلت منه. صاحب التطبيق بيتأكد وبيفتحلك الكتاب يدويًا، فممكن ياخد شوية وقت.' },
  { t: 'المسابقة وكاتب الأسبوع', k: ['مسابقه', 'جايزه', 'جوايز', 'كاتب الاسبوع', 'مسابقات', 'اشترك'],
    a: 'في الرئيسية بيظهر كارت «مسابقة الأسبوع» و«كاتب الأسبوع». افتح المسابقة وشوف الموضوع وشارك بنصك.' },
  { t: 'السلاسل والدواوين', k: ['سلسله', 'ديوان', 'مجموعه', 'اجمع', 'سلاسل', 'دواوين'],
    a: 'من بروفايلك تقدر تجمع أعمالك في سلسلة أو ديوان باسم تختاره وتظهر لزوارك. تقدر تحذفها وتعمل غيرها.' },
  { t: 'التوثيق ✓', k: ['توثيق', 'علامه زرقا', 'موثق', 'زرقا', 'بادج'],
    a: 'من قايمة ⋯ في بروفايلك اضغط «طلب التوثيق ✓». المؤسس بيراجع الطلب وبيقرر.' },
  { t: 'إزاي أسجل بجوجل؟', k: ['جوجل', 'google', 'تسجيل', 'سجل', 'حساب', 'دخول', 'ايميل'],
    a: 'في شاشة الدخول اضغط «الدخول بجوجل». لو نسيت كلمة السر اضغط «نسيت كلمة المرور؟». حسابات جوجل بتتبدل بضغطة، وحسابات الإيميل محتاجة كلمة السر كل مرة.' },
  { t: 'إزاي أبلّغ عن حد؟', k: ['بلاغ', 'ابلغ', 'ابلاغ', 'مسيء', 'شكوي', 'مشكله', 'سب'],
    a: 'افتح بروفايل الشخص أو البوست واضغط «إبلاغ» واختار السبب. البلاغ بيوصل للإدارة بس.' },
  { t: 'إزاي أنزل التطبيق؟', k: ['نزل', 'تحميل', 'تنزيل', 'تطبيق', 'ايقونه', 'شاشه رئيسيه', 'install'],
    a: 'افتح الرابط في متصفح الموبايل، ومن قايمة المتصفح اختار «إضافة إلى الشاشة الرئيسية». هيظهر زي أي برنامج. لو الشكل ما اتحدثش، اقفله وافتحه تاني.' },
  { t: 'التواصل مع المؤسس', k: ['مؤسس', 'مطور', 'صاحب', 'دعم', 'مساعده', 'تواصل', 'اقتراح'],
    a: 'ابعت رسالة لصاحب التطبيق (المكسيكي الجاحد) من ملفه واضغط «مراسلة». أي اقتراح أو مشكلة اكتبها هناك.' }
];

function botNorm(s) {
  return String(s || '').toLowerCase().replace(/[\u064B-\u065F\u0640]/g, '')
    .replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي');
}

function botAnswer(q) {
  var n = botNorm(q), best = null, score = 0;
  BOT_QA.forEach(function (it) {
    var sc = 0;
    it.k.forEach(function (w) { if (n.indexOf(botNorm(w)) >= 0) sc += botNorm(w).length; });
    if (sc > score) { score = sc; best = it; }
  });
  return best ? best.a : 'مش متأكد فهمت سؤالك. اختار من الأسئلة اللي تحت، أو ابعت رسالة لصاحب التطبيق من ملفه.';
}

function botAdd(who, text) {
  var b = $('p9-bot-b');
  if (!b) return;
  var d = document.createElement('div');
  d.style.cssText = 'max-width:86%;margin:8px 0;padding:10px 13px;border-radius:14px;font-size:14px;line-height:1.8;' +
    (who === 'me' ? 'background:var(--gold);color:#15110a;margin-inline-start:auto;border-bottom-left-radius:4px'
      : 'background:var(--card);border:1px solid var(--line);color:var(--ivory);border-bottom-right-radius:4px');
  d.textContent = text;
  var log = $('p9-log');
  log.appendChild(d);
  b.scrollTop = b.scrollHeight;
}

function botAsk(q) {
  if (!q) return;
  botAdd('me', q);
  setTimeout(function () { botAdd('bot', botAnswer(q)); }, 350);
}

function botOpen() {
  var o = p8Box('p9-bot', 'مساعد أثر');
  var b = $('p9-bot-b');
  if (!$('p9-log')) {
    var chips = BOT_QA.map(function (it, i) {
      return '<button class="chip" data-p9q="' + i + '" style="margin:3px">' + it.t + '</button>';
    }).join('');
    b.innerHTML = '<div id="p9-log"></div>' +
      '<div style="margin-top:12px;display:flex;flex-wrap:wrap">' + chips + '</div>' +
      '<div style="display:flex;gap:8px;margin-top:14px;position:sticky;bottom:-40px;background:var(--bg);padding:10px 0 34px"><input class="field" id="p9-in" maxlength="120" placeholder="اكتب سؤالك…" style="margin:0;flex:1">' +
      '<button class="btn btn-gold btn-sm" id="p9-go">إرسال</button></div>';
    botAdd('bot', 'أهلاً! أنا مساعد أثر. اسألني عن النشر، الكتب، المسابقات، أو أي حاجة في التطبيق. اختار سؤال من تحت أو اكتب سؤالك.');
    b.addEventListener('click', function (e) {
      var c = e.target.closest ? e.target.closest('[data-p9q]') : null;
      if (c) { var it = BOT_QA[Number(c.getAttribute('data-p9q'))]; botAdd('me', it.t); setTimeout(function () { botAdd('bot', it.a); }, 350); }
    });
    $('p9-go').onclick = function () { var i = $('p9-in'); var v = i.value.trim(); i.value = ''; botAsk(v); };
    $('p9-in').onkeydown = function (e) { if (e.key === 'Enter') $('p9-go').onclick(); };
  }
  o.style.display = 'flex';
}

function botButton() {
  var nav = document.querySelector('.bottomnav');
  var btn = $('p9-fab');
  if (!btn) {
    btn = document.createElement('button');
    btn.id = 'p9-fab';
    btn.setAttribute('aria-label', 'مساعد أثر');
    btn.textContent = '?';
    btn.style.cssText = 'position:fixed;left:14px;bottom:170px;width:44px;height:44px;border-radius:50%;border:1px solid var(--gold);' +
      'background:var(--card);color:var(--gold);font:800 22px Cairo,sans-serif;z-index:60;display:none;cursor:pointer;box-shadow:0 4px 14px rgba(0,0,0,.4)';
    btn.onclick = botOpen;
    document.body.appendChild(btn);
  }
  btn.style.display = (nav && nav.offsetHeight > 0) ? 'block' : 'none';
}
setInterval(botButton, 1000);
