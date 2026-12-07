/* ============================================================
   أثر · إخفاء الأرقام + ختم الكاتب
   الإخفاء: أرقام التفاعل والتعليقات على أعماله، وعدد متابعيه،
   تختفي عن الناس وهو بيشوفها عادي.
   الختم: اسمه بأسلوب يختاره، في آخر أعماله وعلى الصور المشتركة.
   ============================================================ */
var P33 = { hide: {}, seals: {}, loaded: false, loading: false, style: '' };

var P33_STYLES = [
  { k: '', label: 'بدون' },
  { k: 'gold', label: 'ذهبي' },
  { k: 'ink', label: 'حبر' },
  { k: 'frame', label: 'إطار' }
];

(function p33CSS() {
  if ($('p33-style')) return;
  var st = document.createElement('style');
  st.id = 'p33-style';
  st.textContent =
    '.p33-seal{font-family:Amiri,serif;text-align:right;margin:12px 2px 0;line-height:1.7;direction:rtl}' +
    '.p33-seal.s-gold{color:var(--gold);font-size:16.5px;letter-spacing:.2px}' +
    '.p33-seal.s-gold span::before{content:"✦ ";font-size:12px;vertical-align:1px}' +
    '.p33-seal.s-ink{color:var(--muted);font-size:15px;font-style:italic}' +
    '.p33-seal.s-frame span{display:inline-block;border:1.3px solid rgba(212,175,55,.6);color:var(--gold2);' +
    'border-radius:10px;padding:3px 13px;font-size:14.5px}' +
    '.p33-sep{height:1px;background:var(--line);margin:14px 0}' +
    '.p33-styles{display:flex;gap:6px;flex-wrap:wrap;margin:10px 0 12px}' +
    '.p33-styles button{border:1.5px solid var(--line);background:none;color:var(--ivory);' +
    'font-family:Cairo,sans-serif;font-size:12.5px;font-weight:700;border-radius:999px;padding:7px 14px;cursor:pointer}' +
    '.p33-styles button.on{background:var(--gold);color:#15110a;border-color:var(--gold)}' +
    '.p33-prev{background:var(--card2);border:1px dashed var(--line);border-radius:12px;padding:12px 14px;min-height:52px}' +
    '#p33-hide{appearance:none;-webkit-appearance:none;width:46px;height:26px;border-radius:999px;' +
    'background:var(--line);position:relative;transition:.2s;flex:0 0 auto;cursor:pointer;border:none;outline:none}' +
    '#p33-hide:checked{background:var(--gold)}' +
    '#p33-hide::after{content:"";position:absolute;top:3px;left:3px;width:20px;height:20px;border-radius:50%;' +
    'background:#fff;transition:.2s}' +
    '#p33-hide:checked::after{left:23px}';
  document.head.appendChild(st);
})();

/* ---------------- قراءة أعلام الكتّاب ---------------- */
function p33Load() {
  if (!state.uid || !db || P33.loading) return Promise.resolve();
  P33.loading = true;
  var q1 = db.collection('users').where('hideCounts', '==', true).limit(200).get().then(function (s) {
    s.forEach(function (d) { P33.hide[d.id] = true; });
  }, function () {});
  var q2 = db.collection('users').where('sealStyle', 'in', ['gold', 'ink', 'frame']).limit(200).get().then(function (s) {
    s.forEach(function (d) {
      var o = d.data() || {};
      P33.seals[d.id] = { style: o.sealStyle, text: o.sealText || o.name || '' };
    });
  }, function () {});
  return Promise.all([q1, q2]).then(function () {
    P33.loading = false;
    P33.loaded = true;
    p33Refresh();
  });
}

function p33Refresh() {
  try { if (typeof refreshPostCards === 'function') refreshPostCards(); } catch (e) {}
}

function p33HideOn(uid) {
  return !!uid && uid !== state.uid && !!P33.hide[uid];
}

function p33SealFor(uid) {
  if (!uid) return null;
  var me = state.me || {};
  if (uid === state.uid) {
    if (!me.sealStyle) return null;
    return { style: me.sealStyle, text: me.sealText || me.name || '' };
  }
  return P33.seals[uid] || null;
}

function p33SealHTML(s) {
  var t = esc(s.text || '');
  if (s.style === 'frame') return '<div class="p33-seal s-frame"><span>' + t + '</span></div>';
  if (s.style === 'ink') return '<div class="p33-seal s-ink">' + t + '</div>';
  return '<div class="p33-seal s-gold"><span>' + t + '</span></div>';
}

/* ---------------- إخفاء الأرقام في الكروت ---------------- */
(function p33Card() {
  if (typeof reactChipHTML === 'function') {
    var p33Chip = reactChipHTML;
    reactChipHTML = function (p, r) {
      var h = p33Chip.apply(null, arguments);
      if (p && p33HideOn(p.uid)) h = h.replace(/\s*<b>[\s\S]*?<\/b>/, '');
      return h;
    };
  }
  if (typeof postCardHTML === 'function') {
    var p33Card0 = postCardHTML;
    postCardHTML = function (p, full) {
      var h = p33Card0.apply(null, arguments);
      if (!p || !h) return h;
      if (p33HideOn(p.uid)) h = h.replace(/💬\s*[\d\u0660-\u0669\u06F0-\u06F9]+/g, '💬');
      var s = p33SealFor(p.uid);
      if (s) h = h.replace(/<\/div>$/, p33SealHTML(s) + '</div>');
      return h;
    };
  }
})();

