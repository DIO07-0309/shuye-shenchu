/* ============================================================
   书页深处 · js/screens/map.js
   门录：七道门的进度、解锁状态与进入入口。
   ============================================================ */
(function () {
  "use strict";

  const SY = (window.SY = window.SY || {});
  const dom = SY.dom;
  const screens = (SY.screens = SY.screens || {});

  function render() {
    const wrap = dom.el("div", "map-screen");
    const done = SY.gates.completedMainCount(SY.state.current());
    const total = SY.mainGates().length;

    wrap.appendChild(renderHead(done, total));
    wrap.appendChild(renderProgress(done, total));
    wrap.appendChild(renderCompanion());
    wrap.appendChild(renderGateList());
    wrap.appendChild(renderFoot(done, total));
    dom.show(wrap);
  }

  function renderHead(done, total) {
    const head = dom.el("div", "map-screen__head");
    const headText = dom.el("div");
    headText.appendChild(dom.el("p", "kicker", "GATE REGISTER"));
    headText.appendChild(dom.el("h2", "map-screen__title", "门录"));
    head.appendChild(headText);
    head.appendChild(dom.el("p", "map-screen__progress", "已过 " + done + " / " + total));
    return head;
  }

  function renderProgress(done, total) {
    const bar = dom.el("div", "map-progress");
    bar.setAttribute("role", "progressbar");
    bar.setAttribute("aria-valuemin", "0");
    bar.setAttribute("aria-valuemax", String(total));
    bar.setAttribute("aria-valuenow", String(done));
    const fill = dom.el("div", "map-progress__fill");
    fill.style.width = Math.round((done / total) * 100) + "%";
    bar.appendChild(fill);
    return bar;
  }

  /* 同伴「书灵 · 菲洛斯」的一句话点评，随同伴关系换档。 */
  function renderCompanion() {
    const companion = dom.el("blockquote", "companion-line");
    companion.appendChild(dom.el("p", "companion-line__name", "书灵 · 菲洛斯"));
    companion.appendChild(dom.el("p", "companion-line__text",
      SY.bonds.companionLine(SY.state.current())));
    return companion;
  }

  function renderGateList() {
    const list = dom.el("ol", "gate-list");
    SY.catalog.gates.forEach(function (gate) {
      if (gate.hidden && !isHiddenRevealed(gate)) {
        return;
      }
      list.appendChild(renderGateNode(gate));
    });
    return list;
  }

  function renderFoot(done, total) {
    const foot = dom.el("div", "map-screen__foot");
    foot.appendChild(dom.button("返回书房", "btn btn--ghost", openDesk));
    foot.appendChild(dom.button("玩法", "btn btn--ghost", openHelp));
    foot.appendChild(dom.button("思想卷轴", "btn btn--ghost", openStudy));
    foot.appendChild(dom.el("span", "muted", "古卷记得你走过的每一步。"));
    if (done === total) {
      foot.appendChild(dom.button("合卷 · 查看结局", "btn", openEnding));
    }
    return foot;
  }

  function openDesk() {
    SY.router.go("desk");
  }

  function openHelp() {
    SY.screens.help.open();
  }

  function openStudy() {
    SY.router.go("study", { from: "map" });
  }

  function openEnding() {
    SY.router.go("ending");
  }

  /* 可见性与可进入性共用同一条解锁规则，避免“看得见却进不去”。 */
  function isHiddenRevealed(gate) {
    return gate.hidden && SY.gates.unlocked(SY.state.current(), gate);
  }

  function renderGateNode(gate) {
    const state = SY.state.current();
    const record = SY.gates.record(state, gate.id);
    const unlocked = SY.gates.unlocked(state, gate);
    const item = dom.el("li", "gate-node");

    if (record.status === "done") {
      item.classList.add("gate-node--done");
    } else if (unlocked) {
      item.classList.add("gate-node--open");
    } else {
      item.classList.add("gate-node--locked");
    }

    item.appendChild(dom.el("span", "gate-node__seal",
      record.status === "done" ? "✓" : String(gate.order)));
    item.appendChild(renderGateBody(gate, record, unlocked));
    return item;
  }

  function renderGateBody(gate, record, unlocked) {
    const body = dom.el("div", "gate-node__body");
    body.appendChild(dom.el("p", "gate-node__book", gate.book));
    body.appendChild(dom.el("p", "gate-node__place", gate.place));

    if (record.status === "done") {
      body.appendChild(dom.el("p", "gate-node__status", "已过此门 · " + (record.verdict || "")));
      const action = dom.el("div", "gate-node__action");
      action.appendChild(dom.button("重演此门", "btn btn--ghost", function () {
        SY.replay.start(gate.id);
      }));
      body.appendChild(action);
    } else if (unlocked) {
      body.appendChild(dom.el("p", "gate-node__status",
        record.round > 0 ? "辩经中 · 第 " + (record.round + 1) + " 问" : "门已开启"));
      const action = dom.el("div", "gate-node__action");
      action.appendChild(dom.button(record.round > 0 ? "继续辩经" : "推门而入", "btn",
        function () { openGate(gate.id); }));
      body.appendChild(action);
    } else {
      body.appendChild(dom.el("p", "gate-node__status",
        gate.hidden ? "雾中之门，尚未开启" : "须先过前一门"));
    }
    return body;
  }

  function openGate(gateId) {
    SY.router.go("gate", { gateId: gateId });
  }

  screens.map = { render: render };
  SY.router.register("map", screens.map);
})();
