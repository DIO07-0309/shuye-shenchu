/* ============================================================
   书页深处 · tests/unit/ending.test.js
   结局屏：读书笔记的重读对照，以及双印相近时的提示。
   ============================================================ */
(function () {
  "use strict";

  const SY = window.SY;

  /* 结局屏会写下结局收集；存储换成内存，结束后恢复当前状态。 */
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

  function query(selector) {
    return document.querySelector(selector);
  }

  function historyEntry(gateId, title, finishedAt, stakeChoice) {
    return {
      gateId: gateId,
      title: title,
      text: title + "的正文",
      choices: [],
      stakeChoice: stakeChoice || null,
      interactionSummary: "",
      finishedAt: finishedAt,
    };
  }

  SY.tests.suite("结局屏：读书笔记收录重演判词", function () {
    withState(function (state) {
      SY.router.go("ending");
      const emptyNotes = query(".notes-preview").textContent;
      SY.tests.assert(emptyNotes.indexOf("重读对照") !== -1, "笔记应有重读对照一节");
      SY.tests.assert(emptyNotes.indexOf("尚无重读记录") !== -1, "无历史时给出得体提示");

      state.verdictHistory = [
        historyEntry("iliad", "第一次的判词", new Date(2024, 0, 15, 10, 0).getTime(), "lend-armor"),
        historyEntry("thucydides", "城墙上的判词", new Date(2024, 0, 16, 10, 0).getTime(), null),
        historyEntry("iliad", "第二次的判词", new Date(2024, 0, 17, 10, 0).getTime(), null),
      ];
      SY.router.go("ending");
      const notes = query(".notes-preview").textContent;
      SY.tests.assert(notes.indexOf("2024 年 1 月 15 日") !== -1, "重读记录带日期");
      SY.tests.assert(notes.indexOf("第一次的判词") !== -1, "重读记录带判词标题");
      SY.tests.assert(notes.indexOf("借出铠甲，让帕特罗克洛斯出战") !== -1,
        "代价抉择标签随判词出现");
      SY.tests.assert(notes.indexOf("城墙上的判词") !== -1, "其他门的判词也在笔记里");

      const iliadHeading = notes.indexOf("《伊利亚特》");
      const thucydidesHeading = notes.indexOf("《伯罗奔尼撒战争史》");
      SY.tests.assert(iliadHeading !== -1, "按门分组：《伊利亚特》有标题");
      SY.tests.assert(thucydidesHeading > iliadHeading, "按目录顺序分组");
      const iliadSection = notes.slice(iliadHeading, thucydidesHeading);
      SY.tests.assert(iliadSection.indexOf("第一次的判词") !== -1, "同门第一条归入该门");
      SY.tests.assert(iliadSection.indexOf("第二次的判词") !== -1, "同门第二条归入该门");
      SY.tests.assert(iliadSection.indexOf("城墙上的判词") === -1, "异门判词不串组");
      SY.tests.assert(iliadSection.indexOf("第一次的判词") <
        iliadSection.indexOf("第二次的判词"), "同门记录保持历史顺序");
    });
  });

  SY.tests.suite("结局屏：重读记录按门分组", function () {
    withState(function (state) {
      SY.router.go("ending");
      const empty = query(".replay-history");
      SY.tests.assert(empty, "结局屏应有重读记录一节");
      SY.tests.assert(empty.textContent.indexOf("尚无重读记录") !== -1, "无历史时给出得体提示");
      SY.tests.assert(empty.querySelector(".muted"), "空提示使用弱化样式");

      state.verdictHistory = [
        historyEntry("thucydides", "城墙上的判词", new Date(2024, 0, 16, 10, 0).getTime(), null),
        historyEntry("iliad", "第一次的判词", new Date(2024, 0, 15, 10, 0).getTime(), "lend-armor"),
        historyEntry("iliad", "第二次的判词", NaN, null),
      ];
      SY.router.go("ending");
      const section = query(".replay-history");
      const groups = section.querySelectorAll(".replay-history__gate");
      SY.tests.equal(groups.length, 2, "两门各有记录：按门分组");
      SY.tests.assert(groups[0].textContent.indexOf("《伊利亚特》") !== -1, "门序在前者先列");
      SY.tests.assert(groups[1].textContent.indexOf("《伯罗奔尼撒战争史》") !== -1,
        "门序在后者后列");
      SY.tests.assert(groups[0].textContent.indexOf("2024 年 1 月 15 日") !== -1, "条目带日期");
      SY.tests.assert(groups[0].textContent.indexOf("（日期未知）") !== -1, "坏日期有保护提示");
      SY.tests.assert(groups[0].textContent.indexOf("第一次的判词") !== -1, "条目带判词标题");
      SY.tests.assert(groups[0].textContent.indexOf("第一次的判词") <
        groups[0].textContent.indexOf("第二次的判词"), "同门条目保持历史顺序");
      SY.tests.equal(groups[0].querySelectorAll(".replay-history__entry").length, 2,
        "同门两条记录各占一行");
      SY.tests.assert(groups[0].textContent.indexOf("城墙上的判词") === -1,
        "异门判词不串组");
    });
  });

  SY.tests.suite("结局屏：卷末灯色随同伴关系", function () {
    withState(function (state) {
      const seen = [];
      [
        { delta: -3, tier: "cold" },
        { delta: 0, tier: "neutral" },
        { delta: 3, tier: "warm" },
      ].forEach(function (item) {
        state.companion.bond = 0;
        SY.bonds.companionAdjust(state, item.delta);
        SY.tests.equal(SY.bonds.tier(state.companion.bond), item.tier,
          "关系档位：" + item.tier);
        const line = SY.ending.lampLine(state);
        SY.tests.assert(typeof line === "string" && line.length > 0,
          item.tier + " 档应有灯色一句");
        seen.push(line);
        SY.router.go("ending");
        const node = query(".ending__lamp");
        SY.tests.assert(node, "结局屏应有卷末灯色");
        SY.tests.equal(node.textContent, line, "灯色与档位一致：" + item.tier);
      });
      SY.tests.equal(seen.filter(function (line, index) {
        return seen.indexOf(line) === index;
      }).length, 3, "三档灯色各不相同");
    });
  });

  SY.tests.suite("结局屏：第二印记相近时提示双印", function () {
    withState(function (state) {
      SY.marks.add(state, { tragedy: 5, power: 4 });
      const second = SY.screens.ending.secondInk(SY.marks.entries(state));
      SY.tests.assert(second, "差距为 2 时返回第二印记");
      SY.tests.equal(second.mark.id, "power", "第二印记是权力");
      SY.tests.equal(second.value, 4, "第二印记带分值");

      SY.router.go("ending");
      const hint = query(".ending__dual-ink");
      SY.tests.assert(hint, "相近时结局屏显示双印提示");
      SY.tests.assert(hint.textContent.indexOf("你同时靠近") !== -1, "提示以「你同时靠近」开头");
      SY.tests.assert(hint.textContent.indexOf("权力·现实") !== -1, "提示第二印记名");
      SY.tests.assert(hint.textContent.indexOf("4") !== -1, "提示第二印记分值");

      SY.marks.add(state, { power: -2 });
      SY.tests.equal(SY.screens.ending.secondInk(SY.marks.entries(state)), null,
        "差距大于 2 时不返回第二印记");
      SY.router.go("ending");
      SY.tests.equal(query(".ending__dual-ink"), null, "差距大于 2 时不提示");
    });
  });
})();
