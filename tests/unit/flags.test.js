/* ============================================================
   书页深处 · tests/unit/flags.test.js
   内容接线：话题旗帜接入辩经选项，代价旗帜接入判词。
   ============================================================ */
(function () {
  "use strict";

  const SY = window.SY;

  function topicFlags(gate) {
    return gate.topics.map(function (topic) {
      return topic.setsFlag;
    }).filter(Boolean);
  }

  function stakeFlags(gate) {
    return gate.stake.options.map(function (option) {
      return option.flag;
    }).filter(Boolean);
  }

  function choiceFlags(choice) {
    return (choice.requires && choice.requires.flags) || [];
  }

  function verdictText(gate) {
    const lines = (gate.verdicts || []).map(function (variant) {
      return [variant.title || "", variant.text || "", choiceFlags(variant).join(" ")].join("\n");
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

  function epilogueFlags() {
    const flags = [];
    SY.epilogues.all().forEach(function (entry) {
      ((entry.requires && entry.requires.flags) || []).forEach(function (flag) {
        flags.push(flag);
      });
    });
    return flags;
  }

  /* 门内所有会写出的旗帜：话题、选项、代价、判词条件与机制结果。 */
  function interactionFlags(data) {
    if (!data) {
      return [];
    }
    if (data.type === "vote") {
      return ["pass", "reject"].map(function (key) { return data.outcomes[key].flag; });
    }
    if (data.type === "stage") {
      return data.scenes.map(function (scene) { return scene.flag; });
    }
    if (data.type === "clause") {
      return [SY.interactions.clauseFlags.affirmed, SY.interactions.clauseFlags.contested];
    }
    if (data.type === "garden") {
      return [SY.interactions.gardenFlags.harmony, SY.interactions.gardenFlags.discord];
    }
    return [];
  }

  function gateFlags() {
    const known = {};
    function remember(flag) {
      if (flag) {
        known[flag] = true;
      }
    }
    SY.catalog.gates.forEach(function (gate) {
      topicFlags(gate).forEach(remember);
      gate.rounds.forEach(function (round) {
        round.choices.forEach(function (choice) {
          remember(choice.flag);
          choiceFlags(choice).forEach(remember);
        });
      });
      if (gate.stake) {
        stakeFlags(gate).forEach(remember);
      }
      (gate.verdicts || []).forEach(function (variant) {
        choiceFlags(variant).forEach(remember);
      });
      interactionFlags(gate.interaction).forEach(remember);
    });
    return known;
  }

  /* P4 新增的尾声各引用一枚旧尾声从未用过的旗帜；
     写死在断言里，避免用尾声数据本身推导期望而自我印证。 */
  const NEW_EPILOGUE_FLAGS = [
    "lent-armor", "finite-action", "justice-over-power", "milos-surrender",
    "hamlet-proof", "hamlet-justice", "published-manuscript", "will-exceeds",
    "radical-law", "public-reason", "sent-press", "both-morals",
    "parallel-lanes", "staged-risk",
  ];

  SY.tests.suite("内容接线：新尾声的旗帜都在门内数据中", function () {
    const known = gateFlags();
    const referenced = {};
    epilogueFlags().forEach(function (flag) {
      referenced[flag] = true;
    });
    NEW_EPILOGUE_FLAGS.forEach(function (flag) {
      SY.tests.assert(referenced[flag], "新尾声应引用旗帜：" + flag);
      SY.tests.assert(known[flag], "新尾声的旗帜应来自门内数据：" + flag);
    });
  });

  SY.tests.suite("内容接线：尾声引用的旗帜都有门内来源", function () {
    const known = gateFlags();
    const thoughtFlags = SY.catalog.thoughts.map(function (card) {
      return card.flag;
    });
    SY.epilogues.all().forEach(function (entry) {
      ((entry.requires && entry.requires.flags) || []).forEach(function (flag) {
        if (flag.indexOf("thought:") === 0) {
          SY.tests.assert(thoughtFlags.indexOf(flag) !== -1,
            "尾声「" + entry.character + "」引用了不存在的思想卡旗帜：" + flag);
          return;
        }
        SY.tests.assert(known[flag],
          "尾声「" + entry.character + "」引用了门内不存在的旗帜：" + flag);
      });
    });
  });

  SY.tests.suite("内容接线：新尾声使用关系档位与思想卡旗帜", function () {
    const thoughtFlags = SY.catalog.thoughts.map(function (card) {
      return card.flag;
    });
    const bondEntries = [];
    const referencedThoughtFlags = {};
    SY.epilogues.all().forEach(function (entry) {
      const requires = entry.requires || {};
      if (requires.bond) {
        bondEntries.push(entry);
        SY.tests.assert(["cold", "neutral", "warm"].indexOf(requires.bond) !== -1,
          "尾声的关系档位应合法：" + entry.character + " · " + requires.bond);
      }
      (requires.flags || []).forEach(function (flag) {
        if (flag.indexOf("thought:") !== 0) {
          return;
        }
        referencedThoughtFlags[flag] = true;
        SY.tests.assert(thoughtFlags.indexOf(flag) !== -1,
          "尾声引用的思想卡旗帜应存在：" + flag);
      });
    });
    SY.tests.equal(Object.keys(referencedThoughtFlags).length, thoughtFlags.length,
      "六张思想卡都应在尾声中留下回响");
    SY.tests.assert(bondEntries.filter(function (entry) {
      return entry.character !== "菲洛斯";
    }).length >= 2, "除同伴外，至少两位人物读同伴关系");
  });

  SY.tests.suite("内容接线：话题与代价旗帜都有落点", function () {
    const epilogues = epilogueText();
    SY.catalog.gates.forEach(function (gate) {
      const gateId = gate.id;
      const known = topicFlags(gate);
      const gated = [];
      gate.rounds.forEach(function (round) {
        round.choices.forEach(function (choice) {
          if (choiceFlags(choice).some(function (flag) {
            return known.indexOf(flag) !== -1;
          })) {
            gated.push(choice.id);
          }
        });
        if (round.choices.some(function (choice) { return Boolean(choice.requires); })) {
          SY.tests.assert(round.choices.some(function (choice) { return !choice.requires; }),
            gateId + " 的每一轮都应保留至少一个无条件选项");
        }
      });
      SY.tests.assert(gated.length >= 2,
        gateId + " 至少应有两个受话题旗帜约束的选项，实际 " + gated.length);

      const trace = verdictText(gate) + "\n" + epilogues;
      stakeFlags(gate).forEach(function (flag) {
        SY.tests.assert(trace.indexOf(flag) !== -1,
          gateId + " 的代价旗帜应在判词或尾声中留下文字落点：" + flag);
      });
    });
  });
})();
