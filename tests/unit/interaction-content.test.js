/* ============================================================
   书页深处 · tests/unit/interaction-content.test.js
   机制内容完整性：七门都有机制、类型均已注册、必填字段齐全，
   结果旗帜在判词或尾声中留下文字落点。
   ============================================================ */
(function () {
  "use strict";

  const SY = window.SY;

  /* ---------- 通用断言 ---------- */

  function assertText(value, message) {
    SY.tests.assert(typeof value === "string" && value.trim().length > 0, message);
  }

  function assertUnique(values, message) {
    const unique = values.filter(function (value, index) {
      return values.indexOf(value) === index;
    });
    SY.tests.equal(unique.length, values.length, message);
  }

  function assertMarks(marks, message) {
    SY.tests.assert(marks && typeof marks === "object", message + "：应有印记对象");
    const ids = Object.keys(marks);
    SY.tests.assert(ids.length > 0, message + "：印记不应为空");
    ids.forEach(function (markId) {
      SY.tests.assert(SY.markById(markId), message + "：使用已知印记 " + markId);
      SY.tests.assert(typeof marks[markId] === "number", message + "：印记为数字 " + markId);
    });
  }

  function assertFields(entry, fields, message) {
    fields.forEach(function (field) {
      assertText(entry && entry[field], message + "：" + field + " 不应为空");
    });
  }

  function assertNumber(value, message) {
    SY.tests.assert(typeof value === "number" && isFinite(value), message);
  }

  /* ---------- 各机制的必填字段（按 Task 2–8 的接口） ---------- */

  function assertBalance(data, gateId) {
    assertText(data.prompt, gateId + " 天平应有提示");
    assertText(data.summary, gateId + " 天平应有总结");
    SY.tests.assert(typeof data.turns === "number" && Math.floor(data.turns) === data.turns &&
      data.turns >= 1, gateId + " 天平应有正整数回合数");
    SY.tests.assert(Array.isArray(data.weights) && data.weights.length >= data.turns,
      gateId + " 天平砝码应不少于回合数");
    assertUnique(data.weights.map(function (weight) { return weight.id; }),
      gateId + " 天平砝码 id 不重复");
    data.weights.forEach(function (weight) {
      assertFields(weight, ["id", "label"], gateId + " 天平砝码");
      assertMarks(weight.marks, gateId + " 天平砝码「" + weight.id + "」");
      assertText(data.reactions && data.reactions[weight.id],
        gateId + " 天平砝码「" + weight.id + "」应有反应");
    });
  }

  function assertVote(data, gateId) {
    assertText(data.motion, gateId + " 投票应有动议");
    SY.tests.assert(Array.isArray(data.electorate) && data.electorate.length,
      gateId + " 投票应有议员");
    assertUnique(data.electorate.map(function (voter) { return voter.name; }),
      gateId + " 议员姓名不重复");
    data.electorate.forEach(function (voter) {
      assertText(voter.name, gateId + " 议员应有姓名");
      assertNumber(voter.stance, gateId + " 议员应有立场");
      SY.tests.assert(typeof voter.weight === "number" && voter.weight > 0,
        gateId + " 议员应有正票权：" + voter.name);
    });
    SY.tests.assert(Array.isArray(data.speeches) && data.speeches.length,
      gateId + " 投票应有发言");
    assertUnique(data.speeches.map(function (speech) { return speech.id; }),
      gateId + " 发言 id 不重复");
    data.speeches.forEach(function (speech) {
      assertFields(speech, ["id", "label"], gateId + " 发言");
      SY.tests.assert(speech.shift && typeof speech.shift === "object",
        gateId + " 发言「" + speech.id + "」应有偏移");
    });
    ["pass", "reject"].forEach(function (key) {
      const outcome = data.outcomes && data.outcomes[key];
      assertFields(outcome, ["title", "text", "flag", "summary"],
        gateId + " 投票结果「" + key + "」");
      assertMarks(outcome.marks, gateId + " 投票结果「" + key + "」");
    });
    SY.tests.assert(data.outcomes.pass.flag !== data.outcomes.reject.flag,
      gateId + " 两种投票结果旗帜不同");
  }

  function assertStage(data, gateId) {
    assertText(data.prompt, gateId + " 戏中戏应有提示");
    SY.tests.assert(Array.isArray(data.scenes) && data.scenes.length,
      gateId + " 戏中戏应有戏单");
    assertUnique(data.scenes.map(function (scene) { return scene.id; }),
      gateId + " 戏单 id 不重复");
    assertUnique(data.scenes.map(function (scene) { return scene.flag; }),
      gateId + " 戏单旗帜不重复");
    data.scenes.forEach(function (scene) {
      assertFields(scene, ["id", "title", "excerpt", "reaction", "flag"], gateId + " 戏单");
      assertMarks(scene.marks, gateId + " 戏单「" + scene.id + "」");
    });
  }

  function assertDoubtTree(data, gateId) {
    assertText(data.prompt, gateId + " 怀疑之树应有提示");
    SY.tests.assert(Array.isArray(data.branches) && data.branches.length,
      gateId + " 怀疑之树应有枝条");
    assertUnique(data.branches.map(function (branch) { return branch.id; }),
      gateId + " 枝条 id 不重复");
    data.branches.forEach(function (branch) {
      assertFields(branch, ["id", "label", "detail"], gateId + " 枝条");
      SY.tests.assert(typeof branch.strikeable === "boolean",
        gateId + " 枝条「" + branch.id + "」应标明能否划去");
    });
    SY.tests.assert(data.branches.some(function (branch) { return branch.strikeable; }),
      gateId + " 至少有一条可划枝条");
  }

  function assertClause(data, gateId) {
    assertText(data.prompt, gateId + " 法条应有提示");
    const parts = data.parts || {};
    const optionIds = [];
    ["subject", "predicate", "proviso"].forEach(function (partId) {
      const options = parts[partId];
      SY.tests.assert(Array.isArray(options) && options.length >= 2,
        gateId + " 法条「" + partId + "」至少两项");
      options.forEach(function (option) {
        assertFields(option, ["id", "text"], gateId + " 法条「" + partId + "」选项");
        optionIds.push(option.id);
      });
    });
    assertUnique(optionIds, gateId + " 法条选项 id 不重复");
    SY.tests.assert(data.support && typeof data.support.base === "number",
      gateId + " 法条应有基础支持率");
    SY.tests.assert(data.support.weights && typeof data.support.weights === "object",
      gateId + " 法条应有权重表");
    Object.keys(data.support.weights).forEach(function (optionId) {
      SY.tests.assert(optionIds.indexOf(optionId) !== -1,
        gateId + " 权重指向已知选项：" + optionId);
      assertNumber(data.support.weights[optionId], gateId + " 权重为数字：" + optionId);
    });
  }

  function assertExcavate(data, gateId) {
    assertText(data.prompt, gateId + " 发掘应有提示");
    SY.tests.assert(Array.isArray(data.layers) && data.layers.length,
      gateId + " 发掘应有土层");
    assertUnique(data.layers.map(function (layer) { return layer.id; }),
      gateId + " 土层 id 不重复");
    data.layers.forEach(function (layer) {
      assertFields(layer, ["id", "depth", "label", "text"], gateId + " 土层");
      ["keep", "bury"].forEach(function (choice) {
        assertMarks(layer[choice] && layer[choice].marks,
          gateId + " 土层「" + layer.id + "」的「" + choice + "」");
      });
    });
  }

  function assertGarden(data, gateId) {
    assertText(data.prompt, gateId + " 花园应有提示");
    SY.tests.assert(Array.isArray(data.slots) && data.slots.length,
      gateId + " 花园应有位置");
    const slotIds = data.slots.map(function (slot) { return slot.id; });
    assertUnique(slotIds, gateId + " 位置 id 不重复");
    data.slots.forEach(function (slot) {
      assertFields(slot, ["id", "label"], gateId + " 位置");
    });
    SY.tests.assert(Array.isArray(data.elements) && data.elements.length >= slotIds.length,
      gateId + " 花木应不少于位置");
    assertUnique(data.elements.map(function (element) { return element.id; }),
      gateId + " 花木 id 不重复");
    data.elements.forEach(function (element) {
      assertFields(element, ["id", "label"], gateId + " 花木");
      slotIds.forEach(function (slotId) {
        assertNumber(element.harmony && element.harmony[slotId],
          gateId + " 花木「" + element.id + "」在「" + slotId + "」应有和谐值");
      });
    });
  }

  const VALIDATORS = {
    balance: assertBalance,
    vote: assertVote,
    stage: assertStage,
    "doubt-tree": assertDoubtTree,
    clause: assertClause,
    excavate: assertExcavate,
    garden: assertGarden,
  };

  /* ---------- 套件 ---------- */

  SY.tests.suite("机制内容：七门都有机制且类型已注册", function () {
    SY.tests.equal(SY.catalog.gates.length, 7, "应有七道门");
    SY.catalog.gates.forEach(function (gate) {
      SY.tests.assert(gate.interaction, gate.id + " 应有机制数据");
      SY.tests.assert(SY.interactions.has(gate.interaction.type),
        gate.id + " 的机制类型应已注册：" + gate.interaction.type);
      assertText(gate.interaction.title, gate.id + " 机制应有标题");
    });
  });

  SY.tests.suite("机制内容：每种机制的必填字段齐全", function () {
    SY.catalog.gates.forEach(function (gate) {
      const data = gate.interaction;
      const validator = data && VALIDATORS[data.type];
      SY.tests.assert(typeof validator === "function",
        gate.id + " 的机制类型应有字段校验：" + (data && data.type));
      validator(data, gate.id);
    });
  });

  /* 机制写出的结果旗帜。balance / doubt-tree / excavate 只结算印记；
     clause 与 garden 的旗帜从机制导出的常量取得，改名不会悄悄漏检。 */
  function interactionFlags(data) {
    if (data.type === "vote") {
      return ["pass", "reject"].map(function (key) { return data.outcomes[key].flag; });
    }
    if (data.type === "stage") {
      return data.scenes.map(function (scene) { return scene.flag; });
    }
    if (data.type === "clause") {
      const flags = SY.interactions.clauseFlags;
      return [flags.affirmed, flags.contested];
    }
    if (data.type === "garden") {
      const flags = SY.interactions.gardenFlags;
      return [flags.harmony, flags.discord];
    }
    return [];
  }

  function verdictText(gate) {
    const lines = (gate.verdicts || []).map(function (variant) {
      return [variant.title || "", variant.text || ""].join("\n");
    });
    if (gate.verdict) {
      lines.push(gate.verdict.title + "\n" + gate.verdict.text);
    }
    return lines.join("\n");
  }

  function epilogueText() {
    return SY.epilogues.all().map(function (entry) {
      const flags = (entry.requires && entry.requires.flags) || [];
      return [entry.character || "", entry.text || "", flags.join(" ")].join("\n");
    }).join("\n");
  }

  SY.tests.suite("机制内容：结果旗帜在判词或尾声中留下文字落点", function () {
    const epilogues = epilogueText();
    SY.catalog.gates.forEach(function (gate) {
      interactionFlags(gate.interaction).forEach(function (flag) {
        assertText(flag, gate.id + " 的结果旗帜不应为空");
        SY.tests.assert((verdictText(gate) + "\n" + epilogues).indexOf(flag) !== -1,
          gate.id + " 的机制旗帜应在判词或尾声中留下文字落点：" + flag);
      });
    });
  });
})();
