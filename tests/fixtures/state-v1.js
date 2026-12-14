/* ============================================================
   书页深处 · tests/fixtures/state-v1.js
   v1 存档样例：浏览器在 file:// 下不能 fetch 本地 JSON，
   因此以脚本形式挂到 SY.fixtures 上，供迁移测试读取。
   ============================================================ */
(function () {
  "use strict";

  const SY = (window.SY = window.SY || {});

  /* 递归冻结：样例是共享的，任何测试原地修改都会立即暴露。 */
  function deepFreeze(value) {
    if (!value || typeof value !== "object" || Object.isFrozen(value)) {
      return value;
    }
    Object.keys(value).forEach(function (key) {
      deepFreeze(value[key]);
    });
    return Object.freeze(value);
  }

  SY.fixtures = SY.fixtures || {};
  SY.fixtures.stateV1 = deepFreeze({
    marks: { tragedy: 4, power: 3, reason: 1, contract: 2, critique: 0, beauty: 1 },
    flags: { "honor-first": true, "finite-action": true, "community-first": true },
    quotes: [
      {
        id: "iliad:honor",
        text: "我母亲、银脚的忒提斯对我说过两种命运：一种是我留在这里围困特洛伊城，就失去返乡的机会，但名声不朽；另一种是我返回家乡，就失去美名，但寿命长久，死亡不会很快降临。",
        source: "《伊利亚特》第 9 卷（阿喀琉斯自述，大意）",
        gate: "伊利亚特",
      },
      {
        id: "iliad:finite",
        text: "人类如树叶：有的荣华，有的枯落。",
        source: "《伊利亚特》第 6 卷（格劳科斯语，大意）",
        gate: "伊利亚特",
      },
      {
        id: "iliad:community",
        text: "最好的征兆只有一个：为保卫祖国而战。",
        source: "《伊利亚特》第 12 卷（赫克托耳语）",
        gate: "伊利亚特",
      },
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
            note: "我认为阿喀琉斯的愤怒首先是荣誉受损的正当回应。",
          },
          {
            round: 1,
            choiceId: "finite",
            text: "愤怒可以理解，但你把愤怒当成了逃避。真正难的，是在有限里仍然选择行动。",
            note: "我理解愤怒，但认为英雄的难处在于明知有限仍然行动。",
          },
          {
            round: 2,
            choiceId: "community",
            text: "先别谈命运。回营去吧，赫克托耳正在烧你们的船。个人的荣誉，比整支军队的存亡更重要吗？",
            note: "我劝阿喀琉斯把军队的存亡放在个人荣誉之前。",
          },
        ],
        verdict: "与命运对饮的人",
      },
      thucydides: { status: "open", round: 0, choices: [] },
    },
    endingsSeen: ["tragedy"],
    startedAt: 1765000000000,
  });
})();
