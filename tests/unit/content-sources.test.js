/* ============================================================
   书页深处 · tests/unit/content-sources.test.js
   内容出处审计：每一段引文都要有原文，也要有出处。
   ============================================================ */
(function () {
  "use strict";

  const SY = window.SY;

  function assertQuote(quote, message) {
    SY.tests.assert(quote && typeof quote.text === "string" && quote.text.trim().length > 0,
      message + "：引文不应为空");
    SY.tests.assert(quote && typeof quote.source === "string" && quote.source.trim().length > 0,
      message + "：出处不应为空");
  }

  SY.tests.suite("内容出处：每道门的题词都有原文与出处", function () {
    SY.catalog.gates.forEach(function (gate) {
      assertQuote(gate.epigraph, "第 " + gate.order + " 门（" + gate.id + "）题词");
    });
  });

  SY.tests.suite("内容出处：每个话题的摘句都有原文与出处", function () {
    SY.catalog.gates.forEach(function (gate) {
      gate.topics.forEach(function (topic) {
        if (topic.quote) {
          assertQuote(topic.quote, gate.id + " · 话题「" + topic.id + "」");
        }
      });
    });
  });

  SY.tests.suite("内容出处：每个选项的摘句都有原文与出处", function () {
    let counted = 0;
    SY.catalog.gates.forEach(function (gate) {
      gate.rounds.forEach(function (round, index) {
        round.choices.forEach(function (choice) {
          if (choice.quote) {
            counted += 1;
            assertQuote(choice.quote,
              gate.id + " · 第 " + (index + 1) + " 轮「" + choice.id + "」");
          }
        });
      });
    });
    SY.tests.assert(counted > 0, "应至少审计到一条选项摘句");
  });
})();
