/* ============================================================
   书页深处 · engine.js
   游戏状态：印记、旗帜、摘句、门的进度、存档。
   ============================================================ */
(function () {
  "use strict";

  const SY = window.SY;
  const STORAGE_KEY = "shuye-progress-v1";

  let state = null;

  function createMarks() {
    const marks = {};
    SY.marks.forEach(function (mark) {
      marks[mark.id] = 0;
    });
    return marks;
  }

  function createState() {
    return {
      marks: createMarks(),
      flags: {},
      quotes: [],
      gates: {},
      endingsSeen: [],
      startedAt: Date.now(),
    };
  }

  function mergeSaved(saved) {
    const fresh = createState();
    if (!saved || typeof saved !== "object") {
      return fresh;
    }
    Object.assign(fresh.marks, saved.marks || {});
    Object.assign(fresh.flags, saved.flags || {});
    Object.assign(fresh.gates, saved.gates || {});
    fresh.quotes = Array.isArray(saved.quotes) ? saved.quotes : [];
    fresh.endingsSeen = Array.isArray(saved.endingsSeen) ? saved.endingsSeen : [];
    fresh.startedAt = saved.startedAt || fresh.startedAt;
    return fresh;
  }

  function load() {
    state = createState();
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        state = mergeSaved(JSON.parse(raw));
      }
    } catch (error) {
      state = createState();
    }
  }

  function save() {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (error) {
      /* 无痕模式或禁用存储时静默降级。 */
    }
  }

  function getState() {
    return state;
  }

  function reset() {
    state = createState();
    save();
  }

  /* ---------- 门的进度 ---------- */

  function gateRecord(gateId) {
    if (!state.gates[gateId]) {
      state.gates[gateId] = { status: "open", round: 0, choices: [] };
    }
    return state.gates[gateId];
  }

  function completedMainCount() {
    return SY.mainGates().filter(function (gate) {
      return gateRecord(gate.id).status === "done";
    }).length;
  }

  function isGateUnlocked(gate) {
    if (gate.hidden) {
      return state.marks.beauty >= 3 && completedMainCount() >= 3;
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
    state.quotes.push({
      id: gate.id + ":" + choice.id,
      text: choice.quote.text,
      source: choice.quote.source,
      gate: gate.book,
    });
  }

  function choose(gate, choice) {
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
    if (!endingId || state.endingsSeen.indexOf(endingId) !== -1) {
      return;
    }
    state.endingsSeen.push(endingId);
    save();
  }

  /* ---------- 汇总 ---------- */

  function markEntries() {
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
