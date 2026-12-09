/* ============================================================
   书页深处 · js/core/storage.js
   localStorage 封装：禁用或无痕模式下静默降级。
   ============================================================ */
(function () {
  "use strict";

  const SY = (window.SY = window.SY || {});

  function read(key) {
    try {
      return window.localStorage.getItem(key);
    } catch (error) {
      return null;
    }
  }

  function write(key, value) {
    try {
      window.localStorage.setItem(key, value);
    } catch (error) {
      /* 无痕模式或 file:// 禁用存储时，游戏继续运行，只是不保存。 */
    }
  }

  SY.storage = { read: read, write: write };
})();
