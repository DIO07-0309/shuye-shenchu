/* ============================================================
   书页深处 · tests/unit/state.test.js
   状态模型 v2：默认形状、v1 存档迁移、未知字段保留。
   ============================================================ */
(function () {
  "use strict";

  const SY = window.SY;

  /* v1 存档样例的唯一来源：tests/fixtures/state-v1.js。
     file:// 下浏览器不能 fetch 本地 JSON，因此样例以脚本形式加载。 */
  const V1_SAVE = SY.fixtures.stateV1;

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
    SY.tests.equal(migrated.companion.memory.length, 0, "补上同伴记忆默认值");
    SY.tests.equal(Object.keys(migrated.lastRunTopics).length, 0, "补上上次话题快照默认值");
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

  SY.tests.suite("状态迁移：上次话题快照与同伴记忆", function () {
    const withSnapshot = Object.assign({}, V1_SAVE, {
      lastRunTopics: { iliad: ["dawn", "honor"], broken: "x" },
      companion: { bond: 1, memory: [{ gateId: "iliad", verdict: "旧判词", tier: "warm" }] },
    });
    const migrated = SY.state.migrate(withSnapshot);
    SY.tests.equal(migrated.lastRunTopics.iliad.join(","), "dawn,honor", "快照保留");
    SY.tests.equal(migrated.lastRunTopics.broken, undefined, "非数组快照被丢弃");
    SY.tests.equal(migrated.companion.memory[0].verdict, "旧判词", "旧同伴记忆保留");

    const broken = Object.assign({}, V1_SAVE, { companion: { memory: "x" } });
    SY.tests.equal(SY.state.migrate(broken).companion.memory.length, 0,
      "损坏的记忆退回空数组");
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
