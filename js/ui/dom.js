/* ============================================================
   书页深处 · js/ui/dom.js
   纯 DOM 小工具：创建元素、按钮、段落，并把屏幕挂到 #app。
   ============================================================ */
(function () {
  "use strict";

  const SY = (window.SY = window.SY || {});

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) {
      node.className = className;
    }
    if (typeof text === "string") {
      node.textContent = text;
    }
    return node;
  }

  function button(label, className, onClick) {
    const node = el("button", className || "btn", label);
    node.type = "button";
    node.addEventListener("click", onClick);
    return node;
  }

  function paragraphs(lines, className) {
    const wrap = document.createDocumentFragment();
    lines.forEach(function (line) {
      wrap.appendChild(el("p", className || "", line));
    });
    return wrap;
  }

  function show(node) {
    const app = document.getElementById("app");
    if (!app) {
      return;
    }
    app.textContent = "";
    const screen = el("section", "screen");
    screen.appendChild(node);
    app.appendChild(screen);
    window.scrollTo({ top: 0, behavior: "auto" });
  }

  SY.dom = {
    el: el,
    button: button,
    paragraphs: paragraphs,
    show: show,
  };
})();
