/* ============================================================
   书页深处 · js/systems/gates.js
   门系统：进度记录、解锁、可见选项、选择与判词。
   门的登记在 js/data/catalog.js 的 SY.catalog.gates 中。
   ============================================================ */
(function () {
  "use strict";

  const SY = (window.SY = window.SY || {});
  const requirements = SY.requirements;

  /* 进度记录统一由 state 模块创建，避免默认记录的逻辑出现两份。 */
  function record(state, gateId) {
    return SY.state.gateRecord(gateId, state);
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
    const previous = SY.catalog.gates.find(function (candidate) {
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
    SY.marks.add(state, choice.marks);
    /* 选项可带 bond（本门关系）与 companion（同伴关系），缺省均为 0。 */
    SY.bonds.adjust(state, gate.id, choice.bond || 0);
    SY.bonds.companionAdjust(state, choice.companion || 0);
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
    SY.state.save(state);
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

  /* 同伴只记正式结过的门：判词与当门关系档位，最新在末。 */
  function rememberCompanion(state, gate, gateRecord) {
    SY.bonds.remember(state, {
      gateId: gate.id,
      verdict: gateRecord.verdict,
      tier: SY.bonds.tier(gateRecord.bond),
    });
  }

  function complete(state, gate) {
    const gateRecord = record(state, gate.id);
    const firstSettle = gateRecord.status !== "done";
    gateRecord.status = "done";
    gateRecord.verdict = verdict(state, gate).title;
    if (firstSettle) {
      rememberCompanion(state, gate, gateRecord);
    }
    if (firstSettle && !(SY.replay && SY.replay.isActive())) {
      /* 首次正式过门：判词入史，成为此后对照的基线；
         沙盒内的结算不入史，由重演结束时统一记档。 */
      const entry = SY.replay.capture(state, gate.id);
      if (entry) {
        state.verdictHistory = SY.replay.remember(state.verdictHistory || [], entry);
      }
    }
    SY.state.save(state);
  }

  SY.gates = {
    record: record,
    unlocked: unlocked,
    visibleChoices: visibleChoices,
    visibleLines: visibleLines,
    choose: choose,
    complete: complete,
    verdict: verdict,
    completedMainCount: completedMainCount,
  };
})();
