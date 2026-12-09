/* ============================================================
   书页深处 · js/systems/stakes.js
   代价抉择：一次性的不可撤回选择，写入旗帜、印记与门内关系。
   代价的数据在门的 gate.stake 中（标题、情境与选项）。
   ============================================================ */
(function () {
  "use strict";

  const SY = (window.SY = window.SY || {});

  /* 本门尚未抉择时返回代价数据；已抉择（不可撤回）则返回 null。 */
  function pending(state, gate) {
    if (!gate || !gate.stake) {
      return null;
    }
    const record = SY.state.gateRecord(gate.id, state);
    return record.stakeChoice != null ? null : gate.stake;
  }

  function findOption(stake, optionId) {
    return stake.options.filter(function (option) {
      return option.id === optionId;
    })[0] || null;
  }

  /* 关系值统一由 SY.bonds.adjust 累加并限制，避免出现第二处夹取逻辑。 */
  function applyOption(state, gate, option) {
    if (option.flag) {
      state.flags[option.flag] = true;
    }
    SY.marks.add(state, option.marks);
    SY.bonds.adjust(state, gate.id, option.bond || 0);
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
    SY.state.gateRecord(gate.id, state).stakeChoice = option.id;
    applyOption(state, gate, option);
    SY.state.save(state);
    return option;
  }

  SY.stakes = {
    pending: pending,
    resolve: resolve,
  };
})();
