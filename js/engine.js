/* ============================================================
   书页深处 · engine.js
   游戏状态：印记、旗帜、摘句、门的进度、存档。
   ============================================================ */
(function () {
  "use strict";

  const SY = window.SY;

  /* 状态与存档由 js/core/state.js 负责；此处保留 v1 的引擎接口。 */

  function getState() {
    return SY.state.current();
  }

  function load() {
    SY.state.load();
  }

  function save() {
    SY.state.save();
  }

  function reset() {
    SY.state.reset();
  }

  /* ---------- 门的进度 ---------- */

  function gateRecord(gateId) {
    return SY.state.gateRecord(gateId);
  }

  function completedMainCount() {
    return SY.mainGates().filter(function (gate) {
      return gateRecord(gate.id).status === "done";
    }).length;
  }

  function isGateUnlocked(gate) {
    if (gate.hidden) {
      return getState().marks.beauty >= 3 && completedMainCount() >= 3;
    }
    if (gate.order === 1) {
      return true;
    }
    const previous = SY.gates.find(function (candidate) {
      return candidate.order === gate.order - 1;
    });
    return Boolean(previous) && gateRecord(previous.id).status === "done";
  }

  /* ---------- 条件与回响 ---------- */

  function requirementMet(requires) {
    if (!requires) {
      return true;
    }
    const state = getState();
    const flagsOk = (requires.flags || []).every(function (flag) {
      return Boolean(state.flags[flag]);
    });
    const marksOk = Object.keys(requires.marks || {}).every(function (markId) {
      return state.marks[markId] >= requires.marks[markId];
    });
    return flagsOk && marksOk;
  }

  function visibleChoices(round) {
    return round.choices.filter(function (choice) {
      return requirementMet(choice.requires);
    });
  }

  function visibleLines(round) {
    return (round.echoLines || [])
      .filter(function (line) {
        return requirementMet(line.requires);
      })
      .map(function (line) {
        return line.text;
      });
  }

  /* ---------- 选择与结算 ---------- */

  function applyMarks(marks) {
    const state = getState();
    Object.keys(marks || {}).forEach(function (markId) {
      if (typeof state.marks[markId] === "number") {
        state.marks[markId] += marks[markId];
      }
    });
  }

  function collectQuote(gate, choice) {
    if (!choice.quote) {
      return;
    }
    getState().quotes.push({
      id: gate.id + ":" + choice.id,
      text: choice.quote.text,
      source: choice.quote.source,
      gate: gate.book,
    });
  }

  function choose(gate, choice) {
    const state = getState();
    const record = gateRecord(gate.id);
    applyMarks(choice.marks);
    if (choice.flag) {
      state.flags[choice.flag] = true;
    }
    collectQuote(gate, choice);
    record.choices.push({
      round: record.round,
      choiceId: choice.id,
      text: choice.text,
      note: choice.note || "",
    });
    record.round += 1;
    save();
  }

  function completeGate(gate) {
    const record = gateRecord(gate.id);
    record.status = "done";
    record.verdict = resolveVerdict(gate).title;
    save();
  }

  function resolveVerdict(gate) {
    const candidates = gate.verdicts || [];
    for (let index = 0; index < candidates.length; index += 1) {
      if (requirementMet(candidates[index].requires)) {
        return candidates[index];
      }
    }
    return gate.verdict || candidates[0] || { title: "此门已过", text: "" };
  }

  function recordEnding(endingId) {
    const state = getState();
    if (!endingId || state.endingsSeen.indexOf(endingId) !== -1) {
      return;
    }
    state.endingsSeen.push(endingId);
    save();
  }

  /* ---------- 汇总 ---------- */

  function markEntries() {
    const state = getState();
    return SY.marks.map(function (mark) {
      return { mark: mark, value: state.marks[mark.id] || 0 };
    }).sort(function (a, b) {
      return b.value - a.value;
    });
  }

  function dominantMark() {
    return markEntries()[0];
  }

  SY.engine = {
    load: load,
    save: save,
    reset: reset,
    getState: getState,
    gateRecord: gateRecord,
    isGateUnlocked: isGateUnlocked,
    visibleChoices: visibleChoices,
    visibleLines: visibleLines,
    choose: choose,
    completeGate: completeGate,
    resolveVerdict: resolveVerdict,
    recordEnding: recordEnding,
    markEntries: markEntries,
    dominantMark: dominantMark,
    completedMainCount: completedMainCount,
  };
})();
