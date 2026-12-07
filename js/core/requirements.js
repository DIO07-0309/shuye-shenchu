/* ============================================================
   书页深处 · js/core/requirements.js
   条件判断：一条 requires 描述是否被给定状态满足。
   ============================================================ */
(function () {
  "use strict";

  const SY = (window.SY = window.SY || {});

  function met(requires, state) {
    if (!requires) {
      return true;
    }
    const flagsOk = (requires.flags || []).every(function (flag) {
      return Boolean(state.flags[flag]);
    });
    const marksOk = Object.keys(requires.marks || {}).every(function (markId) {
      return state.marks[markId] >= requires.marks[markId];
    });
    return flagsOk && marksOk;
  }

  SY.requirements = { met: met };
})();
