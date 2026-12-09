/* ============================================================
   书页深处 · tests/unit/state.test.js
   状态模型 v2：默认形状、v1 存档迁移、未知字段保留。
   ============================================================ */
(function () {
  "use strict";

  const SY = window.SY;

  /* 与 tests/fixtures/state-v1.json 是同一份 v1 存档样例。
     file:// 下浏览器不能 fetch 本地 JSON，因此在此内联。 */
  const V1_SAVE = {
    marks: { tragedy: 4, power: 3, reason: 1, contract: 2, critique: 0, beauty: 1 },
    flags: { "honor-first": true, "finite-action": true, "community-first": true },
    quotes: [
      {
        id: "iliad:honor",
        text: "我母亲、银脚的忒提斯对我说过两种命运：一种是我留在这里围困特洛伊城，就失去返乡的机会，但名声不朽；另一种是我返回家乡，就失去美名，但寿命长久，死亡不会很快降临。",
        source: "《伊利亚特》第 9 卷（阿喀琉斯自述，大意）",
        gate: "伊利亚特"
      },
      {
        id: "iliad:finite",
        text: "人类如树叶：有的荣华，有的枯落。",
        source: "《伊利亚特》第 6 卷（格劳科斯语，大意）",
        gate: "伊利亚特"
      },
      {
        id: "iliad:community",
        text: "最好的征兆只有一个：为保卫祖国而战。",
        source: "《伊利亚特》第 12 卷（赫克托耳语）",
        gate: "伊利亚特"
      }
    ],
    gates: {
      iliad: {
        status: "done",
        round: 3,
        choices: [
          {
            round: 0,
            choiceId: "honor",
            text: "怒得有理。荣誉是英雄的全部，被夺走荣誉的人有资格愤怒。",
            note: "我认为阿喀琉斯的愤怒首先是荣誉受损的正当回应。"
          },
          {
            round: 1,
            choiceId: "finite",
            text: "愤怒可以理解，但你把愤怒当成了逃避。真正难的，是在有限里仍然选择行动。",
            note: "我理解愤怒，但认为英雄的难处在于明知有限仍然行动。"
          },
          {
            round: 2,
            choiceId: "community",
            text: "先别谈命运。回营去吧，赫克托耳正在烧你们的船。个人的荣誉，比整支军队的存亡更重要吗？",
            note: "我劝阿喀琉斯把军队的存亡放在个人荣誉之前。"
          }
        ],
        verdict: "与命运对饮的人"
      },
      thucydides: { status: "open", round: 0, choices: [] }
    },
    endingsSeen: ["tragedy"],
    startedAt: 1765000000000
  };

  SY.tests.suite("状态迁移：v1 存档升级到 v2", function () {
    const migrated = SY.state.migrate(V1_SAVE);
    SY.tests.equal(migrated.version, 2, "迁移后版本为 2");
    SY.tests.equal(migrated.marks.tragedy, V1_SAVE.marks.tragedy, "印记不丢失");
    SY.tests.equal(migrated.gates.iliad.status, "done", "门的进度不丢失");
    SY.tests.equal(migrated.gates.iliad.bond, 0, "补上关系默认值");
    SY.tests.equal(migrated.gates.iliad.visitedTopics.length, 0, "补上时辰默认值");
    SY.tests.equal(migrated.gates.iliad.stakeChoice, null, "补上代价默认值");
    SY.tests.equal(migrated.gates.iliad.interaction, null, "补上签名机制默认值");
    SY.tests.equal(migrated.companion.bond, 0, "补上同伴默认值");
    SY.tests.equal(migrated.carry, null, "补上周目继承默认值");
    SY.tests.equal(migrated.settings.sound, false, "补上声音设置默认值");
    SY.tests.equal(migrated.quotes.length, V1_SAVE.quotes.length, "摘句不丢失");
    SY.tests.equal(migrated.endingsSeen.length, V1_SAVE.endingsSeen.length, "结局收集不丢失");
    SY.tests.equal(migrated.flags["honor-first"], true, "旗帜不丢失");
    SY.tests.equal(migrated.startedAt, V1_SAVE.startedAt, "开局时间不丢失");
  });

  SY.tests.suite("状态迁移：未知字段与已有 v2 字段", function () {
    const withFuture = Object.assign({}, V1_SAVE, { futureField: { keep: true } });
    SY.tests.equal(SY.state.migrate(withFuture).futureField.keep, true, "未知字段被保留");

    const v2Gate = {
      status: "open",
      bond: 2,
      visitedTopics: ["dawn"],
      stakeChoice: "x",
      futureGateField: 7
    };
    const withV2 = Object.assign({}, V1_SAVE, {
      gates: { iliad: v2Gate },
      carry: { thought: "tragedy" },
      settings: { sound: true }
    });
    const migrated = SY.state.migrate(withV2);
    SY.tests.equal(migrated.gates.iliad.bond, 2, "已有关系值不被清零");
    SY.tests.equal(migrated.gates.iliad.visitedTopics[0], "dawn", "已访问时辰被保留");
    SY.tests.equal(migrated.gates.iliad.futureGateField, 7, "门记录中的未知字段被保留");
    SY.tests.equal(migrated.carry.thought, "tragedy", "周目继承被保留");
    SY.tests.equal(migrated.settings.sound, true, "已有的声音偏好被保留");
  });

  SY.tests.suite("状态读写：load 迁移旧存档", function () {
    const realStorage = SY.storage;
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
      memory["shuye-progress-v1"] = JSON.stringify(V1_SAVE);
      SY.state.load();
      SY.tests.equal(SY.state.current().version, 2, "load 会迁移旧存档");
      SY.tests.equal(SY.state.current().gates.iliad.status, "done", "load 后门进度仍在");
    } finally {
      SY.storage = realStorage;
      SY.state.load();
    }
  });

  SY.tests.suite("状态默认值：create 与 gateRecord", function () {
    const fresh = SY.state.create();
    SY.tests.equal(fresh.version, 2, "新状态版本为 2");
    SY.tests.equal(fresh.thoughts.unlocked.length, 0, "新状态没有思想卡");
    SY.tests.equal(fresh.companion.memory.length, 0, "新状态同伴记忆为空");
    SY.tests.equal(fresh.settings.sound, false, "新状态声音默认关闭");
    SY.tests.assert(SY.catalog.marks.every(function (mark) {
      return fresh.marks[mark.id] === 0;
    }), "六枚印记从零开始");

    SY.state.replace(fresh);
    const first = SY.state.gateRecord("iliad");
    const second = SY.state.gateRecord("iliad");
    SY.tests.equal(first, second, "gateRecord 对同一门返回同一对象");
    SY.tests.equal(first.status, "open", "默认门状态为 open");
    SY.tests.equal(first.bond, 0, "默认关系值为 0");
    SY.tests.equal(first.visitedTopics.length, 0, "默认没有访问过时辰");
    SY.tests.equal(first.stakeChoice, null, "默认代价抉择为空");
    SY.tests.equal(first.interaction, null, "默认签名机制为空");
  });

  SY.tests.suite("状态重置：缺失设置时补回默认值", function () {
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
    try {
      const state = SY.state.create();
      state.settings = {};
      state.flags["kept"] = true;
      SY.state.replace(state);
      SY.state.reset();
      SY.tests.equal(SY.state.current().settings.sound, false, "缺失的声音设置补回默认");
      SY.tests.equal(SY.state.current().flags["kept"], undefined, "进度仍然清空");
    } finally {
      SY.storage = previousStorage;
      SY.state.replace(previousState);
    }
  });
})();
