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
    portraits: {
      achilles: "assets/img/portrait-achilles.webp",
      hector: "assets/img/portrait-hector.webp",
      priam: "assets/img/portrait-priam.webp",
      thucydides: "assets/img/portrait-thucydides.webp",
      hamlet: "assets/img/portrait-hamlet.webp",
      descartes: "assets/img/portrait-descartes.webp",
      rousseau: "assets/img/portrait-rousseau.webp",
      nietzsche: "assets/img/portrait-nietzsche.webp",
      schiller: "assets/img/portrait-schiller.webp",
      philos: "assets/img/portrait-philos.webp",
    },
    /* 整屏插画：重演对照屏与结局屏。缺失时整块不渲染。
       结局分两种语调：endingDusk 缺省时回退到 ending。 */
    screens: {
      replay: null,
      ending: "assets/img/ending-screen.webp",
      endingDusk: "assets/img/ending-screen-dusk.webp",
    },
  };

  assets.gateImage = function (gateId) {
    const value = assets.gates[gateId];
    return typeof value === "string" && value.trim() ? value : null;
  };

  assets.portrait = function (personId) {
    const value = assets.portraits[personId];
    return typeof value === "string" && value.trim() ? value : null;
  };

  /* 门内说话人姓名 → 立绘 id。没有对应立绘的人（如雅典使节）返回 null。 */
  const SPEAKER_PORTRAITS = {
    "阿喀琉斯": "achilles",
    "赫克托耳": "hector",
    "普里阿摩斯": "priam",
    "修昔底德": "thucydides",
    "哈姆雷特": "hamlet",
    "笛卡尔": "descartes",
    "卢梭": "rousseau",
    "尼采": "nietzsche",
    "席勒": "schiller",
    "菲洛斯": "philos",
  };

  assets.portraitForSpeaker = function (name) {
    const id = SPEAKER_PORTRAITS[name];
    return id ? assets.portrait(id) : null;
  };

  assets.screenImage = function (name) {
    const value = assets.screens[name];
    return typeof value === "string" && value.trim() ? value : null;
  };

  SY.assets = assets;
})();
