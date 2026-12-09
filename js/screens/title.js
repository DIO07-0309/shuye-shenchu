/* ============================================================
   书页深处 · js/screens/title.js
   关于本卷：题名、题记、制作信息与返回书房的入口。
   ============================================================ */
(function () {
  "use strict";

  const SY = (window.SY = window.SY || {});
  const dom = SY.dom;
  const screens = (SY.screens = SY.screens || {});

  const CREDITS = [
    ["课程", "重庆大学 · 文明经典 B"],
    ["制作", "文明经典课程数字人文小组"],
    ["技术", "原生 HTML · CSS · JavaScript，无外部素材"],
    ["版本", "第二版 · 二〇二六年冬"],
  ];

  function render() {
    const wrap = dom.el("div", "title-screen about-screen");
    wrap.appendChild(renderSeal());
    wrap.appendChild(dom.el("h1", "title-screen__title", "书页深处"));
    wrap.appendChild(dom.el("p", "title-screen__subtitle", "关于本卷"));
    wrap.appendChild(dom.el("hr", "title-screen__rule"));
    wrap.appendChild(renderEpigraph());
    wrap.appendChild(dom.el("p", "title-screen__meta",
      "你在一部古卷里醒来。六扇门，六部经典，六场辩经。没有标准答案，只有你想要成为的人。"));
    wrap.appendChild(renderCredits());
    wrap.appendChild(renderActions());
    dom.show(wrap);
  }

  function renderSeal() {
    const seal = dom.el("div", "title-screen__seal");
    seal.appendChild(dom.el("span", "seal", "文明经典"));
    return seal;
  }

  function renderEpigraph() {
    const epigraph = dom.el("p", "title-screen__epigraph");
    epigraph.appendChild(document.createTextNode("观乎天文以察时变，观乎人文以化成天下。"));
    epigraph.appendChild(dom.el("span", "title-screen__epigraph-source", "《易传》"));
    return epigraph;
  }

  function renderCredits() {
    const list = dom.el("dl", "about-credits");
    CREDITS.forEach(function (entry) {
      list.appendChild(dom.el("dt", "about-credits__term", entry[0]));
      list.appendChild(dom.el("dd", "about-credits__detail", entry[1]));
    });
    return list;
  }

  function renderActions() {
    const actions = dom.el("div", "title-screen__actions");
    actions.appendChild(dom.button("返回书房", "btn", function () {
      SY.router.go("desk");
    }));
    return actions;
  }

  screens.title = { render: render };
  SY.router.register("title", screens.title);
})();
