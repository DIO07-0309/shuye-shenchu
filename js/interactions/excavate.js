/* ============================================================
   书页深处 · js/interactions/excavate.js
   尼采 · 谱系发掘：三层土逐层挖开，每层选择带走或掩埋；
   最后一层处理完，汇总印记并只结算一次。
   ============================================================ */
(function () {
  "use strict";

  const SY = (window.SY = window.SY || {});
  const dom = SY.dom;
  const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";
  const KEEP = "keep";
  const BURY = "bury";
  const ORDINALS = ["一", "二", "三", "四", "五", "六"];

  /* ---------- 纯计算 ---------- */

  /* 有效土层：有 id，且同一个 id 只取第一次出现。 */
  function validLayers(layers) {
    const seen = {};
    return (Array.isArray(layers) ? layers : []).filter(function (layer) {
      if (!layer || typeof layer.id !== "string" || !layer.id) {
        return false;
      }
      if (Object.prototype.hasOwnProperty.call(seen, layer.id)) {
        return false;
      }
      seen[layer.id] = true;
      return true;
    });
  }

  function marksOf(entry) {
    return entry && entry.marks && typeof entry.marks === "object" ? entry.marks : null;
  }

  function addMarks(totals, marks) {
    if (!marks) {
      return;
    }
    Object.keys(marks).forEach(function (markId) {
      const value = marks[markId];
      if (typeof value === "number" && isFinite(value)) {
        totals[markId] = (totals[markId] || 0) + value;
      }
    });
  }

  function choiceOf(choices, layer) {
    const choice = choices && typeof choices === "object" ? choices[layer.id] : null;
    return choice === KEEP || choice === BURY ? choice : null;
  }

  /* 总结：只统计已作选择的层；kept / buried 里存的是层 id。 */
  function excavationSummary(choices, layers) {
    const summary = { kept: [], buried: [], marks: {} };
    validLayers(layers).forEach(function (layer) {
      const choice = choiceOf(choices, layer);
      if (!choice) {
        return;
      }
      (choice === KEEP ? summary.kept : summary.buried).push(layer.id);
      addMarks(summary.marks, marksOf(choice === KEEP ? layer.keep : layer.bury));
    });
    return summary;
  }

  /* ---------- 数据校验 ---------- */

  function normalizeMarks(raw) {
    const marks = {};
    if (!raw || typeof raw !== "object") {
      return marks;
    }
    Object.keys(raw).forEach(function (markId) {
      if (typeof raw[markId] === "number" && isFinite(raw[markId])) {
        marks[markId] = raw[markId];
      }
    });
    return marks;
  }

  function normalizeChoice(raw) {
    return { marks: normalizeMarks(raw && raw.marks) };
  }

  function normalizeLayer(raw, seen) {
    if (!raw || typeof raw.id !== "string" || !raw.id || seen[raw.id]) {
      return null;
    }
    if (typeof raw.label !== "string" || !raw.label) {
      return null;
    }
    if (typeof raw.text !== "string" || !raw.text) {
      return null;
    }
    seen[raw.id] = true;
    return {
      id: raw.id,
      depth: typeof raw.depth === "string" ? raw.depth : "",
      label: raw.label,
      text: raw.text,
      keep: normalizeChoice(raw.keep),
      bury: normalizeChoice(raw.bury),
    };
  }

  /* 数据缺字段时不崩溃：返回 null，由 render 直接放行。 */
  function normalize(raw) {
    if (!raw || !Array.isArray(raw.layers) || !raw.layers.length) {
      return null;
    }
    const seen = {};
    const layers = [];
    for (let index = 0; index < raw.layers.length; index += 1) {
      const layer = normalizeLayer(raw.layers[index], seen);
      if (!layer) {
        return null;
      }
      layers.push(layer);
    }
    return { layers: layers };
  }

  /* ---------- 渲染 ---------- */

  function prefersReducedMotion() {
    return Boolean(window.matchMedia && window.matchMedia(REDUCED_MOTION).matches);
  }

  function actionButton(label, className) {
    const button = dom.el("button", className, label);
    button.type = "button";
    return button;
  }

  function buildLayer(layer, index) {
    const item = dom.el("li", "excavate-layer");
    item.setAttribute("data-layer-id", layer.id);
    const head = dom.el("div", "excavate-layer__head");
    head.appendChild(dom.el("span", "excavate-layer__depth",
      layer.depth || "第 " + (index + 1) + " 层"));
    head.appendChild(dom.el("span", "excavate-layer__label", layer.label));
    const state = dom.el("span", "excavate-layer__state", "封存");
    head.appendChild(state);
    const text = dom.el("p", "excavate-layer__text", layer.text);
    text.hidden = true;
    const actions = dom.el("div", "excavate-layer__actions");
    const dig = actionButton("挖开这一层", "btn btn--ghost excavate-layer__dig");
    const keep = actionButton("带走", "btn excavate-layer__keep");
    const bury = actionButton("掩埋", "btn btn--ghost excavate-layer__bury");
    keep.hidden = true;
    bury.hidden = true;
    actions.appendChild(dig);
    actions.appendChild(keep);
    actions.appendChild(bury);
    item.appendChild(head);
    item.appendChild(text);
    item.appendChild(actions);
    return { layer: layer, item: item, state: state, text: text, dig: dig, keep: keep, bury: bury };
  }

  function buildView(container, data) {
    const root = dom.el("div",
      "excavate" + (prefersReducedMotion() ? " excavate--instant" : ""));
    const progress = dom.el("p", "excavate__progress");
    progress.setAttribute("aria-live", "polite");
    const list = dom.el("ol", "excavate__layers");
    const entries = data.layers.map(function (layer, index) {
      const entry = buildLayer(layer, index);
      list.appendChild(entry.item);
      return entry;
    });
    const summary = dom.el("div", "excavate__summary");
    summary.setAttribute("aria-live", "polite");
    root.appendChild(progress);
    root.appendChild(list);
    root.appendChild(dom.el("p", "excavate__keyhint", "数字键选择，Enter 继续，Esc 略过。"));
    root.appendChild(summary);
    container.appendChild(root);
    return { root: root, progress: progress, entries: entries, summary: summary };
  }

  /* ---------- 状态刷新 ---------- */

  function progressLine(session) {
    const total = session.data.layers.length;
    if (session.complete) {
      return total + " 层土都已处理：带走的成为你的谱系，掩埋的留在地下。";
    }
    const ordinal = ORDINALS[session.activeIndex] || String(session.activeIndex + 1);
    return "第" + ordinal + "层 · 共 " + total + " 层。挖开之后，选择带走或掩埋。";
  }

  function stateText(choice, active, dug) {
    if (choice) {
      return choice === KEEP ? "已带走" : "已掩埋";
    }
    if (!active) {
      return "封存";
    }
    return dug ? "已挖开 · 待抉择" : "待挖开";
  }

  function updateEntry(session, entry, index) {
    const choice = session.choices[entry.layer.id];
    const active = !choice && index === session.activeIndex;
    const open = active && session.dug;
    entry.item.classList.toggle("is-active", active);
    entry.item.classList.toggle("is-open", open);
    entry.item.classList.toggle("is-kept", choice === KEEP);
    entry.item.classList.toggle("is-buried", choice === BURY);
    entry.item.classList.toggle("is-sealed", !active && !choice);
    entry.text.hidden = !(choice || open);
    entry.dig.hidden = !active || session.dug;
    entry.keep.hidden = !open;
    entry.bury.hidden = !open;
    entry.dig.disabled = Boolean(choice);
    entry.keep.disabled = Boolean(choice);
    entry.bury.disabled = Boolean(choice);
    entry.state.textContent = stateText(choice, active, session.dug);
  }

  function refresh(session) {
    session.view.entries.forEach(function (entry, index) {
      updateEntry(session, entry, index);
    });
    session.view.progress.textContent = progressLine(session);
  }

  /* ---------- 发掘与结算 ---------- */

  function dig(session, index) {
    if (session.applied || session.dug || index !== session.activeIndex) {
      return;
    }
    if (session.choices[session.data.layers[index].id]) {
      return;
    }
    session.dug = true;
    refresh(session);
    session.view.entries[index].keep.focus();
  }

  function choose(session, index, choice) {
    if (session.applied || !session.dug || index !== session.activeIndex) {
      return;
    }
    const layer = session.data.layers[index];
    if (session.choices[layer.id]) {
      return;
    }
    session.choices[layer.id] = choice;
    session.dug = false;
    session.activeIndex += 1;
    if (session.activeIndex >= session.data.layers.length) {
      session.complete = true;
    }
    refresh(session);
    if (session.complete) {
      finish(session);
    } else {
      session.view.entries[session.activeIndex].dig.focus();
    }
  }

  function layerLabel(session, id) {
    const layer = session.data.layers.filter(function (candidate) {
      return candidate.id === id;
    })[0];
    return layer ? layer.label : id;
  }

  function joinedLabels(session, ids) {
    return ids.length
      ? "「" + ids.map(function (id) {
        return layerLabel(session, id);
      }).join("」「") + "」"
      : "零层";
  }

  function markLabel(markId) {
    const mark = typeof SY.markById === "function" ? SY.markById(markId) : null;
    return mark ? mark.short : markId;
  }

  function marksLine(marks) {
    const parts = Object.keys(marks).map(function (markId) {
      return markLabel(markId) + " ×" + marks[markId];
    });
    return parts.length ? parts.join("、") : "无";
  }

  function summaryLine(session, summary) {
    return "谱系发掘：带走" + joinedLabels(session, summary.kept) +
      "，掩埋" + joinedLabels(session, summary.buried) +
      "；印记：" + marksLine(summary.marks) + "。";
  }

  function addSummaryRow(mount, term, value) {
    const row = dom.el("div", "excavate__summary-row");
    row.appendChild(dom.el("span", "excavate__summary-term", term));
    row.appendChild(dom.el("span", "excavate__summary-value", value));
    mount.appendChild(row);
  }

  function renderSummary(session, summary) {
    const panel = session.view.summary;
    panel.textContent = "";
    panel.appendChild(dom.el("p", "excavate__summary-kicker", "谱系总结"));
    addSummaryRow(panel, "带走", summary.kept.length
      ? summary.kept.map(function (id) {
        return layerLabel(session, id);
      }).join("、")
      : "无");
    addSummaryRow(panel, "掩埋", summary.buried.length
      ? summary.buried.map(function (id) {
        return layerLabel(session, id);
      }).join("、")
      : "无");
    addSummaryRow(panel, "印记", marksLine(summary.marks));
    const proceed = dom.button("收下这份谱系", "btn excavate__continue", function () {
      settle(session);
    });
    panel.appendChild(proceed);
    panel.classList.add("is-visible");
    proceed.focus();
  }

  function finish(session) {
    if (session.applied) {
      return;
    }
    session.applied = true;
    const summary = excavationSummary(session.choices, session.data.layers);
    session.context.apply({ marks: summary.marks, summary: summaryLine(session, summary) });
    renderSummary(session, summary);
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

  function bindLayers(session) {
    session.view.entries.forEach(function (entry, index) {
      entry.dig.addEventListener("click", function () {
        dig(session, index);
      });
      entry.keep.addEventListener("click", function () {
        choose(session, index, KEEP);
      });
      entry.bury.addEventListener("click", function () {
        choose(session, index, BURY);
      });
    });
  }

  function isTypingTarget(node) {
    const tag = node && node.tagName;
    return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT";
  }

  function skipMechanism(event) {
    const skip = document.querySelector(".interaction__skip");
    if (skip) {
      skip.click();
      event.preventDefault();
    }
  }

  function visibleActions(session) {
    const entry = session.view.entries[session.activeIndex];
    if (!entry || session.complete) {
      return [];
    }
    return session.dug ? [entry.keep, entry.bury] : [entry.dig];
  }

  function handleNumber(session, event) {
    const button = visibleActions(session)[Number(event.key) - 1];
    if (button && !button.hidden && !button.disabled) {
      button.click();
      event.preventDefault();
    }
  }

  function handleEnter(session, event) {
    if (event.target && event.target.tagName === "BUTTON") {
      return;
    }
    if (session.complete) {
      const proceed = session.view.summary.querySelector(".excavate__continue");
      if (proceed) {
        proceed.click();
        event.preventDefault();
      }
      return;
    }
    if (!session.dug) {
      const digButton = visibleActions(session)[0];
      if (digButton) {
        digButton.click();
        event.preventDefault();
      }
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
    const session = {
      data: data,
      context: context,
      done: done,
      choices: {},
      activeIndex: 0,
      dug: false,
      complete: false,
      applied: false,
      settled: false,
      detachKeyboard: function () {},
    };
    session.view = buildView(container, data);
    bindLayers(session);
    bindKeyboard(session);
    refresh(session);
  }

  SY.interactions.excavationSummary = excavationSummary;
  SY.interactions.register("excavate", { render: render });
})();
