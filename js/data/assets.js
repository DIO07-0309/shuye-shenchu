/* ============================================================
   书页深处 · assets.js
   H3 位图资产清单。任何一项为 null 时，界面回退到 SVG 场景。
   ============================================================ */
(function () {
  "use strict";

  const SY = (window.SY = window.SY || {});

  const assets = {
    cover: "assets/img/cover.webp",
    gates: {
      iliad: "assets/img/gate-iliad.webp",
      thucydides: "assets/img/gate-thucydides.webp",
      hamlet: "assets/img/gate-hamlet.webp",
      descartes: "assets/img/gate-descartes.webp",
      rousseau: "assets/img/gate-rousseau.webp",
      nietzsche: "assets/img/gate-nietzsche.webp",
      schiller: "assets/img/gate-schiller.webp",
    },
    portraits: {},
  };

  assets.gateImage = function (gateId) {
    const value = assets.gates[gateId];
    return typeof value === "string" && value.trim() ? value : null;
  };

  assets.portrait = function (personId) {
    const value = assets.portraits[personId];
    return typeof value === "string" && value.trim() ? value : null;
  };

  SY.assets = assets;
})();
