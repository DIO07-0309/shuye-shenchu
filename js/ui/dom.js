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

  /* 插图横幅：图片加载失败时整块移除，不留破图。 */
  function bannerImage(src, className) {
    const figure = el("figure", className || "gate-banner");
    const img = el("img", "gate-banner__image");
    img.src = src;
    img.alt = "";
    img.addEventListener("error", function () {
      figure.remove();
    }, { once: true });
    figure.appendChild(img);
    return figure;
  }

  /* 挂载点缺失属于页面结构错误：明确抛出，而不是静默丢屏。 */
  function show(node) {
    const app = document.getElementById("app");
    if (!app) {
      throw new Error("SY.dom.show：页面上找不到 #app 挂载点");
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
    bannerImage: bannerImage,
    show: show,
  };
})();
