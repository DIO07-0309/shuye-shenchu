/* ============================================================
   书页深处 · js/interactions/vote.js
   修昔底德 · 议会投票：先听一段发言，再表决；
   每位议员的立场加上发言的偏移后按票权计票，动议以简单多数定去留。
   ============================================================ */
(function () {
  "use strict";

  const SY = (window.SY = window.SY || {});
  const dom = SY.dom;
  const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";
  const COUNT_DURATION = 520;

  /* ---------- 纯计算 ---------- */

  function numberOr(value, fallback) {
    return typeof value === "number" && isFinite(value) ? value : fallback;
  }

  function shiftFor(shift, name) {
    return shift && typeof shift === "object" ? numberOr(shift[name], 0) : 0;
  }

  function stanceAfter(voter, shift) {
    const name = voter && typeof voter.name === "string" ? voter.name : "";
    return numberOr(voter && voter.stance, 0) + shiftFor(shift, name);
  }

  /* 赞成/反对按修正后的立场正负分票；票权缺省不计，平票不算通过。 */
  function tally(electorate, shift) {
    let yes = 0;
    let no = 0;
    (Array.isArray(electorate) ? electorate : []).forEach(function (voter) {
      if (!voter || typeof voter !== "object") {
        return;
      }
      const weight = numberOr(voter.weight, 0);
      const stance = stanceAfter(voter, shift);
      if (stance > 0) {
        yes += weight;
      } else if (stance < 0) {
        no += weight;
      }
    });
    return { yes: yes, no: no, passed: yes > no };
  }

  function barWidth(result) {
    const cast = result.yes + result.no;
    if (cast <= 0) {
      return 50;
    }
    return Math.max(0, Math.min(100, Math.round((result.yes / cast) * 100)));
  }

  function stanceLabel(stance) {
    if (stance > 0) {
      return "赞成";
    }
    if (stance < 0) {
      return "反对";
    }
    return "弃权";
  }

  /* ---------- 数据校验 ---------- */

  function isVoter(voter) {
    return Boolean(voter) && typeof voter.name === "string" && voter.name.length > 0;
  }

  function isSpeech(speech) {
    return Boolean(speech) && typeof speech.id === "string" && speech.id.length > 0 &&
      Boolean(speech.shift) && typeof speech.shift === "object";
  }

  /* 数据缺字段时不崩溃：返回 null，由 render 直接放行。 */
  function normalize(raw) {
    if (!raw || !Array.isArray(raw.electorate) || !Array.isArray(raw.speeches)) {
      return null;
    }
    const electorate = raw.electorate.filter(isVoter);
    const speeches = raw.speeches.filter(isSpeech);
    if (!electorate.length || electorate.length !== raw.electorate.length) {
      return null;
    }
    if (!speeches.length || speeches.length !== raw.speeches.length) {
      return null;
    }
    return {
      title: typeof raw.title === "string" ? raw.title : "议会投票",
      motion: typeof raw.motion === "string" ? raw.motion : "",
      electorate: electorate,
      speeches: speeches,
      outcomes: raw.outcomes && typeof raw.outcomes === "object" ? raw.outcomes : {},
    };
  }

  function outcomeFor(data, passed) {
    const raw = passed ? data.outcomes.pass : data.outcomes.reject;
    const outcome = raw && typeof raw === "object" ? raw : {};
    return {
      title: typeof outcome.title === "string"
        ? outcome.title
        : (passed ? "动议通过" : "动议被否决"),
      text: typeof outcome.text === "string" ? outcome.text : "表决结束。",
      flag: typeof outcome.flag === "string" ? outcome.flag : "",
      marks: outcome.marks && typeof outcome.marks === "object" ? outcome.marks : {},
      summary: typeof outcome.summary === "string" ? outcome.summary : "",
    };
  }

  /* ---------- 渲染 ---------- */

  function prefersReducedMotion() {
    return Boolean(window.matchMedia && window.matchMedia(REDUCED_MOTION).matches);
  }

  function buildTally() {
    const wrap = dom.el("div", "vote__tally");
    wrap.setAttribute("aria-live", "polite");
    const counts = dom.el("div", "vote__counts");
    const yes = dom.el("span", "vote__yes", "0");
    const no = dom.el("span", "vote__no", "0");
    const yesBlock = dom.el("span", "vote__count vote__count--yes");
    yesBlock.appendChild(dom.el("span", "vote__count-label", "赞成"));
    yesBlock.appendChild(yes);
    const noBlock = dom.el("span", "vote__count vote__count--no");
    noBlock.appendChild(dom.el("span", "vote__count-label", "反对"));
    noBlock.appendChild(no);
    counts.appendChild(yesBlock);
    counts.appendChild(noBlock);
    const bar = dom.el("div", "vote__bar");
    const fill = dom.el("span", "vote__bar-fill");
    bar.appendChild(fill);
    wrap.appendChild(counts);
    wrap.appendChild(bar);
    return { wrap: wrap, yes: yes, no: no, fill: fill };
  }

  function buildElectorate(data) {
    const list = dom.el("ul", "vote__electorate");
    const entries = data.electorate.map(function (voter) {
      const item = dom.el("li", "vote-elector");
      item.setAttribute("data-name", voter.name);
      const name = dom.el("span", "vote-elector__name", voter.name);
      const weight = dom.el("span", "vote-elector__weight",
        "票权 " + numberOr(voter.weight, 0));
      const stance = dom.el("span", "vote-elector__stance",
        stanceLabel(numberOr(voter.stance, 0)));
      const shift = dom.el("span", "vote-elector__shift");
      item.appendChild(name);
      item.appendChild(weight);
      item.appendChild(stance);
      item.appendChild(shift);
      list.appendChild(item);
      return { voter: voter, row: item, stance: stance, shift: shift };
    });
    return { list: list, entries: entries };
  }

  function buildSpeeches(data) {
    const list = dom.el("ul", "vote__speeches");
    data.speeches.forEach(function (speech, index) {
      const item = dom.el("li");
      const button = dom.el("button", "vote-speech");
      button.type = "button";
      button.setAttribute("data-speech-id", speech.id);
      button.appendChild(dom.el("span", "vote-speech__index", String(index + 1)));
      button.appendChild(dom.el("span", "vote-speech__label",
        typeof speech.label === "string" ? speech.label : speech.id));
      item.appendChild(button);
      list.appendChild(item);
    });
    return list;
  }

  function buildView(container, data) {
    const root = dom.el("div", "vote" + (prefersReducedMotion() ? " vote--instant" : ""));
    const motion = dom.el("div", "vote__motion");
    motion.appendChild(dom.el("p", "vote__motion-kicker", "公民大会 · 动议"));
    motion.appendChild(dom.el("p", "vote__motion-text", data.motion));
    const tallyView = buildTally();
    const electorate = buildElectorate(data);
    const speeches = buildSpeeches(data);
    const result = dom.el("div", "vote__result");
    result.setAttribute("aria-live", "polite");
    const actions = dom.el("div", "vote__actions");
    const cast = dom.el("button", "btn vote__cast", "投票表决");
    cast.type = "button";
    cast.disabled = true;
    actions.appendChild(cast);

    root.appendChild(motion);
    root.appendChild(tallyView.wrap);
    root.appendChild(electorate.list);
    root.appendChild(speeches);
    root.appendChild(dom.el("p", "vote__keyhint", "数字键选择发言，Enter 表决，Esc 略过。"));
    root.appendChild(actions);
    root.appendChild(result);
    container.appendChild(root);
    return {
      root: root,
      tally: tallyView.wrap,
      yes: tallyView.yes,
      no: tallyView.no,
      fill: tallyView.fill,
      electors: electorate.entries,
      speeches: speeches,
      cast: cast,
      result: result,
    };
  }

  function speechButtons(view) {
    return Array.prototype.slice.call(view.speeches.querySelectorAll(".vote-speech"));
  }

  function animateCount(node, from, to, instant) {
    if (instant || from === to || typeof window.requestAnimationFrame !== "function") {
      node.textContent = String(to);
      return;
    }
    const clock = window.performance && window.performance.now
      ? function () { return window.performance.now(); }
      : function () { return Date.now(); };
    const startedAt = clock();
    function frame() {
      if (!document.body.contains(node)) {
        return;
      }
      const progress = Math.min(1, (clock() - startedAt) / COUNT_DURATION);
      const eased = 1 - Math.pow(1 - progress, 3);
      node.textContent = String(Math.round(from + (to - from) * eased));
      if (progress < 1) {
        window.requestAnimationFrame(frame);
      }
    }
    window.requestAnimationFrame(frame);
  }

  function updateTally(session, result) {
    const from = session.shown;
    session.shown = { yes: result.yes, no: result.no };
    session.view.fill.style.width = barWidth(result) + "%";
    session.view.fill.setAttribute("data-passed", result.passed ? "true" : "false");
    animateCount(session.view.yes, from.yes, result.yes, session.instant);
    animateCount(session.view.no, from.no, result.no, session.instant);
    session.view.tally.setAttribute("aria-label",
      "赞成 " + result.yes + " 票，反对 " + result.no + " 票");
  }

  function updateStances(session) {
    session.view.electors.forEach(function (entry) {
      const stance = stanceAfter(entry.voter, session.shift);
      const delta = shiftFor(session.shift, entry.voter.name);
      entry.stance.textContent = stanceLabel(stance);
      entry.stance.className = "vote-elector__stance " + stanceClass(stance);
      entry.shift.textContent = delta ? "发言偏移 " + (delta > 0 ? "+" : "") + delta : "";
      entry.row.classList.toggle("is-shifted", delta !== 0);
    });
  }

  function stanceClass(stance) {
    if (stance > 0) {
      return "is-yes";
    }
    if (stance < 0) {
      return "is-no";
    }
    return "is-abstain";
  }

  function updateSpeechButtons(session) {
    speechButtons(session.view).forEach(function (button) {
      const selected = button.getAttribute("data-speech-id") === session.selected;
      button.classList.toggle("is-selected", selected);
      button.setAttribute("aria-pressed", selected ? "true" : "false");
    });
  }

  function selectSpeech(session, speechId) {
    if (session.frozen) {
      return;
    }
    const speech = session.data.speeches.filter(function (candidate) {
      return candidate.id === speechId;
    })[0];
    if (!speech) {
      return;
    }
    session.selected = speech.id;
    session.shift = speech.shift;
    updateSpeechButtons(session);
    updateStances(session);
    updateTally(session, tally(session.data.electorate, session.shift));
    session.view.cast.disabled = false;
  }

  function renderResult(session) {
    const view = session.view;
    const outcome = session.outcome;
    view.result.appendChild(dom.el("p", "vote__result-kicker",
      "表决结果 · " + (session.result.passed ? "通过" : "否决")));
    view.result.appendChild(dom.el("p", "vote__result-title", outcome.title));
    view.result.appendChild(dom.el("p", "vote__result-text", outcome.text));
    view.result.appendChild(dom.el("p", "vote__result-counts",
      "赞成 " + session.result.yes + " · 反对 " + session.result.no));
    view.result.appendChild(dom.button("收下表决结果", "btn vote__continue", function () {
      settle(session);
    }));
    view.result.classList.add("is-visible");
    const action = view.result.querySelector(".vote__continue");
    if (action) {
      action.focus();
    }
  }

  function castVote(session) {
    if (session.frozen || !session.selected) {
      return;
    }
    session.frozen = true;
    session.result = tally(session.data.electorate, session.shift);
    session.outcome = outcomeFor(session.data, session.result.passed);
    updateTally(session, session.result);
    speechButtons(session.view).forEach(function (button) {
      button.disabled = true;
    });
    session.view.cast.disabled = true;
    session.view.cast.textContent = "已表决";
    renderResult(session);
  }

  function settle(session) {
    if (session.settled) {
      return;
    }
    session.settled = true;
    const outcome = session.outcome || outcomeFor(session.data, false);
    const result = {
      marks: outcome.marks,
      summary: outcome.summary || ("动议「" + session.data.motion + "」" +
        (session.result && session.result.passed ? "通过" : "被否决")),
    };
    if (outcome.flag) {
      result.flags = [outcome.flag];
    }
    session.context.apply(result);
    session.detachKeyboard();
    session.done();
  }

  /* ---------- 键盘 ---------- */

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

  function handleEnter(session, event) {
    if (event.target && event.target.tagName === "BUTTON") {
      return;
    }
    if (!session.frozen && session.selected) {
      castVote(session);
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
        const button = speechButtons(session.view)[Number(event.key) - 1];
        if (button && !button.disabled) {
          button.click();
          event.preventDefault();
        }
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

  function bindSpeeches(session) {
    speechButtons(session.view).forEach(function (button) {
      button.addEventListener("click", function () {
        selectSpeech(session, button.getAttribute("data-speech-id"));
      });
    });
  }

  function bindActions(session) {
    session.view.cast.addEventListener("click", function () {
      castVote(session);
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
      selected: "",
      shift: {},
      frozen: false,
      settled: false,
      instant: prefersReducedMotion(),
      shown: { yes: 0, no: 0 },
      result: null,
      outcome: null,
      detachKeyboard: function () {},
    };
    session.view = buildView(container, data);
    const base = tally(data.electorate, {});
    session.shown = { yes: base.yes, no: base.no };
    session.view.yes.textContent = String(base.yes);
    session.view.no.textContent = String(base.no);
    session.view.fill.style.width = barWidth(base) + "%";
    session.view.fill.setAttribute("data-passed", base.passed ? "true" : "false");
    bindSpeeches(session);
    bindActions(session);
    bindKeyboard(session);
  }

  SY.interactions.tally = tally;
  SY.interactions.register("vote", { render: render });
})();