/* ---------------- عدد المتابعين في بروفايل غيره ---------------- */
(function p33User() {
  if (typeof openUser !== 'function') return;
  var p33Open = openUser;
  openUser = function (uid) {
    p33Open.apply(null, arguments);
    var id = uid || state.openUser;
    setTimeout(function () { p33Profile(id); }, 900);
    setTimeout(function () { p33Profile(id); }, 2200);
  };
})();

function p33Profile(uid) {
  if (!uid || uid === state.uid || !p33HideOn(uid)) return;
  var f = $('u-followers');
  if (f) f.textContent = '—';
}

/* ---------------- الختم على الصور المشتركة ---------------- */
function p33RoundRect(x, bx, by, bw, bh, r) {
  x.beginPath();
  x.moveTo(bx + r, by);
  x.lineTo(bx + bw - r, by); x.quadraticCurveTo(bx + bw, by, bx + bw, by + r);
  x.lineTo(bx + bw, by + bh - r); x.quadraticCurveTo(bx + bw, by + bh, bx + bw - r, by + bh);
  x.lineTo(bx + r, by + bh); x.quadraticCurveTo(bx, by + bh, bx, by + bh - r);
  x.lineTo(bx, by + r); x.quadraticCurveTo(bx, by, bx + r, by);
  x.closePath();
}

function p33DrawSeal(c, s) {
  var x = c.getContext('2d');
  var w = c.width, h = c.height;
  var txt = String(s.text || '').slice(0, 40);
  if (!txt || !w || !h) return;
  var small = Math.min(w, h);
  var fs = Math.max(12, Math.round(small * (small < 520 ? 0.06 : 0.05)));
  var pad = Math.round(fs * 0.9);
  x.save();
  x.shadowColor = 'rgba(0,0,0,.55)';
  x.shadowBlur = Math.max(3, Math.round(fs * 0.5));

  if (s.style === 'frame') {
    x.font = '600 ' + fs + 'px Amiri, serif';
    var tw = x.measureText(txt).width;
    var bw = tw + fs * 1.3, bh = fs * 1.8;
    var bx = w - pad - bw, by = h - pad - bh;
    x.shadowBlur = 0;
    x.strokeStyle = 'rgba(212,175,55,.8)';
    x.lineWidth = Math.max(1.5, fs * 0.09);
    p33RoundRect(x, bx, by, bw, bh, fs * 0.5);
    x.stroke();
    x.fillStyle = 'rgba(232,207,122,.95)';
    x.globalAlpha = 0.9;
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    x.fillText(txt, bx + bw / 2, by + bh / 2 + fs * 0.06);
  } else if (s.style === 'ink') {
    x.fillStyle = 'rgba(245,245,237,.92)';
    x.font = 'italic 500 ' + fs + 'px Amiri, serif';
    x.globalAlpha = 0.7;
    x.textAlign = 'right';
    x.textBaseline = 'bottom';
    x.fillText(txt, w - pad, h - pad);
  } else {
    x.fillStyle = 'rgba(226,193,96,.95)';
    x.font = '700 ' + fs + 'px Amiri, serif';
    x.globalAlpha = 0.85;
    x.textAlign = 'right';
    x.textBaseline = 'bottom';
    x.fillText(txt, w - pad, h - pad);
    var tw2 = x.measureText(txt).width;
    x.shadowBlur = 0;
    x.globalAlpha = 0.45;
    x.strokeStyle = 'rgba(212,175,55,.95)';
    x.lineWidth = Math.max(1, fs * 0.06);
    x.beginPath();
    x.moveTo(w - pad - tw2, h - pad + fs * 0.2);
    x.lineTo(w - pad, h - pad + fs * 0.2);
    x.stroke();
  }
  x.restore();
}

(function p33WireImage() {
  if (typeof p31Draw !== 'function') return;
  var p33Draw0 = p31Draw;
  p31Draw = function (im, p) {
    var c = p33Draw0.apply(null, arguments);
    try {
      var s = p33SealFor(p && p.uid);
      if (s && c) p33DrawSeal(c, s);
    } catch (e) {}
    return c;
  };
})();

/* ---------------- الإعدادات ---------------- */
function p33Fill() {
  var me = state.me || {};
  var t = $('p33-hide');
  if (t) t.checked = !!me.hideCounts;
  var inp = $('p33-text');
  if (inp && document.activeElement !== inp) inp.value = me.sealText || me.name || '';
  P33.style = me.sealStyle || '';
  p33Chips();
  p33Preview();
}

function p33Chips() {
  var box = $('p33-styles');
  if (!box) return;
  var chips = box.querySelectorAll('[data-p33s]');
  for (var i = 0; i < chips.length; i++) {
    chips[i].classList.toggle('on', chips[i].getAttribute('data-p33s') === P33.style);
  }
}

