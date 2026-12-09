/* ============================================================
   书页深处 · js/systems/marks.js
   印记系统：在状态上累加、按分值排序与最高印记。
   印记的定义在 js/data/catalog.js 的 SY.catalog.marks 中。
   ============================================================ */
(function () {
  "use strict";

  const SY = (window.SY = window.SY || {});

  function add(state, marks) {
    Object.keys(marks || {}).forEach(function (markId) {
      if (typeof state.marks[markId] === "number") {
        state.marks[markId] += marks[markId];
      }
    });
  }

  function entries(state) {
    return SY.catalog.marks.map(function (mark) {
      return { mark: mark, value: state.marks[mark.id] || 0 };
    }).sort(function (a, b) {
      return b.value - a.value;
    });
  }

  function dominant(state) {
    return entries(state)[0];
  }

  SY.marks = {
    add: add,
    entries: entries,
    dominant: dominant,
  };
})();
