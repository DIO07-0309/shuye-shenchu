/* ============================================================
   书页深处 · tests/unit/endings.test.js
   结局语调：暮色与清明的判定、十二种判词与旧存档迁移。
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

  function stateWithFlags(flags, bond) {
    const state = SY.state.create();
    (flags || []).forEach(function (flag) {
      state.flags[flag] = true;
    });
    if (typeof bond === "number") {
      state.companion.bond = bond;
    }
    return state;
  }

  function query(selector) {
    return document.querySelector(selector);
  }

  function queryAll(selector) {
    return Array.prototype.slice.call(document.querySelectorAll(selector));
  }

  /* 收集门数据真正会产出的旗帜：辩经选项、代价、话题与机制结算。 */
  function producedFlagsByGate() {
    const produced = {};
    function noteFlag(flag, gateId) {
      produced[flag] = produced[flag] || {};
      produced[flag][gateId] = true;
    }
    function walk(node, gateId) {
      if (!node || typeof node !== "object") {
        return;
      }
      Object.keys(node).forEach(function (key) {
        const value = node[key];
        if ((key === "flag" || key === "setsFlag") && typeof value === "string") {
          noteFlag(value, gateId);
        } else {
          walk(value, gateId);
        }
      });
    }
    SY.catalog.gates.forEach(function (gate) {
      walk(gate, gate.id);
    });
    return produced;
  }

  SY.tests.suite("结局语调：两分门槛与同伴改判", function () {
    SY.tests.equal(SY.endings.tone(stateWithFlags([])), "lucid", "无信号时清明");
    SY.tests.equal(SY.endings.tone(stateWithFlags(["might-makes-right", "vengeance"])),
      "dusk", "暮色多两分即暮色");
    SY.tests.equal(SY.endings.tone(stateWithFlags(["might-makes-right"])),
      "lucid", "只多一分且同伴中性时清明");
    SY.tests.equal(SY.endings.tone(stateWithFlags(["might-makes-right"], -2)),
      "dusk", "一分之差由冷淡的同伴改判暮色");
    SY.tests.equal(SY.endings.tone(stateWithFlags(["hamlet-mercy"], 2)),
      "lucid", "一分之差由亲近的同伴守住清明");
    SY.tests.equal(SY.endings.tone(stateWithFlags(["hamlet-mercy"], -2)),
      "dusk", "清明领先一分但同伴冷淡时改判暮色");
    SY.tests.equal(SY.endings.tone(stateWithFlags(["might-makes-right", "hamlet-mercy"], -2)),
      "dusk", "平手时冷淡改判暮色");
    SY.tests.equal(SY.endings.tone(stateWithFlags(["might-makes-right", "hamlet-mercy"], 2)),
      "lucid", "平手时亲近守住清明");
    SY.tests.equal(SY.endings.tone(stateWithFlags(["hamlet-mercy", "shared-mortality"])),
      "lucid", "清明多两分即清明");
    SY.tests.equal(SY.endings.tone(stateWithFlags(
      ["might-makes-right", "vengeance", "honor-first", "hamlet-mercy"], 2)),
      "dusk", "暮色领先两分以上时不受同伴影响");
    SY.tests.equal(SY.endings.tone(stateWithFlags(
      ["hamlet-mercy", "shared-mortality", "justice-over-power", "vengeance"], -2)),
      "lucid", "清明领先两分以上时不受同伴影响");
  });

  SY.tests.suite("结局语调：信号表互斥且来自门数据", function () {
    const signals = SY.endings.signals;
    SY.tests.assert(signals.dusk.length >= 8, "暮色至少八个信号");
    SY.tests.assert(signals.lucid.length >= 8, "清明至少八个信号");
    const overlap = signals.dusk.filter(function (flag) {
      return signals.lucid.indexOf(flag) !== -1;
    });
    SY.tests.equal(overlap.join(","), "", "同一旗帜不在两张表里重复计分");

    const produced = producedFlagsByGate();
    signals.dusk.concat(signals.lucid).forEach(function (flag) {
      SY.tests.assert(produced[flag], "信号由门数据产出：" + flag);
    });
    ["dusk", "lucid"].forEach(function (side) {
      const gates = {};
      signals[side].forEach(function (flag) {
        Object.keys(produced[flag] || {}).forEach(function (gateId) {
          gates[gateId] = true;
        });
      });
      SY.tests.assert(Object.keys(gates).length >= 4,
        side + " 的信号分布于至少四道门");
    });
  });

  SY.tests.suite("结局判词：印记加语调选出十二键之一", function () {
    const lucidState = stateWithFlags([]);
    SY.marks.add(lucidState, { tragedy: 5 });
    const lucidProfile = SY.endings.profile(lucidState);
    SY.tests.equal(lucidProfile.key, "tragedy", "清明沿用裸印记键");
    SY.tests.equal(lucidProfile.tone, "lucid", "清明语调");
    SY.tests.equal(lucidProfile.title, SY.screens.relics.profiles.tragedy.title,
      "清明沿用原有判词");

    const duskState = stateWithFlags(["might-makes-right", "vengeance"]);
    SY.marks.add(duskState, { tragedy: 5 });
    const duskProfile = SY.endings.profile(duskState);
    SY.tests.equal(duskProfile.key, "tragedy:dusk", "暮色键带后缀");
    SY.tests.equal(duskProfile.tone, "dusk", "暮色语调");
    SY.tests.equal(duskProfile.title, SY.endings.duskProfiles.tragedy.title,
      "暮色用新判词");
    SY.tests.assert(duskProfile.text !== lucidProfile.text, "两种语调的正文不同");
    SY.tests.assert(duskProfile.subtitle.length > 0, "暮色判词有副题");

    const keys = SY.endings.galleryEntries().map(function (entry) {
      return entry.key;
    });
    SY.tests.equal(keys.length, 12, "十二个结局格");
    SY.tests.equal(new Set(keys).size, 12, "十二键互不重复");
    SY.catalog.marks.forEach(function (mark) {
      SY.tests.assert(keys.indexOf(mark.id) !== -1, "含清明键 " + mark.id);
      SY.tests.assert(keys.indexOf(mark.id + ":dusk") !== -1, "含暮色键 " + mark.id + ":dusk");
    });
  });

  SY.tests.suite("结局迁移：旧键、新键与未知条目都不丢", function () {
    const migrated = SY.endings.migrateSeen(["tragedy", "tragedy", "reason:dusk", "旧结局", 7, ""]);
    SY.tests.equal(migrated.join(","), "tragedy,reason:dusk,旧结局",
      "去重、保留未知、丢弃坏条目");

    const fromSave = SY.state.migrate({ endingsSeen: ["tragedy", "reason:dusk"] });
    SY.tests.equal(fromSave.endingsSeen.join(","), "tragedy,reason:dusk",
      "存档迁移保留两种键");
  });

  SY.tests.suite("藏卷阁：旧结局键落在对应的语调格", function () {
    withState(function (state) {
      state.endingsSeen = ["tragedy"];
      SY.router.go("relics");
      SY.tests.equal(queryAll(".ending-card").length, 12, "十二格");
      const lucidCard = queryAll(".ending-card--lucid")[0];
      const duskCard = queryAll(".ending-card--dusk")[0];
      SY.tests.assert(lucidCard.textContent.indexOf("与命运对饮的人") !== -1,
        "裸键点亮清明格");
      SY.tests.assert(duskCard.textContent.indexOf("？？？") !== -1,
        "同印记的暮色格仍锁定");
    });
    withState(function (state) {
      state.endingsSeen = ["tragedy:dusk"];
      SY.router.go("relics");
      const lucidCard = queryAll(".ending-card--lucid")[0];
      const duskCard = queryAll(".ending-card--dusk")[0];
      SY.tests.assert(duskCard.textContent.indexOf("？？？") === -1,
        "暮色键点亮暮色格");
      SY.tests.assert(lucidCard.textContent.indexOf("？？？") !== -1,
        "同印记的清明格仍锁定");
    });
    withState(function (state) {
      state.endingsSeen = ["tragedy", "tragedy:dusk"];
      SY.router.go("relics");
      SY.tests.equal(queryAll(".ending-card--locked").length, 10, "两种语调分别计数");
    });
  });

  SY.tests.suite("结局屏：暮色用墨色印章与语调标题", function () {
    withState(function () {
      SY.router.go("ending");
      SY.tests.equal(query(".seal-badge--dusk"), null, "清明不用墨色印章");
      const heading = queryAll(".collection__title").filter(function (node) {
        return node.textContent.indexOf("读书笔记") !== -1;
      })[0];
      SY.tests.assert(heading && heading.textContent.indexOf("清明") !== -1,
        "笔记标题带清明");
    });
    withState(function (state) {
      state.flags["might-makes-right"] = true;
      state.flags["vengeance"] = true;
      SY.router.go("ending");
      SY.tests.assert(query(".seal-badge--dusk"), "暮色用墨色印章");
      const heading = queryAll(".collection__title").filter(function (node) {
        return node.textContent.indexOf("读书笔记") !== -1;
      })[0];
      SY.tests.assert(heading && heading.textContent.indexOf("暮色") !== -1,
        "笔记标题带暮色");
    });
  });

  SY.tests.suite("结局屏：暮色插画缺省时回退", function () {
    const originalDusk = SY.assets.screens.endingDusk;
    try {
      withState(function (state) {
        state.flags["might-makes-right"] = true;
        state.flags["vengeance"] = true;
        SY.assets.screens.endingDusk = "assets/img/ending-dusk.webp";
        SY.router.go("ending");
        const img = query(".ending-banner .gate-banner__image");
        SY.tests.equal(img.getAttribute("src"), "assets/img/ending-dusk.webp",
          "暮色用暮色插画");
      });
      withState(function (state) {
        state.flags["might-makes-right"] = true;
        state.flags["vengeance"] = true;
        SY.assets.screens.endingDusk = null;
        SY.router.go("ending");
        const img = query(".ending-banner .gate-banner__image");
        SY.tests.equal(img.getAttribute("src"), "assets/img/ending-screen.webp",
          "缺暮色图时回退原图");
      });
    } finally {
      SY.assets.screens.endingDusk = originalDusk;
    }
  });
})();
