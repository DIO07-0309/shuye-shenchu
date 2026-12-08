/* ============================================================
   书页深处 · js/interactions/garden.js
   席勒 · 花园布置：三件花木放进三个位置，和谐度实时更新；
   确认后按和谐度给赞许或安慰，只结算一次。
   ============================================================ */
(function () {
  "use strict";

  const SY = (window.SY = window.SY || {});
  const dom = SY.dom;
  const shared = SY.interactionShared;
  const prefersReducedMotion = shared.prefersReducedMotion;
  const isTypingTarget = shared.isTypingTarget;
  const skipMechanism = shared.skipMechanism;
  const THRESHOLD = 70;
  const EMPTY = "空地";
  const FLAGS = { harmony: "garden-harmony", discord: "garden-discord" };

  /* ---------- 纯计算 ---------- */

  function elementById(elements, id) {
    return elements.filter(function (element) {
      return element && element.id === id;
    })[0] || null;
  }

  function contribution(element, slotId) {
    const value = element && element.harmony ? element.harmony[slotId] : 0;
    return typeof value === "number" && isFinite(value) ? value : 0;
  }

  /* 各个位置上的花木按位置累加和谐值，夹取到 0–100；未知花木不计。 */
  function harmonyScore(placement, elements) {
    const list = Array.isArray(elements) ? elements : [];
    const chosen = placement && typeof placement === "object" ? placement : {};
    const total = Object.keys(chosen).reduce(function (sum, slotId) {
      return sum + contribution(elementById(list, chosen[slotId]), slotId);
    }, 0);
    return Math.max(0, Math.min(100, total));
  }

  /* ---------- 数据校验 ---------- */

  function normalizeSlot(raw, seen) {
    if (!raw || typeof raw.id !== "string" || !raw.id || seen[raw.id]) {
      return null;
    }
    if (typeof raw.label !== "string" || !raw.label) {
      return null;
    }
    seen[raw.id] = true;
    return { id: raw.id, label: raw.label };
  }

  function normalizeHarmony(raw, slotIds) {
    const harmony = {};
    slotIds.forEach(function (slotId) {
      const value = raw && typeof raw === "object" ? raw[slotId] : null;
      if (typeof value === "number" && isFinite(value)) {
        harmony[slotId] = value;
      }
    });
    return harmony;
  }

  function normalizeElement(raw, slotIds, seen) {
    if (!raw || typeof raw.id !== "string" || !raw.id || seen[raw.id]) {
      return null;
    }
    if (typeof raw.label !== "string" || !raw.label) {
      return null;
    }
    seen[raw.id] = true;
    return { id: raw.id, label: raw.label, harmony: normalizeHarmony(raw.harmony, slotIds) };
  }

  function normalizeSlots(raw) {
    if (!Array.isArray(raw) || !raw.length) {
      return null;
    }
    const seen = {};
    const slots = [];
    for (let index = 0; index < raw.length; index += 1) {
      const slot = normalizeSlot(raw[index], seen);
      if (!slot) {
        return null;
      }
      slots.push(slot);
    }
    return slots;
  }

  function normalizeElements(raw, slotIds) {
    if (!Array.isArray(raw) || raw.length < slotIds.length) {
      return null;
    }
    const seen = {};
    const elements = [];
    for (let index = 0; index < raw.length; index += 1) {
      const element = normalizeElement(raw[index], slotIds, seen);
      if (!element) {
        return null;
      }
      elements.push(element);
    }
    return elements;
  }

  /* 数据缺字段时不崩溃：返回 null，由 render 直接放行。 */
  function normalize(raw) {
    if (!raw) {
      return null;
    }
    const slots = normalizeSlots(raw.slots);
    if (!slots) {
      return null;
    }
    const slotIds = slots.map(function (slot) {
      return slot.id;
    });
    const elements = normalizeElements(raw.elements, slotIds);
    return elements ? { slots: slots, elements: elements } : null;
  }

  /* ---------- 渲染 ---------- */

  function actionButton(className) {
    const button = dom.el("button", className);
    button.type = "button";
    return button;
  }

  function buildPlot(slot) {
    const button = actionButton("garden-plot");
    button.setAttribute("data-slot-id", slot.id);
    button.appendChild(dom.el("span", "garden-plot__label", slot.label));
    button.appendChild(dom.el("span", "garden-plot__element", EMPTY));
    return { slot: slot, button: button, occupant: button.querySelector(".garden-plot__element") };
  }

  function buildElement(element) {
    const button = actionButton("garden-element");
    button.setAttribute("data-element-id", element.id);
    button.setAttribute("aria-pressed", "false");
    button.appendChild(dom.el("span", "garden-element__label", element.label));
    button.appendChild(dom.el("span", "garden-element__state", "未布置"));
    return { element: element, button: button, state: button.querySelector(".garden-element__state") };
  }

  function buildMeter() {
    const wrap = dom.el("div", "garden__meter");
    const head = dom.el("div", "garden__meter-head");
    head.appendChild(dom.el("span", "garden__meter-label", "和谐度"));
    const value = dom.el("span", "garden__meter-value", "0");
    head.appendChild(value);
    const bar = dom.el("div", "garden__meter-bar");
    bar.setAttribute("role", "meter");
    bar.setAttribute("aria-valuemin", "0");
    bar.setAttribute("aria-valuemax", "100");
    bar.setAttribute("aria-label", "花园和谐度");
    const fill = dom.el("span", "garden__meter-fill");
    bar.appendChild(fill);
    wrap.appendChild(head);
    wrap.appendChild(bar);
    return { wrap: wrap, value: value, bar: bar, fill: fill };
  }

  function buildView(container) {
    const root = dom.el("div", "garden" + (prefersReducedMotion() ? " garden--instant" : ""));
    const scene = dom.el("div", "garden__scene");
    scene.setAttribute("role", "group");
    scene.setAttribute("aria-label", "花园的位置");
    const tray = dom.el("div", "garden__tray");
    tray.setAttribute("role", "group");
    tray.setAttribute("aria-label", "待布置的花木");
    const meter = buildMeter();
    const hint = dom.el("p", "garden__hint");
    hint.setAttribute("aria-live", "polite");
    const actions = dom.el("div", "garden__actions");
    const confirm = dom.el("button", "btn garden__confirm", "确认这座花园");
    confirm.type = "button";
    confirm.disabled = true;
    const result = dom.el("div", "garden__result");
    result.setAttribute("aria-live", "polite");
    actions.appendChild(confirm);
    root.appendChild(scene);
    root.appendChild(tray);
    root.appendChild(meter.wrap);
    root.appendChild(hint);
    root.appendChild(dom.el("p", "garden__keyhint",
      "数字键：1–3 选花木，4–6 选位置；Enter 确认，Esc 略过。"));
    root.appendChild(actions);
    root.appendChild(result);
    container.appendChild(root);
    return {
      root: root,
      scene: scene,
      tray: tray,
      meter: meter,
      hint: hint,
      confirm: confirm,
      result: result,
    };
  }

  /* ---------- 状态刷新 ---------- */

  function elementEntry(session, id) {
    return session.elements.filter(function (entry) {
      return entry.element.id === id;
    })[0] || null;
  }

  function elementLabel(session, id) {
    const entry = elementEntry(session, id);
    return entry ? entry.element.label : id;
  }

  function plotEntry(session, slotId) {
    return session.plots.filter(function (plot) {
      return plot.slot.id === slotId;
    })[0] || null;
  }

  function plotLabel(session, slotId) {
    const plot = plotEntry(session, slotId);
    return plot ? plot.slot.label : slotId;
  }

  function placedSlotOf(session, elementId) {
    const slotIds = Object.keys(session.placement);
    for (let index = 0; index < slotIds.length; index += 1) {
      if (session.placement[slotIds[index]] === elementId) {
        return slotIds[index];
      }
    }
    return "";
  }

  function allPlaced(session) {
    return session.data.slots.every(function (slot) {
      return Boolean(session.placement[slot.id]);
    });
  }

  function currentScore(session) {
    return harmonyScore(session.placement, session.data.elements);
  }

  function updatePlots(session) {
    session.plots.forEach(function (plot) {
      const elementId = session.placement[plot.slot.id];
      const entry = elementId ? elementEntry(session, elementId) : null;
      plot.occupant.textContent = entry ? entry.element.label : EMPTY;
      plot.button.classList.toggle("has-element", Boolean(entry));
      plot.button.setAttribute("aria-label", plot.slot.label + "：" +
        (entry ? entry.element.label : EMPTY) + "。按下更换花木。");
    });
  }

  function updateElements(session) {
    session.elements.forEach(function (entry) {
      const slotId = placedSlotOf(session, entry.element.id);
      const selected = session.selected === entry.element.id;
      entry.button.setAttribute("aria-pressed", selected ? "true" : "false");
      entry.button.classList.toggle("is-placed", Boolean(slotId));
      entry.state.textContent = slotId ? "已在" + plotLabel(session, slotId) : "未布置";
    });
  }

  function updateMeter(session) {
    const score = currentScore(session);
    session.view.meter.value.textContent = String(Math.round(score));
    session.view.meter.fill.style.width = score + "%";
    session.view.meter.fill.setAttribute("data-passed",
      score >= THRESHOLD ? "true" : "false");
    session.view.meter.bar.setAttribute("aria-valuenow", String(Math.round(score)));
  }

  function refresh(session) {
    updatePlots(session);
    updateElements(session);
    updateMeter(session);
    session.view.confirm.disabled = !allPlaced(session) || session.applied;
  }

  /* ---------- 布置 ---------- */

  function selectElement(session, elementId) {
    if (session.applied) {
      return;
    }
    session.selected = session.selected === elementId ? "" : elementId;
    session.view.hint.textContent = session.selected
      ? "已选「" + elementLabel(session, session.selected) + "」：点一个位置放下。"
      : "";
    refresh(session);
  }

  /* 有选中的花木就放进这个位置（并从旧位置移走）；否则清空这个位置。 */
  function activatePlot(session, slotId) {
    if (session.applied) {
      return;
    }
    if (!session.selected) {
      const removed = session.placement[slotId];
      session.placement[slotId] = null;
      refresh(session);
      session.view.hint.textContent = removed
        ? "已从「" + plotLabel(session, slotId) + "」收起「" +
          elementLabel(session, removed) + "」。"
        : "先在花木中选一件，再点位置。";
      return;
    }
    const elementId = session.selected;
    Object.keys(session.placement).forEach(function (otherSlot) {
      if (session.placement[otherSlot] === elementId) {
        session.placement[otherSlot] = null;
      }
    });
    session.placement[slotId] = elementId;
    session.selected = "";
    session.view.hint.textContent =
      "已把「" + elementLabel(session, elementId) + "」放进「" + plotLabel(session, slotId) + "」。";
    refresh(session);
  }

  /* ---------- 结算 ---------- */

  function outcomeFor(score) {
    if (score >= THRESHOLD) {
      return {
        passed: true,
        flag: FLAGS.harmony,
        marks: { beauty: 1 },
        title: "席勒的赞许",
        line: "席勒在你身后看了很久，才说：「这就是我说的游戏：不是消遣，" +
          "是让每件事物各得其所，而人不必强迫它们。」",
      };
    }
    return {
      passed: false,
      flag: FLAGS.discord,
      marks: {},
      title: "席勒的安慰",
      line: "席勒没有责备你。他把灯挪了挪，说：「不和谐也是一种布置，" +
        "只要你知道自己为什么这样放。美不证明什么，可它从不撒谎。」",
    };
  }

  function setControlsDisabled(session, disabled) {
    session.plots.forEach(function (plot) {
      plot.button.disabled = disabled;
    });
    session.elements.forEach(function (entry) {
      entry.button.disabled = disabled;
    });
  }

  function renderResult(session) {
    const outcome = session.outcome;
    const panel = session.view.result;
    panel.textContent = "";
    panel.classList.add("is-visible");
    panel.appendChild(dom.el("p", "garden__result-kicker",
      "花园 · 和谐度 " + Math.round(session.score)));
    panel.appendChild(dom.el("p", "garden__result-title", outcome.title));
    panel.appendChild(dom.el("p", "garden__result-line", outcome.line));
    if (outcome.passed) {
      panel.appendChild(dom.el("p", "garden__result-marks", "审美印记 +1"));
    }
    const proceed = dom.button("收下这座花园", "btn garden__continue", function () {
      settle(session);
    });
    panel.appendChild(proceed);
    proceed.focus();
  }

  function confirmGarden(session) {
    if (session.applied || !allPlaced(session)) {
      return;
    }
    session.applied = true;
    session.score = currentScore(session);
    session.outcome = outcomeFor(session.score);
    setControlsDisabled(session, true);
    session.view.confirm.disabled = true;
    session.view.confirm.textContent = "已确认";
    session.context.apply({
      marks: session.outcome.marks,
      flags: [session.outcome.flag],
      summary: "花园布置：和谐度 " + Math.round(session.score) +
        (session.outcome.passed ? "，席勒赞许。" : "，席勒安慰。"),
    });
    renderResult(session);
  }

  function settle(session) {
    if (!session.applied || session.settled) {
      return;
    }
    session.settled = true;
    session.detachKeyboard();
    session.done();
  }

  /* ---------- 绑定 ---------- */

  function bindGarden(session) {
    session.plots.forEach(function (plot) {
      plot.button.addEventListener("click", function () {
        activatePlot(session, plot.slot.id);
      });
    });
    session.elements.forEach(function (entry) {
      entry.button.addEventListener("click", function () {
        selectElement(session, entry.element.id);
      });
    });
    session.view.confirm.addEventListener("click", function () {
      confirmGarden(session);
    });
  }

  function numberedControls(session) {
    const elements = session.elements.map(function (entry) {
      return entry.button;
    });
    const plots = session.plots.map(function (plot) {
      return plot.button;
    });
    return elements.concat(plots);
  }

  function handleNumber(session, event) {
    const button = numberedControls(session)[Number(event.key) - 1];
    if (button && !button.disabled) {
      button.click();
      event.preventDefault();
    }
  }

  function handleEnter(session, event) {
    if (event.target && event.target.tagName === "BUTTON") {
      return;
    }
    if (session.applied) {
      const proceed = session.view.result.querySelector(".garden__continue");
      if (proceed) {
        proceed.click();
        event.preventDefault();
      }
      return;
    }
    if (!session.view.confirm.disabled) {
      confirmGarden(session);
      event.preventDefault();
    }
  }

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
        handleNumber(session, event);
      } else if (event.key === "Enter") {
        handleEnter(session, event);
      } else if (event.key === "Escape") {
        skipMechanism(event);
      }
    };
    session.detachKeyboard = function () {
      document.removeEventListener("keydown", handler);
    };
    document.addEventListener("keydown", handler);
    const skip = document.querySelector(".interaction__skip");
    if (skip) {
      skip.addEventListener("click", session.detachKeyboard, { once: true });
    }
  }

  /* ---------- 入口 ---------- */

  function render(container, context, done) {
    const data = normalize(context && context.gate && context.gate.interaction);
    if (!data) {
      done();
      return;
    }
    const view = buildView(container);
    const session = {
      data: data,
      context: context,
      done: done,
      view: view,
      plots: [],
      elements: [],
      placement: {},
      selected: "",
      score: 0,
      outcome: null,
      applied: false,
      settled: false,
      detachKeyboard: function () {},
    };
    data.slots.forEach(function (slot) {
      const plot = buildPlot(slot);
      view.scene.appendChild(plot.button);
      session.plots.push(plot);
    });
    data.elements.forEach(function (element) {
      const entry = buildElement(element);
      view.tray.appendChild(entry.button);
      session.elements.push(entry);
    });
    bindGarden(session);
    bindKeyboard(session);
    refresh(session);
  }

  SY.interactions.harmonyScore = harmonyScore;
  SY.interactions.gardenFlags = FLAGS;
  SY.interactions.register("garden", { render: render });
})();
