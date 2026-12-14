/* ============================================================
   书页深处 · js/screens/gate.js
   门内流程：引言、场景、辩经回合、回响答复与判词。
   ============================================================ */
(function () {
  "use strict";

  const SY = (window.SY = window.SY || {});
  const dom = SY.dom;
  const screens = (SY.screens = SY.screens || {});

  /* 当前场景的视差解绑函数；换场景或离开门时调用，防止监听器泄漏。 */
  let detachSceneParallax = null;

  /* 缺少或未知的 gateId 不抛错：退回门录，而不是停在空白页。 */
  function render(params) {
    releaseSceneParallax();
    const gateId = params && params.gateId;
    const gate = gateId ? SY.gateById(gateId) : null;
    if (!gate) {
      SY.router.go("map");
      return;
    }
    openGate(gate);
  }

  function openGate(gate) {
    const record = SY.gates.record(SY.state.current(), gate.id);
    renderGateIntro(gate, record.status === "done");
  }

  /* 已完成的机制只读显示：摘要 + 当时得到的印记；空结果不出筹码。 */
  function renderInteractionResult(interaction) {
    const wrap = dom.el("div", "gate-intro__result");
    wrap.appendChild(dom.el("p", "topics__note gate-intro__interaction",
      "门内机制 · " + (interaction.summary || "机制已完成")));
    const chips = markChips(interaction.result);
    if (chips.length) {
      const list = dom.el("ul", "verdict__marks gate-intro__marks");
      chips.forEach(function (text) {
        list.appendChild(dom.el("li", "mark-chip", text));
      });
      wrap.appendChild(list);
    }
    return wrap;
  }

  /* 机制结果里存的 marks 是 { 印记编号: 分值 }：逐枚换成可读筹码。 */
  function markChips(result) {
    const marks = (result && result.marks) || {};
    return Object.keys(marks).map(function (markId) {
      const mark = SY.markById(markId);
      if (!mark || !marks[markId]) {
        return null;
      }
      return mark.name + " +" + marks[markId];
    }).filter(function (text) {
      return Boolean(text);
    });
  }

  function goMap() {
    releaseSceneParallax();
    SY.router.go("map");
  }

  /* ---------- 门内：场景 ---------- */

  function renderGateIntro(gate, done) {
    const record = SY.gates.record(SY.state.current(), gate.id);
    const wrap = dom.el("div", "gate-screen");
    wrap.appendChild(renderPlate(gate));
    wrap.appendChild(renderScene(gate));

    const intro = dom.el("div", "gate-intro");
    intro.appendChild(dom.paragraphs(gate.intro));

    if (gate.epigraph) {
      intro.appendChild(renderQuote(gate.epigraph));
    }

    /* 已完成的机制只读显示结果，重进时不再计分；没有摘要也要有落点。 */
    if (record.interaction) {
      intro.appendChild(renderInteractionResult(record.interaction));
    }

    if (done) {
      intro.appendChild(dom.button("此门已过 · 回到门录", "btn", goMap));
    } else {
      intro.appendChild(dom.button(record.round > 0 ? "继续辩经" : "入内辩经", "btn",
        function () { enterGate(gate); }));
    }

    wrap.appendChild(intro);
    dom.show(wrap);
  }

  /* 第一轮之前先给玩家时辰提问，再进机制；已在辩经途中则直接续上。 */
  function enterGate(gate) {
    const record = SY.gates.record(SY.state.current(), gate.id);
    if (record.round > 0) {
      renderRound(gate);
    } else if (hasTopics(gate)) {
      renderTopics(gate);
    } else {
      enterInteraction(gate);
    }
  }

  /* 机制插在话题之后、第一轮之前；没有机制或已完成时调度器直接放行。 */
  function enterInteraction(gate) {
    SY.screens.interaction.render(gate, function () {
      renderRound(gate);
    });
  }

  function hasTopics(gate) {
    return Boolean(gate.topics && gate.topics.length);
  }

  function renderPlate(gate) {
    const plate = dom.el("div", "gate-plate");
    if (SY.replay && SY.replay.isActive()) {
      plate.appendChild(replayBanner());
    }
    const meta = dom.el("div", "gate-plate__meta");
    meta.appendChild(dom.el("span", "", "第 " + gate.order + " 门"));
    meta.appendChild(dom.el("span", "", gate.chapter));
    plate.appendChild(meta);
    plate.appendChild(dom.el("h2", "gate-plate__book", gate.book));
    plate.appendChild(dom.el("p", "gate-plate__place", gate.place));
    return plate;
  }

  /* 回忆重演横幅：门内每个阶段都复用 renderPlate，一处插入全程可见。 */
  function replayBanner() {
    const banner = dom.el("div", "replay-banner");
    banner.appendChild(dom.el("span", "replay-banner__text",
      "回忆重演 · 此卷不影响你的进度"));
    banner.appendChild(dom.button("离开回忆", "btn btn--ghost replay-banner__exit",
      function () {
        SY.replay.abort();
        SY.router.go("map");
      }));
    return banner;
  }

  function renderScene(gate, compact) {
    const image = SY.assets && SY.assets.gateImage ? SY.assets.gateImage(gate.id) : null;
    const markup = SY.scenes && SY.scenes[gate.id];
    if (!image && !markup) {
      return document.createDocumentFragment();
    }
    const banner = dom.el("figure", "gate-banner" + (compact ? " gate-banner--compact" : ""));
    if (image) {
      renderSceneImage(banner, image, markup);
    } else {
      banner.innerHTML = markup;
    }
    bindSceneParallax(banner);
    return banner;
  }

  function renderSceneImage(banner, image, markup) {
    const img = dom.el("img", "gate-banner__image");
    img.alt = "";
    img.src = image;
    img.addEventListener("error", function () {
      img.remove();
      if (markup) {
        banner.innerHTML = markup;
        bindSceneParallax(banner);
      } else {
        banner.hidden = true;
      }
    }, { once: true });
    banner.appendChild(img);
  }

  function bindSceneParallax(banner) {
    releaseSceneParallax();
    if (SY.parallax) {
      detachSceneParallax = SY.parallax.attach(banner);
    }
  }

  function releaseSceneParallax() {
    if (detachSceneParallax) {
      detachSceneParallax();
      detachSceneParallax = null;
    }
  }

  /* ---------- 门内：时辰 ---------- */

  function renderTopics(gate) {
    const state = SY.state.current();
    const wrap = dom.el("div", "gate-screen");
    wrap.appendChild(renderPlate(gate));
    wrap.appendChild(renderScene(gate, true));

    const panel = dom.el("div", "topics-screen");
    panel.appendChild(renderTopicsHead(state, gate));
    panel.appendChild(renderTopicsBody(state, gate));
    panel.appendChild(renderTopicsActions(gate));

    wrap.appendChild(panel);
    dom.show(wrap);
  }

  function renderTopicsBody(state, gate) {
    if (SY.topics.remaining(state, gate) <= 0) {
      return dom.el("p", "topics__note", "时辰已尽。整理衣冠，入席辩经。");
    }
    if (!SY.topics.available(state, gate).length) {
      return dom.el("p", "topics__note", "想问的都问过了。整理衣冠，入席辩经。");
    }
    return renderTopicList(state, gate);
  }

  function renderTopicsHead(state, gate) {
    const head = dom.el("div", "topics__head");
    head.appendChild(dom.el("p", "topics__kicker", "入席之前 · 时辰"));
    head.appendChild(dom.el("p", "topics__hint",
      "你还有 " + SY.topics.remaining(state, gate) +
      " 个时辰，可以问任何关心的事。不问也无妨，辩经自会开始。"));
    return head;
  }

  function renderTopicList(state, gate) {
    const missed = SY.topics.missedLastRun(state, gate);
    const list = dom.el("ul", "topics");
    SY.topics.available(state, gate).forEach(function (topic, index) {
      const item = dom.el("li");
      const node = dom.el("button", "topic");
      node.type = "button";
      node.appendChild(dom.el("span", "topic__index", toChineseIndex(index)));
      const label = dom.el("span", "topic__label", topic.label);
      if (missed.indexOf(topic.id) !== -1) {
        label.appendChild(dom.el("span", "topic__missed", "上次未及"));
      }
      node.appendChild(label);
      node.addEventListener("click", function () {
        SY.fx.brush();
        SY.topics.visit(SY.state.current(), gate, topic.id);
        renderTopicDetail(gate, topic);
      });
      item.appendChild(node);
      list.appendChild(item);
    });
    return list;
  }

  function renderTopicsActions(gate) {
    const actions = dom.el("div", "topics__actions");
    actions.appendChild(dom.button("入席辩经", "btn topics__proceed", function () {
      enterInteraction(gate);
    }));
    return actions;
  }

  function renderTopicDetail(gate, topic) {
    const wrap = dom.el("div", "gate-screen");
    wrap.appendChild(renderPlate(gate));

    const panel = dom.el("div", "topics-screen");
    const card = dom.el("div", "topic-card");
    card.appendChild(dom.el("p", "topic-card__kicker", "时辰 · 一问"));
    card.appendChild(dom.el("h3", "topic-card__label", topic.label));
    card.appendChild(dom.paragraphs([topic.text], "topic-card__text"));
    if (topic.quote) {
      card.appendChild(renderQuote(topic.quote));
    }

    const actions = dom.el("div", "topics__actions");
    actions.appendChild(dom.button("再问别的", "btn btn--ghost", function () {
      renderTopics(gate);
    }));
    actions.appendChild(dom.button("入席辩经", "btn topics__proceed", function () {
      enterInteraction(gate);
    }));
    card.appendChild(actions);

    panel.appendChild(card);
    wrap.appendChild(panel);
    dom.show(wrap);
  }

  /* ---------- 门内：代价 ---------- */

  /* 代价抉择插在第二轮之后、第三轮之前；中途刷新也回到这里。 */
  const STAKE_AFTER_ROUND = 2;

  function stakeDue(gate, record) {
    if (!SY.stakes.pending(SY.state.current(), gate)) {
      return false;
    }
    /* 代价插在第二轮之后；短门（例如恰好两轮）在末轮之后、判词之前补上，
       不能被 record.round < gate.rounds.length 的边界吞掉。 */
    const afterRound = Math.min(STAKE_AFTER_ROUND, gate.rounds.length);
    const atShortGateEnd = gate.rounds.length <= STAKE_AFTER_ROUND &&
      record.round === gate.rounds.length;
    return record.round >= afterRound &&
      (record.round < gate.rounds.length || atShortGateEnd);
  }

  function renderStake(gate) {
    const stake = SY.stakes.pending(SY.state.current(), gate);
    if (!stake) {
      renderRound(gate);
      return;
    }
    const wrap = dom.el("div", "gate-screen");
    wrap.appendChild(renderPlate(gate));

    const panel = dom.el("div", "stake-screen");
    const card = dom.el("div", "stake-card");
    card.appendChild(dom.el("p", "stake-card__kicker", "抉择 · 不可撤回"));
    card.appendChild(dom.el("h3", "stake-card__title", stake.title));
    card.appendChild(dom.paragraphs([stake.prompt], "stake-card__prompt"));
    card.appendChild(renderStakeOptions(gate, stake));
    card.appendChild(dom.el("p", "stake-card__note", "选定之后，此门不会再有第二次机会。"));
    panel.appendChild(card);

    wrap.appendChild(panel);
    dom.show(wrap);
  }

  function renderStakeOptions(gate, stake) {
    const list = dom.el("ul", "stake-options");
    stake.options.forEach(function (option, index) {
      const item = dom.el("li");
      const node = dom.el("button", "stake-option");
      node.type = "button";
      node.appendChild(dom.el("span", "stake-option__index", toChineseIndex(index)));
      const text = dom.el("span", "stake-option__text");
      text.appendChild(dom.el("span", "stake-option__label", option.label));
      text.appendChild(dom.el("span", "stake-option__cost", "代价 · " + option.cost));
      node.appendChild(text);
      node.addEventListener("click", function () {
        SY.fx.brush();
        renderStakeReply(gate, SY.stakes.resolve(SY.state.current(), gate, option.id));
      });
      item.appendChild(node);
      list.appendChild(item);
    });
    return list;
  }

  function renderStakeReply(gate, option) {
    if (!option) {
      renderRound(gate);
      return;
    }
    const wrap = dom.el("div", "gate-screen");
    wrap.appendChild(renderPlate(gate));

    const card = dom.el("div", "stake-reply");
    card.appendChild(dom.el("p", "stake-reply__kicker", "你的抉择 · " + option.label));
    card.appendChild(dom.paragraphs(option.reply || [], "stake-reply__text"));
    card.appendChild(dom.el("p", "stake-reply__cost", "已付出：" + option.cost));

    const actions = dom.el("div", "stake-reply__actions");
    actions.appendChild(dom.button("继续问难", "btn stake__proceed", function () {
      renderRound(gate);
    }));
    card.appendChild(actions);

    wrap.appendChild(card);
    dom.show(wrap);
  }

  /* ---------- 门内：辩经 ---------- */

  function renderRound(gate) {
    const record = SY.gates.record(SY.state.current(), gate.id);

    if (stakeDue(gate, record)) {
      renderStake(gate);
      return;
    }

    const round = gate.rounds[record.round];

    if (!round) {
      renderVerdict(gate);
      return;
    }

    const wrap = dom.el("div", "gate-screen");
    wrap.appendChild(renderPlate(gate));
    wrap.appendChild(renderScene(gate, true));

    const block = dom.el("div", "dialogue-round");
    block.appendChild(renderRoundMeter(gate, record));
    block.appendChild(renderSpeaker(round));
    block.appendChild(renderBubble(round, false));
    block.appendChild(renderChoices(gate, round));
    wrap.appendChild(block);

    dom.show(wrap);
  }

  function renderRoundMeter(gate, record) {
    const meter = dom.el("div", "round-meter");
    meter.appendChild(dom.el("span", "round-meter__label",
      "第 " + (record.round + 1) + " 问 · 共 " + gate.rounds.length + " 问"));
    const dots = dom.el("span", "round-meter__dots");
    gate.rounds.forEach(function (_, index) {
      const dot = dom.el("i", "round-meter__dot");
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
    const speaker = dom.el("p", "speaker");
    const portrait = SY.assets && SY.assets.portraitForSpeaker
      ? SY.assets.portraitForSpeaker(round.speaker)
      : null;
    if (portrait) {
      const img = dom.el("img", "speaker__portrait");
      img.src = portrait;
      img.alt = "";
      img.addEventListener("error", function () {
        img.remove();
      }, { once: true });
      speaker.appendChild(img);
    }
    speaker.appendChild(document.createTextNode(round.speaker));
    if (round.era) {
      speaker.appendChild(dom.el("span", "speaker__era", round.era));
    }
    return speaker;
  }

  function renderBubble(round, withReplyLines) {
    const bubble = dom.el("div", "bubble");
    const lines = withReplyLines ? round.replyLines || [] : round.lines || [];
    bubble.appendChild(dom.paragraphs(lines));

    if (!withReplyLines) {
      SY.gates.visibleLines(SY.state.current(), round).forEach(function (text) {
        bubble.appendChild(dom.el("p", "", text));
      });
    }
    return bubble;
  }

  function renderChoices(gate, round) {
    const list = dom.el("ul", "choices");
    SY.gates.visibleChoices(SY.state.current(), round).forEach(function (choice, index) {
      const item = dom.el("li");
      const node = dom.el("button", "choice" + (choice.requires ? " choice--echo" : ""));
      node.type = "button";
      node.style.setProperty("--i", index);

      node.appendChild(dom.el("span", "choice__index", toChineseIndex(index)));
      node.appendChild(dom.el("span", "choice__text", choice.text));
      node.addEventListener("click", function () {
        SY.fx.brush();
        SY.gates.choose(SY.state.current(), gate, choice);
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
    const wrap = dom.el("div", "gate-screen");
    wrap.appendChild(renderPlate(gate));

    const block = dom.el("div", "dialogue-round");
    block.appendChild(renderSpeaker(round));
    block.appendChild(renderBubble(round, false));

    const mine = dom.el("div", "bubble bubble--choice");
    mine.appendChild(dom.paragraphs(["你：" + choice.text]));
    block.appendChild(mine);

    const reply = dom.el("div", "bubble");
    reply.appendChild(dom.paragraphs(choice.reply || []));
    block.appendChild(reply);

    if (choice.quote) {
      block.appendChild(renderQuote(choice.quote));
    }

    const record = SY.gates.record(SY.state.current(), gate.id);
    const hasNext = record.round < gate.rounds.length;
    const action = dom.el("div", "verdict__actions");
    action.appendChild(dom.button(hasNext ? "继续问难" : "听候判词", "btn", function () {
      if (hasNext) {
        renderRound(gate);
      } else {
        renderVerdict(gate);
      }
    }));
    block.appendChild(action);

    wrap.appendChild(block);
    dom.show(wrap);
  }

  function renderQuote(quote) {
    const card = dom.el("blockquote", "quote-card");
    card.appendChild(dom.el("p", "quote-card__text", "「" + quote.text + "」"));
    card.appendChild(dom.el("p", "quote-card__source", "—— " + quote.source));
    return card;
  }

  /* ---------- 判词 ---------- */

  function renderVerdict(gate) {
    const state = SY.state.current();
    SY.gates.complete(state, gate);
    const verdict = SY.gates.verdict(state, gate);
    const wrap = dom.el("div", "gate-screen");
    wrap.appendChild(renderPlate(gate));

    const card = dom.el("div", "verdict");
    card.appendChild(dom.el("span", "verdict__stamp", "已过此门"));
    card.appendChild(dom.el("p", "verdict__kicker", "判词"));
    card.appendChild(renderVerdictHeading(verdict));
    card.appendChild(dom.el("p", "verdict__text", verdict.text));
    appendBondTone(card, state, gate);
    SY.fx.bell(523.25, 1.6);

    const chips = dom.el("ul", "verdict__marks");
    gateMarksEarned(gate).forEach(function (entry) {
      chips.appendChild(dom.el("li", "mark-chip", entry.mark.name + " +" + entry.value));
    });
    card.appendChild(chips);

    const actions = dom.el("div", "verdict__actions");
    if (SY.replay && SY.replay.isActive()) {
      actions.appendChild(dom.button("对照判词", "btn", function () {
        const entry = SY.replay.finish();
        if (entry) {
          SY.router.go("replay-compare", { gateId: entry.gateId });
        }
      }));
    } else {
      actions.appendChild(dom.button("收下判词 · 回到门录", "btn", goMap));
    }
    card.appendChild(actions);

    wrap.appendChild(card);
    dom.show(wrap);
  }

  /* 判词标题与朱印并排；印章只是装饰，标题文字仍是唯一的语义来源。 */
  function renderVerdictHeading(verdict) {
    const heading = dom.el("div", "verdict__heading");
    heading.appendChild(dom.el("h3", "verdict__title", verdict.title));
    if (SY.seals) {
      heading.appendChild(SY.seals.forTitle(verdict.title));
    }
    return heading;
  }

  /* 关系语气只追加在判词之后，不替代基于印记与旗帜的判词。 */
  function appendBondTone(card, state, gate) {
    const bond = SY.gates.record(state, gate.id).bond;
    const line = gate.bondLines && gate.bondLines[SY.bonds.tier(bond)];
    if (line) {
      card.appendChild(dom.el("p", "verdict__bond", line));
    }
  }

  function gateMarksEarned(gate) {
    const record = SY.gates.record(SY.state.current(), gate.id);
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

  screens.gate = { render: render, renderPlate: renderPlate, renderVerdict: renderVerdict };
  SY.router.register("gate", screens.gate);
})();
