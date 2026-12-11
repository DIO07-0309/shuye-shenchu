/* ============================================================
   书页深处 · js/systems/replay.js
   回忆重演：在一次性沙盒状态里重走已过的门，判词记入历史。
   真实存档在重演期间挂起写盘；结束或离开时恢复，绝不残留沙盒。
   ============================================================ */
(function () {
  "use strict";

  const SY = window.SY;
  const HISTORY_LIMIT = 3;
  let active = null; /* { gateId, savedState } */

  function isActive() {
    return Boolean(active);
  }

  function currentGateId() {
    return active ? active.gateId : null;
  }

  /* 未捕获错误安全网：重演期间任何异常先恢复真实状态（解除存档挂起），
     再回到门录交还控制权；错误本身不吞掉，浏览器仍会照常上报。 */
  function handleUncaught() {
    if (!active) {
      return;
    }
    abort();
    try {
      SY.router.go("map");
    } catch (routeError) {
      /* 路由失败也不阻断错误的默认上报。 */
    }
  }

  /* Esc 退出重演：机制屏（.interaction-screen）把 Esc 让给机制自身的"略过"，
     帮助浮层打开时同样让位；其余阶段 Esc 等效横幅上的「离开回忆」。 */
  function handleReplayKey(event) {
    if (event.key !== "Escape" || !active) {
      return;
    }
    if (document.querySelector(".interaction-screen") ||
        document.querySelector(".help-backdrop")) {
      return;
    }
    event.preventDefault();
    abort();
    SY.router.go("map");
  }

  function start(gateId) {
    if (active || !SY.gateById(gateId)) {
      return false;
    }
    const savedState = SY.state.current();
    if (SY.gates.record(savedState, gateId).status !== "done") {
      return false;
    }
    const sandbox = SY.state.create();
    Object.assign(sandbox.settings, savedState.settings);
    active = { gateId: gateId, savedState: savedState };
    SY.state.replace(sandbox);
    SY.state.suspendSave(true);
    window.addEventListener("error", handleUncaught);
    document.addEventListener("keydown", handleReplayKey);
    SY.router.go("gate", { gateId: gateId });
    return true;
  }

  /* 每门只保留最近 HISTORY_LIMIT 次：第 4 次挤掉最旧的一条。 */
  function remember(history, entry) {
    const others = history.filter(function (item) {
      return item.gateId !== entry.gateId;
    });
    const mine = history.filter(function (item) {
      return item.gateId === entry.gateId;
    });
    mine.push(entry);
    while (mine.length > HISTORY_LIMIT) {
      mine.shift();
    }
    return others.concat(mine);
  }

  function restore() {
    const saved = active.savedState;
    active = null;
    window.removeEventListener("error", handleUncaught);
    document.removeEventListener("keydown", handleReplayKey);
    SY.state.suspendSave(false);
    SY.state.replace(saved);
  }

  /* 从指定状态捕获一门的判词条目；门未登记在目录时返回 null（不入史）。 */
  function capture(sandbox, gateId) {
    const gate = SY.gateById(gateId);
    if (!gate) {
      return null;
    }
    const record = SY.gates.record(sandbox, gateId);
    const verdict = SY.gates.verdict(sandbox, gate);
    return {
      gateId: gateId,
      title: verdict.title,
      text: verdict.text,
      choices: record.choices.map(function (chosen) {
        return {
          round: chosen.round,
          choiceId: chosen.choiceId,
          text: chosen.text,
          note: chosen.note || "",
        };
      }),
      stakeChoice: record.stakeChoice,
      interactionSummary: record.interaction ? (record.interaction.summary || "") : "",
      finishedAt: Date.now(),
    };
  }

  function finish() {
    if (!active) {
      return null;
    }
    const entry = capture(SY.state.current(), active.gateId);
    restore();
    if (!entry) {
      return null;
    }
    const state = SY.state.current();
    state.verdictHistory = remember(state.verdictHistory || [], entry);
    SY.state.save(state);
    return entry;
  }

  function abort() {
    if (active) {
      restore();
    }
  }

  SY.replay = {
    HISTORY_LIMIT: HISTORY_LIMIT,
    isActive: isActive,
    gateId: currentGateId,
    start: start,
    finish: finish,
    abort: abort,
    remember: remember,
    capture: capture,
  };
})();
