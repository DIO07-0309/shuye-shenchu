/* ============================================================
   书页深处 · js/interactions/shared.js
   机制共用的浏览器小工具：输入焦点、跳过按钮、减少动态与
   结果出现后的跳过锁定。
   ============================================================ */
(function () {
  "use strict";

  const SY = (window.SY = window.SY || {});
  const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";

  function isTypingTarget(node) {
    const tag = node && node.tagName;
    return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT";
  }

  function skipMechanism(event) {
    const skip = document.querySelector(".interaction__skip");
    if (skip) {
      skip.click();
      event.preventDefault();
    }
  }

  function prefersReducedMotion() {
    return Boolean(window.matchMedia && window.matchMedia(REDUCED_MOTION).matches);
  }

  /* 结果已经出现：收起“略过”，让它不能再丢掉已经展示的结算。 */
  function hideSkip() {
    const skip = document.querySelector(".interaction__skip");
    if (skip) {
      skip.hidden = true;
    }
  }

  SY.interactionShared = {
    isTypingTarget: isTypingTarget,
    skipMechanism: skipMechanism,
    prefersReducedMotion: prefersReducedMotion,
    hideSkip: hideSkip,
  };
})();
