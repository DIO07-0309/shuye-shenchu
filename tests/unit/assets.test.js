/* ============================================================
   书页深处 · assets.test.js
   资产注册表与缺图回退。
   ============================================================ */
(function () {
  "use strict";

  const SY = window.SY;

  SY.tests.suite("资产：注册表与回退", function () {
    const original = SY.assets.gates.iliad;
    try {
      SY.assets.gates.iliad = "assets/img/gate-iliad.webp";
      SY.tests.equal(SY.assets.gateImage("iliad"), "assets/img/gate-iliad.webp", "返回已配置的图");
      SY.assets.gates.iliad = "   ";
      SY.tests.equal(SY.assets.gateImage("iliad"), null, "空白字符串视为未配置");
      SY.assets.gates.iliad = null;
      SY.tests.equal(SY.assets.gateImage("iliad"), null, "未配置返回 null");
      SY.tests.equal(SY.assets.gateImage("unknown"), null, "未知门返回 null");
    } finally {
      SY.assets.gates.iliad = original;
    }
  });

  SY.tests.suite("资产：坏图回退到 SVG", function () {
    const original = SY.assets.gates.iliad;
    const previousState = SY.state.current();
    try {
      SY.assets.gates.iliad = "assets/img/does-not-exist.webp";
      SY.state.replace(SY.state.create());
      SY.router.go("gate", { gateId: "iliad" });

      const img = document.querySelector(".gate-banner__image");
      SY.tests.assert(img, "先渲染出图片元素");
      img.dispatchEvent(new Event("error"));

      SY.tests.assert(document.querySelector(".gate-banner .scene"), "加载失败后回退到 SVG 场景");
      SY.tests.equal(document.querySelector(".gate-banner__image"), null, "坏图被移除");
    } finally {
      SY.assets.gates.iliad = original;
      SY.state.replace(previousState);
      SY.router.go("title");
    }
  });

  SY.tests.suite("资产：说话人立绘", function () {
    const previousState = SY.state.current();
    try {
      SY.assets.portraits.achilles = "assets/img/portrait-achilles.webp";
      SY.state.replace(SY.state.create());
      SY.router.go("gate", { gateId: "iliad" });

      document.querySelector(".gate-intro .btn").click();
      document.querySelector(".topics__proceed").click();
      document.querySelector(".interaction__skip").click();

      const img = document.querySelector(".speaker__portrait");
      SY.tests.assert(img, "有立绘时渲染小像");
      SY.tests.equal(img.getAttribute("src"), "assets/img/portrait-achilles.webp", "小像使用资产路径");

      SY.assets.portraits.achilles = null;
      SY.router.go("gate", { gateId: "iliad" });
      document.querySelector(".gate-intro .btn").click();
      document.querySelector(".topics__proceed").click();
      document.querySelector(".interaction__skip").click();
      SY.tests.equal(document.querySelector(".speaker__portrait"), null, "无立绘时不渲染空框");
    } finally {
      SY.assets.portraits.achilles = null;
      SY.state.replace(previousState);
      SY.router.go("title");
    }
  });
})();
