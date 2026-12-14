/* ============================================================
   书页深处 · tests/helpers.js
   测试共用的浏览器小工具：内存存储替身。
   ============================================================ */
(function () {
  "use strict";

  const SY = (window.SY = window.SY || {});

  /* 机制结算会写入存档，测试期间换成内存存储，避免污染真实存档。 */
  function withMemoryStorage(run) {
    const previousStorage = SY.storage;
    const memory = {};
    SY.storage = {
      read: function (key) {
        return Object.prototype.hasOwnProperty.call(memory, key) ? memory[key] : null;
      },
      write: function (key, value) {
        memory[key] = value;
      },
    };
    try {
      run();
    } finally {
      SY.storage = previousStorage;
    }
  }

  SY.testHelpers = {
    withMemoryStorage: withMemoryStorage,
  };
})();
