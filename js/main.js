/* ============================================================
   书页深处 · main.js
   启动入口。
   ============================================================ */
(function () {
  "use strict";

  function boot() {
    window.SY.ui.boot();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
