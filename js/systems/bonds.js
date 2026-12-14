/* ============================================================
   书页深处 · js/systems/bonds.js
   关系系统：门内关系与同伴「菲洛斯」的关系、档位与台词。
   纯函数：只读写传入的状态，不碰 DOM，不读写存储。
   ============================================================ */
(function () {
  "use strict";

  const SY = (window.SY = window.SY || {});
  const BOND_MIN = -3;
  const BOND_MAX = 3;
  const COLD_MAX = -2;
  const WARM_MIN = 2;
  const MEMORY_LIMIT = 5;

  /* 同伴台词按关系档位分组，每档两句；同档内随卷中进度轮换。 */
  const COMPANION_LINES = {
    cold: [
      "「书页不催人。我也不催你。」",
      "「你走你的路。我在卷尾等你。」",
    ],
    neutral: [
      "「火还亮着。慢慢读。」",
      "「这一页你停了很久。是难，还是舍不得？」",
    ],
    warm: [
      "「你翻页的声音，我记住了。」",
      "「再往前走吧。我陪你到合卷。」",
    ],
  };

  function clamp(value) {
    return Math.max(BOND_MIN, Math.min(BOND_MAX, value));
  }

  /* 门内关系：在门的记录上累加并夹在 -3..3，返回新值。 */
  function adjust(state, gateId, delta) {
    const record = SY.state.gateRecord(gateId, state);
    record.bond = clamp(record.bond + (delta || 0));
    return record.bond;
  }

  function companionOf(state) {
    return state.companion || { bond: 0, memory: [] };
  }

  /* 旧存档或手写状态里的 memory 可能不是数组：一律当作空记忆。 */
  function memoryOf(state) {
    const memory = companionOf(state).memory;
    return Array.isArray(memory) ? memory : [];
  }

  /* 每过一门记一条判词记忆；只留最近五条，最新在末。 */
  function remember(state, entry) {
    if (!state.companion) {
      state.companion = { bond: 0, memory: [] };
    }
    if (!Array.isArray(state.companion.memory)) {
      state.companion.memory = [];
    }
    state.companion.memory.push({
      gateId: entry.gateId,
      verdict: entry.verdict || "",
      tier: entry.tier || "neutral",
    });
    while (state.companion.memory.length > MEMORY_LIMIT) {
      state.companion.memory.shift();
    }
    return state.companion.memory;
  }

  /* 只认带门编号的对象条目：旧存档里的杂项记忆一律跳过。 */
  function latestMemory(state) {
    const memory = memoryOf(state);
    for (let index = memory.length - 1; index >= 0; index -= 1) {
      const entry = memory[index];
      if (entry && typeof entry === "object" && entry.gateId) {
        return entry;
      }
    }
    return null;
  }

  /* 最近一条判词记忆化作一句额外台词；没有记忆就不出现。 */
  function memoryLine(state) {
    const latest = latestMemory(state);
    if (!latest) {
      return null;
    }
    const gate = SY.gateById(latest.gateId);
    const name = gate ? gate.book : latest.gateId;
    return "「你在" + name + "留下的判词，我还记得。」";
  }

  /* 同伴关系独立于门内关系：存在状态顶层的 companion.bond 上。 */
  function companionAdjust(state, delta) {
    if (!state.companion) {
      state.companion = { bond: 0, memory: [] };
    }
    state.companion.bond = clamp(state.companion.bond + (delta || 0));
    return state.companion.bond;
  }

  /* 三档：<= -2 冷淡，-1..1 中性，>= 2 亲近。 */
  function tier(value) {
    if (value <= COLD_MAX) {
      return "cold";
    }
    if (value >= WARM_MIN) {
      return "warm";
    }
    return "neutral";
  }

  /* 卷中走过的步子越多，同伴换的话越多；同一档位内两句轮换。 */
  function companionSeed(state) {
    let seed = memoryOf(state).length;
    Object.keys(state.gates || {}).forEach(function (gateId) {
      const record = state.gates[gateId] || {};
      seed += (record.choices || []).length;
      seed += (record.visitedTopics || []).length;
    });
    return seed;
  }

  function companionLine(state) {
    const lines = COMPANION_LINES[tier(companionOf(state).bond)].slice();
    const remembered = memoryLine(state);
    if (remembered) {
      lines.push(remembered);
    }
    return lines[companionSeed(state) % lines.length];
  }

  SY.bonds = {
    adjust: adjust,
    companionAdjust: companionAdjust,
    remember: remember,
    tier: tier,
    companionLine: companionLine,
  };
})();
