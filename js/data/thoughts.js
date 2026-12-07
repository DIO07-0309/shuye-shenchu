/* ============================================================
   书页深处 · js/data/thoughts.js
   六张思想卡：每枚印记一张，达到门槛即可解锁。
   卡片的机制在 js/systems/thoughts.js，此处只管内容。
   ============================================================ */
(function () {
  "use strict";

  const SY = (window.SY = window.SY || {});

  /* ThoughtCard：{ id, mark, threshold, name, blurb, effect, flag }
     flag 形如 thought:<id>，由 requirements 的 flags 条件读取。 */
  SY.catalog.thoughts = [
    {
      id: "tragedy",
      mark: "tragedy",
      threshold: 5,
      name: "有死者之明",
      blurb: "明知限度仍选择。",
      effect: "尼采门中多出一条「接受永恒轮回」的选项。",
      flag: "thought:tragedy",
    },
    {
      id: "power",
      mark: "power",
      threshold: 5,
      name: "强者的正义",
      blurb: "看见秩序背后的力量。",
      effect: "在谈论强权与公理的人物面前，你不再假装中立。",
      flag: "thought:power",
    },
    {
      id: "reason",
      mark: "reason",
      threshold: 5,
      name: "清楚明白",
      blurb: "只接受不可怀疑之物。",
      effect: "你要求更强的证明，也更难被漂亮话打动。",
      flag: "thought:reason",
    },
    {
      id: "contract",
      mark: "contract",
      threshold: 5,
      name: "公意之民",
      blurb: "自由即共同立法。",
      effect: "你相信正当的秩序必须来自共同意志。",
      flag: "thought:contract",
    },
    {
      id: "critique",
      mark: "critique",
      threshold: 5,
      name: "锤子",
      blurb: "一切价值都有历史。",
      effect: "你习惯追问道德与价值的来历和代价。",
      flag: "thought:critique",
    },
    {
      id: "beauty",
      mark: "beauty",
      threshold: 5,
      name: "游戏冲动",
      blurb: "在游戏中成为完整的人。",
      effect: "你在艺术与游戏里寻找理性与感性的和解。",
      flag: "thought:beauty",
    },
  ];
})();
