/* ============================================================
   书页深处 · tests/integration/smoke.test.js
   v1 回归基线：在真实 DOM 上走完七道门与结局屏。
   ============================================================ */
(function () {
  "use strict";

  const SY = window.SY;
  const MAX_STEPS_PER_GATE = 120;
  const SAVE_SLOT = "shuye-progress-v1";
  let stakeCount = 0;

  function readSaveSlot() {
    try {
      return window.localStorage.getItem(SAVE_SLOT);
    } catch (error) {
      return null;
    }
  }

  function restoreSaveSlot(value) {
    try {
      if (value === null) {
        window.localStorage.removeItem(SAVE_SLOT);
      } else {
        window.localStorage.setItem(SAVE_SLOT, value);
      }
    } catch (error) {
      /* 存储不可用时无需恢复。 */
    }
  }

  function query(selector) {
    return document.querySelector(selector);
  }

  function requireNode(selector, message) {
    const node = query(selector);
    SY.tests.assert(node, message);
    return node;
  }

  function clickTitleAction() {
    requireNode(".title-screen__actions .btn", "题名屏应有进入门录的按钮").click();
  }

  function clickGateEntry() {
    requireNode(".gate-node .btn", "门录上应有可以进入的门").click();
  }

  function clickIntroAction() {
    requireNode(".gate-intro .btn", "门内引言应有进入辩经的按钮").click();
  }

  function advanceTopics() {
    const topic = query(".topic");
    if (topic) {
      topic.click();
      requireNode(".topic-card", "点击话题后应展示话题正文");
      return;
    }
    requireNode(".topics__proceed", "时辰屏应有入席辩经的按钮").click();
  }

  function chooseStake() {
    const options = document.querySelectorAll(".stake-option");
    SY.tests.equal(options.length, 2, "代价屏应给出两个选项");
    Array.prototype.forEach.call(options, function (node) {
      SY.tests.assert(node.querySelector(".stake-option__cost"), "每个代价选项都应显示代价");
    });
    stakeCount += 1;
    options[0].click();
  }

  function clickThroughGate() {
    let steps = 0;
    while (!query(".verdict")) {
      steps += 1;
      SY.tests.assert(steps <= MAX_STEPS_PER_GATE, "门内流程不应陷入死循环");
      if (query(".topics-screen")) {
        advanceTopics();
        continue;
      }
      if (query(".stake-screen")) {
        chooseStake();
        continue;
      }
      if (query(".stake-reply")) {
        requireNode(".stake__proceed", "代价回应后应有继续按钮").click();
        continue;
      }
      const choice = query(".choice");
      if (choice) {
        choice.click();
      } else {
        requireNode(".verdict__actions .btn", "辩经过程应有继续按钮").click();
      }
    }
    requireNode(".verdict__actions .btn", "判词屏应有回到门录的按钮").click();
  }

  function clickButtonByText(text) {
    const buttons = Array.prototype.slice.call(document.querySelectorAll("button"));
    const target = buttons.filter(function (node) {
      return node.textContent.indexOf(text) !== -1;
    })[0];
    SY.tests.assert(target, "页面上应有「" + text + "」按钮");
    target.click();
  }

  function enterAndFinishGate() {
    clickGateEntry();
    clickIntroAction();
    clickThroughGate();
  }

  function assertEveryGateDone() {
    SY.catalog.gates.forEach(function (gate) {
      const record = SY.state.current().gates[gate.id];
      SY.tests.assert(record, "门「" + gate.book + "」应留下进度记录");
      SY.tests.equal(record.status, "done", "门「" + gate.book + "」应已完成");
    });
  }

  SY.tests.suite("v1 冒烟：七门全流程与结局", function () {
    const errors = [];
    const previousOnError = window.onerror;
    const savedSlot = readSaveSlot();
    window.onerror = function (message) {
      errors.push(String(message));
      return false;
    };

    try {
      SY.tests.equal(SY.catalog.gates.length, 7, "应登记七道门");

      SY.state.reset();
      SY.router.go("title");
      clickTitleAction();

      SY.mainGates().forEach(function () {
        enterAndFinishGate();
      });

      /* 隐藏门需要审美印记：用公开状态接口布置前置条件，流程仍全部走真实界面。 */
      SY.state.current().marks.beauty = 3;
      SY.router.go("map");
      enterAndFinishGate();

      assertEveryGateDone();
      SY.tests.assert(stakeCount >= 2, "两道样板门的代价抉择都应出现");

      clickButtonByText("合卷 · 查看结局");
      SY.tests.assert(query(".radar__shape"), "结局屏应渲染思想谱系雷达图");
      SY.tests.assert(query(".notes-preview"), "结局屏应渲染读书笔记预览");
      requireNode(".epilogue", "结局屏应渲染余音一节");
      SY.tests.assert(query(".notes-preview").textContent.indexOf("卷末余音") !== -1,
        "读书笔记应包含卷末余音");
    } finally {
      window.onerror = previousOnError;
      restoreSaveSlot(savedSlot);
    }

    SY.tests.equal(readSaveSlot(), savedSlot, "冒烟测试结束后不应改动真实存档槽");
    SY.tests.equal(errors.length, 0, "过程中不应触发未捕获错误：" + errors.join("；"));
  });

  SY.tests.suite("v2 代价：停在第二轮后重进门内，先补抉择", function () {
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
    try {
      const state = SY.state.create();
      SY.state.replace(state);
      SY.state.gateRecord("iliad", state).round = 2;

      SY.router.go("gate", { gateId: "iliad" });
      requireNode(".gate-intro .btn", "门内引言应有继续辩经的按钮").click();
      requireNode(".stake-screen", "第二轮之后应回到代价屏，而不是直接进入第三轮");
      SY.tests.equal(document.querySelectorAll(".stake-option").length, 2,
        "代价屏给出两个选项");
    } finally {
      SY.state.replace(previousState);
      SY.storage = previousStorage;
    }
  });

  SY.tests.suite("v2 尾声：人物与同伴", function () {
    const state = SY.state.create();
    state.flags["shared-mortality"] = true;
    const list = SY.epilogues.for(state);
    SY.tests.equal(list.some(function (entry) {
      return entry.character === "阿喀琉斯";
    }), true, "人物尾声出现");
    SY.tests.equal(list.some(function (entry) {
      return entry.character === "菲洛斯";
    }), true, "同伴尾声出现");
    const again = SY.epilogues.for(state);
    SY.tests.equal(again.filter(function (entry) {
      return entry.character === "阿喀琉斯";
    }).length, 1, "同一角色只取一条");
  });

  SY.tests.suite("v2 尾声：条目完整且每位角色恰有一条", function () {
    const entries = SY.epilogues.all();
    SY.tests.assert(entries.length >= 12, "至少十二条尾声");
    entries.forEach(function (entry) {
      SY.tests.assert(entry.character && entry.text, entry.character + " 的条目完整");
      SY.tests.assert(/[\u4e00-\u9fff]/.test(entry.text), entry.character + " 的尾声为中文");
      const sentences = entry.text.split(/[。！？]/).filter(function (part) {
        return part.trim();
      });
      SY.tests.assert(sentences.length >= 1 && sentences.length <= 3,
        entry.character + " 的尾声为一至三句");
    });

    const characters = SY.epilogues.for(SY.state.create()).map(function (entry) {
      return entry.character;
    });
    const registered = entries.map(function (entry) {
      return entry.character;
    }).filter(function (name, index, names) {
      return names.indexOf(name) === index;
    });
    SY.tests.equal(characters.length, registered.length, "每位角色恰好一条");
    SY.tests.equal(characters.filter(function (name, index) {
      return characters.indexOf(name) === index;
    }).length, characters.length, "角色不重复");
  });

  SY.tests.suite("v2 尾声：同一角色第一条满足者优先", function () {
    function achillesText(state) {
      return SY.epilogues.for(state).filter(function (entry) {
        return entry.character === "阿喀琉斯";
      })[0].text;
    }
    const shared = SY.state.create();
    shared.flags["shared-mortality"] = true;
    const vengeance = SY.state.create();
    vengeance.flags["vengeance"] = true;
    const both = SY.state.create();
    both.flags["shared-mortality"] = true;
    both.flags["vengeance"] = true;
    SY.tests.equal(achillesText(both), achillesText(shared), "两条旗帜并存时取先列出的条目");
    SY.tests.assert(achillesText(shared) !== achillesText(vengeance), "不同旗帜给出不同尾声");

    const marked = SY.state.create();
    marked.marks.beauty = 4;
    const schillerDefault = SY.epilogues.for(SY.state.create()).filter(function (entry) {
      return entry.character === "席勒";
    })[0].text;
    const schillerMarked = SY.epilogues.for(marked).filter(function (entry) {
      return entry.character === "席勒";
    })[0].text;
    SY.tests.assert(schillerMarked !== schillerDefault, "印记也能分档");
  });

  SY.tests.suite("v2 尾声：同伴随关系变化", function () {
    const texts = [-3, 0, 3].map(function (bond) {
      const state = SY.state.create();
      state.companion.bond = bond;
      return SY.epilogues.for(state).filter(function (entry) {
        return entry.character === "菲洛斯";
      })[0].text;
    });
    SY.tests.equal(texts.filter(function (text, index) {
      return texts.indexOf(text) === index;
    }).length, 3, "三种关系给出三段不同的尾声");
    SY.tests.equal(SY.epilogues.for(SY.state.create()).filter(function (entry) {
      return entry.character === "菲洛斯";
    }).length, 1, "同伴始终恰有一条");
  });

  SY.tests.suite("v2 尾声：纯函数，不读当前状态", function () {
    const previous = SY.state.current();
    const decoy = SY.state.create();
    decoy.flags["shared-mortality"] = true;
    decoy.companion.bond = 3;
    SY.state.replace(decoy);
    try {
      const quiet = SY.state.create();
      const snapshot = JSON.stringify(quiet);
      const companion = SY.epilogues.for(quiet).filter(function (entry) {
        return entry.character === "菲洛斯";
      })[0];
      const expected = SY.epilogues.for(SY.state.create()).filter(function (entry) {
        return entry.character === "菲洛斯";
      })[0];
      SY.tests.equal(JSON.stringify(quiet), snapshot, "不修改传入的状态");
      SY.tests.equal(companion.text, expected.text, "只依据传入的状态，而不是模块级当前状态");
    } finally {
      SY.state.replace(previous);
    }
  });
})();
