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
