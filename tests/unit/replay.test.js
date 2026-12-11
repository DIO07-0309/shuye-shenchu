/* ============================================================
   书页深处 · tests/unit/replay.test.js
   回忆重演：存档挂起、判词历史、沙盒生命周期与忘却裁剪。
   ============================================================ */
(function () {
  "use strict";

  const SY = window.SY;
  const STORAGE_KEY = "shuye-progress-v1";

  /* 测试后把真实存档写回去，避免污染后续套件。 */
  function restoreSave(snapshot) {
    SY.storage.write(STORAGE_KEY, snapshot || "");
    SY.state.load();
  }

  function makeEntry(gateId, title, stamp) {
    return {
      gateId: gateId,
      title: title,
      text: "",
      choices: [],
      stakeChoice: null,
      interactionSummary: "",
      finishedAt: stamp,
    };
  }

  SY.tests.suite("回忆重演 · 存档挂起与恢复", function () {
    const snapshot = SY.storage.read(STORAGE_KEY);
    const probe = SY.state.create();
    probe.marks.tragedy = 9;
    SY.state.suspendSave(true);
    SY.state.save(probe);
    SY.tests.equal(SY.storage.read(STORAGE_KEY), snapshot, "挂起期间不写盘");
    SY.state.suspendSave(false);
    SY.state.save(probe);
    SY.tests.assert(SY.storage.read(STORAGE_KEY) !== snapshot, "解除后恢复写盘");
    restoreSave(snapshot);
  });

  SY.tests.suite("回忆重演 · 旧档归一化", function () {
    const migrated = SY.state.migrate({ version: 2, marks: { tragedy: 1 } });
    SY.tests.assert(Array.isArray(migrated.verdictHistory), "缺失字段补为空数组");
    const bad = SY.state.migrate({ version: 2, verdictHistory: "不是数组" });
    SY.tests.equal(bad.verdictHistory.length, 0, "非法字段归一化");
  });

  SY.tests.suite("回忆重演 · 周目与重置", function () {
    const snapshot = SY.storage.read(STORAGE_KEY);
    const state = SY.state.current();
    state.verdictHistory = [makeEntry("iliad", "旧判词", 1)];
    SY.state.beginNewRun(null);
    SY.tests.equal(SY.state.current().verdictHistory.length, 1, "跨周目保留判词历史");
    SY.state.reset();
    SY.tests.equal(SY.state.current().verdictHistory.length, 0, "重新开始时清空");
    restoreSave(snapshot);
  });
})();
