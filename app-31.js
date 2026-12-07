/* ============================================================
   أثر · علامة مائية خفيفة على الصور اللي بتتشارك من التطبيق
   ============================================================ */
var P31 = { busy: false };

function p31Load(src) {
  return new Promise(function (res, rej) {
    var im = new Image();
    im.onload = function () { res(im); };
    im.onerror = function () { rej(new Error('IMG')); };
    im.src = src;
  });
}

function p31Draw(im, p) {
  var w = im.naturalWidth || im.width;
  var h = im.naturalHeight || im.height;
  if (!w || !h) throw new Error('IMG');
  var c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  var x = c.getContext('2d');
  x.drawImage(im, 0, 0, w, h);

  var fs = Math.max(12, Math.round(Math.min(w, h) * 0.062));
  var pad = Math.round(fs * 0.85);
  var mark = 'أثر';
  x.save();
  x.textAlign = 'left';
  x.textBaseline = 'bottom';
  x.shadowColor = 'rgba(0,0,0,.5)';
  x.shadowBlur = Math.max(3, Math.round(fs * 0.5));
  x.fillStyle = 'rgba(245,230,184,.85)';
  x.globalAlpha = 0.55;
  x.font = '600 ' + fs + 'px Amiri, serif';
  x.fillText(mark, pad, h - pad);
  var mw = x.measureText(mark).width;
  var sub = '@' + String((p && p.authorUsername) || 'athar').replace(/^@/, '');
  x.globalAlpha = 0.34;
  x.font = '400 ' + Math.round(fs * 0.6) + 'px Cairo, sans-serif';
  x.fillText(sub, pad + mw + Math.round(fs * 0.45), h - pad - Math.round(fs * 0.05));
  x.restore();
  return c;
}

function p31Make(p) {
  return p31Load(p.imageThumb).then(function (im) {
    var c = p31Draw(im, p);
    return new Promise(function (res, rej) {
      if (!c.toBlob) { rej(new Error('NOBLOB')); return; }
      c.toBlob(function (blob) {
        if (!blob) { rej(new Error('NOBLOB')); return; }
        var name = 'athar-' + String(p.id || 'work').slice(0, 12) + '.jpg';
        var f = null;
        try { f = new File([blob], name, { type: 'image/jpeg' }); } catch (e) { f = null; }
        if (!f) { f = blob; f.name = name; }
        res({ file: f, url: c.toDataURL('image/jpeg', 0.9) });
      }, 'image/jpeg', 0.9);
    });
  });
}

function p31Copy(txt) {
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(txt).catch(function () {});
  }
}

function p31Save(file, url) {
  try {
    var a = document.createElement('a');
    a.href = URL.createObjectURL(file);
    a.download = file.name || 'athar.jpg';
    document.body.appendChild(a);
    a.click();
    setTimeout(function () {
      URL.revokeObjectURL(a.href);
      a.remove();
    }, 4000);
    p31Copy(url);
    toast('الصورة اتحفظت بعلامة أثر ✓');
  } catch (e) {
    toast('مقدرناش نحفظ الصورة');
  }
}

function p31Share(p) {
  if (P31.busy) return;
  P31.busy = true;
  var link = location.origin + location.pathname + '#/post/' + p.id;
  var text = (p.title || 'عمل على أثر') + ' — ' + String(p.body || '').slice(0, 60);
  p31Make(p).then(function (out) {
    P31.busy = false;
    if (navigator.canShare && navigator.share && navigator.canShare({ files: [out.file] })) {
      navigator.share({ files: [out.file], title: p.title || 'أثر', text: text, url: link })
        .catch(function () { p31Save(out.file, link); });
      return;
    }
    p31Save(out.file, link);
  }).catch(function () {
    P31.busy = false;
    if (typeof sharePost === 'function') sharePost(p);
  });
}

(function p31Wire() {
  if (typeof sharePost !== 'function') return;
  var p31Orig = sharePost;
  sharePost = function (p) {
    if (!p || !p.imageThumb) return p31Orig.apply(null, arguments);
    return p31Share(p);
  };
})();
