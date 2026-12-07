/* ============================================================
   书页深处 · js/systems/gates.js
   门：进度记录、解锁、可见选项、选择与判词。
   门的登记在 js/data/catalog.js 的 SY.gates 数组中。
   ============================================================ */
(function () {
  "use strict";

  const SY = (window.SY = window.SY || {});
  const registry = (SY.gates = SY.gates || []);
  const requirements = SY.requirements;
  const marks = SY.marks;

  /* 进度记录统一由 state 模块创建，避免默认记录的逻辑出现两份。
     调用方在游戏中总是传入当前状态，因此 gateRecord 无需再收一次。 */
  function record(state, gateId) {
    return SY.state.gateRecord(gateId);
  }

  function completedMainCount(state) {
    return SY.mainGates().filter(function (gate) {
      return record(state, gate.id).status === "done";
    }).length;
  }

  function unlocked(state, gate) {
    if (gate.hidden) {
      return state.marks.beauty >= 3 && completedMainCount(state) >= 3;
    }
    if (gate.order === 1) {
      return true;
    }
    const previous = registry.find(function (candidate) {
      return candidate.order === gate.order - 1;
    });
    return Boolean(previous) && record(state, previous.id).status === "done";
  }

  function visibleChoices(state, round) {
    return round.choices.filter(function (choice) {
      return requirements.met(choice.requires, state);
    });
  }

  function visibleLines(state, round) {
    return (round.echoLines || [])
      .filter(function (line) {
        return requirements.met(line.requires, state);
      })
      .map(function (line) {
        return line.text;
      });
  }

  function collectQuote(state, gate, choice) {
    if (!choice.quote) {
      return;
    }
    state.quotes.push({
      id: gate.id + ":" + choice.id,
      text: choice.quote.text,
      source: choice.quote.source,
      gate: gate.book,
    });
  }

  function choose(state, gate, choice) {
    const gateRecord = record(state, gate.id);
    marks.add(state, choice.marks);
    if (choice.flag) {
      state.flags[choice.flag] = true;
    }
    collectQuote(state, gate, choice);
    gateRecord.choices.push({
      round: gateRecord.round,
      choiceId: choice.id,
      text: choice.text,
      note: choice.note || "",
    });
    gateRecord.round += 1;
    SY.state.save();
  }

  function verdict(state, gate) {
    const candidates = gate.verdicts || [];
    for (let index = 0; index < candidates.length; index += 1) {
      if (requirements.met(candidates[index].requires, state)) {
        return candidates[index];
      }
    }
    return gate.verdict || candidates[0] || { title: "此门已过", text: "" };
  }

  function complete(state, gate) {
    const gateRecord = record(state, gate.id);
    gateRecord.status = "done";
    gateRecord.verdict = verdict(state, gate).title;
    SY.state.save();
  }

  registry.record = record;
  registry.unlocked = unlocked;
  registry.visibleChoices = visibleChoices;
  registry.visibleLines = visibleLines;
  registry.choose = choose;
  registry.complete = complete;
  registry.verdict = verdict;
  registry.completedMainCount = completedMainCount;
})();