function p33Preview() {
  var box = $('p33-prev');
  if (!box) return;
  var txt = ($('p33-text') && $('p33-text').value.trim()) || (state.me && state.me.name) || 'اسمك';
  if (!P33.style) {
    box.innerHTML = '<div class="muted" style="font-size:12.5px;line-height:1.9">من غير ختم. اختار أسلوب عشان تشوف شكله هنا.</div>';
    return;
  }
  box.innerHTML = p33SealHTML({ style: P33.style, text: txt }) +
    '<div class="muted" style="font-size:11.5px;margin-top:8px">كده هيبان في آخر كل عمل تنشره.</div>';
}

function p33SettingsUI() {
  var sc = $('s-settings');
  if (!sc || $('p33-set')) return;
  var card = document.createElement('div');
  card.id = 'p33-set';
  card.className = 'card';
  card.style.cssText = 'margin-top:14px';
  card.innerHTML =
    '<div class="setrow" style="align-items:flex-start">' +
      '<span>إخفاء الأرقام<br><span class="muted small" style="line-height:1.8">عدد المتفاعلين والتعليقات على أعمالك، وعدد متابعينك، بيختفوا عن الناس. انت بتشوفهم عادي.</span></span>' +
      '<input type="checkbox" id="p33-hide">' +
    '</div>' +
    '<div class="p33-sep"></div>' +
    '<div>' +
      '<div style="font-weight:700;font-size:14.5px">ختم الكاتب</div>' +
      '<div class="muted small" style="margin:4px 0 10px;line-height:1.85">اسمك بيتحط في آخر كل عمل تنشره، وعلى الصور اللي بتتشارك من التطبيق.</div>' +
      '<input class="field" id="p33-text" maxlength="40" placeholder="نص الختم — اسمك">' +
      '<div class="p33-styles" id="p33-styles">' +
        P33_STYLES.map(function (s) {
          return '<button data-p33s="' + s.k + '">' + s.label + '</button>';
        }).join('') +
      '</div>' +
      '<div class="p33-prev" id="p33-prev"></div>' +
      '<button class="btn btn-gold" id="p33-save" style="width:100%;margin-top:12px">حفظ الختم</button>' +
    '</div>';
  var p33First = sc.querySelector('.card');
  if (p33First && p33First.parentNode) p33First.parentNode.insertBefore(card, p33First.nextSibling);
  else sc.appendChild(card);

  $('p33-hide').onchange = function () {
    var on = !!$('p33-hide').checked;
    db.collection('users').doc(state.uid).update({ hideCounts: on }).then(function () {
      if (state.me) state.me.hideCounts = on;
      if (on) P33.hide[state.uid] = true; else delete P33.hide[state.uid];
      p33Refresh();
      toast(on ? 'الأرقام بقت مخفية ✓' : 'الأرقام رجعت تبان ✓');
    }).catch(function (e) {
      $('p33-hide').checked = !on;
      toast(authErrText(e));
    });
  };

  $('p33-styles').addEventListener('click', function (e) {
    var b = e.target.closest ? e.target.closest('[data-p33s]') : null;
    if (!b) return;
    P33.style = b.getAttribute('data-p33s');
    p33Chips();
    p33Preview();
  });

  var inp = $('p33-text');
  if (inp) inp.addEventListener('input', p33Preview);

  $('p33-save').onclick = function () {
    var txt = ($('p33-text').value || '').trim().slice(0, 40);
    if (P33.style && !txt) { toast('اكتب نص الختم الأول'); return; }
    var btn = $('p33-save');
    btn.disabled = true;
    btn.textContent = '…';
    db.collection('users').doc(state.uid).update({
      sealStyle: P33.style,
      sealText: txt
    }).then(function () {
      btn.disabled = false;
      btn.textContent = 'حفظ الختم';
      if (state.me) { state.me.sealStyle = P33.style; state.me.sealText = txt; }
      if (P33.style) P33.seals[state.uid] = { style: P33.style, text: txt };
      else delete P33.seals[state.uid];
      p33Refresh();
      toast(P33.style ? 'الختم اتحفظ ✓' : 'اتشال الختم');
    }).catch(function (e) {
      btn.disabled = false;
      btn.textContent = 'حفظ الختم';
      toast(authErrText(e));
    });
  };
}

(function p33Paint() {
  if (typeof paintSettings !== 'function') return;
  var p33Paint0 = paintSettings;
  paintSettings = function () {
    p33Paint0.apply(null, arguments);
    p33SettingsUI();
    p33Fill();
  };
})();

/* ---------------- التشغيل ---------------- */
(function p33Boot() {
  var n = 0, t = 0;
  (function tick() {
    if (state.uid) {
      if (!P33.loaded) p33Load();
      t++;
      if (t === 24 || (t > 24 && t % 90 === 0)) { P33.loaded = false; p33Load(); }
    }
    if (++n < 400) setTimeout(tick, n < 30 ? 700 : 2000);
  })();
})();
