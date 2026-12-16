// ============================================================
//  theme.js — الوضع الليلي
//  الاختيار بيتحفظ في localStorage (bogamal-theme)، ومن غير اختيار
//  الموقع بيتبع إعداد النظام. السكربت ده بيشتغل بعد الـ boot اللي في
//  الـ head، فالصفحة بتظهر بالثيم الصح من أول رسم.
// ============================================================
(function () {
  var KEY = 'bogamal-theme';
  var root = document.documentElement;
  var btn = document.getElementById('theme-toggle');
  var meta = document.querySelector('meta[name="theme-color"]');

  function stored() {
    try {
      var v = localStorage.getItem(KEY);
      return v === 'light' || v === 'dark' ? v : null;
    } catch (e) {
      return null;
    }
  }

  function system() {
    return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches
      ? 'dark'
      : 'light';
  }

  function paint(theme) {
    var dark = theme === 'dark';
    root.setAttribute('data-theme', dark ? 'dark' : 'light');
    if (meta) meta.setAttribute('content', dark ? '#0a0a0a' : '#ffffff');
    if (btn) {
      btn.setAttribute('aria-pressed', dark ? 'true' : 'false');
      btn.setAttribute('aria-label', dark ? 'الوضع النهاري' : 'الوضع الليلي');
      btn.setAttribute('title', dark ? 'الوضع النهاري' : 'الوضع الليلي');
    }
  }

  paint(stored() || system());

  if (btn) {
    btn.addEventListener('click', function () {
      var next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      try {
        localStorage.setItem(KEY, next);
      } catch (e) {}
      paint(next);
    });
  }

  // لو المستخدم ماختارش بنفسه، الموقع يتبع النظام لحظة بلحظة
  if (window.matchMedia) {
    var mq = window.matchMedia('(prefers-color-scheme: dark)');
    var onChange = function () {
      if (!stored()) paint(system());
    };
    if (mq.addEventListener) mq.addEventListener('change', onChange);
    else if (mq.addListener) mq.addListener(onChange);
  }
})();
