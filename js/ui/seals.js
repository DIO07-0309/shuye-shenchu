/* ============================================================
   书页深处 · js/ui/seals.js
   朱印徽记：把判词的关键字画成一枚纯 SVG 的印章。
   ============================================================ */
(function () {
  "use strict";

  const SY = (window.SY = window.SY || {});
  const SVG_NS = "http://www.w3.org/2000/svg";
  const FALLBACK_TEXT = "印";
  const MAX_CHARS = 2;
  /* 虚字不承担判词的含义：提取关键字时跳过。 */
  const EMPTY_WORDS = "在的了之与和中里者是為为而又也都就却被把从向对于人个我你他她它们吗呢吧啊";

  function svgEl(tag, attrs) {
    const node = document.createElementNS(SVG_NS, tag);
    Object.keys(attrs || {}).forEach(function (key) {
      node.setAttribute(key, attrs[key]);
    });
    return node;
  }

  function cleanText(text) {
    const plain = String(text == null ? "" : text).replace(/\s+/g, "");
    return plain.slice(0, MAX_CHARS);
  }

  /* 两字上下排布更像传统印面；tspan 的 y 值负责垂直居中。 */
  function textNode(chars) {
    const text = svgEl("text", {
      x: 50,
      y: 50,
      class: "seal-badge__text" + (chars.length > 1 ? " seal-badge__text--pair" : ""),
      "text-anchor": "middle",
      "dominant-baseline": "central",
    });
    if (chars.length <= 1) {
      text.textContent = chars;
      return text;
    }
    chars.split("").forEach(function (char, index) {
      const span = svgEl("tspan", { x: 50, y: index === 0 ? 33 : 67 });
      span.textContent = char;
      text.appendChild(span);
    });
    return text;
  }

  function svg(text, size) {
    const chars = cleanText(text) || FALLBACK_TEXT;
    const node = svgEl("svg", {
      class: "seal-badge" + (size === "small" ? " seal-badge--small" : ""),
      viewBox: "0 0 100 100",
      "aria-hidden": "true",
      focusable: "false",
    });
    const group = svgEl("g", { transform: "rotate(-3 50 50)" });
    group.appendChild(svgEl("rect", {
      x: 6, y: 6, width: 88, height: 88, rx: 9, class: "seal-badge__body",
    }));
    group.appendChild(svgEl("rect", {
      x: 12, y: 12, width: 76, height: 76, rx: 5, class: "seal-badge__border",
    }));
    group.appendChild(textNode(chars));
    node.appendChild(group);
    return node;
  }

  function keyChars(title) {
    const plain = String(title == null ? "" : title).replace(/[^\u4e00-\u9fff]/g, "");
    let picked = "";
    for (let index = 0; index < plain.length && picked.length < MAX_CHARS; index += 1) {
      const char = plain.charAt(index);
      if (EMPTY_WORDS.indexOf(char) === -1) {
        picked += char;
      }
    }
    return picked;
  }

  function forTitle(title) {
    return svg(keyChars(title) || FALLBACK_TEXT, "small");
  }

  SY.seals = {
    svg: svg,
    forTitle: forTitle,
  };
})();
