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
    if (!node) {
      return false;
    }
    if (node.isContentEditable === true) {
      return true;
    }
    const tag = node.tagName;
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

  /* 结果已经出现：让“略过”真正不可用（.btn 的 display 会盖过 [hidden]），
     并换掉外壳绑在按钮上的处理器，防止它再推进流程。 */
  function hideSkip() {
    const skip = document.querySelector(".interaction__skip");
    if (!skip || skip.disabled || !skip.parentNode) {
      return;
    }
    const inert = skip.cloneNode(true);
    inert.hidden = true;
    inert.disabled = true;
    skip.parentNode.replaceChild(inert, skip);
  }

  SY.interactionShared = {
    isTypingTarget: isTypingTarget,
    skipMechanism: skipMechanism,
    prefersReducedMotion: prefersReducedMotion,
    hideSkip: hideSkip,
  };
})();
