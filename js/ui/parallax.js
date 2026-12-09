/* ============================================================
   书页深处 · js/ui/parallax.js
   场景视差：把指针位置换算为 --px / --py，交给 CSS 平移图层。
   ============================================================ */
(function () {
  "use strict";

  const SY = (window.SY = window.SY || {});
  const COARSE_POINTER = "(pointer: coarse)";
  const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";

  function clamp(value) {
    return Math.max(-1, Math.min(1, value));
  }

  /* 一维坐标换算到 -1..1：容器中心为 0，右/下边缘为 1。 */
  function axis(position, start, size) {
    if (!size) {
      return 0;
    }
    return clamp(((position - start) / size) * 2 - 1);
  }

  function offset(clientX, clientY, rect) {
    return {
      px: axis(clientX, rect.left, rect.width),
      py: axis(clientY, rect.top, rect.height),
    };
  }

  function matches(query) {
    return Boolean(window.matchMedia && window.matchMedia(query).matches);
  }

  /* 触摸设备与减少动态偏好下不接管指针。 */
  function motionAllowed() {
    return !matches(COARSE_POINTER) && !matches(REDUCED_MOTION);
  }

  function writeOffset(root, event) {
    const position = offset(event.clientX, event.clientY, root.getBoundingClientRect());
    root.style.setProperty("--px", String(position.px));
    root.style.setProperty("--py", String(position.py));
  }

  function attach(root) {
    if (!root || !motionAllowed()) {
      return function () {};
    }
    const listener = function (event) {
      writeOffset(root, event);
    };
    root.addEventListener("pointermove", listener);
    return function () {
      root.removeEventListener("pointermove", listener);
    };
  }

  SY.parallax = { attach: attach, offset: offset };
})();
