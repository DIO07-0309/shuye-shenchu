/* ============================================================
   书页深处 · js/core/state.js
   状态形状 v2、读写、以及 v1 存档的无损迁移。
   ============================================================ */
(function () {
  "use strict";

  const SY = (window.SY = window.SY || {});
  const STORAGE_KEY = "shuye-progress-v1";
  const VERSION = 2;

  let state = null;
  let saveSuspended = false;

  function isObject(value) {
    return Boolean(value) && typeof value === "object" && !Array.isArray(value);
  }

  function markIds() {
    return (SY.catalog.marks || []).map(function (mark) {
      return mark.id;
    });
  }

  function emptyMarks() {
    const marks = {};
    markIds().forEach(function (id) {
      marks[id] = 0;
    });
    return marks;
  }

  function emptyGateRecord() {
    return {
      status: "open",
      round: 0,
      choices: [],
      bond: 0,
      visitedTopics: [],
      stakeChoice: null,
      interaction: null,
    };
  }

  function create() {
    return {
      version: VERSION,
      marks: emptyMarks(),
      flags: {},
      quotes: [],
      endingsSeen: [],
      verdictHistory: [],
      startedAt: Date.now(),
      gates: {},
      thoughts: { unlocked: [], active: [] },
      companion: { bond: 0, memory: [] },
      lastRunTopics: {},
      carry: null,
      settings: { sound: false },
    };
  }

  function mergeMarks(saved) {
    const marks = emptyMarks();
    markIds().forEach(function (id) {
      if (isObject(saved) && typeof saved[id] === "number") {
        marks[id] = saved[id];
      }
    });
    return marks;
  }

  function mergeGateRecord(saved) {
    const record = emptyGateRecord();
    if (!isObject(saved)) {
      return record;
    }
    Object.assign(record, saved);
    if (!Array.isArray(record.choices)) {
      record.choices = [];
    }
    if (!Array.isArray(record.visitedTopics)) {
      record.visitedTopics = [];
    }
    return record;
  }

  function mergeGates(saved) {
    const gates = {};
    if (!isObject(saved)) {
      return gates;
    }
    Object.keys(saved).forEach(function (gateId) {
      gates[gateId] = mergeGateRecord(saved[gateId]);
    });
    return gates;
  }

  function mergeThoughts(saved) {
    const thoughts = { unlocked: [], active: [] };
    if (isObject(saved)) {
      Object.assign(thoughts, saved);
    }
    if (!Array.isArray(thoughts.unlocked)) {
      thoughts.unlocked = [];
    }
    if (!Array.isArray(thoughts.active)) {
      thoughts.active = [];
    }
    return thoughts;
  }

  function mergeCompanion(saved) {
    const companion = { bond: 0, memory: [] };
    if (isObject(saved)) {
      Object.assign(companion, saved);
    }
    if (!Array.isArray(companion.memory)) {
      companion.memory = [];
    }
    return companion;
  }

  /* 上次周目问过的话题：只接受“门 → 字符串数组”的形状，坏数据丢弃。 */
  function mergeLastRunTopics(saved) {
    const snapshot = {};
    if (!isObject(saved)) {
      return snapshot;
    }
    Object.keys(saved).forEach(function (gateId) {
      if (Array.isArray(saved[gateId])) {
        snapshot[gateId] = saved[gateId].filter(function (id) {
          return typeof id === "string";
        });
      }
    });
    return snapshot;
  }

  /* 旧存档没有设置：补上默认值；已有的声音偏好与未知设置原样保留。 */
  function mergeSettings(saved) {
    const settings = { sound: false };
    if (!isObject(saved)) {
      return settings;
    }
    Object.assign(settings, saved);
    if (typeof settings.sound !== "boolean") {
      settings.sound = false;
    }
    return settings;
  }

  function migrate(saved) {
    const fresh = create();
    if (!isObject(saved)) {
      return fresh;
    }
    const startedAt = typeof saved.startedAt === "number" ? saved.startedAt : fresh.startedAt;
    const merged = Object.assign(fresh, saved);
    merged.version = VERSION;
    merged.marks = mergeMarks(saved.marks);
    merged.flags = isObject(saved.flags) ? Object.assign({}, saved.flags) : {};
    merged.quotes = Array.isArray(saved.quotes) ? saved.quotes.slice() : [];
    /* 结局键可能来自旧存档（裸印记）或新存档（带 :dusk）：统一规范化。 */
    merged.endingsSeen = SY.endings
      ? SY.endings.migrateSeen(saved.endingsSeen)
      : (Array.isArray(saved.endingsSeen) ? saved.endingsSeen.slice() : []);
    merged.verdictHistory = Array.isArray(saved.verdictHistory)
      ? saved.verdictHistory.slice() : [];
    merged.startedAt = startedAt;
    merged.gates = mergeGates(saved.gates);
    merged.thoughts = mergeThoughts(saved.thoughts);
    merged.companion = mergeCompanion(saved.companion);
    merged.lastRunTopics = mergeLastRunTopics(saved.lastRunTopics);
    merged.settings = mergeSettings(saved.settings);
    return merged;
  }

  function current() {
    if (!state) {
      state = create();
    }
    return state;
  }

  function replace(next) {
    state = next;
  }

  function load() {
    state = create();
    const raw = SY.storage.read(STORAGE_KEY);
    if (!raw) {
      return;
    }
    try {
      state = migrate(JSON.parse(raw));
    } catch (error) {
      state = create();
    }
  }

  /* 不带参数时保存当前状态；系统层可传入自己操作的状态。
     存档挂起期间（回忆重演中）任何 save() 都不落盘，防止沙盒状态泄漏。 */
  function save(target) {
    const stateToSave = target || state;
    if (!stateToSave || saveSuspended) {
      return;
    }
    try {
      SY.storage.write(STORAGE_KEY, JSON.stringify(stateToSave));
    } catch (error) {
      /* 序列化或存储失败不应打断游戏流程。 */
    }
  }

  /* 重置只清进度：声音等偏好属于玩家设置，跨周目保留。 */
  function reset() {
    const settings = state ? state.settings : null;
    state = create();
    if (settings) {
      Object.assign(state.settings, settings);
    }
    save();
  }

  function gateRecord(gateId, target) {
    const gates = (target || current()).gates;
    if (!gates[gateId]) {
      gates[gateId] = emptyGateRecord();
    }
    return gates[gateId];
  }

  function recordEnding(endingId, target) {
    const state = target || current();
    if (!endingId || state.endingsSeen.indexOf(endingId) !== -1) {
      return;
    }
    state.endingsSeen.push(endingId);
    save(state);
  }

  /* 只有已知且已解锁的思想卡能被带进下一个周目。 */
  function carryableCard(thoughtId, thoughts) {
    if (!thoughtId || thoughts.unlocked.indexOf(thoughtId) === -1) {
      return null;
    }
    return SY.thoughts.cards().filter(function (card) {
      return card.id === thoughtId;
    })[0] || null;
  }

  /* 新周目开始前，把本周目每门问过的话题留下来，供“上次未及”提示。 */
  function snapshotTopics(previous) {
    const snapshot = {};
    Object.keys(previous.gates || {}).forEach(function (gateId) {
      const visited = previous.gates[gateId] && previous.gates[gateId].visitedTopics;
      if (Array.isArray(visited) && visited.length) {
        snapshot[gateId] = visited.slice();
      }
    });
    return snapshot;
  }

  /* 开始新一周目：保留结局收集与思想解锁，其余归零；
     可携带一张已解锁的思想卡，并将其内化（含其旗帜）。 */
  function beginNewRun(carryThoughtId) {
    const previous = current();
    /* 玩家可能从未打开卷轴屏，先把印记换来的解锁补记上。 */
    SY.thoughts.sync(previous);
    const next = create();
    next.lastRunTopics = snapshotTopics(previous);
    next.endingsSeen = previous.endingsSeen.slice();
    next.verdictHistory = previous.verdictHistory.slice();
    next.thoughts.unlocked = previous.thoughts.unlocked.slice();
    Object.assign(next.settings, previous.settings);
    const carried = carryableCard(carryThoughtId, next.thoughts);
    if (carried) {
      next.thoughts.active = [carried.id];
      next.carry = carried.id;
      next.flags[carried.flag] = true;
    }
    state = next;
    save();
  }

  /* 重演期间挂起写盘：任何 save() 调用都被忽略，防止沙盒状态泄漏进存档。 */
  function suspendSave(flag) {
    saveSuspended = Boolean(flag);
  }

  SY.state = {
    create: create,
    current: current,
    replace: replace,
    load: load,
    save: save,
    reset: reset,
    migrate: migrate,
    gateRecord: gateRecord,
    recordEnding: recordEnding,
    beginNewRun: beginNewRun,
    suspendSave: suspendSave,
  };
})();
