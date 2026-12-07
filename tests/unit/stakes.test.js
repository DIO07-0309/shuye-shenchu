/* ============================================================
   书页深处 · tests/unit/stakes.test.js
   代价抉择：待抉择、记录、旗帜、印记、关系与不可重复。
   ============================================================ */
(function () {
  "use strict";

  const SY = window.SY;

  /* 抉择会写入存档，测试期间换成内存存储，避免污染真实存档。 */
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

  function probeGate(id, options) {
    return {
      id: id,
      rounds: [{}, {}, {}],
      stake: { title: "试炼", prompt: "试验的抉择", options: options },
    };
  }

  SY.tests.suite("代价：计划验收片段", function () {
    withMemoryStorage(function () {
      const state = SY.state.create();
      const gate = SY.gateById("thucydides");
      SY.tests.equal(SY.stakes.pending(state, gate).title, gate.stake.title, "初始待抉择");
      const option = SY.stakes.resolve(state, gate, gate.stake.options[1].id);
      SY.tests.equal(option.id, gate.stake.options[1].id, "返回所选选项");
      SY.tests.equal(state.gates.thucydides.stakeChoice, gate.stake.options[1].id, "记录抉择");
      SY.tests.equal(state.flags[gate.stake.options[1].flag], true, "写入旗帜");
      SY.tests.equal(SY.stakes.pending(state, gate), null, "不可重复抉择");
      SY.tests.equal(SY.stakes.resolve(state, gate, gate.stake.options[0].id), null,
        "拒绝二次抉择");
    });
  });

  SY.tests.suite("代价：应用印记与门内关系", function () {
    withMemoryStorage(function () {
      const state = SY.state.create();
      const gate = probeGate("probe-stake", [
        {
          id: "a", label: "甲", cost: "失去甲", flag: "flag-a", bond: 2,
          marks: { tragedy: 2 }, reply: ["甲的回音"],
        },
        {
          id: "b", label: "乙", cost: "失去乙", flag: "flag-b", bond: -1,
          marks: { contract: 1 }, reply: ["乙的回音"],
        },
      ]);
      const option = SY.stakes.resolve(state, gate, "a");
      SY.tests.equal(option.label, "甲", "返回选项内容");
      SY.tests.equal(state.marks.tragedy, 2, "印记写入状态");
      SY.tests.equal(state.marks.contract, 0, "未选选项的印记不写入");
      SY.tests.equal(SY.state.gateRecord(gate.id, state).bond, 2, "关系值累加");
      SY.tests.equal(state.flags["flag-a"], true, "旗帜写入状态");
      SY.tests.equal(state.flags["flag-b"], undefined, "未选选项的旗帜不写入");
    });
  });

  SY.tests.suite("代价：关系值限制在 -3..3", function () {
    withMemoryStorage(function () {
      const state = SY.state.create();
      const high = probeGate("probe-high", [
        { id: "up", label: "上", cost: "代价", bond: 5, marks: {}, reply: [] },
      ]);
      SY.stakes.resolve(state, high, "up");
      SY.tests.equal(SY.state.gateRecord("probe-high", state).bond, 3, "关系值上限为 3");

      const low = probeGate("probe-low", [
        { id: "down", label: "下", cost: "代价", bond: -5, marks: {}, reply: [] },
      ]);
      SY.stakes.resolve(state, low, "down");
      SY.tests.equal(SY.state.gateRecord("probe-low", state).bond, -3, "关系值下限为 -3");
    });
  });

  SY.tests.suite("代价：在已有关系值上累加后仍受限", function () {
    withMemoryStorage(function () {
      const state = SY.state.create();
      const gate = probeGate("probe-accumulate", [
        { id: "only", label: "唯一", cost: "代价", bond: 1, marks: {}, reply: [] },
      ]);
      SY.state.gateRecord(gate.id, state).bond = 3;
      SY.stakes.resolve(state, gate, "only");
      SY.tests.equal(SY.state.gateRecord(gate.id, state).bond, 3, "已有关系值上累加仍受限");
    });
  });

  SY.tests.suite("代价：没有代价的门与未知选项", function () {
    withMemoryStorage(function () {
      const state = SY.state.create();
      const plainGate = { id: "probe-plain", rounds: [{}, {}, {}] };
      SY.tests.equal(SY.stakes.pending(state, plainGate), null, "无代价的门没有待抉择");
      SY.tests.equal(SY.stakes.resolve(state, plainGate, "anything"), null, "无代价的门拒绝抉择");

      const gate = probeGate("probe-unknown", [
        { id: "real", label: "真", cost: "代价", bond: 0, marks: {}, reply: [] },
      ]);
      SY.tests.equal(SY.stakes.resolve(state, gate, "missing"), null, "未知选项拒绝");
      SY.tests.equal(SY.state.gateRecord(gate.id, state).stakeChoice, null, "拒绝时不记录抉择");
      SY.tests.equal(SY.stakes.pending(state, gate).title, "试炼", "拒绝后仍待抉择");
    });
  });

  SY.tests.suite("代价：两门样板的代价内容完整", function () {
    ["iliad", "thucydides"].forEach(function (gateId) {
      const gate = SY.gateById(gateId);
      SY.tests.assert(gate.stake, gateId + " 应有代价抉择");
      SY.tests.assert(gate.stake.title, gateId + " 代价应有标题");
      SY.tests.assert(gate.stake.prompt, gateId + " 代价应有情境");
      SY.tests.equal(gate.stake.options.length, 2, gateId + " 代价应有两个选项");

      const ids = gate.stake.options.map(function (option) {
        return option.id;
      });
      const uniqueIds = ids.filter(function (id, index) {
        return ids.indexOf(id) === index;
      });
      SY.tests.equal(uniqueIds.length, ids.length, gateId + " 选项编号唯一");

      gate.stake.options.forEach(function (option) {
        SY.tests.assert(option.label, gateId + " 选项应有名称：" + option.id);
        SY.tests.assert(option.cost, gateId + " 选项应说明代价：" + option.id);
        SY.tests.assert(option.flag, gateId + " 选项应有旗帜：" + option.id);
        SY.tests.assert(Array.isArray(option.reply) && option.reply.length,
          gateId + " 选项应有回应：" + option.id);
        SY.tests.assert(typeof option.bond === "number",
          gateId + " 选项应有关系值：" + option.id);
        Object.keys(option.marks || {}).forEach(function (markId) {
          SY.tests.assert(SY.markById(markId), gateId + " 选项使用已知印记：" + markId);
        });
      });
    });
  });
})();
