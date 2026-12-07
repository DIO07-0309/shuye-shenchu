/* ============================================================
   书页深处 · js/screens/title.js
   题名屏：印记、题名与进入古卷的入口。
   ============================================================ */
(function () {
  "use strict";

  const SY = (window.SY = window.SY || {});
  const dom = SY.dom;
  const screens = (SY.screens = SY.screens || {});

  function render() {
    const wrap = dom.el("div", "title-screen");

    const seal = dom.el("div", "title-screen__seal");
    seal.appendChild(dom.el("span", "seal", "文明经典"));
    wrap.appendChild(seal);

    wrap.appendChild(dom.el("h1", "title-screen__title", "书页深处"));
    wrap.appendChild(dom.el("p", "title-screen__subtitle", "六部经典的辩经"));
    wrap.appendChild(dom.el("hr", "title-screen__rule"));

    const epigraph = dom.el("p", "title-screen__epigraph");
    epigraph.appendChild(document.createTextNode(
      "观乎天文以察时变，观乎人文以化成天下。"
    ));
    epigraph.appendChild(dom.el("span", "title-screen__epigraph-source", "《易传》"));
    wrap.appendChild(epigraph);

    wrap.appendChild(dom.el("p", "title-screen__meta",
      "你在一部古卷里醒来。六扇门，六部经典，六场辩经。没有标准答案，只有你想要成为的人。"));

    wrap.appendChild(renderActions());
    dom.show(wrap);
  }

  function renderActions() {
    const actions = dom.el("div", "title-screen__actions");
    const state = SY.state.current();
    const hasProgress = Object.keys(state.gates).length > 0;
    if (hasProgress) {
      actions.appendChild(dom.button("续读古卷", "btn", goMap));
      actions.appendChild(dom.button("重新开始", "btn btn--ghost", restart));
    } else {
      actions.appendChild(dom.button("翻开古卷", "btn", goMap));
    }
    actions.appendChild(dom.button("思想卷轴", "btn btn--ghost", openStudy));
    actions.appendChild(dom.button("玩法说明", "btn btn--ghost", openHelp));
    return actions;
  }

  function goMap() {
    SY.router.go("map");
  }

  function openStudy() {
    SY.router.go("study", { from: "title" });
  }

  function restart() {
    if (window.confirm("重新开始会抹去当前进度，确定吗？")) {
      SY.state.reset();
      SY.router.go("map");
    }
  }

  function openHelp() {
    SY.screens.help.open();
  }

  screens.title = { render: render };
  SY.router.register("title", screens.title);
})();
