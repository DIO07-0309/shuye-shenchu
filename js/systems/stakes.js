/* ============================================================
   书页深处 · js/systems/stakes.js
   代价抉择：一次性的不可撤回选择，写入旗帜、印记与门内关系。
   代价的数据在门的 gate.stake 中（标题、情境与选项）。
   ============================================================ */
(function () {
  "use strict";

  const SY = (window.SY = window.SY || {});
  const BOND_MIN = -3;
  const BOND_MAX = 3;

  /* 本门尚未抉择时返回代价数据；已抉择（不可撤回）则返回 null。 */
  function pending(state, gate) {
    if (!gate || !gate.stake) {
      return null;
    }
    const record = SY.state.gateRecord(gate.id, state);
    return record.stakeChoice ? null : gate.stake;
  }

  function findOption(stake, optionId) {
    return stake.options.filter(function (option) {
      return option.id === optionId;
    })[0] || null;
  }

  function clamp(value) {
    return Math.max(BOND_MIN, Math.min(BOND_MAX, value));
  }

  /* 关系值暂在此直接累加并限制；Task 7 会换成 SY.bonds.adjust。 */
  function applyOption(state, record, option) {
    if (option.flag) {
      state.flags[option.flag] = true;
    }
    SY.marks.add(state, option.marks);
    record.bond = clamp(record.bond + (option.bond || 0));
  }

  function resolve(state, gate, optionId) {
    const stake = pending(state, gate);
    if (!stake) {
      return null;
    }
    const option = findOption(stake, optionId);
    if (!option) {
      return null;
    }
    const record = SY.state.gateRecord(gate.id, state);
    record.stakeChoice = option.id;
    applyOption(state, record, option);
    SY.state.save(state);
    return option;
  }

  SY.stakes = {
    pending: pending,
    resolve: resolve,
  };
})();
