/* ============================================================
   书页深处 · js/interactions/clause.js
   卢梭 · 起草法条：主语、谓语、但书三段各选一项，
   实时拼出法条并估算公意支持率；确认后落笔。
   ============================================================ */
(function () {
  "use strict";

  const SY = (window.SY = window.SY || {});
  const dom = SY.dom;
  const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";
  const PART_ORDER = ["subject", "predicate", "proviso"];
  const PART_LABELS = { subject: "谁在立法", predicate: "立什么法", proviso: "但书" };
  const MOCK_THRESHOLD = 50;
  const PLACEHOLDER = "……";

  /* ---------- 纯计算 ---------- */

  function finiteNumber(value, fallback) {
    return typeof value === "number" && isFinite(value) ? value : fallback;
  }

  function weightOf(weights, id) {
    return weights && typeof weights === "object" ? finiteNumber(weights[id], 0) : 0;
  }

  /* 基础支持率加上所选条款的权重，夹取到 0–100；未知选项不加分。 */
  function supportScore(selection, support) {
    const base = finiteNumber(support && support.base, 0);
    const weights = support && support.weights;
    const chosen = selection && typeof selection === "object" ? selection : {};
    const total = Object.keys(chosen).reduce(function (sum, partId) {
      const optionId = chosen[partId];
      return typeof optionId === "string" ? sum + weightOf(weights, optionId) : sum;
    }, base);
    return Math.max(0, Math.min(100, total));
  }

  function optionById(options, id) {
    return (Array.isArray(options) ? options : []).filter(function (option) {
      return option.id === id;
    })[0] || null;
  }

  /* 拼出草案全文：缺选的一段留作省略号。 */
  function composeClause(selection, parts) {
    const chosen = selection || {};
    const source = parts || {};
    function textOf(partId) {
      const option = optionById(source[partId], chosen[partId]);
      return option ? option.text : PLACEHOLDER;
    }
    return textOf("subject") + "，" + textOf("predicate") + "；" + textOf("proviso") + "。";
  }

  function isComplete(selection, parts) {
    return PART_ORDER.every(function (partId) {
      return Boolean(optionById(parts[partId], selection[partId]));
    });
  }

  /* ---------- 数据校验 ---------- */

  function isOption(option) {
    return Boolean(option) &&
      typeof option.id === "string" && option.id.length > 0 &&
      typeof option.text === "string" && option.text.length > 0;
  }

  function normalizePart(raw) {
    if (!Array.isArray(raw) || !raw.length) {
      return null;
    }
    const options = raw.filter(isOption).map(function (option) {
      return { id: option.id, text: option.text };
    });
    return options.length === raw.length ? options : null;
  }

  function normalizeSupport(raw) {
    return {
      base: finiteNumber(raw && raw.base, 0),
      weights: raw && raw.weights && typeof raw.weights === "object" ? raw.weights : {},
    };
  }

  /* 数据缺字段时不崩溃：返回 null，由 render 直接放行。 */
  function normalize(raw) {
    if (!raw || !raw.parts || typeof raw.parts !== "object") {
      return null;
    }
    const parts = {};
    const complete = PART_ORDER.every(function (partId) {
      const part = normalizePart(raw.parts[partId]);
      if (part) {
        parts[partId] = part;
      }
      return Boolean(part);
    });
    return complete ? { parts: parts, support: normalizeSupport(raw.support) } : null;
  }

  /* ---------- 渲染 ---------- */

  function prefersReducedMotion() {
    return Boolean(window.matchMedia && window.matchMedia(REDUCED_MOTION).matches);
  }

  function buildArticle() {
    const section = dom.el("section", "clause__article");
    section.appendChild(dom.el("p", "clause__article-kicker", "草案 · 第一条"));
    const text = dom.el("p", "clause__article-text");
    text.setAttribute("aria-live", "polite");
    section.appendChild(text);
    return { section: section, text: text };
  }

  function buildSupport() {
    const wrap = dom.el("div", "clause__support");
    const head = dom.el("div", "clause__support-head");
    head.appendChild(dom.el("span", "clause__support-label", "公意支持率"));
    const value = dom.el("span", "clause__support-value", "0%");
    head.appendChild(value);
    const meter = dom.el("div", "clause__meter");
    meter.setAttribute("role", "meter");
    meter.setAttribute("aria-valuemin", "0");
    meter.setAttribute("aria-valuemax", "100");
    meter.setAttribute("aria-label", "公意支持率");
    const fill = dom.el("span", "clause__meter-fill");
    meter.appendChild(fill);
    const reaction = dom.el("p", "clause__reaction");
    reaction.setAttribute("aria-live", "polite");
    wrap.appendChild(head);
    wrap.appendChild(meter);
    wrap.appendChild(reaction);
    return { wrap: wrap, value: value, meter: meter, fill: fill, reaction: reaction };
  }

  function buildOption(partId, option, order) {
    const button = dom.el("button", "clause-option");
    button.type = "button";
    button.setAttribute("data-part", partId);
    button.setAttribute("data-option-id", option.id);
    button.setAttribute("aria-pressed", "false");
    button.appendChild(dom.el("span", "clause-option__index", String(order)));
    button.appendChild(dom.el("span", "clause-option__text", option.text));
    return button;
  }

  function buildPart(partId, options, start) {
    const group = dom.el("div", "clause-part");
    group.setAttribute("role", "group");
    const label = dom.el("h4", "clause-part__label", PART_LABELS[partId]);
    label.id = "clause-part-" + partId;
    group.setAttribute("aria-labelledby", label.id);
    const row = dom.el("div", "clause-part__options");
    const buttons = options.map(function (option, index) {
      const button = buildOption(partId, option, start + index + 1);
      row.appendChild(button);
      return button;
    });
    group.appendChild(label);
    group.appendChild(row);
    return { group: group, buttons: buttons };
  }

  function buildParts(data) {
    const wrap = dom.el("div", "clause__parts");
    const entries = [];
    let order = 0;
    PART_ORDER.forEach(function (partId) {
      const part = buildPart(partId, data.parts[partId], order);
      order += data.parts[partId].length;
      wrap.appendChild(part.group);
      entries.push({ partId: partId, buttons: part.buttons });
    });
    return { wrap: wrap, entries: entries };
  }

  function buildActions() {
    const wrap = dom.el("div", "clause__actions");
    const confirm = dom.el("button", "btn clause__confirm", "确认并落笔");
    confirm.type = "button";
    confirm.disabled = true;
    wrap.appendChild(confirm);
    return { wrap: wrap, confirm: confirm };
  }

  function buildView(container, data) {
    const root = dom.el("div", "clause" + (prefersReducedMotion() ? " clause--instant" : ""));
    const article = buildArticle();
    const support = buildSupport();
    const parts = buildParts(data);
    const actions = buildActions();
    const result = dom.el("div", "clause__result");
    result.setAttribute("aria-live", "polite");
    root.appendChild(article.section);
    root.appendChild(support.wrap);
    root.appendChild(parts.wrap);
    root.appendChild(dom.el("p", "clause__keyhint", "数字键选择条款，Enter 确认，Esc 略过。"));
    root.appendChild(actions.wrap);
    root.appendChild(result);
    container.appendChild(root);
    return {
      root: root,
      article: article.text,
      support: support,
      partEntries: parts.entries,
      confirm: actions.confirm,
      result: result,
    };
  }

  function optionButtons(view) {
    return Array.prototype.slice.call(view.root.querySelectorAll(".clause-option"));
  }

  /* ---------- 实时预览 ---------- */

  function reactionFor(score, complete) {
    if (!complete) {
      return "三段都选齐，才看得出公意的成色。";
    }
    return score < MOCK_THRESHOLD ? "这就是你的公意？" : "这一次，公意站在你这边。";
  }

  function updateSupport(session) {
    const score = supportScore(session.selection, session.data.support);
    const complete = isComplete(session.selection, session.data.parts);
    const percent = Math.round(score);
    session.view.support.value.textContent = percent + "%";
    session.view.support.fill.style.width = percent + "%";
    session.view.support.fill.setAttribute("data-low", score < MOCK_THRESHOLD ? "true" : "false");
    session.view.support.meter.setAttribute("aria-valuenow", String(percent));
    session.view.support.reaction.textContent = reactionFor(score, complete);
    session.view.support.reaction.classList.toggle("is-mocking",
      complete && score < MOCK_THRESHOLD);
    session.view.confirm.disabled = !complete || session.applied;
  }

  function refresh(session) {
    session.view.article.textContent = composeClause(session.selection, session.data.parts);
    updateSupport(session);
  }

  function selectOption(session, button) {
    if (session.applied) {
      return;
    }
    session.selection[button.getAttribute("data-part")] = button.getAttribute("data-option-id");
    session.view.partEntries.forEach(function (entry) {
      entry.buttons.forEach(function (candidate) {
        const selected =
          candidate.getAttribute("data-option-id") === session.selection[entry.partId];
        candidate.setAttribute("aria-pressed", selected ? "true" : "false");
      });
    });
    refresh(session);
  }

  /* ---------- 落笔与结算 ---------- */

  function outcomeFor(score) {
    if (score < MOCK_THRESHOLD) {
      return {
        flag: "clause-contested",
        marks: { contract: 1, critique: 1 },
        title: "公意未成",
        line: "卢梭把草案推回来：这段话听着像法律，可它保护的是谁？",
      };
    }
    return {
      flag: "clause-affirmed",
      marks: { contract: 2 },
      title: "公意初成",
      line: "卢梭在页边画了一个记号：一部法律，至少要先经得起公共的追问。",
    };
  }

  function buildResult(session) {
    return {
      marks: session.outcome.marks,
      flags: [session.outcome.flag],
      summary: "起草法条：第 一 条「" +
        composeClause(session.selection, session.data.parts) + "」公意支持率 " +
        Math.round(session.score) + "%。",
    };
  }

  function renderResult(session) {
    const outcome = session.outcome;
    const panel = session.view.result;
    panel.textContent = "";
    panel.appendChild(dom.el("p", "clause__result-kicker",
      "落笔 · 公意支持率 " + Math.round(session.score) + "%"));
    panel.appendChild(dom.el("p", "clause__result-title", outcome.title));
    panel.appendChild(dom.el("p", "clause__result-line", outcome.line));
    const proceed = dom.button("收下这条法条", "btn clause__continue", function () {
      settle(session);
    });
    panel.appendChild(proceed);
    panel.classList.add("is-visible");
    proceed.focus();
  }

  function confirmClause(session) {
    if (session.applied || !isComplete(session.selection, session.data.parts)) {
      return;
    }
    session.applied = true;
    session.score = supportScore(session.selection, session.data.support);
    session.outcome = outcomeFor(session.score);
    optionButtons(session.view).forEach(function (button) {
      button.disabled = true;
    });
    session.view.confirm.disabled = true;
    session.view.confirm.textContent = "已落笔";
    session.context.apply(buildResult(session));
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

  function bindOptions(session) {
    optionButtons(session.view).forEach(function (button) {
      button.addEventListener("click", function () {
        selectOption(session, button);
      });
    });
  }

  function bindActions(session) {
    session.view.confirm.addEventListener("click", function () {
      confirmClause(session);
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

  function handleNumber(session, event) {
    const button = optionButtons(session.view)[Number(event.key) - 1];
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
      const proceed = session.view.result.querySelector(".clause__continue");
      if (proceed) {
        proceed.click();
        event.preventDefault();
      }
      return;
    }
    if (!session.view.confirm.disabled) {
      confirmClause(session);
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
    const session = {
      data: data,
      context: context,
      done: done,
      selection: {},
      applied: false,
      settled: false,
      score: 0,
      outcome: null,
      detachKeyboard: function () {},
    };
    session.view = buildView(container, data);
    bindOptions(session);
    bindActions(session);
    bindKeyboard(session);
    refresh(session);
  }

  SY.interactions.supportScore = supportScore;
  SY.interactions.composeClause = composeClause;
  SY.interactions.register("clause", { render: render });
})();
