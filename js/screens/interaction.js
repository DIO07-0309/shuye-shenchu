/* ============================================================
   书页深处 · js/screens/interaction.js
   门内机制调度：外壳、跳过、结算与重复进入的只读处理。
   ============================================================ */
(function () {
  "use strict";

  const SY = (window.SY = window.SY || {});
  const dom = SY.dom;
  const screens = (SY.screens = SY.screens || {});

  /* 机制只结算一次：结果写入门记录，之后无论刷新还是重进都只读。 */
  function render(gate, onFinish) {
    const next = once(typeof onFinish === "function" ? onFinish : function () {});
    const spec = gate && gate.interaction ? SY.interactions.get(gate.interaction.type) : null;
    if (!spec) {
      next();
      return;
    }
    const state = SY.state.current();
    const record = SY.gates.record(state, gate.id);
    if (record.interaction) {
      next();
      return;
    }
    renderShell(gate, spec, state, next);
  }

  function renderShell(gate, spec, state, next) {
    const wrap = dom.el("div", "gate-screen");
    wrap.appendChild(SY.screens.gate.renderPlate(gate));

    const panel = dom.el("div", "topics-screen interaction-screen");
    panel.appendChild(renderHead(gate));
    const mount = dom.el("div", "interaction-mount");
    panel.appendChild(mount);
    panel.appendChild(renderFooter(next));
    wrap.appendChild(panel);

    dom.show(wrap);
    startMechanism(spec, mount, createContext(gate, state, next), next);
  }

  function renderHead(gate) {
    const data = gate.interaction;
    const head = dom.el("div", "topics__head");
    head.appendChild(dom.el("p", "topics__kicker", "门内机制 · " + (gate.chapter || "")));
    head.appendChild(dom.el("h3", "interaction__title", data.title || "门内机制"));
    const hint = data.prompt || data.motion || "";
    if (hint) {
      head.appendChild(dom.el("p", "topics__hint", hint));
    }
    return head;
  }

  function renderFooter(next) {
    const actions = dom.el("div", "topics__actions interaction__actions");
    actions.appendChild(dom.button("略过此节", "btn btn--ghost interaction__skip", next));
    return actions;
  }

  /* 外壳先挂到页面，机制再往里画；机制出错时也走同一条出口。 */
  function startMechanism(spec, mount, context, done) {
    try {
      spec.render(mount, context, done);
    } catch (error) {
      console.error(error);
      done();
    }
  }

  function createContext(gate, state, done) {
    return {
      gate: gate,
      state: state,
      apply: function (result) {
        applyResult(gate, state, result);
      },
      finish: done,
    };
  }

  /* 通过既有系统落账：印记、旗帜、门内关系与同伴关系，最后存档。 */
  function applyResult(gate, state, result) {
    const record = SY.gates.record(state, gate.id);
    if (record.interaction) {
      return;
    }
    const applied = result || {};
    SY.marks.add(state, applied.marks);
    if (Array.isArray(applied.flags)) {
      applied.flags.forEach(function (flag) {
        state.flags[flag] = true;
      });
    }
    if (typeof applied.bond === "number") {
      SY.bonds.adjust(state, gate.id, applied.bond);
    }
    if (typeof applied.companion === "number") {
      SY.bonds.companionAdjust(state, applied.companion);
    }
    record.interaction = {
      type: gate.interaction.type,
      summary: applied.summary || gate.interaction.summary || "",
      result: applied,
    };
    SY.state.save(state);
  }

  function once(fn) {
    let called = false;
    return function () {
      if (called) {
        return;
      }
      called = true;
      fn();
    };
  }

  screens.interaction = { render: render };
})();
