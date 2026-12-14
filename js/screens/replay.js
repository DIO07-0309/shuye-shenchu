/* ============================================================
   书页深处 · js/screens/replay.js
   对照屏：把本次重演的判词与历史判词并排陈列。
   ============================================================ */
(function () {
  "use strict";

  const SY = window.SY;
  const dom = SY.dom;
  const screens = (SY.screens = SY.screens || {});

  function render(params) {
    const state = SY.state.current();
    const gate = SY.gateById(params.gateId);
    if (!gate) {
      SY.router.go("map");
      return;
    }
    const history = state.verdictHistory.filter(function (item) {
      return item.gateId === gate.id;
    });
    const wrap = dom.el("div", "replay-compare-screen");
    const illustration = SY.assets && SY.assets.screenImage
      ? SY.assets.screenImage("replay") : null;
    if (illustration) {
      wrap.appendChild(dom.bannerImage(illustration, "gate-banner replay-banner"));
    }
    wrap.appendChild(renderHead(gate, history.length));
    if (history.length) {
      wrap.appendChild(renderColumns(gate, history, params.compare));
    } else {
      wrap.appendChild(dom.el("p", "muted", "此门尚无判词记录。"));
    }
    wrap.appendChild(renderFoot(gate));
    dom.show(wrap);
  }

  function renderHead(gate, count) {
    const head = dom.el("div", "replay-compare__head");
    head.appendChild(dom.el("p", "kicker", "REPLAY"));
    head.appendChild(dom.el("h2", "replay-compare__title", "对照 · " + gate.book));
    head.appendChild(dom.el("p", "replay-compare__hint",
      "已记 " + count + " 次（每门至多三次，更旧的自行忘却）。"));
    return head;
  }

  function renderColumns(gate, history, compare) {
    const columns = dom.el("div", "replay-compare");
    const latest = history[history.length - 1];
    columns.appendChild(renderPanel(gate, "本次重演", latest));
    columns.appendChild(renderPastPanel(gate, history, compare));
    return columns;
  }

  function renderPastPanel(gate, history, compare) {
    const panel = dom.el("div", "replay-compare__panel");
    panel.appendChild(dom.el("p", "replay-compare__kicker", "历史判词"));
    const older = history.slice(0, -1);
    if (!older.length) {
      panel.appendChild(dom.el("p", "muted",
        "此门尚无更早的判词。再演一次，两种读法就能并排放下。"));
      return panel;
    }
    const index = normalizeIndex(compare, older.length);
    panel.appendChild(renderSwitcher(gate, older, index));
    panel.appendChild(renderEntryBody(gate, older[index]));
    return panel;
  }

  function normalizeIndex(compare, length) {
    const value = typeof compare === "number" ? compare : length - 1;
    if (value < 0 || value >= length) {
      return length - 1;
    }
    return value;
  }

  function renderSwitcher(gate, older, index) {
    const bar = dom.el("div", "replay-compare__switcher");
    older.forEach(function (entry, i) {
      const node = dom.button("第 " + (i + 1) + " 次",
        "btn btn--ghost replay-compare__switch" + (i === index ? " is-active" : ""),
        function () {
          SY.router.go("replay-compare", { gateId: gate.id, compare: i });
        });
      bar.appendChild(node);
    });
    return bar;
  }

  function renderPanel(gate, kicker, entry) {
    const panel = dom.el("div", "replay-compare__panel");
    panel.appendChild(dom.el("p", "replay-compare__kicker", kicker));
    panel.appendChild(renderEntryBody(gate, entry));
    return panel;
  }

  function renderEntryBody(gate, entry) {
    const body = dom.el("div", "replay-compare__body");
    body.appendChild(dom.el("h3", "replay-compare__verdict", entry.title));
    body.appendChild(dom.el("p", "replay-compare__text", entry.text));
    if (entry.interactionSummary) {
      body.appendChild(dom.el("p", "replay-compare__interaction",
        "门内机制 · " + entry.interactionSummary));
    }
    appendStake(body, gate, entry);
    if (entry.choices.length) {
      body.appendChild(renderChoiceList(entry));
    }
    return body;
  }

  function appendStake(body, gate, entry) {
    if (!entry.stakeChoice || !gate || !gate.stake) {
      return;
    }
    const option = gate.stake.options.find(function (candidate) {
      return candidate.id === entry.stakeChoice;
    });
    if (option) {
      body.appendChild(dom.el("p", "replay-compare__stake",
        "代价抉择 · " + option.label + "（代价：" + option.cost + "）"));
    }
  }

  function renderChoiceList(entry) {
    const list = dom.el("ul", "replay-compare__choices");
    entry.choices.forEach(function (chosen) {
      const item = dom.el("li", "replay-compare__choice");
      item.appendChild(dom.el("span", "replay-compare__round",
        "第 " + (chosen.round + 1) + " 问"));
      item.appendChild(dom.el("span", "replay-compare__choice-text", chosen.text));
      list.appendChild(item);
    });
    return list;
  }

  function renderFoot(gate) {
    const foot = dom.el("div", "replay-compare__actions");
    foot.appendChild(dom.button("再演一次", "btn", function () {
      SY.replay.start(gate.id);
    }));
    foot.appendChild(dom.button("回到门录", "btn btn--ghost", function () {
      SY.router.go("map");
    }));
    return foot;
  }

  screens.replay = { render: render };
  SY.router.register("replay-compare", screens.replay);
})();
