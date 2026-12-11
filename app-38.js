/* ============================================================
   أثر · إعلان المؤسس: يفضل على الشاشة دقيقة بدل ١٠ ثواني
   بيعدّل اللي في app-36.js من غير ما نلمسه:
   - مؤقت الإخفاء ١٠ ثواني ← ٦٠ ثانية
   - شريط التقدم يمشي على ٦٠ ثانية
   - النص في الكارت ومعاينته: «بتختفي بعد دقيقة»
   - سطر التنبيه في شاشة الكتابة: «هتظهر لكل الأعضاء دقيقة»
   ============================================================ */
(function p38b() {
  var MS = 60000;
  var OLD = '١٠ ثواني';
  var NEW = 'دقيقة';

  /* شريط التقدم */
  (function p38bCSS() {
    if ($('p38b-style')) return;
    var st = document.createElement('style');
    st.id = 'p38b-style';
    st.textContent = '.p38c .prog .t i{animation-duration:60s!important}';
    document.head.appendChild(st);
  })();

  /* نص الكارت (ومعاينته في شاشة الكتابة) */
  if (typeof p38CardHTML === 'function') {
    var p38bCard = p38CardHTML;
    p38CardHTML = function () {
      return String(p38bCard.apply(null, arguments)).split(OLD).join(NEW);
    };
  }

  /* مؤقت الإخفاء */
  if (typeof p38Show === 'function') {
    var p38bShow = p38Show;
    p38Show = function () {
      var r = p38bShow.apply(null, arguments);
      if (P38.timer) { clearTimeout(P38.timer); P38.timer = null; }
      P38.timer = setTimeout(p38Hide, MS);
      return r;
    };
  }

  /* سطر التنبيه في شاشة الكتابة */
  if (typeof p38Compose === 'function') {
    var p38bCompose = p38Compose;
    p38Compose = function () {
      var r = p38bCompose.apply(null, arguments);
      var w = document.querySelector('#p38-box .warn');
      if (w) w.innerHTML = w.innerHTML.split(OLD).join(NEW);
      return r;
    };
  }
})();
