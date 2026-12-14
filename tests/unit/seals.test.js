/* ============================================================
   书页深处 · tests/unit/seals.test.js
   朱印徽记：纯 SVG 印章的生成、关键字提取与两处屏幕集成。
   ============================================================ */
(function () {
  "use strict";

  const SY = window.SY;
  const SVG_NS = "http://www.w3.org/2000/svg";

  function query(selector) {
    return document.querySelector(selector);
  }

  /* 印章文字可能是单个文本节点，也可能是上下排布的两个 tspan。 */
  function sealText(node) {
    const text = node ? node.querySelector(".seal-badge__text") : null;
    return text ? text.textContent : "";
  }

  /* 屏幕渲染会写入存档与结局收集：换成内存存储，结束后恢复现场。 */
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

  SY.tests.suite("朱印：svg 返回带文字的 SVG 元素", function () {
    const node = SY.seals.svg("辩", "small");
    SY.tests.equal(node.namespaceURI, SVG_NS, "使用 SVG 命名空间");
    SY.tests.equal(node.tagName.toLowerCase(), "svg", "返回 svg 元素而不是字符串");
    SY.tests.assert(node.classList.contains("seal-badge"), "带印章类名");
    SY.tests.assert(node.classList.contains("seal-badge--small"), "small 尺寸类名");
    SY.tests.equal(sealText(node), "辩", "印面文字来自参数");
    SY.tests.assert(node.querySelector(".seal-badge__body"), "印面为实心方块");
    SY.tests.assert(node.querySelector(".seal-badge__border"), "印面有内层细边");
  });

  SY.tests.suite("朱印：一字与两字都居中排布", function () {
    const single = SY.seals.svg("印");
    SY.tests.assert(!single.classList.contains("seal-badge--small"), "默认尺寸");
    SY.tests.equal(single.querySelectorAll("tspan").length, 0, "一字不拆行");

    const pair = SY.seals.svg("荣誉");
    const spans = pair.querySelectorAll("tspan");
    SY.tests.equal(spans.length, 2, "两字上下排布");
    SY.tests.equal(spans[0].textContent, "荣", "上字");
    SY.tests.equal(spans[1].textContent, "誉", "下字");
    SY.tests.equal(spans[0].getAttribute("x"), "50", "上字水平居中");
    SY.tests.equal(spans[1].getAttribute("x"), "50", "下字水平居中");
    SY.tests.assert(Number(spans[0].getAttribute("y")) < Number(spans[1].getAttribute("y")),
      "两字自上而下");
  });

  SY.tests.suite("朱印：forTitle 提取两个关键字", function () {
    SY.tests.equal(sealText(SY.seals.forTitle("荣誉的影子")), "荣誉", "取前两个实字");
    SY.tests.equal(sealText(SY.seals.forTitle("在怀疑中醒来的人")), "怀疑", "跳过虚字");
    SY.tests.assert(SY.seals.forTitle("荣誉的影子").classList.contains("seal-badge--small"),
      "标题印章用小号");
  });

  SY.tests.suite("朱印：空标题退回「印」", function () {
    ["", "   ", "……", null, undefined].forEach(function (title) {
      SY.tests.equal(sealText(SY.seals.forTitle(title)), "印",
        "标题「" + String(title) + "」退回印字");
    });
    SY.tests.equal(sealText(SY.seals.svg("")), "印", "svg 空文字也退回印字");
  });

  SY.tests.suite("朱印：重复调用结果一致", function () {
    SY.tests.equal(SY.seals.svg("荣誉", "small").outerHTML,
      SY.seals.svg("荣誉", "small").outerHTML, "同样文字生成同样的印");
    SY.tests.equal(SY.seals.forTitle("荣誉的影子").outerHTML,
      SY.seals.forTitle("荣誉的影子").outerHTML, "forTitle 同样确定");
  });

  SY.tests.suite("朱印：判词标题旁出现印章", function () {
    withState(function () {
      SY.state.current().flags["honor-first"] = true;
      SY.screens.gate.renderVerdict(SY.gateById("iliad"));

      const title = query(".verdict__title");
      SY.tests.equal(title.textContent, "荣誉的影子", "判词标题已知");
      const seal = query(".verdict__heading .seal-badge");
      SY.tests.assert(seal, "标题行应有印章");
      SY.tests.equal(sealText(seal), "荣誉", "印章取判词关键字");
      SY.tests.assert(query(".verdict__stamp"), "「已过此门」印章仍在");
    });
  });

  SY.tests.suite("朱印：结局标题旁出现印章", function () {
    withState(function (state) {
      SY.marks.add(state, { reason: 5 });
      SY.router.go("ending");

      const title = query(".ending__title");
      SY.tests.equal(title.textContent, "在怀疑中醒来的人", "结局标题来自最高印记");
      const seal = query(".ending__heading .seal-badge");
      SY.tests.assert(seal, "结局标题行应有印章");
      SY.tests.equal(sealText(seal), "怀疑", "印章取结局标题关键字");
    });
  });
})();
