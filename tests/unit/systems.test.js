/* ============================================================
   书页深处 · tests/unit/systems.test.js
   系统层：条件、印记与门的进度。
   ============================================================ */
(function () {
  "use strict";

  const SY = window.SY;

  /* 门的进度统一由 SY.state.gateRecord 保管，因此测试期间把待测状态
     设为当前状态，并替换存储，结束后恢复，避免污染真实存档。 */
  function withState(run) {
    const previousState = SY.state.current();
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
    const state = SY.state.create();
    SY.state.replace(state);
    try {
      run(state);
    } finally {
      SY.state.replace(previousState);
      SY.storage = previousStorage;
    }
  }

  SY.tests.suite("系统层：计划验收片段", function () {
    withState(function (state) {
      SY.marks.add(state, { tragedy: 2, power: 1 });
      SY.tests.equal(state.marks.tragedy, 2, "印记累加");
      SY.tests.equal(SY.marks.dominant(state).mark.id, "tragedy", "最高印记");
      SY.tests.equal(SY.requirements.met({ marks: { tragedy: 2 } }, state), true, "印记条件");
      SY.tests.equal(SY.requirements.met({ flags: ["x"] }, state), false, "旗帜条件");
      const gate = SY.gateById("iliad");
      SY.gates.choose(state, gate, gate.rounds[0].choices[0]);
      SY.tests.equal(SY.gates.record(state, "iliad").round, 1, "选择推进轮次");
      SY.tests.equal(state.quotes.length, 1, "摘句入库");
    });
  });

  SY.tests.suite("条件：requires 的旗帜与印记", function () {
    const state = SY.state.create();
    state.marks.tragedy = 2;
    state.flags.visited = true;
    SY.tests.equal(SY.requirements.met(null, state), true, "没有条件时总是满足");
    SY.tests.equal(SY.requirements.met({ marks: { tragedy: 2 } }, state), true, "印记达到门槛");
    SY.tests.equal(SY.requirements.met({ marks: { tragedy: 3 } }, state), false, "印记不足时不满足");
    SY.tests.equal(SY.requirements.met({ flags: ["visited"] }, state), true, "旗帜为真时满足");
    SY.tests.equal(SY.requirements.met({ flags: ["unknown"] }, state), false, "缺少旗帜时不满足");
    SY.tests.equal(SY.requirements.met({ flags: ["visited"], marks: { tragedy: 2 } }, state), true,
      "多个条件同时满足");
  });

  SY.tests.suite("印记：累加、排序与最高印记", function () {
    const state = SY.state.create();
    SY.marks.add(state, { tragedy: 2, power: 1 });
    SY.marks.add(state, { tragedy: 1 });
    SY.tests.equal(state.marks.tragedy, 3, "印记累加");
    SY.tests.equal(state.marks.power, 1, "其他印记不受影响");
    SY.marks.add(state, { unknown: 5 });
    SY.tests.equal(state.marks.unknown, undefined, "未知印记不写入状态");

    const entries = SY.marks.entries(state);
    SY.tests.equal(entries.length, SY.catalog.marks.length, "每个印记都有一条记录");
    SY.tests.equal(entries[0].mark.id, "tragedy", "按分值降序");
    SY.tests.equal(entries[0].value, 3, "记录携带分值");
    SY.tests.equal(SY.marks.dominant(state).mark.id, "tragedy", "最高印记");
  });

  SY.tests.suite("门：选择推进轮次并收下摘句", function () {
    withState(function (state) {
      const gate = SY.gateById("iliad");
      const choice = gate.rounds[0].choices[0];
      SY.gates.choose(state, gate, choice);
      const record = SY.gates.record(state, "iliad");
      SY.tests.equal(record.round, 1, "选择推进轮次");
      SY.tests.equal(record.choices.length, 1, "记录本次选择");
      SY.tests.equal(record.choices[0].choiceId, choice.id, "记录选项编号");
      SY.tests.equal(state.quotes.length, 1, "摘句入库");
      SY.tests.equal(state.flags[choice.flag], true, "选项旗帜写入状态");
    });
  });

  SY.tests.suite("门：解锁规则", function () {
    withState(function (state) {
      const first = SY.gateById("iliad");
      const second = SY.gateById("thucydides");
      const hidden = SY.gateById("schiller");
      SY.tests.equal(SY.gates.unlocked(state, first), true, "第一门默认开启");
      SY.tests.equal(SY.gates.unlocked(state, second), false, "前一门未过时后一门锁定");

      SY.gates.record(state, first.id).status = "done";
      SY.tests.equal(SY.gates.unlocked(state, second), true, "前一门完成后解锁");
      SY.tests.equal(SY.gates.completedMainCount(state), 1, "统计已过正门");

      SY.tests.equal(SY.gates.unlocked(state, hidden), false, "隐藏门需要审美与门数");
      state.marks.beauty = 3;
      SY.tests.equal(SY.gates.unlocked(state, hidden), false, "仅审美仍不足三门");
      SY.mainGates().slice(1, 3).forEach(function (gate) {
        SY.gates.record(state, gate.id).status = "done";
      });
      SY.tests.equal(SY.gates.completedMainCount(state), 3, "三门已过");
      SY.tests.equal(SY.gates.unlocked(state, hidden), true, "审美足够且三门已过后显现");
    });
  });

  SY.tests.suite("门：可见选项与回响台词", function () {
    const state = SY.state.create();
    const round = {
      choices: [
        { id: "plain", text: "平常选项" },
        { id: "echo", text: "回响选项", requires: { flags: ["spoken"] } },
      ],
      echoLines: [
        { text: "你曾说过的话", requires: { flags: ["spoken"] } },
        { text: "无关的回响" },
      ],
    };
    SY.tests.equal(SY.gates.visibleChoices(state, round).length, 1, "条件不足时隐藏选项");
    SY.tests.equal(SY.gates.visibleLines(state, round).length, 1, "条件不足时隐藏回响");
    state.flags.spoken = true;
    SY.tests.equal(SY.gates.visibleChoices(state, round).length, 2, "条件满足后显示选项");
    SY.tests.equal(SY.gates.visibleLines(state, round)[0], "你曾说过的话", "回响按条件返回文本");
  });

  SY.tests.suite("门：判词与结门", function () {
    withState(function (state) {
      const gate = {
        id: "probe-gate",
        verdicts: [
          { title: "甲判词", text: "甲", requires: { marks: { tragedy: 5 } } },
          { title: "乙判词", text: "乙", requires: { marks: { power: 1 } } },
        ],
        verdict: { title: "默认判词", text: "默认" },
      };
      SY.tests.equal(SY.gates.verdict(state, gate).title, "默认判词", "无匹配时用默认判词");
      state.marks.power = 1;
      SY.tests.equal(SY.gates.verdict(state, gate).title, "乙判词", "取第一个满足的判词");
      state.marks.tragedy = 5;
      SY.tests.equal(SY.gates.verdict(state, gate).title, "甲判词", "按顺序取第一个满足的判词");

      SY.gates.complete(state, gate);
      const record = SY.gates.record(state, "probe-gate");
      SY.tests.equal(record.status, "done", "结门后状态为完成");
      SY.tests.equal(record.verdict, "甲判词", "结门时写入判词标题");
    });
  });

  SY.tests.suite("门：游离状态只写入自身", function () {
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
      const currentState = SY.state.current();
      const snapshot = JSON.stringify(currentState);
      const detached = SY.state.create();
      const gate = SY.gateById("iliad");
      SY.gates.choose(detached, gate, gate.rounds[0].choices[0]);
      SY.gates.complete(detached, gate);
      SY.tests.equal(detached.gates.iliad.round, 1, "轮次记在传入状态上");
      SY.tests.equal(detached.gates.iliad.status, "done", "结门记在传入状态上");
      SY.tests.equal(JSON.stringify(currentState), snapshot, "当前状态不受影响");
    } finally {
      SY.storage = previousStorage;
    }
  });

  SY.tests.suite("结局：同一结局不重复计数", function () {
    withState(function (state) {
      SY.state.recordEnding("tragedy", state);
      SY.state.recordEnding("tragedy", state);
      SY.tests.equal(state.endingsSeen.length, 1, "重复结局只记一次");
    });
  });

  SY.tests.suite("门：重进已完成的机制显示摘要与印记", function () {
    withState(function (state) {
      const gate = SY.gateById("iliad");
      SY.state.gateRecord("iliad", state).interaction = {
        type: gate.interaction.type,
        summary: "天平已定",
        result: { marks: { tragedy: 2, power: 1 } },
      };
      SY.router.go("gate", { gateId: "iliad" });
      const summary = document.querySelector(".gate-intro__interaction");
      SY.tests.assert(summary && summary.textContent.indexOf("天平已定") !== -1,
        "显示机制摘要");
      const chips = document.querySelectorAll(".gate-intro__marks .mark-chip");
      SY.tests.equal(chips.length, 2, "每个印记一枚筹码");
      SY.tests.equal(chips[0].textContent, "悲剧·命运 +2", "筹码带印记名与分值");
    });
  });

  SY.tests.suite("门：重进机制的空结果不显示筹码", function () {
    withState(function (state) {
      const gate = SY.gateById("iliad");
      const record = SY.state.gateRecord("iliad", state);
      record.interaction = { type: gate.interaction.type, summary: "空结果", result: {} };
      SY.router.go("gate", { gateId: "iliad" });
      SY.tests.assert(document.querySelector(".gate-intro__interaction"), "摘要仍然显示");
      SY.tests.equal(document.querySelectorAll(".gate-intro__marks .mark-chip").length,
        0, "空结果没有筹码");

      record.interaction = { summary: "没有结果字段" };
      SY.router.go("gate", { gateId: "iliad" });
      SY.tests.equal(document.querySelectorAll(".gate-intro__marks .mark-chip").length,
        0, "缺少结果字段也不抛错");
    });
  });
})();
