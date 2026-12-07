/* ============================================================
   书页深处 · js/systems/marks.js
   印记：在状态上累加、按分值排序与最高印记。
   印记的定义在 js/data/catalog.js 的 SY.marks 数组中。
   ============================================================ */
(function () {
  "use strict";

  const SY = (window.SY = window.SY || {});
  const registry = (SY.marks = SY.marks || []);

  function add(state, marks) {
    Object.keys(marks || {}).forEach(function (markId) {
      if (typeof state.marks[markId] === "number") {
        state.marks[markId] += marks[markId];
      }
    });
  }

  function entries(state) {
    return registry.map(function (mark) {
      return { mark: mark, value: state.marks[mark.id] || 0 };
    }).sort(function (a, b) {
      return b.value - a.value;
    });
  }

  function dominant(state) {
    return entries(state)[0];
  }

  registry.add = add;
  registry.entries = entries;
  registry.dominant = dominant;
})();
