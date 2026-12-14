/* ============================================================
   书页深处 · js/ui/focus.js
   浮层焦点陷阱：Tab 在浮层内循环，释放时把焦点还给打开者。
   ============================================================ */
(function () {
  "use strict";

  const SY = (window.SY = window.SY || {});
  const FOCUSABLE = [
    "a[href]",
    "button:not([disabled])",
    "input:not([disabled])",
    "select:not([disabled])",
    "textarea:not([disabled])",
    "[tabindex]:not([tabindex='-1'])",
  ].join(",");

  /* 浮层内当前可聚焦的元素；隐藏或标记为 aria-hidden 的不算。 */
  function focusableWithin(container) {
    return Array.prototype.filter.call(
      container.querySelectorAll(FOCUSABLE),
      function (node) {
        return !node.hidden && node.getAttribute("aria-hidden") !== "true";
      }
    );
  }

  /* 只在边界处接管 Tab：首项向前、末项向后；焦点在浮层外时送回第一项。 */
  function cycle(items, event) {
    if (!items.length) {
      event.preventDefault();
      return;
    }
    const first = items[0];
    const last = items[items.length - 1];
    const active = document.activeElement;
    if (items.indexOf(active) === -1) {
      event.preventDefault();
      (event.shiftKey ? last : first).focus();
    } else if (event.shiftKey && active === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && active === last) {
      event.preventDefault();
      first.focus();
    }
  }

  /* 把 Tab 限制在 container 内；返回的 release 解绑并归还焦点给 opener。 */
  function trap(container, opener) {
    if (!container) {
      return function () {};
    }
    const handler = function (event) {
      if (event.key === "Tab") {
        cycle(focusableWithin(container), event);
      }
    };
    document.addEventListener("keydown", handler, true);
    let released = false;
    return function release() {
      if (released) {
        return;
      }
      released = true;
      document.removeEventListener("keydown", handler, true);
      if (opener && typeof opener.focus === "function" && document.contains(opener)) {
        opener.focus();
      }
    };
  }

  SY.focus = { trap: trap };
})();
