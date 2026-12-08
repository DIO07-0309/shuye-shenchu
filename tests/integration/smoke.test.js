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

  /* ---------- v2 回归：八条确定性通关路线 ---------- */

  const ROUTE_STEP_LIMIT = 240;

  function routeByIndex(index) {
    return function (options) {
      return Math.min(index, options.length - 1);
    };
  }

  function routeRotating(options, context) {
    const offset = context.gateOrder + context.roundIndex + (context.stake ? 1 : 0);
    return offset % options.length;
  }

  function routeByMark(markId) {
    return function (options) {
      let bestIndex = 0;
      let bestScore = -1;
      options.forEach(function (option, index) {
        const score = (option.marks && option.marks[markId]) || 0;
        if (score > bestScore) {
          bestIndex = index;
          bestScore = score;
        }
      });
      return bestIndex;
    };
  }

  const ROUTES = [
    { name: "全选第一项", pick: routeByIndex(0) },
    { name: "全选第二项", pick: routeByIndex(1) },
    { name: "全选第三项", pick: routeByIndex(2) },
    { name: "每门轮换", pick: routeRotating },
    { name: "优先审美", pick: routeByMark("beauty") },
    { name: "优先权力", pick: routeByMark("power") },
    { name: "优先理性", pick: routeByMark("reason") },
    { name: "优先契约", pick: routeByMark("contract") },
  ];

  function routeContext(gate, roundIndex, stake) {
    return { gateOrder: gate.order, roundIndex: roundIndex, stake: stake };
  }

  function pickAndClick(pick, options, context, selector) {
    const index = pick(options, context);
    const nodes = document.querySelectorAll(selector);
    SY.tests.assert(nodes[index], "路线应能选中第 " + (index + 1) + " 项");
    nodes[index].click();
  }

  function playRouteRound(gate, route) {
    const state = SY.state.current();
    const record = SY.gates.record(state, gate.id);
    const round = gate.rounds[record.round];
    const options = SY.gates.visibleChoices(state, round);
    pickAndClick(route.pick, options, routeContext(gate, record.round, false), ".choice");
  }

  function playRouteStake(gate, route) {
    const stake = SY.stakes.pending(SY.state.current(), gate);
    pickAndClick(route.pick, stake.options, routeContext(gate, 0, true), ".stake-option");
  }

  function playRouteGate(gate, route) {
    let steps = 0;
    while (!query(".verdict")) {
      steps += 1;
      SY.tests.assert(steps <= ROUTE_STEP_LIMIT, "门「" + gate.book + "」流程不应死循环");
      if (query(".topics-screen")) {
        advanceTopics();
      } else if (query(".stake-screen")) {
        playRouteStake(gate, route);
      } else if (query(".stake-reply")) {
        requireNode(".stake__proceed", "代价回应后应有继续按钮").click();
      } else if (query(".choice")) {
        playRouteRound(gate, route);
      } else {
        requireNode(".verdict__actions .btn", "辩经应有继续按钮").click();
      }
    }
    requireNode(".verdict__actions .btn", "判词屏应有回到门录的按钮").click();
  }

  function enterRouteGate(gate, route) {
    const nodes = Array.prototype.slice.call(document.querySelectorAll(".gate-node"));
    const target = nodes.filter(function (node) {
      return node.textContent.indexOf(gate.book) !== -1;
    })[0];
    SY.tests.assert(target, "门录上应有「" + gate.book + "」");
    target.querySelector(".btn").click();
    requireNode(".gate-intro .btn", "门内引言应有进入辩经的按钮").click();
    playRouteGate(gate, route);
  }

  /* 隐藏门需要审美印记：用公开状态接口布置前置条件，流程仍走真实界面。 */
  function finishHiddenRouteGate(route) {
    const state = SY.state.current();
    state.marks.beauty = Math.max(3, state.marks.beauty);
    SY.router.go("map");
    enterRouteGate(SY.gateById("schiller"), route);
  }

  function playRouteRun(route) {
    SY.state.replace(SY.state.create());
    SY.router.go("title");
    clickTitleAction();
    SY.mainGates().forEach(function (gate, index) {
      if (index === 3) {
        finishHiddenRouteGate(route);
      }
      enterRouteGate(gate, route);
    });
    assertEveryGateDone();
  }

  function assertRouteEnding(route) {
    clickButtonByText("合卷 · 查看结局");
    requireNode(".ending", "路线「" + route.name + "」应到达结局屏");
    const notes = requireNode(".notes-preview", "结局屏应有读书笔记").textContent;
    SY.tests.assert(notes.trim().length > 0, "读书笔记不应为空");
    SY.tests.equal(notes.indexOf("NaN"), -1, "读书笔记不应出现 NaN");
    const shape = requireNode(".radar__shape", "结局屏应渲染雷达图");
    SY.tests.equal(String(shape.getAttribute("points")).indexOf("NaN"), -1,
      "雷达图坐标不应出现 NaN");
    const quoteCount = SY.state.current().quotes.length;
    SY.tests.assert(quoteCount >= 21, "至少收下 21 条摘句，实际 " + quoteCount);
  }

  function guardedRoute(route) {
    const errors = [];
    const previousOnError = window.onerror;
    window.onerror = function (message) {
      errors.push(String(message));
      return false;
    };
    try {
      playRouteRun(route);
      assertRouteEnding(route);
    } finally {
      window.onerror = previousOnError;
    }
    SY.tests.equal(errors.length, 0,
      "路线「" + route.name + "」不应触发未捕获错误：" + errors.join("；"));
  }

  SY.tests.suite("v2 回归：八条确定性通关路线", function () {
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
      ROUTES.forEach(guardedRoute);
    } finally {
      SY.state.replace(previousState);
      SY.storage = previousStorage;
    }
  });

  /* ---------- v2 机制：门内调度与只结算一次 ---------- */

  function withMemoryStorage(run) {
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
      run();
    } finally {
      SY.storage = previousStorage;
    }
  }

  function walkTopicsUntil(selector) {
    let steps = 0;
    while (!query(selector)) {
      steps += 1;
      SY.tests.assert(steps <= 30, "应走到「" + selector + "」");
      advanceTopics();
    }
  }

  SY.tests.suite("v2 机制：话题之后进入机制，完成后进入第一轮且只结算一次", function () {
    const previousState = SY.state.current();
    const iliad = SY.gateById("iliad");
    const previousInteraction = iliad.interaction;

    SY.interactions.register("smoke-probe", {
      render: function (container, context, done) {
        const finish = document.createElement("button");
        finish.type = "button";
        finish.className = "interaction-probe__finish";
        finish.textContent = "收下机制的馈赠";
        finish.addEventListener("click", function () {
          context.apply({ marks: { reason: 1 }, summary: "冒烟机制已结算" });
          done();
        });
        container.appendChild(finish);
      },
    });

    withMemoryStorage(function () {
      try {
        SY.state.replace(SY.state.create());
        iliad.interaction = {
          type: "smoke-probe",
          title: "试炼机制",
          prompt: "试一试机制的外壳。",
        };

        SY.router.go("title");
        clickTitleAction();
        clickGateEntry();
        clickIntroAction();

        walkTopicsUntil(".interaction-screen");
        requireNode(".interaction__skip", "机制外壳应有跳过按钮");
        requireNode(".interaction-probe__finish", "机制应渲染自己的操作").click();

        requireNode(".dialogue-round", "机制完成后应进入第一轮辩经");
        const record = SY.gates.record(SY.state.current(), "iliad");
        SY.tests.equal(record.interaction.summary, "冒烟机制已结算", "机制摘要写入记录");
        SY.tests.equal(SY.state.current().marks.reason, 1, "机制印记结算一次");

        /* 重进门内：机制不再渲染，也不再结算，只读显示已有结果。 */
        SY.router.go("gate", { gateId: "iliad" });
        SY.tests.assert(query(".gate-intro").textContent.indexOf("冒烟机制已结算") !== -1,
          "重进时应只读显示机制结果");
        requireNode(".gate-intro .btn", "重进应有继续按钮").click();
        let replaySteps = 0;
        while (!query(".dialogue-round")) {
          replaySteps += 1;
          SY.tests.assert(replaySteps <= 30, "重进后应回到第一轮");
          SY.tests.equal(query(".interaction-screen"), null, "已完成的机制不应重新渲染");
          advanceTopics();
        }
        SY.tests.equal(SY.state.current().marks.reason, 1, "重进不重复结算印记");
      } finally {
        iliad.interaction = previousInteraction;
        SY.state.replace(previousState);
      }
    });
  });
})();
