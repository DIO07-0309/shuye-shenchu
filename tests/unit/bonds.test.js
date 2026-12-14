/* ============================================================
   书页深处 · tests/unit/bonds.test.js
   关系：门内关系值、同伴关系、档位、台词与界面接入。
   ============================================================ */
(function () {
  "use strict";

  const SY = window.SY;

  /* 界面测试会把状态换成临时状态；同时换掉存储，避免污染真实存档。 */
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

  SY.tests.suite("关系：计划验收片段", function () {
    const state = SY.state.create();
    SY.tests.equal(SY.bonds.adjust(state, "iliad", 5), 3, "关系上限为 3");
    SY.tests.equal(SY.bonds.adjust(state, "iliad", -9), -3, "关系下限为 -3");
    SY.tests.equal(SY.bonds.tier(-2), "cold", "冷淡档");
    SY.tests.equal(SY.bonds.tier(0), "neutral", "中性档");
    SY.tests.equal(SY.bonds.tier(2), "warm", "亲近档");
    SY.tests.equal(SY.bonds.companionAdjust(state, 1), 1, "同伴关系独立");
  });

  SY.tests.suite("关系：档位边界", function () {
    SY.tests.equal(SY.bonds.tier(-3), "cold", "-3 为冷淡");
    SY.tests.equal(SY.bonds.tier(-2), "cold", "-2 为冷淡");
    SY.tests.equal(SY.bonds.tier(-1), "neutral", "-1 为中性");
    SY.tests.equal(SY.bonds.tier(1), "neutral", "1 为中性");
    SY.tests.equal(SY.bonds.tier(2), "warm", "2 为亲近");
    SY.tests.equal(SY.bonds.tier(3), "warm", "3 为亲近");
  });

  SY.tests.suite("关系：累加且各门独立", function () {
    const state = SY.state.create();
    SY.tests.equal(SY.bonds.adjust(state, "iliad", 1), 1, "第一次累加");
    SY.tests.equal(SY.bonds.adjust(state, "iliad", 2), 3, "同一门继续累加");
    SY.tests.equal(SY.bonds.adjust(state, "thucydides", -1), -1, "另一门从零开始");
    SY.tests.equal(SY.state.gateRecord("iliad", state).bond, 3, "各门互不影响");
    SY.tests.equal(SY.bonds.adjust(state, "iliad", 0), 3, "零增量不改变关系");
  });

  SY.tests.suite("关系：同伴关系独立于门内关系", function () {
    const state = SY.state.create();
    SY.bonds.adjust(state, "iliad", 3);
    SY.tests.equal(state.companion.bond, 0, "门内关系不改变同伴关系");
    SY.tests.equal(SY.bonds.companionAdjust(state, -5), -3, "同伴关系下限为 -3");
    SY.tests.equal(SY.bonds.companionAdjust(state, 9), 3, "同伴关系上限为 3");
  });

  SY.tests.suite("关系：同伴台词随关系变化且至少六句", function () {
    const state = SY.state.create();
    const lines = {};
    [
      { bond: -2, label: "冷淡" },
      { bond: 0, label: "中性" },
      { bond: 2, label: "亲近" },
    ].forEach(function (sample) {
      state.companion.bond = sample.bond;
      [0, 1].forEach(function (seed) {
        state.gates = { probe: { choices: new Array(seed).fill({}), visitedTopics: [] } };
        const line = SY.bonds.companionLine(state);
        SY.tests.assert(typeof line === "string" && line.length > 0, sample.label + "档应有台词");
        lines[line] = true;
      });
    });
    SY.tests.equal(Object.keys(lines).length, 6, "同伴台词至少六句且同档内轮换");
  });

  SY.tests.suite("关系：门内选择写入关系，缺省为 0", function () {
    withState(function (state) {
      const gate = SY.gateById("iliad");
      const choice = gate.rounds[0].choices[1];
      SY.gates.choose(state, gate, choice);
      SY.tests.equal(SY.state.gateRecord("iliad", state).bond, choice.bond,
        "选择的关系值写入门记录");
      SY.tests.equal(state.companion.bond, choice.companion || 0, "同伴关系随选择变化");

      const plainGate = {
        id: "probe-plain",
        rounds: [{ choices: [{ id: "plain", text: "无关系" }] }],
      };
      SY.gates.choose(state, plainGate, plainGate.rounds[0].choices[0]);
      SY.tests.equal(SY.state.gateRecord("probe-plain", state).bond, 0, "缺省关系值为 0");
    });
  });

  SY.tests.suite("关系：代价的关系变化经由关系系统", function () {
    withState(function (state) {
      const gate = {
        id: "probe-stake-bond",
        rounds: [{}, {}, {}],
        stake: {
          title: "试炼",
          prompt: "试验的抉择",
          options: [
            { id: "a", label: "甲", cost: "代价", bond: 2, marks: {}, reply: [] },
          ],
        },
      };
      const originalAdjust = SY.bonds.adjust;
      const calls = [];
      SY.bonds.adjust = function (target, gateId, delta) {
        calls.push({ gateId: gateId, delta: delta });
        return originalAdjust(target, gateId, delta);
      };
      try {
        SY.stakes.resolve(state, gate, "a");
      } finally {
        SY.bonds.adjust = originalAdjust;
      }
      SY.tests.equal(calls.length, 1, "代价经由 SY.bonds.adjust 计算");
      SY.tests.equal(calls[0].gateId, gate.id, "关系系统收到门编号");
      SY.tests.equal(calls[0].delta, 2, "关系系统收到选项增量");
      SY.tests.equal(SY.state.gateRecord(gate.id, state).bond, 2, "代价的关系值生效");
    });
  });

  SY.tests.suite("关系：七门都有三档语气文本", function () {
    SY.catalog.gates.forEach(function (gate) {
      ["cold", "neutral", "warm"].forEach(function (tierName) {
        const line = gate.bondLines && gate.bondLines[tierName];
        SY.tests.assert(typeof line === "string" && line.length > 0,
          gate.id + " 应有 " + tierName + " 档语气");
      });
    });
  });

  SY.tests.suite("关系：样板门的选项都带关系值", function () {
    ["iliad", "descartes"].forEach(function (gateId) {
      const gate = SY.gateById(gateId);
      gate.rounds.forEach(function (round) {
        round.choices.forEach(function (choice) {
          SY.tests.assert(typeof choice.bond === "number",
            gateId + " 选项应带关系值：" + choice.id);
        });
      });
    });
  });

  SY.tests.suite("关系：判词之后追加语气段", function () {
    withState(function (state) {
      const gate = SY.gateById("iliad");
      const record = SY.state.gateRecord("iliad", state);
      record.round = gate.rounds.length;
      record.bond = 2;
      SY.router.go("gate", { gateId: "iliad" });
      document.querySelector(".gate-intro .btn").click();
      const tone = document.querySelector(".verdict__bond");
      SY.tests.assert(tone, "判词屏应有关系语气段");
      SY.tests.equal(tone.textContent, gate.bondLines.warm, "亲近档显示 warm 语气");
      SY.tests.assert(document.querySelector(".verdict__text"), "原有判词不被替换");
    });
  });

  SY.tests.suite("关系：门录显示同伴台词", function () {
    withState(function (state) {
      state.companion.bond = 2;
      SY.router.go("map");
      const line = document.querySelector(".companion-line");
      SY.tests.assert(line, "门录应有同伴台词");
      SY.tests.assert(line.textContent.indexOf("菲洛斯") !== -1, "台词署名菲洛斯");
      SY.tests.equal(line.querySelector(".companion-line__text").textContent,
        SY.bonds.companionLine(state), "台词来自 companionLine");
    });
  });

  SY.tests.suite("关系：过门写入同伴记忆", function () {
    withState(function (state) {
      const gate = SY.gateById("iliad");
      const record = SY.state.gateRecord("iliad", state);
      record.bond = 2;
      record.round = gate.rounds.length;
      SY.gates.complete(state, gate);

      SY.tests.equal(state.companion.memory.length, 1, "完成一门记一条");
      const entry = state.companion.memory[0];
      SY.tests.equal(entry.gateId, "iliad", "记忆记录门编号");
      SY.tests.equal(entry.verdict, SY.gates.verdict(state, gate).title, "记忆记录判词");
      SY.tests.equal(entry.tier, "warm", "记忆记录关系档位");
    });
  });

  SY.tests.suite("关系：同伴记忆最多五条且最新在末", function () {
    withState(function (state) {
      const gates = SY.catalog.gates.slice(0, 6);
      gates.forEach(function (gate) {
        SY.gates.complete(state, gate);
      });
      SY.tests.equal(state.companion.memory.length, 5, "最多保留五条");
      SY.tests.equal(state.companion.memory[4].gateId, gates[5].id, "最新一条在末尾");
      SY.tests.equal(state.companion.memory[0].gateId, gates[1].id, "最旧一条被挤掉");
      SY.gates.complete(state, gates[0]);
      SY.tests.equal(state.companion.memory.length, 5, "重进已完成的门不重复记录");
    });
  });

  SY.tests.suite("关系：同伴用最近一条记忆多说一句", function () {
    const state = SY.state.create();
    state.companion.memory = [{ gateId: "iliad", verdict: "甲", tier: "neutral" }];
    const lines = [];
    for (let count = 0; count < 3; count += 1) {
      state.gates = { probe: { choices: new Array(count).fill({}), visitedTopics: [] } };
      lines.push(SY.bonds.companionLine(state));
    }
    SY.tests.assert(lines.indexOf("「你在《伊利亚特》留下的判词，我还记得。」") !== -1,
      "记忆提供额外一句台词");
  });
})();
