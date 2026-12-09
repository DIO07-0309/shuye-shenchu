/* ============================================================
   书页深处 · js/systems/thoughts.js
   思想卷轴：按印记解锁思想卡，并管理至多两张的内化。
   卡片定义在 js/data/thoughts.js 的 SY.catalog.thoughts 中。
   纯函数：只读写传入的状态，不碰 DOM，不读写存储。
   ============================================================ */
(function () {
  "use strict";

  const SY = (window.SY = window.SY || {});
  const MAX_ACTIVE = 2;

  function cards() {
    return SY.catalog.thoughts || [];
  }

  function cardById(id) {
    return cards().filter(function (card) {
      return card.id === id;
    })[0] || null;
  }

  /* 保证状态上的思想字段形状完整；state.migrate 已做过一次，这里是兜底。 */
  function thoughtsOf(state) {
    if (!state.thoughts || typeof state.thoughts !== "object") {
      state.thoughts = { unlocked: [], active: [] };
    }
    if (!Array.isArray(state.thoughts.unlocked)) {
      state.thoughts.unlocked = [];
    }
    if (!Array.isArray(state.thoughts.active)) {
      state.thoughts.active = [];
    }
    return state.thoughts;
  }

  function isEligible(state, card) {
    return (state.marks[card.mark] || 0) >= card.threshold;
  }

  /* 已解锁 = 已记录的（含周目继承）或当前印记已达门槛。 */
  function unlocked(state) {
    const recorded = thoughtsOf(state).unlocked;
    return cards().filter(function (card) {
      return recorded.indexOf(card.id) !== -1 || isEligible(state, card);
    });
  }

  /* 把新达门槛的卡写进解锁记录，返回本次新解锁的卡。 */
  function sync(state) {
    const thoughts = thoughtsOf(state);
    const fresh = unlocked(state).filter(function (card) {
      return thoughts.unlocked.indexOf(card.id) === -1;
    });
    fresh.forEach(function (card) {
      thoughts.unlocked.push(card.id);
    });
    return fresh;
  }

  function removeFlag(state, card) {
    if (state.flags) {
      delete state.flags[card.flag];
    }
  }

  function isUnlocked(state, id) {
    return unlocked(state).some(function (card) {
      return card.id === id;
    });
  }

  /* 旧存档里可能残留已不存在的卡片编号：只数仍被目录认识的。 */
  function activeCount(state) {
    return thoughtsOf(state).active.filter(function (id) {
      return Boolean(cardById(id));
    }).length;
  }

  /* 激活或取消一张卡，成功返回 true。
     锁定的卡、或已内化两张时的第三张，返回 false。 */
  function toggle(state, id) {
    const card = cardById(id);
    if (!card) {
      return false;
    }
    const thoughts = thoughtsOf(state);
    const activeIndex = thoughts.active.indexOf(id);
    if (activeIndex !== -1) {
      thoughts.active.splice(activeIndex, 1);
      removeFlag(state, card);
      return true;
    }
    if (!isUnlocked(state, id) || activeCount(state) >= MAX_ACTIVE) {
      return false;
    }
    thoughts.active.push(id);
    if (thoughts.unlocked.indexOf(id) === -1) {
      thoughts.unlocked.push(id);
    }
    if (!state.flags) {
      state.flags = {};
    }
    state.flags[card.flag] = true;
    return true;
  }

  function hasActive(state, id) {
    const thoughts = state.thoughts || {};
    const active = Array.isArray(thoughts.active) ? thoughts.active : [];
    return active.indexOf(id) !== -1;
  }

  SY.thoughts = {
    MAX_ACTIVE: MAX_ACTIVE,
    cards: cards,
    sync: sync,
    unlocked: unlocked,
    activeCount: activeCount,
    toggle: toggle,
    hasActive: hasActive,
  };
})();
