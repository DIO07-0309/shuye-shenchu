/* ============================================================
   书页深处 · js/interactions/balance.js
   伊利亚特 · 命运天平：两回合放置砝码，梁身倾斜、定格并结算。
   力矩：砝码依 weights 次序左右交替，每枚 18；角度夹取到 ±18。
   ============================================================ */
(function () {
  "use strict";

  const SY = (window.SY = window.SY || {});
  const dom = SY.dom;
  const shared = SY.interactionShared;
  const prefersReducedMotion = shared.prefersReducedMotion;
  const isTypingTarget = shared.isTypingTarget;
  const skipMechanism = shared.skipMechanism;
  const HEFT = 18;

  const SCALE_MARKUP = [
    '<svg class="balance__scale" viewBox="0 0 320 200" role="img" aria-label="命运天平">',
    '  <g class="balance__stand">',
    '    <line x1="160" y1="60" x2="160" y2="172"/>',
    '    <line x1="122" y1="176" x2="198" y2="176"/>',
    '    <path d="M138 176 Q160 160 182 176"/>',
    '  </g>',
    '  <g class="balance__beam">',
    '    <line x1="46" y1="56" x2="274" y2="56"/>',
    '    <circle cx="46" cy="56" r="4"/>',
    '    <circle cx="274" cy="56" r="4"/>',
    '    <g class="balance__pan balance__pan--left">',
    '      <line x1="46" y1="56" x2="46" y2="100"/>',
    '      <path d="M18 100 H74 Q64 120 46 120 Q28 120 18 100 Z"/>',
    '    </g>',
    '    <g class="balance__pan balance__pan--right">',
    '      <line x1="274" y1="56" x2="274" y2="100"/>',
    '      <path d="M246 100 H302 Q292 120 274 120 Q256 120 246 100 Z"/>',
    '    </g>',
    '  </g>',
    '  <circle class="balance__pivot" cx="160" cy="56" r="6"/>',
    '</svg>',
  ].join("");

  /* ---------- 纯计算 ---------- */

  /* 相邻砝码左右相抵：第 1、3、5… 枚压左盘，第 2、4、6… 枚压右盘。 */
  function torqueOf(index) {
    return index % 2 === 0 ? -HEFT : HEFT;
  }

  function clampAngle(sum) {
    return Math.max(-HEFT, Math.min(HEFT, sum));
  }

  function dominantOf(totals, weights) {
    let dominant = "";
    let heaviest = 0;
    (Array.isArray(weights) ? weights : []).forEach(function (weight) {
      if (!weight || typeof weight.id !== "string") {
        return;
      }
      const pull = totals[weight.id] || 0;
      if (pull > heaviest) {
        dominant = weight.id;
        heaviest = pull;
      }
    });
    return dominant;
  }

  /* 力矩之和：同名砝码叠加；未知砝码忽略；角度始终在 [-18, 18]。 */
  function balanceTilt(placed, weights) {
    const list = Array.isArray(weights) ? weights : [];
    const totals = Object.create(null);
    let sum = 0;
    (Array.isArray(placed) ? placed : []).forEach(function (id) {
      const index = list.findIndex(function (weight) {
        return weight && weight.id === id;
      });
      if (index === -1) {
        return;
      }
      sum += torqueOf(index);
      totals[id] = (totals[id] || 0) + HEFT;
    });
    return { angle: clampAngle(sum), dominant: dominantOf(totals, list) };
  }

  function weightById(weights, id) {
    return (Array.isArray(weights) ? weights : []).find(function (weight) {
      return Boolean(weight) && weight.id === id;
    }) || null;
  }

  function sumMarks(placed, weights) {
    const totals = {};
    placed.forEach(function (id) {
      const weight = weightById(weights, id);
      const marks = (weight && weight.marks) || {};
      Object.keys(marks).forEach(function (markId) {
        if (typeof marks[markId] === "number") {
          totals[markId] = (totals[markId] || 0) + marks[markId];
        }
      });
    });
    return totals;
  }

  function marksHint(marks) {
    return Object.keys(marks || {}).map(function (markId) {
      const mark = SY.markById(markId);
      return (mark ? mark.short : markId) + " +" + marks[markId];
    }).join(" · ");
  }

  /* ---------- 数据校验 ---------- */

  function isWeight(weight) {
    return Boolean(weight) && typeof weight.id === "string" && weight.id.length > 0;
  }

  /* 数据缺字段时不崩溃：返回 null，由 render 直接放行。 */
  function normalize(raw) {
    if (!raw || !Array.isArray(raw.weights)) {
      return null;
    }
    const weights = raw.weights.filter(isWeight);
    const turns = raw.turns;
    const turnsValid = typeof turns === "number" && Math.floor(turns) === turns &&
      turns >= 1 && turns <= weights.length;
    if (!weights.length || weights.length !== raw.weights.length || !turnsValid) {
      return null;
    }
    return {
      turns: turns,
      weights: weights,
      reactions: raw.reactions && typeof raw.reactions === "object" ? raw.reactions : {},
      summary: typeof raw.summary === "string" ? raw.summary : "",
    };
  }

  /* ---------- 渲染 ---------- */

  function buildScale() {
    const stage = dom.el("div", "balance__stage");
    stage.innerHTML = SCALE_MARKUP;
    return stage;
  }

  function buildWeightButton(weight, index) {
    const button = dom.el("button", "balance-weight");
    button.type = "button";
    button.setAttribute("data-weight-id", weight.id);
    button.appendChild(dom.el("span", "balance-weight__index", String(index + 1)));
    button.appendChild(dom.el("span", "balance-weight__label", weight.label || weight.id));
    const hint = marksHint(weight.marks);
    if (hint) {
      button.appendChild(dom.el("span", "balance-weight__marks", hint));
    }
    button.appendChild(dom.el("span", "balance-weight__state"));
    return button;
  }

  function buildWeights(data) {
    const list = dom.el("ul", "balance__weights");
    data.weights.forEach(function (weight, index) {
      const item = dom.el("li");
      item.appendChild(buildWeightButton(weight, index));
      list.appendChild(item);
    });
    return list;
  }

  function buildView(container, data) {
    const root = dom.el("div", "balance" + (prefersReducedMotion() ? " balance--instant" : ""));
    const turn = dom.el("p", "balance__turn");
    turn.setAttribute("aria-live", "polite");
    const result = dom.el("div", "balance__result");
    result.setAttribute("aria-live", "polite");
    root.appendChild(buildScale());
    root.appendChild(turn);
    root.appendChild(buildWeights(data));
    root.appendChild(dom.el("p", "balance__keyhint", "按数字键也可放置砝码。"));
    root.appendChild(result);
    container.appendChild(root);
    return {
      root: root,
      beam: root.querySelector(".balance__beam"),
      pans: Array.prototype.slice.call(root.querySelectorAll(".balance__pan")),
      turn: turn,
      list: root.querySelector(".balance__weights"),
      result: result,
    };
  }

  /* 梁身旋转；托盘绕挂点反向旋转，保持水平。 */
  function applyTilt(view, angle) {
    view.beam.style.transform = "rotate(" + angle + "deg)";
    view.pans.forEach(function (pan) {
      pan.style.transform = "rotate(" + (-angle) + "deg)";
    });
  }

  function updateTurn(session) {
    session.view.turn.textContent = session.frozen
      ? "天平已定格。"
      : "第 " + (session.placed.length + 1) + " 次放置 · 共 " + session.data.turns + " 次";
  }

  function buttonFor(view, id) {
    return Array.prototype.slice.call(view.list.querySelectorAll(".balance-weight"))
      .filter(function (button) {
        return button.getAttribute("data-weight-id") === id;
      })[0] || null;
  }

  function markPlaced(button) {
    button.disabled = true;
    button.classList.add("is-placed");
    const state = button.querySelector(".balance-weight__state");
    if (state) {
      state.textContent = "已放上";
    }
  }

  function placeWeight(session, id) {
    if (session.frozen || session.placed.indexOf(id) !== -1) {
      return;
    }
    const button = buttonFor(session.view, id);
    if (!button || button.disabled) {
      return;
    }
    markPlaced(button);
    session.placed.push(id);
    const tilt = balanceTilt(session.placed, session.data.weights);
    applyTilt(session.view, tilt.angle);
    updateTurn(session);
    if (session.placed.length >= session.data.turns) {
      freeze(session, tilt);
    }
  }

  function resultSummary(session) {
    const labels = session.placed.map(function (id) {
      const weight = weightById(session.data.weights, id);
      return weight ? weight.label || weight.id : id;
    });
    if (!session.data.summary) {
      return labels.length ? "命运天平：" + labels.join("与") : "";
    }
    return labels.length
      ? session.data.summary + "（" + labels.join("、") + "）"
      : session.data.summary;
  }

  function settle(session) {
    if (session.settled) {
      return;
    }
    session.settled = true;
    session.context.apply({
      marks: sumMarks(session.placed, session.data.weights),
      summary: resultSummary(session),
    });
    session.detachKeyboard();
    session.done();
  }

  function buildSettleAction(session) {
    const actions = dom.el("div", "balance__actions");
    actions.appendChild(dom.button("收下天平的判词", "btn balance__continue", function () {
      settle(session);
    }));
    return actions;
  }

  function freeze(session, tilt) {
    session.frozen = true;
    updateTurn(session);
    weightButtons(session.view).forEach(function (button) {
      button.disabled = true;
    });
    shared.hideSkip();
    const result = session.view.result;
    result.classList.add("is-visible");
    result.appendChild(dom.el("p", "balance__reaction",
      session.data.reactions[tilt.dominant] || "天平沉默，阿喀琉斯也沉默。"));
    result.appendChild(dom.el("p", "balance__result-marks",
      "天平记下的印记：" + (marksHint(sumMarks(session.placed, session.data.weights)) || "无")));
    result.appendChild(buildSettleAction(session));
    const action = result.querySelector(".balance__continue");
    if (action) {
      action.focus();
    }
  }

  /* ---------- 键盘 ---------- */

  function bindKeyboard(session) {
    const handler = function (event) {
      if (!document.body.contains(session.view.root)) {
        document.removeEventListener("keydown", handler);
        return;
      }
      if (event.defaultPrevented || isTypingTarget(event.target) ||
          document.querySelector(".help-backdrop")) {
        return;
      }
      if (/^[1-9]$/.test(event.key)) {
        const button = weightButtons(session.view)[Number(event.key) - 1];
        if (button && !button.disabled) {
          button.click();
          event.preventDefault();
        }
      } else if (event.key === "Escape") {
        if (session.frozen) {
          settle(session);
          event.preventDefault();
        } else {
          skipMechanism(event);
        }
      }
    };
    const detach = function () {
      document.removeEventListener("keydown", handler);
    };
    session.detachKeyboard = detach;
    document.addEventListener("keydown", handler);
    const skip = document.querySelector(".interaction__skip");
    if (skip) {
      skip.addEventListener("click", detach, { once: true });
    }
  }

  function weightButtons(view) {
    return Array.prototype.slice.call(view.list.querySelectorAll(".balance-weight"));
  }

  function bindWeights(session) {
    weightButtons(session.view).forEach(function (button) {
      button.addEventListener("click", function () {
        placeWeight(session, button.getAttribute("data-weight-id"));
      });
    });
  }

  /* ---------- 入口 ---------- */

  function render(container, context, done) {
    const data = normalize(context && context.gate && context.gate.interaction);
    if (!data) {
      done();
      return;
    }
    const session = {
      data: data,
      context: context,
      done: done,
      view: buildView(container, data),
      placed: [],
      frozen: false,
      settled: false,
      detachKeyboard: function () {},
    };
    bindWeights(session);
    bindKeyboard(session);
    updateTurn(session);
  }

  SY.interactions.balanceTilt = balanceTilt;
  SY.interactions.register("balance", { render: render });
})();
