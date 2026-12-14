/* ============================================================
   书页深处 · js/systems/topics.js
   时辰探索：每道门开场的话题预算、可用话题与访问记录。
   纯函数：只读写传入的状态与门数据，不碰 DOM。
   ============================================================ */
(function () {
  "use strict";

  const SY = (window.SY = window.SY || {});
  const DEFAULT_BUDGET = 3;

  function budget(gate) {
    return typeof gate.timeBudget === "number" ? gate.timeBudget : DEFAULT_BUDGET;
  }

  function visited(state, gate) {
    return SY.state.gateRecord(gate.id, state).visitedTopics;
  }

  function remaining(state, gate) {
    return Math.max(0, budget(gate) - visited(state, gate).length);
  }

  function available(state, gate) {
    const asked = visited(state, gate);
    return (gate.topics || []).filter(function (topic) {
      return asked.indexOf(topic.id) === -1;
    });
  }

  function findTopic(gate, topicId) {
    return (gate.topics || []).filter(function (topic) {
      return topic.id === topicId;
    })[0];
  }

  function visit(state, gate, topicId) {
    const topic = findTopic(gate, topicId);
    if (!topic || remaining(state, gate) <= 0) {
      return null;
    }
    const record = SY.state.gateRecord(gate.id, state);
    if (record.visitedTopics.indexOf(topicId) !== -1) {
      return null;
    }
    record.visitedTopics.push(topicId);
    if (topic.setsFlag) {
      state.flags[topic.setsFlag] = true;
    }
    SY.state.save(state);
    return topic;
  }

  /* 上次周目问过的话题快照；没有快照时返回空数组（不标记）。 */
  function missedLastRun(state, gate) {
    const snapshot = state.lastRunTopics && state.lastRunTopics[gate.id];
    if (!Array.isArray(snapshot)) {
      return [];
    }
    return (gate.topics || []).filter(function (topic) {
      return snapshot.indexOf(topic.id) === -1;
    }).map(function (topic) {
      return topic.id;
    });
  }

  SY.topics = {
    budget: budget,
    available: available,
    remaining: remaining,
    missedLastRun: missedLastRun,
    visit: visit,
  };
})();
