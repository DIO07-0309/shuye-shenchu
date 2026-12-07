/* ============================================================
   书页深处 · catalog.js
   印记的定义、门的登记处。
   ============================================================ */
(function () {
  "use strict";

  const SY = (window.SY = window.SY || {});

  /* 六枚印记：对应作品的思想谱系坐标。 */
  SY.marks = [
    {
      id: "tragedy",
      name: "悲剧·命运",
      short: "命运",
      blurb: "你相信人的理性有限，生命终有一死，伟大与毁灭同源。",
    },
    {
      id: "power",
      name: "权力·现实",
      short: "权力",
      blurb: "你倾向于追问：是谁从秩序中获益，强者凭什么制定公理。",
    },
    {
      id: "reason",
      name: "理性·主体",
      short: "理性",
      blurb: "你要求一切都先经怀疑的审查，再以清楚明白的根据重建。",
    },
    {
      id: "contract",
      name: "契约·公意",
      short: "契约",
      blurb: "你认为自由的个体可以凭共同意志，订立正当的政治秩序。",
    },
    {
      id: "critique",
      name: "批判·谱系",
      short: "谱系",
      blurb: "你怀疑道德与价值背后另有历史，习惯拆解其来源与代价。",
    },
    {
      id: "beauty",
      name: "审美·自由",
      short: "审美",
      blurb: "你希望以感性与艺术的教养，弥合理性与生命的裂痕。",
    },
  ];

  SY.markById = function (id) {
    return SY.marks.find(function (mark) {
      return mark.id === id;
    }) || null;
  };

  /* 门由各数据文件依次登记，登记时按章次排序。 */
  SY.gates = [];

  SY.registerGate = function (gate) {
    SY.gates.push(gate);
    SY.gates.sort(function (a, b) {
      return a.order - b.order;
    });
  };

  SY.gateById = function (id) {
    return (
      SY.gates.find(function (gate) {
        return gate.id === id;
      }) || null
    );
  };

  SY.mainGates = function () {
    return SY.gates.filter(function (gate) {
      return !gate.hidden;
    });
  };
})();
