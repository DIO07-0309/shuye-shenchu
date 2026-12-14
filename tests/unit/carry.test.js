/* ============================================================
   书页深处 · tests/unit/carry.test.js
   周目继承（NG+）：重开一周目、携带一张思想卡、结局屏入口。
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

  function completeMainGates(state) {
    SY.mainGates().forEach(function (gate) {
      SY.gates.record(state, gate.id).status = "done";
    });
  }

  SY.tests.suite("周目继承：计划验收片段", function () {
    withState(function (state) {
      state.marks.reason = 7;
      SY.state.beginNewRun("reason");
      const next = SY.state.current();
      SY.tests.equal(next.marks.reason, 0, "印记清零");
      SY.tests.equal(next.carry, "reason", "继承一张思想卡");
      SY.tests.equal(next.thoughts.active.length, 1, "继承的卡处于激活状态");
      SY.tests.equal(next.endingsSeen.length, state.endingsSeen.length, "结局收集保留");
    });
  });

  SY.tests.suite("周目继承：保留收集，清空本周目", function () {
    withState(function (state) {
      state.marks.tragedy = 4;
      state.flags["some-flag"] = true;
      state.quotes.push({ id: "x", text: "句", source: "出处", gate: "门" });
      state.gates.iliad = {
        status: "done",
        round: 3,
        choices: [{ round: 0, choiceId: "honor", text: "选", note: "" }],
        bond: 2,
        visitedTopics: ["dawn"],
        stakeChoice: "a",
        interaction: null,
      };
      state.companion.bond = 3;
      state.companion.memory = ["记得"];
      state.settings.sound = true;
      state.endingsSeen = ["tragedy", "reason"];
      state.thoughts.unlocked = ["beauty"];
      state.thoughts.active = ["beauty"];
      state.carry = "beauty";

      SY.state.beginNewRun();
      const next = SY.state.current();

      SY.tests.assert(SY.catalog.marks.every(function (mark) {
        return next.marks[mark.id] === 0;
      }), "六枚印记全部清零");
      SY.tests.equal(Object.keys(next.flags).length, 0, "旗帜清空");
      SY.tests.equal(next.quotes.length, 0, "摘句清空");
      SY.tests.equal(Object.keys(next.gates).length, 0, "门进度清空");
      SY.tests.equal(next.companion.bond, 0, "同伴关系清零");
      SY.tests.equal(next.companion.memory.length, 0, "同伴记忆清空");
      SY.tests.equal(next.thoughts.active.length, 0, "内化清空");
      SY.tests.equal(next.carry, null, "未指定时不携带");
      SY.tests.equal(next.thoughts.unlocked.indexOf("beauty") !== -1, true, "思想解锁保留");
      SY.tests.equal(next.endingsSeen.join(","), "tragedy,reason", "结局收集保留");
      SY.tests.equal(next.settings.sound, true, "声音偏好保留");
    });
  });

  SY.tests.suite("周目继承：只接受已解锁的已知卡片", function () {
    withState(function () {
      SY.state.current().marks.reason = 7;
      SY.state.beginNewRun("missing");
      SY.tests.equal(SY.state.current().carry, null, "未知卡片不继承");
      SY.tests.equal(SY.state.current().thoughts.active.length, 0, "未知卡片不激活");

      SY.state.beginNewRun("beauty");
      SY.tests.equal(SY.state.current().carry, null, "未解锁的卡不继承");
      SY.tests.equal(SY.state.current().thoughts.active.length, 0, "未解锁的卡不激活");

      SY.state.beginNewRun("reason");
      SY.tests.equal(SY.state.current().carry, "reason", "已解锁的卡可以继承");

      SY.state.current().thoughts.unlocked.push("legacy");
      SY.state.beginNewRun("legacy");
      SY.tests.equal(SY.state.current().carry, null, "解锁记录中的未知卡片不继承");
    });
  });

  SY.tests.suite("周目继承：先按印记同步解锁再继承", function () {
    withState(function (state) {
      state.marks.reason = 7;
      SY.tests.equal(state.thoughts.unlocked.length, 0, "尚未打开卷轴屏");
      SY.state.beginNewRun("reason");
      const next = SY.state.current();
      SY.tests.equal(next.carry, "reason", "印记达标的卡不会漏掉");
      SY.tests.equal(next.thoughts.unlocked.indexOf("reason") !== -1, true,
        "同步结果写入新周目");
    });
  });

  SY.tests.suite("周目继承：继承的卡立即生效", function () {
    withState(function (state) {
      state.marks.tragedy = 6;
      SY.state.beginNewRun("tragedy");
      const next = SY.state.current();
      SY.tests.equal(next.flags["thought:tragedy"], true, "继承的卡写入旗帜");
      SY.tests.equal(SY.requirements.met({ flags: ["thought:tragedy"] }, next), true,
        "依赖该卡的条件立即满足");
    });
  });

  SY.tests.suite("周目继承：结局屏只在合卷后显示再读一卷", function () {
    withState(function (state) {
      SY.router.go("ending");
      SY.tests.equal(buttonByText("再读一卷"), null, "未合卷时不显示");

      completeMainGates(state);
      SY.router.go("ending");
      SY.tests.assert(buttonByText("再读一卷"), "合卷后显示");
    });
  });

  SY.tests.suite("周目继承：从结局屏带一张思想卡重开", function () {
    withState(function (state) {
      completeMainGates(state);
      state.thoughts.unlocked = ["tragedy"];
      state.thoughts.active = ["tragedy"];
      SY.router.go("ending");
      buttonByText("再读一卷").click();

      const next = SY.state.current();
      SY.tests.equal(next.carry, "tragedy", "带上一张思想卡");
      SY.tests.equal(next.thoughts.active[0], "tragedy", "继承的卡保持内化");
      SY.tests.equal(next.gates.iliad.status, "open", "门进度清零");
      SY.tests.equal(SY.router.current().name, "map", "回到门录开始新周目");
    });
  });

  SY.tests.suite("周目继承：结局屏可挑选携带的思想卡", function () {
    withState(function (state) {
      completeMainGates(state);
      state.thoughts.unlocked = ["tragedy", "reason", "beauty"];
      state.thoughts.active = ["reason"];
      SY.router.go("ending");

      const picker = document.querySelector(".carry-picker");
      SY.tests.assert(picker, "合卷后出现携带选择");
      const selected = picker.querySelector('.carry-option[aria-pressed="true"]');
      SY.tests.equal(selected.dataset.thoughtId, "reason", "默认选中最先内化的卡");

      picker.querySelector('[data-thought-id="beauty"]').click();
      buttonByText("再读一卷").click();
      SY.tests.equal(SY.state.current().carry, "beauty", "带上所选的卡");
      SY.tests.equal(SY.state.current().thoughts.active[0], "beauty", "所选的卡立即内化");
    });
  });

  SY.tests.suite("周目继承：也可以选择空手再读", function () {
    withState(function (state) {
      completeMainGates(state);
      state.thoughts.unlocked = ["tragedy"];
      state.thoughts.active = ["tragedy"];
      SY.router.go("ending");

      document.querySelector('.carry-option[data-thought-id=""]').click();
      buttonByText("再读一卷").click();
      SY.tests.equal(SY.state.current().carry, null, "不带任何思想卡");
    });
  });
})();
