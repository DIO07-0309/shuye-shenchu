/* ============================================================
   书页深处 · tests/unit/thoughts.test.js
   思想卷轴：门槛解锁、内化上限、旗帜、卷轴屏与选项接入。
   ============================================================ */
(function () {
  "use strict";

  const SY = window.SY;

  /* 界面测试会切换当前状态并写入存档；存储换成内存，结束后恢复。 */
  function withState(run) {
    const previousState = SY.state.current();
    const previousStorage = SY.storage;
    const memory = {};
    SY.storage = {
      read: function (key) {
        return Object.prototype.hasOwnProperty.call(memory, key) ? memory[key] : null;
      },
      write: function (key, value) {
        memory[key] = value;
      },
    };
    const state = SY.state.create();
    SY.state.replace(state);
    try {
      run(state);
    } finally {
      SY.state.replace(previousState);
      SY.storage = previousStorage;
    }
  }

  function buttonByText(text) {
    return Array.prototype.slice.call(document.querySelectorAll("button")).filter(function (node) {
      return node.textContent.indexOf(text) !== -1;
    })[0] || null;
  }

  function thoughtFlags(choice) {
    return (choice.requires && choice.requires.flags) || [];
  }

  function hasThoughtFlag(choice) {
    return thoughtFlags(choice).some(function (flag) {
      return flag.indexOf("thought:") === 0;
    });
  }

  SY.tests.suite("思想卷轴：计划验收片段", function () {
    const state = SY.state.create();
    state.marks.tragedy = 5;
    SY.tests.equal(SY.thoughts.unlocked(state).length, 1, "达到门槛解锁");
    SY.tests.equal(SY.thoughts.toggle(state, "tragedy"), true, "激活思想卡");
    SY.tests.equal(SY.thoughts.hasActive(state, "tragedy"), true, "查询激活");
    SY.thoughts.toggle(state, "power"); // power 未解锁
    SY.tests.equal(state.thoughts.active.length, 1, "未解锁的卡不能激活");
    SY.tests.equal(state.flags["thought:tragedy"], true, "内化写入旗帜");
    SY.tests.equal(state.flags["thought:power"], undefined, "未激活的卡不写旗帜");
  });

  SY.tests.suite("思想卷轴：六张卡与六枚印记一一对应", function () {
    const cards = SY.thoughts.cards();
    SY.tests.equal(cards.length, 6, "六张思想卡");
    const ids = cards.map(function (card) {
      return card.id;
    });
    SY.tests.equal(ids.filter(function (id, index) {
      return ids.indexOf(id) === index;
    }).length, ids.length, "卡片编号唯一");
    SY.catalog.marks.forEach(function (mark) {
      const matches = cards.filter(function (card) {
        return card.mark === mark.id;
      });
      SY.tests.equal(matches.length, 1, mark.id + " 恰有一张思想卡");
    });
    cards.forEach(function (card) {
      SY.tests.equal(card.threshold, 5, card.id + " 的门槛为 5");
      SY.tests.equal(card.flag, "thought:" + card.id, card.id + " 的旗帜");
      SY.tests.assert(card.name && card.blurb && card.effect, card.id + " 的文案完整");
    });
  });

  SY.tests.suite("思想卷轴：门槛边界与已解锁记录", function () {
    const state = SY.state.create();
    state.marks.tragedy = 4;
    SY.tests.equal(SY.thoughts.unlocked(state).length, 0, "4 分尚未解锁");
    state.marks.tragedy = 5;
    SY.tests.equal(SY.thoughts.unlocked(state).length, 1, "5 分解锁");
    state.marks.power = 5;
    SY.tests.equal(SY.thoughts.unlocked(state).length, 2, "另一枚印记独立解锁");

    const carried = SY.state.create();
    carried.thoughts.unlocked = ["beauty"];
    SY.tests.equal(SY.thoughts.unlocked(carried)[0].id, "beauty", "周目继承的卡保持解锁");
    SY.tests.equal(SY.thoughts.toggle(carried, "beauty"), true, "继承的卡可以内化");
  });

  SY.tests.suite("思想卷轴：sync 只登记新解锁", function () {
    const state = SY.state.create();
    state.marks.tragedy = 5;
    state.marks.power = 5;
    const first = SY.thoughts.sync(state);
    SY.tests.equal(first.length, 2, "首次同步解锁两张");
    SY.tests.equal(state.thoughts.unlocked.length, 2, "解锁记录写入状态");
    SY.tests.equal(SY.thoughts.sync(state).length, 0, "重复同步不再返回");
    state.marks.reason = 5;
    const third = SY.thoughts.sync(state);
    SY.tests.equal(third.length, 1, "新达门槛的卡再次同步");
    SY.tests.equal(third[0].id, "reason", "返回新解锁的卡");
  });

  SY.tests.suite("思想卷轴：最多内化两张", function () {
    const state = SY.state.create();
    state.marks.tragedy = 5;
    state.marks.power = 5;
    state.marks.reason = 5;
    SY.tests.equal(SY.thoughts.toggle(state, "tragedy"), true, "第一张激活");
    SY.tests.equal(state.thoughts.unlocked.indexOf("tragedy") !== -1, true,
      "激活同时记入解锁记录");
    SY.tests.equal(SY.thoughts.toggle(state, "power"), true, "第二张激活");
    SY.tests.equal(SY.thoughts.toggle(state, "reason"), false, "第三张被拒绝");
    SY.tests.equal(state.thoughts.active.length, 2, "最多两张");
    SY.tests.equal(SY.thoughts.toggle(state, "tragedy"), true, "已激活的卡可以取消");
    SY.tests.equal(SY.thoughts.toggle(state, "reason"), true, "空位后第三张可以激活");
    SY.tests.equal(state.thoughts.active.join(","), "power,reason", "记录激活顺序");
  });

  SY.tests.suite("思想卷轴：旗帜接入条件判断", function () {
    const state = SY.state.create();
    state.marks.tragedy = 5;
    SY.tests.equal(SY.requirements.met({ flags: ["thought:tragedy"] }, state), false,
      "未内化时条件不满足");
    SY.thoughts.toggle(state, "tragedy");
    SY.tests.equal(SY.requirements.met({ flags: ["thought:tragedy"] }, state), true,
      "内化后条件满足");
    SY.thoughts.toggle(state, "tragedy");
    SY.tests.equal(SY.requirements.met({ flags: ["thought:tragedy"] }, state), false,
      "取消后条件不再满足");
    SY.tests.equal("thought:tragedy" in state.flags, false, "取消内化删除旗帜");
  });

  SY.tests.suite("思想卷轴：未知卡片", function () {
    const state = SY.state.create();
    SY.tests.equal(SY.thoughts.toggle(state, "missing"), false, "未知卡片不能激活");
    SY.tests.equal(SY.thoughts.hasActive(state, "missing"), false, "未知卡片不处于激活");
    SY.tests.equal(state.thoughts.active.length, 0, "状态不变");
  });

  SY.tests.suite("思想卷轴：卷轴屏", function () {
    withState(function (state) {
      state.marks.tragedy = 5;
      SY.router.go("study", { from: "map" });
      SY.tests.equal(document.querySelectorAll(".study-mark").length, 6, "六枚印记墨点");
      SY.tests.equal(document.querySelectorAll(".thought-card").length, 6, "六张卡都列在卷上");
      SY.tests.equal(state.thoughts.unlocked.indexOf("tragedy") !== -1, true,
        "进入卷轴时同步解锁记录");

      const tragedy = document.querySelector('[data-thought="tragedy"]');
      SY.tests.assert(tragedy, "悲剧卡存在");
      SY.tests.assert(!tragedy.classList.contains("thought-card--locked"), "达到门槛的卡已解锁");
      const locked = document.querySelector('[data-thought="power"]');
      SY.tests.assert(locked.classList.contains("thought-card--locked"), "未达门槛的卡锁定");
      SY.tests.assert(!locked.querySelector("button"), "锁定的卡没有激活按钮");

      const action = tragedy.querySelector("button");
      SY.tests.assert(action, "已解锁的卡有激活按钮");
      action.click();
      SY.tests.equal(state.thoughts.active[0], "tragedy", "点击后内化");
      SY.tests.equal(document.querySelector(".study-active__item").textContent,
        "有死者之明", "显示当前内化");
      const replacement = document.querySelector('[data-thought="tragedy"] button');
      SY.tests.equal(replacement.textContent, "取消内化", "按钮变为取消");
      SY.tests.equal(document.activeElement, replacement, "重渲染后焦点回到卡片");
      replacement.click();
      SY.tests.equal(state.thoughts.active.length, 0, "再次点击取消");
      SY.tests.equal(document.activeElement,
        document.querySelector('[data-thought="tragedy"] button'),
        "取消内化后焦点仍回到卡片");
      SY.tests.equal("thought:tragedy" in state.flags, false, "取消后删除旗帜");

      document.querySelector(".study-foot .btn").click();
      SY.tests.equal(SY.router.current().name, "map", "返回门录");
    });
  });

  SY.tests.suite("思想卷轴：书房与门录的入口", function () {
    withState(function () {
      SY.router.go("desk");
      const deskEntry = buttonByText("卷轴");
      SY.tests.assert(deskEntry, "书房应有思想卷轴入口");
      deskEntry.click();
      SY.tests.equal(SY.router.current().name, "study", "书房进入卷轴");
      SY.tests.equal(SY.router.current().params.from, "desk", "记住来处");
      document.querySelector(".study-foot .btn").click();
      SY.tests.equal(SY.router.current().name, "desk", "回到书房");

      SY.router.go("map");
      const mapEntry = buttonByText("思想卷轴");
      SY.tests.assert(mapEntry, "门录页脚应有思想卷轴入口");
      mapEntry.click();
      SY.tests.equal(SY.router.current().name, "study", "门录进入卷轴");
    });
  });

  SY.tests.suite("思想卷轴：尼采门的回响选项", function () {
    const gate = SY.gateById("nietzsche");
    const gated = [];
    gate.rounds.forEach(function (round) {
      round.choices.forEach(function (choice) {
        if (thoughtFlags(choice).indexOf("thought:tragedy") !== -1) {
          gated.push({ round: round, choice: choice });
        }
      });
    });
    SY.tests.equal(gated.length, 1, "尼采门有一条受「有死者之明」约束的选项");

    const state = SY.state.create();
    SY.tests.equal(SY.gates.visibleChoices(state, gated[0].round).indexOf(gated[0].choice), -1,
      "未内化时选项隐藏");
    state.marks.tragedy = 5;
    SY.thoughts.toggle(state, "tragedy");
    SY.tests.equal(SY.gates.visibleChoices(state, gated[0].round).indexOf(gated[0].choice) !== -1,
      true, "内化后选项出现");

    const plain = gated[0].round.choices.filter(function (choice) {
      return !thoughtFlags(choice).some(function (flag) {
        return flag.indexOf("thought:") === 0;
      });
    });
    SY.tests.assert(plain.length >= 1, "同一轮仍有不依赖思想卡的选项，主线不被锁住");
  });

  SY.tests.suite("思想卷轴：每张卡的旗帜都接入至少一个选项", function () {
    const referenced = {};
    SY.catalog.gates.forEach(function (gate) {
      gate.rounds.forEach(function (round) {
        round.choices.forEach(function (choice) {
          const flags = (choice.requires && choice.requires.flags) || [];
          flags.forEach(function (flag) {
            referenced[flag] = true;
          });
        });
      });
    });
    SY.thoughts.cards().forEach(function (card) {
      SY.tests.equal(referenced[card.flag], true,
        card.id + " 的思想卡旗帜应被至少一个选项引用");
    });

    SY.catalog.gates.forEach(function (gate) {
      gate.rounds.forEach(function (round) {
        const gated = round.choices.filter(hasThoughtFlag);
        if (!gated.length) {
          return;
        }
        const plain = round.choices.filter(function (choice) {
          return !hasThoughtFlag(choice);
        });
        SY.tests.assert(plain.length >= 1, gate.id + " 的思想卡选项不应独占一轮");
      });
    });
  });
})();
