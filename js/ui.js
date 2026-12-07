/* ============================================================
   书页深处 · ui.js
   屏幕渲染：题名 / 门录 / 门内辩经 / 判词。
   ============================================================ */
(function () {
  "use strict";

  const SY = window.SY;
  const engine = SY.engine;

  let app = null;

  /* ---------- DOM 小工具 ---------- */

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) {
      node.className = className;
    }
    if (typeof text === "string") {
      node.textContent = text;
    }
    return node;
  }

  function button(label, className, onClick) {
    const node = el("button", className || "btn", label);
    node.type = "button";
    node.addEventListener("click", onClick);
    return node;
  }

  function paragraphs(lines, className) {
    const wrap = document.createDocumentFragment();
    lines.forEach(function (line) {
      wrap.appendChild(el("p", className || "", line));
    });
    return wrap;
  }

  function show(node) {
    app.textContent = "";
    const screen = el("section", "screen");
    screen.appendChild(node);
    app.appendChild(screen);
    window.scrollTo({ top: 0, behavior: "auto" });
  }

  /* ---------- 题名屏 ---------- */

  function renderTitle() {
    const wrap = el("div", "title-screen");

    const seal = el("div", "title-screen__seal");
    seal.appendChild(el("span", "seal", "文明经典"));
    wrap.appendChild(seal);

    wrap.appendChild(el("h1", "title-screen__title", "书页深处"));
    wrap.appendChild(el("p", "title-screen__subtitle", "六部经典的辩经"));
    wrap.appendChild(el("hr", "title-screen__rule"));

    const epigraph = el("p", "title-screen__epigraph");
    epigraph.appendChild(document.createTextNode(
      "观乎天文以察时变，观乎人文以化成天下。"
    ));
    epigraph.appendChild(el("span", "title-screen__epigraph-source", "《易传》"));
    wrap.appendChild(epigraph);

    wrap.appendChild(el("p", "title-screen__meta",
      "你在一部古卷里醒来。六扇门，六部经典，六场辩经。没有标准答案，只有你想要成为的人。"));

    const actions = el("div", "title-screen__actions");
    const state = engine.getState();
    const hasProgress = Object.keys(state.gates).length > 0;
    if (hasProgress) {
      actions.appendChild(button("续读古卷", "btn", renderMap));
      actions.appendChild(button("重新开始", "btn btn--ghost", function () {
        if (window.confirm("重新开始会抹去当前进度，确定吗？")) {
          engine.reset();
          renderMap();
        }
      }));
    } else {
      actions.appendChild(button("翻开古卷", "btn", renderMap));
    }
    actions.appendChild(button("玩法说明", "btn btn--ghost", openHelp));
    wrap.appendChild(actions);

    show(wrap);
  }

  /* ---------- 门录 ---------- */

  function renderMap() {
    const wrap = el("div", "map-screen");
    const head = el("div", "map-screen__head");

    const headText = el("div");
    headText.appendChild(el("p", "kicker", "GATE REGISTER"));
    headText.appendChild(el("h2", "map-screen__title", "门录"));
    head.appendChild(headText);

    const done = engine.completedMainCount();
    const total = SY.mainGates().length;
    head.appendChild(el("p", "map-screen__progress",
      "已过 " + done + " / " + total));
    wrap.appendChild(head);

    const bar = el("div", "map-progress");
    bar.setAttribute("role", "progressbar");
    bar.setAttribute("aria-valuemin", "0");
    bar.setAttribute("aria-valuemax", String(total));
    bar.setAttribute("aria-valuenow", String(done));
    const fill = el("div", "map-progress__fill");
    fill.style.width = Math.round((done / total) * 100) + "%";
    bar.appendChild(fill);
    wrap.appendChild(bar);

    const list = el("ol", "gate-list");
    SY.gates.forEach(function (gate) {
      if (gate.hidden && !isHiddenRevealed(gate)) {
        return;
      }
      list.appendChild(renderGateNode(gate));
    });
    wrap.appendChild(list);

    const foot = el("div", "map-screen__foot");
    foot.appendChild(button("玩法", "btn btn--ghost", openHelp));
    foot.appendChild(el("span", "muted", "古卷记得你走过的每一步。"));
    if (done === SY.mainGates().length) {
      foot.appendChild(button("合卷 · 查看结局", "btn", renderEnding));
    }
    wrap.appendChild(foot);

    show(wrap);
  }

  function isHiddenRevealed(gate) {
    const state = engine.getState();
    return gate.hidden && (state.marks.beauty >= 3 || engine.completedMainCount() >= 3);
  }

  function renderGateNode(gate) {
    const record = engine.gateRecord(gate.id);
    const unlocked = engine.isGateUnlocked(gate);
    const item = el("li", "gate-node");

    if (record.status === "done") {
      item.classList.add("gate-node--done");
    } else if (unlocked) {
      item.classList.add("gate-node--open");
    } else {
      item.classList.add("gate-node--locked");
    }

    const seal = el("span", "gate-node__seal",
      record.status === "done" ? "✓" : String(gate.order));
    item.appendChild(seal);

    const body = el("div", "gate-node__body");
    body.appendChild(el("p", "gate-node__book", gate.book));
    body.appendChild(el("p", "gate-node__place", gate.place));

    if (record.status === "done") {
      body.appendChild(el("p", "gate-node__status", "已过此门 · " + (record.verdict || "")));
    } else if (unlocked) {
      body.appendChild(el("p", "gate-node__status",
        record.round > 0 ? "辩经中 · 第 " + (record.round + 1) + " 问" : "门已开启"));
      const action = el("div", "gate-node__action");
      action.appendChild(button(record.round > 0 ? "继续辩经" : "推门而入", "btn",
        function () { openGate(gate.id); }));
      body.appendChild(action);
    } else {
      body.appendChild(el("p", "gate-node__status",
        gate.hidden ? "雾中之门，尚未开启" : "须先过前一门"));
    }

    item.appendChild(body);
    return item;
  }

  /* ---------- 门内：场景 ---------- */

  function openGate(gateId) {
    const gate = SY.gateById(gateId);
    if (!gate) {
      return;
    }
    const record = engine.gateRecord(gate.id);
    if (record.status === "done") {
      renderGateIntro(gate, true);
      return;
    }
    renderGateIntro(gate, false);
  }

  function renderGateIntro(gate, done) {
    const wrap = el("div", "gate-screen");
    wrap.appendChild(renderPlate(gate));
    wrap.appendChild(renderScene(gate));

    const intro = el("div", "gate-intro");
    intro.appendChild(paragraphs(gate.intro));

    if (gate.epigraph) {
      const card = el("blockquote", "quote-card");
      card.appendChild(el("p", "quote-card__text", "「" + gate.epigraph.text + "」"));
      card.appendChild(el("p", "quote-card__source", "—— " + gate.epigraph.source));
      intro.appendChild(card);
    }

    if (done) {
      intro.appendChild(button("此门已过 · 回到门录", "btn", renderMap));
    } else {
      const record = engine.gateRecord(gate.id);
      intro.appendChild(button(record.round > 0 ? "继续辩经" : "入内辩经", "btn",
        function () { renderRound(gate); }));
    }

    wrap.appendChild(intro);
    show(wrap);
  }

  function renderPlate(gate) {
    const plate = el("div", "gate-plate");
    const meta = el("div", "gate-plate__meta");
    meta.appendChild(el("span", "", "第 " + gate.order + " 门"));
    meta.appendChild(el("span", "", gate.chapter));
    plate.appendChild(meta);
    plate.appendChild(el("h2", "gate-plate__book", gate.book));
    plate.appendChild(el("p", "gate-plate__place", gate.place));
    return plate;
  }

  function renderScene(gate, compact) {
    const markup = SY.scenes && SY.scenes[gate.id];
    if (!markup) {
      return document.createDocumentFragment();
    }
    const banner = el("figure", "gate-banner" + (compact ? " gate-banner--compact" : ""));
    banner.innerHTML = markup;
    return banner;
  }

  /* ---------- 门内：辩经 ---------- */

  function renderRound(gate) {
    const record = engine.gateRecord(gate.id);
    const round = gate.rounds[record.round];

    if (!round) {
      renderVerdict(gate);
      return;
    }

    const wrap = el("div", "gate-screen");
    wrap.appendChild(renderPlate(gate));
    wrap.appendChild(renderScene(gate, true));

    const block = el("div", "dialogue-round");
    block.appendChild(renderRoundMeter(gate, record));
    block.appendChild(renderSpeaker(round));
    block.appendChild(renderBubble(round, false));
    block.appendChild(renderChoices(gate, round));
    wrap.appendChild(block);

    show(wrap);
  }

  function renderRoundMeter(gate, record) {
    const meter = el("div", "round-meter");
    meter.appendChild(el("span", "round-meter__label",
      "第 " + (record.round + 1) + " 问 · 共 " + gate.rounds.length + " 问"));
    const dots = el("span", "round-meter__dots");
    gate.rounds.forEach(function (_, index) {
      const dot = el("i", "round-meter__dot");
      if (index < record.round) {
        dot.classList.add("is-done");
      } else if (index === record.round) {
        dot.classList.add("is-now");
      }
      dots.appendChild(dot);
    });
    meter.appendChild(dots);
    return meter;
  }

  function renderSpeaker(round) {
    const speaker = el("p", "speaker");
    speaker.appendChild(document.createTextNode(round.speaker));
    if (round.era) {
      speaker.appendChild(el("span", "speaker__era", round.era));
    }
    return speaker;
  }

  function renderBubble(round, withReplyLines) {
    const bubble = el("div", "bubble");
    const lines = withReplyLines ? round.replyLines || [] : round.lines || [];
    bubble.appendChild(paragraphs(lines));

    if (!withReplyLines) {
      engine.visibleLines(round).forEach(function (text) {
        bubble.appendChild(el("p", "", text));
      });
    }
    return bubble;
  }

  function renderChoices(gate, round) {
    const list = el("ul", "choices");
    engine.visibleChoices(round).forEach(function (choice, index) {
      const item = el("li");
      const node = el("button", "choice" + (choice.requires ? " choice--echo" : ""));
      node.type = "button";
      node.style.setProperty("--i", index);

      node.appendChild(el("span", "choice__index", toChineseIndex(index)));
      node.appendChild(el("span", "choice__text", choice.text));
      node.addEventListener("click", function () {
        SY.fx.brush();
        engine.choose(gate, choice);
        renderReply(gate, round, choice);
      });

      item.appendChild(node);
      list.appendChild(item);
    });
    return list;
  }

  function toChineseIndex(index) {
    return ["一", "二", "三", "四", "五", "六", "七"][index] || String(index + 1);
  }

  function renderReply(gate, round, choice) {
    const wrap = el("div", "gate-screen");
    wrap.appendChild(renderPlate(gate));

    const block = el("div", "dialogue-round");
    block.appendChild(renderSpeaker(round));
    block.appendChild(renderBubble(round, false));

    const mine = el("div", "bubble bubble--choice");
    mine.appendChild(paragraphs(["你：" + choice.text]));
    block.appendChild(mine);

    const reply = el("div", "bubble");
    reply.appendChild(paragraphs(choice.reply || []));
    block.appendChild(reply);

    if (choice.quote) {
      block.appendChild(renderQuote(choice.quote));
    }

    const record = engine.gateRecord(gate.id);
    const hasNext = record.round < gate.rounds.length;
    const action = el("div", "verdict__actions");
    action.appendChild(button(hasNext ? "继续问难" : "听候判词", "btn", function () {
      if (hasNext) {
        renderRound(gate);
      } else {
        renderVerdict(gate);
      }
    }));
    block.appendChild(action);

    wrap.appendChild(block);
    show(wrap);
  }

  function renderQuote(quote) {
    const card = el("blockquote", "quote-card");
    card.appendChild(el("p", "quote-card__text", "「" + quote.text + "」"));
    card.appendChild(el("p", "quote-card__source", "—— " + quote.source));
    return card;
  }

  /* ---------- 判词 ---------- */

  function renderVerdict(gate) {
    engine.completeGate(gate);
    const verdict = engine.resolveVerdict(gate);
    const wrap = el("div", "gate-screen");
    wrap.appendChild(renderPlate(gate));

    const card = el("div", "verdict");
    card.appendChild(el("span", "verdict__stamp", "已过此门"));
    card.appendChild(el("p", "verdict__kicker", "判词"));
    card.appendChild(el("h3", "verdict__title", verdict.title));
    card.appendChild(el("p", "verdict__text", verdict.text));
    SY.fx.bell(523.25, 1.6);

    const chips = el("ul", "verdict__marks");
    gateMarksEarned(gate).forEach(function (entry) {
      chips.appendChild(el("li", "mark-chip", entry.mark.name + " +" + entry.value));
    });
    card.appendChild(chips);

    const actions = el("div", "verdict__actions");
    actions.appendChild(button("收下判词 · 回到门录", "btn", renderMap));
    card.appendChild(actions);

    wrap.appendChild(card);
    show(wrap);
  }

  function gateMarksEarned(gate) {
    const record = engine.gateRecord(gate.id);
    const totals = {};
    record.choices.forEach(function (chosen) {
      const round = gate.rounds[chosen.round];
      const choice = round && round.choices.find(function (candidate) {
        return candidate.id === chosen.choiceId;
      });
      Object.keys((choice && choice.marks) || {}).forEach(function (markId) {
        totals[markId] = (totals[markId] || 0) + choice.marks[markId];
      });
    });
    return Object.keys(totals).map(function (markId) {
      return { mark: SY.markById(markId), value: totals[markId] };
    }).filter(function (entry) {
      return entry.mark;
    }).sort(function (a, b) {
      return b.value - a.value;
    });
  }

  /* ---------- 玩法说明 ---------- */

  function openHelp() {
    if (document.querySelector(".help-backdrop")) {
      return;
    }
    const backdrop = el("div", "help-backdrop");
    const panel = el("div", "help-panel");
    panel.setAttribute("role", "dialog");
    panel.setAttribute("aria-modal", "true");
    panel.setAttribute("aria-label", "玩法说明");

    panel.appendChild(el("h3", "help-panel__title", "玩法说明"));
    [
      ["六枚印记", "每一次选择都会在悲剧、权力、理性、契约、谱系、审美六枚印记上留下分值；结局的谱系图由此绘成。"],
      ["回响", "标有“回响”的选项，是因为你在前面的门里说过的话。经典之间彼此回响，你的立场也会被后来的人追问。"],
      ["判词", "每道门的判词由你的具体选择决定，同一道门可以读出不同的判词。没有标准答案，只有你愿意承担的立场。"],
      ["隐藏门", "当审美印记足够、且走过至少三道门之后，门录深处会显现第七扇门。"],
      ["键盘", "按 1–3 选择回答；Enter 或空格继续；Esc 关闭本说明。"],
      ["读书笔记", "通关后可导出 Markdown 笔记，包含你的回答、判词与沿途收下的摘句。"],
    ].forEach(function (entry) {
      const item = el("p");
      item.appendChild(el("strong", "", entry[0] + "："));
      item.appendChild(document.createTextNode(entry[1]));
      panel.appendChild(item);
    });

    const actions = el("div", "help-panel__actions");
    actions.appendChild(button("知道了", "btn", closeHelp));
    panel.appendChild(actions);

    backdrop.appendChild(panel);
    backdrop.addEventListener("click", function (event) {
      if (event.target === backdrop) {
        closeHelp();
      }
    });
    document.body.appendChild(backdrop);
    const close = panel.querySelector("button");
    if (close) {
      close.focus();
    }
  }

  function closeHelp() {
    const backdrop = document.querySelector(".help-backdrop");
    if (backdrop) {
      backdrop.remove();
    }
  }

  /* ---------- 键盘 ---------- */

  function isTypingTarget(node) {
    const tag = node && node.tagName;
    return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT";
  }

  function handleKey(event) {
    if (event.defaultPrevented || isTypingTarget(event.target)) {
      return;
    }
    if (event.key === "Escape") {
      closeHelp();
      return;
    }
    const choices = Array.prototype.slice.call(document.querySelectorAll(".choice"));
    if (choices.length && /^[1-9]$/.test(event.key)) {
      const target = choices[Number(event.key) - 1];
      if (target) {
        target.click();
        event.preventDefault();
      }
      return;
    }
    if (event.key === "Enter" || event.key === " ") {
      const onButton = event.target && event.target.tagName === "BUTTON";
      const primary = document.querySelector(".verdict__actions .btn, .gate-intro .btn");
      if (primary && !onButton) {
        primary.click();
        event.preventDefault();
      }
    }
  }

  /* ---------- 启动 ---------- */

  function renderEnding() {
    SY.ending.render(app, el);
  }

  function wireSoundToggle() {
    const toggle = document.getElementById("sound-toggle");
    if (!toggle) {
      return;
    }
    toggle.addEventListener("click", function () {
      const enabled = SY.fx.toggleSound();
      toggle.setAttribute("aria-pressed", String(enabled));
      toggle.textContent = enabled ? "声" : "静";
    });
  }

  function boot() {
    app = document.getElementById("app");
    engine.load();
    SY.fx.startDust(document.getElementById("dust"));
    wireSoundToggle();
    document.addEventListener("keydown", handleKey);
    renderTitle();
  }

  SY.ui = {
    boot: boot,
    renderTitle: renderTitle,
    renderMap: renderMap,
    renderEnding: renderEnding,
  };
})();
