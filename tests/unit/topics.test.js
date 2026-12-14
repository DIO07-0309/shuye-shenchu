/* ============================================================
   书页深处 · tests/unit/topics.test.js
   时辰探索：预算、消耗、拒绝与样板内容。
   ============================================================ */
(function () {
  "use strict";

  const SY = window.SY;
  const withMemoryStorage = SY.testHelpers.withMemoryStorage;

  /* 换上周目状态，结束后恢复；配合内存存储，避免污染真实存档。 */
  function withState(run) {
    const previous = SY.state.current();
    SY.state.replace(SY.state.create());
    try {
      run(SY.state.current());
    } finally {
      SY.state.replace(previous);
    }
  }

  SY.tests.suite("时辰：预算、消耗与拒绝", function () {
    withMemoryStorage(function () {
      const state = SY.state.create();
      const gate = SY.gateById("iliad");
      SY.tests.equal(SY.topics.remaining(state, gate), 3, "默认三个时辰");
      SY.topics.visit(state, gate, gate.topics[0].id);
      SY.tests.equal(SY.topics.remaining(state, gate), 2, "提问消耗时辰");
      SY.tests.equal(SY.topics.available(state, gate).length, gate.topics.length - 1,
        "已问话题不再出现");
      SY.topics.visit(state, gate, gate.topics[1].id);
      SY.topics.visit(state, gate, gate.topics[2].id);
      SY.tests.equal(SY.topics.visit(state, gate, gate.topics[3].id), null, "时辰用尽后拒绝");
    });
  });

  SY.tests.suite("时辰：自定义预算、旗帜与重复提问", function () {
    withMemoryStorage(function () {
      const state = SY.state.create();
      const gate = {
        id: "probe-gate",
        timeBudget: 5,
        topics: [
          { id: "a", label: "甲", text: "甲的话题" },
          { id: "b", label: "乙", text: "乙的话题", setsFlag: "knows-b" },
        ],
      };
      SY.tests.equal(SY.topics.budget(gate), 5, "门的预算优先");
      SY.tests.equal(SY.topics.budget({ topics: [] }), 3, "没有预算时用默认值");
      SY.tests.equal(SY.topics.visit(state, gate, "missing"), null, "未知话题拒绝");
      const visited = SY.topics.visit(state, gate, "b");
      SY.tests.equal(visited.id, "b", "返回访问的话题");
      SY.tests.equal(state.flags["knows-b"], true, "话题旗帜写入状态");
      SY.tests.equal(SY.topics.visit(state, gate, "b"), null, "同一话题不重复消耗");
      SY.tests.equal(SY.topics.remaining(state, gate), 4, "重复提问不扣时辰");
    });
  });

  SY.tests.suite("时辰：七门各有五个完整话题", function () {
    SY.catalog.gates.forEach(function (gate) {
      const gateId = gate.id;
      SY.tests.equal(gate.topics.length, 5, gateId + " 应有五个话题");
      const ids = gate.topics.map(function (topic) {
        return topic.id;
      });
      const uniqueIds = ids.filter(function (id, index) {
        return ids.indexOf(id) === index;
      });
      SY.tests.equal(uniqueIds.length, ids.length, gateId + " 话题编号唯一");
      gate.topics.forEach(function (topic) {
        SY.tests.assert(topic.label, gateId + " 话题应有标签：" + topic.id);
        SY.tests.assert(topic.text.length >= 80 && topic.text.length <= 150,
          gateId + " 话题正文应为 80–150 字：" + topic.id + "（" + topic.text.length + "）");
        SY.tests.assert(topic.quote && topic.quote.text && topic.quote.source,
          gateId + " 话题应留下有出处的摘句：" + topic.id);
      });
    });
  });

  SY.tests.suite("时辰：新周目标记上次未及的话题", function () {
    withMemoryStorage(function () {
      withState(function (state) {
        const gate = SY.gateById("iliad");
        SY.topics.visit(state, gate, gate.topics[0].id);
        SY.topics.visit(state, gate, gate.topics[1].id);
        SY.state.beginNewRun();
        const next = SY.state.current();

        SY.tests.equal(next.lastRunTopics.iliad.length, 2, "快照上次问过的话题");
        const missed = SY.topics.missedLastRun(next, gate);
        SY.tests.equal(missed.length, gate.topics.length - 2, "上次未及的话题数");
        SY.tests.equal(missed.indexOf(gate.topics[0].id), -1, "问过的话题不算未及");

        SY.router.go("gate", { gateId: "iliad" });
        document.querySelector(".gate-intro .btn").click();
        SY.tests.equal(document.querySelectorAll(".topic__missed").length,
          gate.topics.length - 2, "界面只给上次未及的话题加标签");

        next.lastRunTopics = {};
        SY.router.go("gate", { gateId: "iliad" });
        document.querySelector(".gate-intro .btn").click();
        SY.tests.equal(document.querySelectorAll(".topic__missed").length, 0,
          "没有快照时不加标签");
      });
    });
  });
})();
