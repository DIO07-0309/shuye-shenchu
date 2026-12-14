/* ============================================================
   书页深处 · tests/integration/smoke.test.js
   v1 回归基线：在真实 DOM 上走完七道门与结局屏。
   v2/Phase 3 回归：八条确定性路线、七种机制，以及书房四物、
   藏卷阁返回与门内视差的绑定/解绑。
   ============================================================ */
(function () {
  "use strict";

  const SY = window.SY;
  const withMemoryStorage = SY.testHelpers.withMemoryStorage;
  const MAX_STEPS_PER_GATE = 120;
  const SAVE_SLOT = "shuye-progress-v1";
  let stakeCount = 0;

  let saveSlotChecked = false;

  /* 没有 localStorage 时前后都是 null，存档隔离断言会变成空话：先确认可用。 */
  function assertSaveSlotAvailable() {
    if (saveSlotChecked) {
      return;
    }
    let available = false;
    try {
      const probe = "__shuye-save-slot-probe__";
      window.localStorage.setItem(probe, "1");
      available = window.localStorage.getItem(probe) === "1";
      window.localStorage.removeItem(probe);
    } catch (error) {
      available = false;
    }
    SY.tests.assert(available, "存档隔离测试需要可用的 localStorage");
    saveSlotChecked = true;
  }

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

  function enterDeskMap() {
    SY.router.go("desk");
    requireNode(".desk__action--map", "书房应有古卷入口").click();
  }

  function clickGateEntry() {
    /* 只点"未过且已解锁"的门卡按钮：已过的门现在有「重演此门」，不能误点。 */
    requireNode(".gate-node--open .btn", "门录上应有可以进入的门").click();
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
      if (query(".interaction-screen")) {
        requireNode(".interaction__skip", "机制屏应有跳过按钮").click();
        continue;
      }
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

  function captureErrors(run) {
    const errors = [];
    const previousOnError = window.onerror;
    window.onerror = function (message) {
      errors.push(String(message));
      return false;
    };
    try {
      run();
    } finally {
      window.onerror = previousOnError;
    }
    return errors;
  }

  function playV1SmokeRun() {
    SY.tests.equal(SY.catalog.gates.length, 7, "应登记七道门");

    SY.state.reset();
    enterDeskMap();

    SY.mainGates().forEach(function () {
      enterAndFinishGate();
    });

    /* 隐藏门需要审美印记：用公开状态接口布置前置条件，流程仍全部走真实界面。 */
    SY.state.current().marks.beauty = 3;
    SY.router.go("map");
    enterAndFinishGate();
  }

  function assertV1Ending() {
    assertEveryGateDone();
    SY.tests.assert(stakeCount >= 2, "两道样板门的代价抉择都应出现");

    clickButtonByText("合卷 · 查看结局");
    SY.tests.assert(query(".radar__shape"), "结局屏应渲染思想谱系雷达图");
    SY.tests.assert(query(".notes-preview"), "结局屏应渲染读书笔记预览");
    requireNode(".epilogue", "结局屏应渲染余音一节");
    SY.tests.assert(query(".notes-preview").textContent.indexOf("卷末余音") !== -1,
      "读书笔记应包含卷末余音");
  }

  SY.tests.suite("v1 冒烟：七门全流程与结局", function () {
    assertSaveSlotAvailable();
    const savedSlot = readSaveSlot();
    const errors = captureErrors(function () {
      try {
        playV1SmokeRun();
        assertV1Ending();
      } finally {
        restoreSaveSlot(savedSlot);
      }
    });
    SY.tests.equal(readSaveSlot(), savedSlot, "冒烟测试结束后不应改动真实存档槽");
    SY.tests.equal(errors.length, 0, "过程中不应触发未捕获错误：" + errors.join("；"));
  });

  SY.tests.suite("v2 代价：停在第二轮后重进门内，先补抉择", function () {
    assertSaveSlotAvailable();
    const savedSlot = readSaveSlot();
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
    SY.tests.equal(readSaveSlot(), savedSlot, "代价回归不改动真实存档槽");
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
    /* 十位必有的人尾声写死在断言里，避免用数据本身推导期望而自我印证。 */
    const requiredCharacters = ["阿喀琉斯", "赫克托耳", "普里阿摩斯", "修昔底德",
      "哈姆雷特", "笛卡尔", "卢梭", "尼采", "席勒", "菲洛斯"];
    requiredCharacters.forEach(function (name) {
      SY.tests.assert(characters.indexOf(name) !== -1, "默认结局应有「" + name + "」的尾声");
    });
    SY.tests.equal(characters.length, requiredCharacters.length, "恰有十位角色的尾声");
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
  ].map(function (route, index) {
    route.index = index;
    route.completed = 0;
    return route;
  });

  /* 每条路线按自己的序号轮换“完成哪三个机制”，八条路线合起来覆盖全部七种。
     随机路线自带 completesMechanism，按种子决定完成还是跳过。 */
  function routeCompletesMechanism(route, gate) {
    if (typeof route.completesMechanism === "function") {
      return route.completesMechanism(gate);
    }
    const ids = SY.catalog.gates.map(function (candidate) {
      return candidate.id;
    });
    const position = ids.indexOf(gate.id);
    return position !== -1 && (position + route.index) % ids.length < 3;
  }

  /* 各机制的确定性按键：数字键操作，Enter 或收下按钮继续。 */
  const MECHANISM_ROUTES = {
    balance: function () {
      pressKey("1");
      pressKey("2");
      requireNode(".balance__continue", "天平应有收下判词的按钮").click();
    },
    vote: function () {
      pressKey("1");
      pressKey("Enter");
      requireNode(".vote__continue", "投票应有收下结果的按钮").click();
    },
    stage: function () {
      pressKey("1");
      requireNode(".stage__continue", "戏中戏应有落幕按钮").click();
    },
    "doubt-tree": function () {
      pressKey("1");
      pressKey("2");
      pressKey("3");
      requireNode(".doubt-tree__continue", "怀疑之树应有继续按钮").click();
    },
    clause: function () {
      pressKey("1");
      pressKey("4");
      pressKey("7");
      pressKey("Enter");
      pressKey("Enter");
    },
    excavate: function () {
      pressKey("1");
      pressKey("1");
      pressKey("1");
      pressKey("2");
      pressKey("1");
      pressKey("1");
      pressKey("Enter");
    },
    garden: function () {
      pressKey("1");
      pressKey("4");
      pressKey("2");
      pressKey("5");
      pressKey("3");
      pressKey("6");
      pressKey("Enter");
      pressKey("Enter");
    },
  };

  function completeRouteMechanism(gate) {
    const play = MECHANISM_ROUTES[gate.interaction.type];
    if (!play) {
      requireNode(".interaction__skip", "未知机制应可跳过").click();
      return;
    }
    play();
  }

  /* 机制结算写入次数：无论机制内部调用几次 apply，门记录只应被写一次。 */
  function watchInteractionWrites(record) {
    let value = record.interaction;
    let writes = 0;
    Object.defineProperty(record, "interaction", {
      configurable: true,
      enumerable: true,
      get: function () {
        return value;
      },
      set: function (next) {
        writes += 1;
        value = next;
      },
    });
    return function () {
      return writes;
    };
  }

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

  /* 八条路线合起来应覆盖全部七种机制；回归若漏掉一种，这里会提醒。 */
  const completedMechanismTypes = [];

  function playRouteGate(gate, route) {
    const record = SY.gates.record(SY.state.current(), gate.id);
    const interactionWrites = watchInteractionWrites(record);
    const completes = routeCompletesMechanism(route, gate);
    let mechanismScreens = 0;
    let steps = 0;
    while (!query(".verdict")) {
      steps += 1;
      SY.tests.assert(steps <= ROUTE_STEP_LIMIT, "门「" + gate.book + "」流程不应死循环");
      if (query(".interaction-screen")) {
        mechanismScreens += 1;
        SY.tests.assert(mechanismScreens <= 1, "每道门只应进入一次机制：" + gate.id);
        if (completes) {
          completeRouteMechanism(gate);
          completedMechanismTypes.push(gate.interaction.type);
          route.completed += 1;
        } else {
          requireNode(".interaction__skip", "机制屏应有跳过按钮").click();
        }
      } else if (query(".topics-screen")) {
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
    SY.tests.equal(interactionWrites(), completes ? 1 : 0,
      "机制结算只写一次：" + gate.id);
    SY.tests.equal(record.interaction !== null, completes,
      "完成的机制有记录，跳过的机制没有记录：" + gate.id);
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
    enterDeskMap();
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
    route.completed = 0;
    const errors = captureErrors(function () {
      playRouteRun(route);
      assertRouteEnding(route);
    });
    SY.tests.assert(route.completed >= 3,
      "路线「" + route.name + "」应至少完成三个机制，实际 " + route.completed);
    SY.tests.equal(errors.length, 0,
      "路线「" + route.name + "」不应触发未捕获错误：" + errors.join("；"));
  }

  SY.tests.suite("v2 回归：八条确定性通关路线", function () {
    assertSaveSlotAvailable();
    const savedSlot = readSaveSlot();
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
      SY.catalog.gates.forEach(function (gate) {
        SY.tests.assert(completedMechanismTypes.indexOf(gate.interaction.type) !== -1,
          "八条路线应覆盖机制：" + gate.interaction.type);
      });
    } finally {
      SY.state.replace(previousState);
      SY.storage = previousStorage;
    }
    SY.tests.equal(readSaveSlot(), savedSlot, "八条路线不改动真实存档槽");
  });

  /* ---------- v2 回归：八条种子随机路线 ---------- */

  /* mulberry32：小而快的可复现 PRNG，同一个种子给出同一条路线。 */
  function mulberry32(seed) {
    let value = seed >>> 0;
    return function () {
      value = (value + 0x6d2b79f5) >>> 0;
      let mixed = Math.imul(value ^ (value >>> 15), 1 | value);
      mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
      return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
    };
  }

  const RANDOM_ROUTE_SEEDS = [7, 21, 42, 99, 123, 256, 512, 1024];
  /* 宽松的墙钟上限：只拦明显病态的耗时，慢机器不会误报。 */
  const RANDOM_ROUTE_BUDGET_MS = 60000;

  function seededRoute(seed) {
    const random = mulberry32(seed);
    return {
      name: "随机路线 #" + seed,
      completed: 0,
      pick: function (options) {
        return Math.floor(random() * options.length);
      },
      completesMechanism: function () {
        return random() < 0.5;
      },
    };
  }

  function guardedSeededRoute(seed) {
    const route = seededRoute(seed);
    const errors = captureErrors(function () {
      playRouteRun(route);
      assertRouteEnding(route);
    });
    SY.tests.equal(errors.length, 0,
      "随机路线「" + seed + "」不应触发未捕获错误：" + errors.join("；"));
    SY.tests.assert(route.completed >= 1,
      "随机路线「" + seed + "」应至少完成一个机制，实际 " + route.completed);
  }

  SY.tests.suite("v2 回归：八条种子随机路线", function () {
    assertSaveSlotAvailable();
    const savedSlot = readSaveSlot();
    const previousState = SY.state.current();
    const startedAt = window.performance.now();
    withMemoryStorage(function () {
      try {
        RANDOM_ROUTE_SEEDS.forEach(guardedSeededRoute);
      } finally {
        SY.state.replace(previousState);
      }
    });
    const elapsed = window.performance.now() - startedAt;
    SY.tests.assert(elapsed < RANDOM_ROUTE_BUDGET_MS,
      "八条随机路线应在 60 秒内跑完，实际 " + Math.round(elapsed) + " 毫秒");
    SY.tests.equal(readSaveSlot(), savedSlot, "随机路线不改动真实存档槽");
  });

  /* ---------- v2 机制：门内调度与只结算一次 ---------- */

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

        enterDeskMap();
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
  /* ---------- v2 机制：命运天平 ---------- */

  function pressKey(key) {
    document.dispatchEvent(new KeyboardEvent("keydown", {
      key: key,
      bubbles: true,
      cancelable: true,
    }));
  }

  function withFreshState(run) {
    const previous = SY.state.current();
    SY.state.replace(SY.state.create());
    try {
      run();
    } finally {
      SY.state.replace(previous);
    }
  }

  function enterIliadInteraction() {
    enterDeskMap();
    clickGateEntry();
    clickIntroAction();
    walkTopicsUntil(".interaction-screen");
  }

  SY.tests.suite("v2 天平：两回合定格、反应与印记只结算一次", function () {
    withMemoryStorage(function () {
      withFreshState(function () {
        const iliad = SY.gateById("iliad");
        enterIliadInteraction();
        requireNode(".balance", "天平应渲染");
        SY.tests.equal(document.querySelectorAll(".balance-weight").length, 3, "三枚砝码");

        pressKey("1");
        SY.tests.equal(query(".balance__reaction"), null, "第一回合尚未定格");
        pressKey("2");
        const reaction = requireNode(".balance__reaction", "两回合后展示反应");
        SY.tests.equal(reaction.textContent, iliad.interaction.reactions.honor,
          "力矩相同时展示先列砝码的反应");
        SY.tests.equal(SY.state.current().marks.tragedy, 0, "确认之前不结算");

        requireNode(".balance__continue", "应有收下判词的按钮").click();
        requireNode(".dialogue-round", "结算后进入第一轮辩经");
        SY.tests.equal(SY.state.current().marks.tragedy, 1, "荣誉带来命运印记");
        SY.tests.equal(SY.state.current().marks.beauty, 1, "生命带来审美印记");
        const record = SY.gates.record(SY.state.current(), "iliad").interaction;
        SY.tests.assert(record, "机制写入门记录");
        SY.tests.equal(record.result.marks.tragedy, 1, "记录结算结果");
      });
    });
  });

  SY.tests.suite("v2 天平：略过此节不结算", function () {
    withMemoryStorage(function () {
      withFreshState(function () {
        enterIliadInteraction();
        pressKey("1");
        requireNode(".interaction__skip", "机制应可跳过").click();
        requireNode(".dialogue-round", "跳过后进入第一轮");
        SY.tests.equal(SY.gates.record(SY.state.current(), "iliad").interaction, null,
          "跳过不写机制记录");
        SY.tests.equal(SY.state.current().marks.tragedy, 0, "跳过不结算印记");
      });
    });
  });

  SY.tests.suite("v2 天平：定格后 Esc 收下结果而不是跳过", function () {
    withMemoryStorage(function () {
      withFreshState(function () {
        enterIliadInteraction();
        pressKey("1");
        pressKey("2");
        requireNode(".balance__continue", "定格后应有收下判词的按钮");
        const skip = query(".interaction__skip");
        SY.tests.equal(skip.hidden, true, "定格后收起跳过按钮");
        SY.tests.equal(skip.disabled, true, "定格后跳过按钮不可用");
        SY.tests.equal(window.getComputedStyle(skip).display, "none", "定格后跳过按钮不显示");
        skip.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true }));
        SY.tests.equal(query(".dialogue-round"), null, "激活被锁定的跳过不会离开机制");
        SY.tests.equal(SY.state.current().marks.tragedy, 0, "未结算前印记仍为零");
        pressKey("Escape");
        requireNode(".dialogue-round", "Esc 收下结果后进入第一轮辩经");
        SY.tests.equal(SY.state.current().marks.tragedy, 1, "悲剧印记只结算一次");
        SY.tests.equal(SY.state.current().marks.beauty, 1, "审美印记只结算一次");
        SY.tests.assert(SY.gates.record(SY.state.current(), "iliad").interaction,
          "Esc 收下结果也写入门记录");
      });
    });
  });

  SY.tests.suite("v2 天平：进行到一半刷新不重复结算", function () {
    withMemoryStorage(function () {
      withFreshState(function () {
        const gate = SY.gateById("iliad");
        let finished = 0;
        const next = function () {
          finished += 1;
        };
        SY.screens.interaction.render(gate, next);
        requireNode(".balance", "首次渲染天平");
        pressKey("1");

        /* 刷新：机制没有记录，重新渲染；此前放入的砝码不计分。 */
        SY.screens.interaction.render(gate, next);
        requireNode(".balance", "刷新后重新渲染天平");
        pressKey("1");
        pressKey("2");
        requireNode(".balance__continue", "应有确认按钮").click();
        SY.tests.equal(finished, 1, "结算后继续一次");
        SY.tests.equal(SY.state.current().marks.tragedy, 1, "只结算一次");

        SY.screens.interaction.render(gate, next);
        SY.tests.equal(finished, 2, "已完成后直接继续");
        SY.tests.equal(SY.state.current().marks.tragedy, 1, "再进入不重复结算");
      });
    });
  });

  SY.tests.suite("v2 天平：减少动态时角度直接到位", function () {
    const previousMatchMedia = window.matchMedia;
    window.matchMedia = function (query) {
      return { matches: query.indexOf("prefers-reduced-motion") !== -1, media: query };
    };
    try {
      withMemoryStorage(function () {
        withFreshState(function () {
          let entered = false;
          SY.screens.interaction.render(SY.gateById("iliad"), function () {
            entered = true;
          });
          requireNode(".balance", "机制应渲染");
          SY.tests.assert(query(".balance--instant"), "减少动态时天平不做过渡");
          SY.tests.equal(window.getComputedStyle(query(".balance__beam")).transitionDuration,
            "0s", "减少动态时横梁没有过渡时长");
          pressKey("1");
          SY.tests.equal(query(".balance__beam").style.transform, "rotate(-18deg)",
            "角度直接到位");
          query(".interaction__skip").click();
          SY.tests.equal(entered, true, "跳过后继续");
        });
      });
    } finally {
      window.matchMedia = previousMatchMedia;
    }
  });

  SY.tests.suite("v2 天平：数据缺字段时直接放行", function () {
    withMemoryStorage(function () {
      withFreshState(function () {
        const iliad = SY.gateById("iliad");
        const previousInteraction = iliad.interaction;
        let finished = 0;
        try {
          iliad.interaction = { type: "balance", title: "残缺的天平" };
          SY.screens.interaction.render(iliad, function () {
            finished += 1;
          });
        } finally {
          iliad.interaction = previousInteraction;
        }
        SY.tests.equal(finished, 1, "缺字段时直接继续");
        SY.tests.equal(query(".balance"), null, "不渲染残缺的机制");
      });
    });
  });
  /* ---------- v2 机制：议会投票 ---------- */

  function enterThucydidesInteraction() {
    SY.router.go("gate", { gateId: "thucydides" });
    requireNode(".gate-intro .btn", "门内引言应有继续按钮").click();
    walkTopicsUntil(".interaction-screen");
  }

  function thucydidesData() {
    return SY.gateById("thucydides").interaction;
  }

  function expectedOutcome(data, speechIndex) {
    const passed = SY.interactions.tally(data.electorate, data.speeches[speechIndex].shift).passed;
    return passed ? data.outcomes.pass : data.outcomes.reject;
  }

  SY.tests.suite("v2 投票：选发言、表决并结算一次", function () {
    withMemoryStorage(function () {
      withFreshState(function () {
        enterThucydidesInteraction();
        const data = thucydidesData();
        requireNode(".vote", "投票机制应渲染");
        SY.tests.equal(document.querySelectorAll(".vote-elector").length,
          data.electorate.length, "议员全部到场");
        SY.tests.equal(document.querySelectorAll(".vote-speech").length,
          data.speeches.length, "发言全部可选");

        const cast = requireNode(".vote__cast", "应有表决按钮");
        SY.tests.equal(cast.disabled, true, "未选发言时不能表决");
        pressKey("1");
        SY.tests.assert(query(".vote-speech.is-selected"), "数字键选择发言");
        SY.tests.equal(cast.disabled, false, "选过发言后可以表决");

        pressKey("Enter");
        requireNode(".vote__result.is-visible", "表决后展示结果段落");
        SY.tests.equal(SY.gates.record(SY.state.current(), "thucydides").interaction,
          null, "确认之前不结算");

        requireNode(".vote__continue", "应有收下结果的按钮").click();
        requireNode(".dialogue-round", "结算后进入第一轮辩经");

        const outcome = expectedOutcome(data, 0);
        Object.keys(outcome.marks || {}).forEach(function (markId) {
          SY.tests.equal(SY.state.current().marks[markId], outcome.marks[markId],
            "结果印记写入：" + markId);
        });
        SY.tests.equal(SY.state.current().flags[outcome.flag], true, "结果旗帜写入");
        const record = SY.gates.record(SY.state.current(), "thucydides").interaction;
        SY.tests.assert(record, "机制写入门记录");
        SY.tests.equal(record.type, "vote", "记录机制类型");
      });
    });
  });

  SY.tests.suite("v2 投票：略过此节不结算", function () {
    withMemoryStorage(function () {
      withFreshState(function () {
        enterThucydidesInteraction();
        pressKey("1");
        requireNode(".interaction__skip", "机制应可跳过").click();
        requireNode(".dialogue-round", "跳过后进入第一轮");
        SY.tests.equal(SY.gates.record(SY.state.current(), "thucydides").interaction, null,
          "跳过不写机制记录");
        SY.tests.equal(SY.state.current().flags["milos-condemned"], undefined,
          "跳过不写通过旗帜");
        SY.tests.equal(SY.state.current().flags["milos-spared"], undefined,
          "跳过不写否决旗帜");
      });
    });
  });

  SY.tests.suite("v2 投票：表决后 Esc 收下结果而不是跳过", function () {
    withMemoryStorage(function () {
      withFreshState(function () {
        enterThucydidesInteraction();
        pressKey("1");
        pressKey("Enter");
        requireNode(".vote__continue", "表决后应有收下结果的按钮");
        const skip = query(".interaction__skip");
        SY.tests.equal(skip.hidden, true, "表决后收起跳过按钮");
        SY.tests.equal(skip.disabled, true, "表决后跳过按钮不可用");
        SY.tests.equal(window.getComputedStyle(skip).display, "none", "表决后跳过按钮不显示");
        skip.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true }));
        SY.tests.equal(query(".dialogue-round"), null, "激活被锁定的跳过不会离开机制");
        pressKey("Escape");
        requireNode(".dialogue-round", "Esc 收下结果后进入第一轮辩经");
        const outcome = expectedOutcome(thucydidesData(), 0);
        Object.keys(outcome.marks || {}).forEach(function (markId) {
          SY.tests.equal(SY.state.current().marks[markId], outcome.marks[markId],
            "印记只结算一次：" + markId);
        });
        SY.tests.equal(SY.state.current().flags[outcome.flag], true, "结果旗帜写入");
        SY.tests.assert(SY.gates.record(SY.state.current(), "thucydides").interaction,
          "Esc 收下结果也写入门记录");
      });
    });
  });

  SY.tests.suite("v2 投票：进行到一半刷新不重复结算", function () {
    withMemoryStorage(function () {
      withFreshState(function () {
        const gate = SY.gateById("thucydides");
        let finished = 0;
        const next = function () {
          finished += 1;
        };
        SY.screens.interaction.render(gate, next);
        requireNode(".vote", "首次渲染投票");
        pressKey("1");

        /* 刷新：机制没有记录，重新渲染；此前选过的发言不计分。 */
        SY.screens.interaction.render(gate, next);
        requireNode(".vote", "刷新后重新渲染投票");
        pressKey("1");
        pressKey("Enter");
        requireNode(".vote__continue", "应有确认按钮").click();
        SY.tests.equal(finished, 1, "结算后继续一次");

        const settledMarks = JSON.stringify(SY.state.current().marks);
        SY.screens.interaction.render(gate, next);
        SY.tests.equal(finished, 2, "已完成后直接继续");
        SY.tests.equal(JSON.stringify(SY.state.current().marks), settledMarks,
          "再进入不重复结算");
      });
    });
  });

  SY.tests.suite("v2 投票：减少动态时票数直接到位", function () {
    const previousMatchMedia = window.matchMedia;
    window.matchMedia = function (query) {
      return { matches: query.indexOf("prefers-reduced-motion") !== -1, media: query };
    };
    try {
      withMemoryStorage(function () {
        withFreshState(function () {
          let entered = false;
          SY.screens.interaction.render(SY.gateById("thucydides"), function () {
            entered = true;
          });
          requireNode(".vote", "机制应渲染");
          SY.tests.assert(query(".vote--instant"), "减少动态时票数不做过渡");
          SY.tests.equal(window.getComputedStyle(query(".vote__bar-fill")).transitionDuration,
            "0s", "减少动态时票条没有过渡时长");
          pressKey("1");
          const data = thucydidesData();
          const projected = SY.interactions.tally(data.electorate, data.speeches[0].shift);
          SY.tests.equal(query(".vote__yes").textContent, String(projected.yes),
            "赞成票直接到位");
          SY.tests.equal(query(".vote__no").textContent, String(projected.no),
            "反对票直接到位");
          SY.tests.equal(query(".vote__bar-fill").style.width,
            SY.interactions.voteShare(projected) + "%", "票条宽度与票数一致");
          query(".interaction__skip").click();
          SY.tests.equal(entered, true, "跳过后继续");
        });
      });
    } finally {
      window.matchMedia = previousMatchMedia;
    }
  });

  SY.tests.suite("v2 投票：存档不可用时仍能结算", function () {
    const previousStorage = SY.storage;
    SY.storage = {
      read: function () {
        return null;
      },
      write: function () {
        throw new Error("存储不可用");
      },
    };
    try {
      withFreshState(function () {
        enterThucydidesInteraction();
        pressKey("1");
        pressKey("Enter");
        requireNode(".vote__continue", "应有确认按钮").click();
        requireNode(".dialogue-round", "存档失败不阻止流程");
        SY.tests.assert(SY.gates.record(SY.state.current(), "thucydides").interaction,
          "内存中的机制记录仍然生效");
      });
    } finally {
      SY.storage = previousStorage;
    }
  });

  SY.tests.suite("v2 投票：数据缺字段时直接放行", function () {
    withMemoryStorage(function () {
      withFreshState(function () {
        const gate = SY.gateById("thucydides");
        const previousInteraction = gate.interaction;
        let finished = 0;
        try {
          gate.interaction = { type: "vote", title: "残缺的投票" };
          SY.screens.interaction.render(gate, function () {
            finished += 1;
          });
        } finally {
          gate.interaction = previousInteraction;
        }
        SY.tests.equal(finished, 1, "缺议员与发言时直接继续");
        SY.tests.equal(query(".vote"), null, "不渲染残缺的机制");
      });
    });
  });
  /* ---------- v2 机制：戏中戏 ---------- */

  function enterHamletInteraction() {
    SY.router.go("gate", { gateId: "hamlet" });
    requireNode(".gate-intro .btn", "门内引言应有继续按钮").click();
    walkTopicsUntil(".interaction-screen");
  }

  function hamletStageData() {
    return SY.gateById("hamlet").interaction;
  }

  SY.tests.suite("v2 戏中戏：三张戏单、只上演一场并结算一次", function () {
    withMemoryStorage(function () {
      withFreshState(function () {
        enterHamletInteraction();
        const data = hamletStageData();
        requireNode(".stage", "戏中戏机制应渲染");
        const cards = document.querySelectorAll(".stage-scene");
        SY.tests.equal(cards.length, 3, "戏单恰有三场戏");
        SY.tests.equal(cards.length, data.scenes.length, "戏单与数据一致");

        cards[0].click();
        const scene = data.scenes[0];
        SY.tests.equal(requireNode(".stage__reaction", "上演后应出现反应").textContent,
          scene.reaction, "反应文本来自数据");
        SY.tests.equal(query(".stage-scene.is-staged .stage-scene__excerpt").textContent,
          scene.excerpt, "上演的戏单展开摘句");
        SY.tests.equal(SY.state.current().flags[scene.flag], true, "结果旗帜写入状态");
        Object.keys(scene.marks).forEach(function (markId) {
          SY.tests.equal(SY.state.current().marks[markId], scene.marks[markId],
            "结果印记写入：" + markId);
        });

        cards[1].click();
        SY.tests.equal(SY.state.current().flags[data.scenes[1].flag], undefined,
          "第二场不能再上演");
        SY.tests.equal(document.querySelectorAll(".stage-scene.is-staged").length, 1,
          "只有一场戏上演");
        const record = SY.gates.record(SY.state.current(), "hamlet").interaction;
        SY.tests.assert(record, "机制写入门记录");
        SY.tests.equal(record.type, "stage", "记录机制类型");

        requireNode(".stage__continue", "应有收下结果的按钮").click();
        requireNode(".dialogue-round", "落幕后进入第一轮辩经");
      });
    });
  });

  SY.tests.suite("v2 戏中戏：略过此节不结算", function () {
    withMemoryStorage(function () {
      withFreshState(function () {
        enterHamletInteraction();
        requireNode(".interaction__skip", "机制应可跳过").click();
        requireNode(".dialogue-round", "跳过后进入第一轮");
        const data = hamletStageData();
        SY.tests.equal(SY.gates.record(SY.state.current(), "hamlet").interaction, null,
          "跳过不写机制记录");
        data.scenes.forEach(function (scene) {
          SY.tests.equal(SY.state.current().flags[scene.flag], undefined,
            "跳过不写旗帜：" + scene.id);
        });
      });
    });
  });

  SY.tests.suite("v2 戏中戏：减少动态时戏单不做过渡", function () {
    const previousMatchMedia = window.matchMedia;
    window.matchMedia = function (query) {
      return { matches: query.indexOf("prefers-reduced-motion") !== -1, media: query };
    };
    try {
      withMemoryStorage(function () {
        withFreshState(function () {
          let entered = false;
          SY.screens.interaction.render(SY.gateById("hamlet"), function () {
            entered = true;
          });
          requireNode(".stage", "机制应渲染");
          SY.tests.assert(query(".stage--instant"), "减少动态时戏单不做过渡");
          pressKey("1");
          SY.tests.assert(query(".stage-scene.is-staged"), "数字键也能上演");
          query(".interaction__skip").click();
          SY.tests.equal(entered, true, "跳过后继续");
        });
      });
    } finally {
      window.matchMedia = previousMatchMedia;
    }
  });

  SY.tests.suite("v2 戏中戏：上演后刷新不重复结算", function () {
    withMemoryStorage(function () {
      withFreshState(function () {
        const gate = SY.gateById("hamlet");
        const scene = hamletStageData().scenes[0];
        let finished = 0;
        const next = function () {
          finished += 1;
        };
        SY.screens.interaction.render(gate, next);
        requireNode(".stage", "首次渲染戏中戏");
        document.querySelectorAll(".stage-scene")[0].click();
        const settledMarks = JSON.stringify(SY.state.current().marks);
        SY.tests.equal(SY.state.current().flags[scene.flag], true, "上演即结算旗帜");
        SY.tests.equal(finished, 0, "未收下结果前不继续");

        SY.screens.interaction.render(gate, next);
        SY.tests.equal(finished, 1, "已结算后刷新直接继续");
        SY.tests.equal(JSON.stringify(SY.state.current().marks), settledMarks,
          "刷新不重复结算印记");

        SY.screens.interaction.render(gate, next);
        SY.tests.equal(finished, 2, "再进入直接继续");
        SY.tests.equal(JSON.stringify(SY.state.current().marks), settledMarks,
          "再进入不重复结算");
      });
    });
  });

  SY.tests.suite("v2 戏中戏：存档不可用时仍能结算", function () {
    const previousStorage = SY.storage;
    SY.storage = {
      read: function () {
        return null;
      },
      write: function () {
        throw new Error("存储不可用");
      },
    };
    try {
      withFreshState(function () {
        enterHamletInteraction();
        pressKey("1");
        requireNode(".stage__continue", "应有收下结果的按钮").click();
        requireNode(".dialogue-round", "存档失败不阻止流程");
        SY.tests.assert(SY.gates.record(SY.state.current(), "hamlet").interaction,
          "内存中的机制记录仍然生效");
      });
    } finally {
      SY.storage = previousStorage;
    }
  });

  SY.tests.suite("v2 戏中戏：数据缺字段时直接放行", function () {
    withMemoryStorage(function () {
      withFreshState(function () {
        const gate = SY.gateById("hamlet");
        const previousInteraction = gate.interaction;
        let finished = 0;
        try {
          gate.interaction = { type: "stage", title: "残缺的戏单" };
          SY.screens.interaction.render(gate, function () {
            finished += 1;
          });
        } finally {
          gate.interaction = previousInteraction;
        }
        SY.tests.equal(finished, 1, "缺戏单时直接继续");
        SY.tests.equal(query(".stage"), null, "不渲染残缺的机制");
      });
    });
  });
  /* ---------- v2 机制：怀疑之树 ---------- */

  function enterDescartesInteraction() {
    SY.router.go("gate", { gateId: "descartes" });
    requireNode(".gate-intro .btn", "门内引言应有继续按钮").click();
    walkTopicsUntil(".interaction-screen");
  }

  function doubtTreeData() {
    return SY.gateById("descartes").interaction;
  }

  function branchNode(id) {
    return query('.doubt-branch[data-branch-id="' + id + '"]');
  }

  SY.tests.suite("v2 怀疑之树：逐条划去，我思不灭并发光，结算一次", function () {
    withMemoryStorage(function () {
      withFreshState(function () {
        enterDescartesInteraction();
        const data = doubtTreeData();
        requireNode(".doubt-tree", "怀疑之树应渲染");
        SY.tests.equal(document.querySelectorAll(".doubt-branch__button").length,
          data.branches.length, "枝条全部到场");

        const proceed = requireNode(".doubt-tree__continue", "应有继续按钮");
        SY.tests.equal(proceed.hidden, true, "未划够三条时继续按钮隐藏");

        pressKey("1");
        pressKey("2");
        SY.tests.equal(proceed.hidden, true, "划掉两条还不够");
        SY.tests.assert(branchNode("senses").classList.contains("is-struck"), "第一条已划去");
        SY.tests.equal(branchNode("senses").querySelector(".doubt-branch__detail").hidden,
          false, "划去后显示正文");
        SY.tests.equal(branchNode("senses").querySelector(".doubt-branch__button").disabled,
          true, "划去的枝条不可再划");

        pressKey("3");
        SY.tests.equal(proceed.hidden, false, "划掉三条后出现继续");
        SY.tests.assert(branchNode("cogito").classList.contains("is-glowing"),
          "只剩我思时它发光");

        pressKey("4");
        SY.tests.equal(branchNode("cogito").classList.contains("is-struck"), false,
          "我思不可划");
        SY.tests.equal(branchNode("cogito").querySelector(".doubt-branch__button").disabled,
          false, "我思仍可阅读");
        SY.tests.equal(branchNode("cogito").querySelector(".doubt-branch__detail").hidden,
          false, "我思展开自己的正文");

        SY.tests.equal(SY.gates.record(SY.state.current(), "descartes").interaction, null,
          "确认之前不结算");
        proceed.click();
        requireNode(".dialogue-round", "结算后进入第一轮辩经");

        const expected = data.branches.reduce(function (totals, branch) {
          Object.keys(branch.marks || {}).forEach(function (markId) {
            totals[markId] = (totals[markId] || 0) + branch.marks[markId];
          });
          return totals;
        }, {});
        Object.keys(expected).forEach(function (markId) {
          SY.tests.equal(SY.state.current().marks[markId], expected[markId],
            "枝条印记写入：" + markId);
        });
        const record = SY.gates.record(SY.state.current(), "descartes").interaction;
        SY.tests.assert(record, "机制写入门记录");
        SY.tests.equal(record.type, "doubt-tree", "记录机制类型");
        SY.tests.assert(record.summary.indexOf("我思") !== -1, "摘要收束于我思");
      });
    });
  });

  SY.tests.suite("v2 怀疑之树：略过此节不结算", function () {
    withMemoryStorage(function () {
      withFreshState(function () {
        enterDescartesInteraction();
        pressKey("1");
        requireNode(".interaction__skip", "机制应可跳过").click();
        requireNode(".dialogue-round", "跳过后进入第一轮");
        SY.tests.equal(SY.gates.record(SY.state.current(), "descartes").interaction, null,
          "跳过不写机制记录");
        SY.tests.equal(SY.state.current().marks.reason, 0, "跳过不结算印记");
      });
    });
  });

  SY.tests.suite("v2 怀疑之树：可继续后 Esc 收下结果而不是跳过", function () {
    withMemoryStorage(function () {
      withFreshState(function () {
        enterDescartesInteraction();
        pressKey("1");
        pressKey("2");
        pressKey("3");
        requireNode(".doubt-tree__continue", "划够三条后应有继续按钮");
        const skip = query(".interaction__skip");
        SY.tests.equal(skip.hidden, true, "可继续后收起跳过按钮");
        SY.tests.equal(skip.disabled, true, "可继续后跳过按钮不可用");
        SY.tests.equal(window.getComputedStyle(skip).display, "none", "可继续后跳过按钮不显示");
        skip.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true }));
        SY.tests.equal(query(".dialogue-round"), null, "激活被锁定的跳过不会离开机制");
        SY.tests.equal(SY.state.current().marks.reason, 0, "未结算前印记仍为零");
        pressKey("Escape");
        requireNode(".dialogue-round", "Esc 收下结果后进入第一轮辩经");
        SY.tests.equal(SY.state.current().marks.reason, 3, "理性印记只结算一次");
        SY.tests.assert(SY.gates.record(SY.state.current(), "descartes").interaction,
          "Esc 收下结果也写入门记录");
      });
    });
  });

  SY.tests.suite("v2 怀疑之树：进行到一半刷新不重复结算", function () {
    withMemoryStorage(function () {
      withFreshState(function () {
        const gate = SY.gateById("descartes");
        let finished = 0;
        const next = function () {
          finished += 1;
        };
        SY.screens.interaction.render(gate, next);
        requireNode(".doubt-tree", "首次渲染怀疑之树");
        pressKey("1");
        pressKey("2");

        /* 刷新：机制没有记录，重新渲染；此前的划痕不计分。 */
        SY.screens.interaction.render(gate, next);
        requireNode(".doubt-tree", "刷新后重新渲染怀疑之树");
        SY.tests.equal(query(".doubt-tree__continue").hidden, true, "刷新后重新计数");
        pressKey("1");
        pressKey("2");
        pressKey("3");
        requireNode(".doubt-tree__continue", "应有继续按钮").click();
        SY.tests.equal(finished, 1, "结算后继续一次");
        SY.tests.equal(SY.state.current().marks.reason, 3, "只结算一次");

        SY.screens.interaction.render(gate, next);
        SY.tests.equal(finished, 2, "已完成后直接继续");
        SY.tests.equal(SY.state.current().marks.reason, 3, "再进入不重复结算");
      });
    });
  });

  SY.tests.suite("v2 怀疑之树：减少动态时墨线一步到位", function () {
    const previousMatchMedia = window.matchMedia;
    window.matchMedia = function (query) {
      return { matches: query.indexOf("prefers-reduced-motion") !== -1, media: query };
    };
    try {
      withMemoryStorage(function () {
        withFreshState(function () {
          let entered = false;
          SY.screens.interaction.render(SY.gateById("descartes"), function () {
            entered = true;
          });
          requireNode(".doubt-tree", "机制应渲染");
          SY.tests.assert(query(".doubt-tree--instant"), "减少动态时墨线不做过渡");
          pressKey("1");
          SY.tests.assert(branchNode("senses").classList.contains("is-struck"),
            "墨线直接到位");
          query(".interaction__skip").click();
          SY.tests.equal(entered, true, "跳过后继续");
        });
      });
    } finally {
      window.matchMedia = previousMatchMedia;
    }
  });

  SY.tests.suite("v2 怀疑之树：数据缺字段时直接放行", function () {
    withMemoryStorage(function () {
      withFreshState(function () {
        const gate = SY.gateById("descartes");
        const previousInteraction = gate.interaction;
        let finished = 0;
        try {
          gate.interaction = { type: "doubt-tree", title: "残缺的树" };
          SY.screens.interaction.render(gate, function () {
            finished += 1;
          });
        } finally {
          gate.interaction = previousInteraction;
        }
        SY.tests.equal(finished, 1, "缺枝条时直接继续");
        SY.tests.equal(query(".doubt-tree"), null, "不渲染残缺的机制");
      });
    });
  });

  SY.tests.suite("v2 怀疑之树：存档不可用时仍能结算", function () {
    const previousStorage = SY.storage;
    SY.storage = {
      read: function () {
        return null;
      },
      write: function () {
        throw new Error("存储不可用");
      },
    };
    try {
      withFreshState(function () {
        enterDescartesInteraction();
        pressKey("1");
        pressKey("2");
        pressKey("3");
        requireNode(".doubt-tree__continue", "应有继续按钮").click();
        requireNode(".dialogue-round", "存档失败不阻止流程");
        SY.tests.assert(SY.gates.record(SY.state.current(), "descartes").interaction,
          "内存中的机制记录仍然生效");
      });
    } finally {
      SY.storage = previousStorage;
    }
  });

  SY.tests.suite("v2 怀疑之树：我思按钮与正文有 aria 关联", function () {
    withMemoryStorage(function () {
      withFreshState(function () {
        enterDescartesInteraction();
        const cogito = branchNode("cogito");
        const button = cogito.querySelector(".doubt-branch__button");
        const detail = cogito.querySelector(".doubt-branch__detail");
        SY.tests.assert(detail.id, "我思正文应有 id");
        SY.tests.equal(button.getAttribute("aria-controls"), detail.id,
          "按钮用 aria-controls 指向正文");
        SY.tests.equal(button.getAttribute("aria-expanded"), "false", "正文初始收起");
        button.click();
        SY.tests.equal(button.getAttribute("aria-expanded"), "true", "展开后同步状态");
        SY.tests.equal(detail.hidden, false, "展开后正文可见");
        query(".interaction__skip").click();
      });
    });
  });

  SY.tests.suite("v2 键盘：怀疑之树未完成时 Esc 略过机制", function () {
    withMemoryStorage(function () {
      withFreshState(function () {
        enterDescartesInteraction();
        pressKey("1");
        pressKey("Escape");
        requireNode(".dialogue-round", "Esc 略过后进入第一轮辩经");
        SY.tests.equal(SY.gates.record(SY.state.current(), "descartes").interaction, null,
          "跳过不写机制记录");
        SY.tests.equal(SY.state.current().marks.reason, 0, "跳过不结算印记");
      });
    });
  });

  /* ---------- v2 机制：起草法条 ---------- */

  function enterRousseauInteraction() {
    SY.router.go("gate", { gateId: "rousseau" });
    requireNode(".gate-intro .btn", "门内引言应有继续按钮").click();
    walkTopicsUntil(".interaction-screen");
  }

  function clauseData() {
    return SY.gateById("rousseau").interaction;
  }

  function pickClause(partId, optionId) {
    const selector = '.clause-option[data-part="' + partId + '"][data-option-id="' +
      optionId + '"]';
    requireNode(selector, "应有条款「" + optionId + "」").click();
  }

  function clauseSelection(ids) {
    return { subject: ids[0], predicate: ids[1], proviso: ids[2] };
  }

  const CLAUSE_WEAK = ["government", "delegate", "emergency"];
  const CLAUSE_STRONG = ["sovereign", "general-will", "public-debate"];

  function pickAll(ids) {
    pickClause("subject", ids[0]);
    pickClause("predicate", ids[1]);
    pickClause("proviso", ids[2]);
  }

  SY.tests.suite("v2 法条：三段选齐，实时预览，确认后结算一次", function () {
    withMemoryStorage(function () {
      withFreshState(function () {
        enterRousseauInteraction();
        const data = clauseData();
        requireNode(".clause", "起草法条应渲染");
        SY.tests.equal(document.querySelectorAll(".clause-option").length,
          data.parts.subject.length + data.parts.predicate.length + data.parts.proviso.length,
          "所有条款都可选");
        const confirm = requireNode(".clause__confirm", "应有确认按钮");
        SY.tests.equal(confirm.disabled, true, "未选齐时不能落笔");
        SY.tests.assert(query(".clause__article-text").textContent.indexOf("……") !== -1,
          "未选时草案留白");

        pickAll(CLAUSE_WEAK);
        const weak = clauseSelection(CLAUSE_WEAK);
        const weakScore = SY.interactions.supportScore(weak, data.support);
        SY.tests.equal(query(".clause__article-text").textContent,
          SY.interactions.composeClause(weak, data.parts), "实时拼出法条");
        SY.tests.equal(query(".clause__support-value").textContent,
          Math.round(weakScore) + "%", "显示支持率");
        SY.tests.assert(weakScore < 50, "弱草案支持率不足半数");
        SY.tests.equal(query(".clause__reaction").textContent, "这就是你的公意？",
          "低支持率时卢梭嘲讽");
        SY.tests.equal(confirm.disabled, false, "选齐后可以落笔");

        pickAll(CLAUSE_STRONG);
        const strong = clauseSelection(CLAUSE_STRONG);
        const strongScore = SY.interactions.supportScore(strong, data.support);
        SY.tests.assert(strongScore >= 50, "强草案支持率过半");
        SY.tests.equal(query(".clause__support-value").textContent,
          Math.round(strongScore) + "%", "支持率随选择更新");
        SY.tests.equal(query(".clause__reaction").classList.contains("is-mocking"), false,
          "支持率过半时不再嘲讽");
        SY.tests.equal(SY.gates.record(SY.state.current(), "rousseau").interaction, null,
          "落笔之前不结算");

        confirm.click();
        const record = SY.gates.record(SY.state.current(), "rousseau").interaction;
        SY.tests.assert(record, "落笔后写入门记录");
        SY.tests.equal(record.type, "clause", "记录机制类型");
        SY.tests.equal(record.result.flags[0], "clause-affirmed", "高支持率写入认肯旗帜");
        SY.tests.equal(SY.state.current().marks.contract, 2, "契约印记结算");
        SY.tests.assert(record.summary.indexOf("公意支持率") !== -1, "摘要记下支持率");
        requireNode(".clause__result.is-visible", "落笔后展示结果");

        requireNode(".clause__continue", "应有收下法条的按钮").click();
        requireNode(".dialogue-round", "结算后进入第一轮辩经");
        SY.tests.equal(SY.state.current().marks.contract, 2, "只结算一次");
      });
    });
  });

  SY.tests.suite("v2 法条：数字键起草，低支持率写入争讼旗帜", function () {
    withMemoryStorage(function () {
      withFreshState(function () {
        enterRousseauInteraction();
        pressKey("2");
        pressKey("5");
        pressKey("9");
        const selection = { subject: "government", predicate: "delegate", proviso: "emergency" };
        const data = clauseData();
        SY.tests.equal(query(".clause__article-text").textContent,
          SY.interactions.composeClause(selection, data.parts), "数字键拼出法条");
        SY.tests.equal(query(".clause__support-value").textContent,
          Math.round(SY.interactions.supportScore(selection, data.support)) + "%",
          "数字键更新支持率");
        pressKey("Enter");
        const record = SY.gates.record(SY.state.current(), "rousseau").interaction;
        SY.tests.assert(record, "Enter 落笔");
        SY.tests.equal(record.result.flags[0], "clause-contested", "低支持率写入争讼旗帜");
        SY.tests.equal(SY.state.current().marks.contract, 1, "争讼草案只给一点契约印记");
        SY.tests.equal(SY.state.current().marks.critique, 1, "争讼草案留下批判印记");
        pressKey("Enter");
        requireNode(".dialogue-round", "Enter 收下结果");
      });
    });
  });

  SY.tests.suite("v2 法条：略过此节不结算", function () {
    withMemoryStorage(function () {
      withFreshState(function () {
        enterRousseauInteraction();
        pickClause("subject", CLAUSE_STRONG[0]);
        pressKey("Escape");
        requireNode(".dialogue-round", "Esc 跳过后进入第一轮");
        SY.tests.equal(SY.gates.record(SY.state.current(), "rousseau").interaction, null,
          "跳过不写机制记录");
        SY.tests.equal(SY.state.current().flags["clause-affirmed"], undefined,
          "跳过不写认肯旗帜");
      });
    });
  });

  SY.tests.suite("v2 法条：进行到一半刷新不重复结算", function () {
    withMemoryStorage(function () {
      withFreshState(function () {
        const gate = SY.gateById("rousseau");
        let finished = 0;
        const next = function () {
          finished += 1;
        };
        SY.screens.interaction.render(gate, next);
        requireNode(".clause", "首次渲染法条");
        pickClause("subject", CLAUSE_WEAK[0]);
        pickClause("predicate", CLAUSE_WEAK[1]);

        SY.screens.interaction.render(gate, next);
        requireNode(".clause", "刷新后重新渲染");
        SY.tests.equal(document.querySelectorAll('.clause-option[aria-pressed="true"]').length,
          0, "刷新后重新起草");
        pickAll(CLAUSE_STRONG);
        requireNode(".clause__confirm", "应有确认按钮").click();
        requireNode(".clause__continue", "应有收下按钮").click();
        SY.tests.equal(finished, 1, "结算后继续一次");
        SY.tests.equal(SY.state.current().marks.contract, 2, "只结算一次");

        SY.screens.interaction.render(gate, next);
        SY.tests.equal(finished, 2, "已完成后直接继续");
        SY.tests.equal(SY.state.current().marks.contract, 2, "再进入不重复结算");
      });
    });
  });

  SY.tests.suite("v2 法条：减少动态时支持率一步到位", function () {
    const previousMatchMedia = window.matchMedia;
    window.matchMedia = function (query) {
      return { matches: query.indexOf("prefers-reduced-motion") !== -1, media: query };
    };
    try {
      withMemoryStorage(function () {
        withFreshState(function () {
          let entered = false;
          SY.screens.interaction.render(SY.gateById("rousseau"), function () {
            entered = true;
          });
          requireNode(".clause", "机制应渲染");
          SY.tests.assert(query(".clause--instant"), "减少动态时不做过渡");
          pickClause("subject", CLAUSE_STRONG[0]);
          const expected = Math.round(SY.interactions.supportScore(
            { subject: CLAUSE_STRONG[0] }, clauseData().support));
          SY.tests.equal(query(".clause__meter-fill").style.width, expected + "%",
            "支持率条直接到位");
          query(".interaction__skip").click();
          SY.tests.equal(entered, true, "跳过后继续");
        });
      });
    } finally {
      window.matchMedia = previousMatchMedia;
    }
  });

  SY.tests.suite("v2 法条：数据缺字段时直接放行", function () {
    withMemoryStorage(function () {
      withFreshState(function () {
        const gate = SY.gateById("rousseau");
        const previousInteraction = gate.interaction;
        let finished = 0;
        try {
          gate.interaction = { type: "clause", title: "残缺的法条" };
          SY.screens.interaction.render(gate, function () {
            finished += 1;
          });
        } finally {
          gate.interaction = previousInteraction;
        }
        SY.tests.equal(finished, 1, "缺条款时直接继续");
        SY.tests.equal(query(".clause"), null, "不渲染残缺的机制");
      });
    });
  });

  SY.tests.suite("v2 法条：存档不可用时仍能结算", function () {
    const previousStorage = SY.storage;
    SY.storage = {
      read: function () {
        return null;
      },
      write: function () {
        throw new Error("存储不可用");
      },
    };
    try {
      withFreshState(function () {
        enterRousseauInteraction();
        pickAll(CLAUSE_STRONG);
        requireNode(".clause__confirm", "应有确认按钮").click();
        requireNode(".clause__continue", "应有收下按钮").click();
        requireNode(".dialogue-round", "存档失败不阻止流程");
        SY.tests.assert(SY.gates.record(SY.state.current(), "rousseau").interaction,
          "内存中的机制记录仍然生效");
      });
    } finally {
      SY.storage = previousStorage;
    }
  });

  /* ---------- v2 机制：谱系发掘 ---------- */

  function enterNietzscheInteraction() {
    SY.router.go("gate", { gateId: "nietzsche" });
    requireNode(".gate-intro .btn", "门内引言应有继续按钮").click();
    walkTopicsUntil(".interaction-screen");
  }

  function excavateData() {
    return SY.gateById("nietzsche").interaction;
  }

  function layerNode(id) {
    return query('.excavate-layer[data-layer-id="' + id + '"]');
  }

  SY.tests.suite("v2 谱系发掘：三层逐层挖开，总结后结算一次", function () {
    withMemoryStorage(function () {
      withFreshState(function () {
        enterNietzscheInteraction();
        const data = excavateData();
        requireNode(".excavate", "谱系发掘应渲染");
        SY.tests.equal(document.querySelectorAll(".excavate-layer").length, data.layers.length,
          "三层土全部到场");
        SY.tests.equal(document.querySelectorAll(".excavate-layer__text:not([hidden])").length,
          0, "未挖开时不显示正文");

        const choices = {};
        pressKey("1");
        SY.tests.equal(layerNode(data.layers[0].id).querySelector(".excavate-layer__text").hidden,
          false, "挖开后显示正文");
        pressKey("1");
        choices[data.layers[0].id] = "keep";
        SY.tests.assert(layerNode(data.layers[0].id).classList.contains("is-kept"),
          "第一层被带走");

        pressKey("1");
        pressKey("2");
        choices[data.layers[1].id] = "bury";
        SY.tests.assert(layerNode(data.layers[1].id).classList.contains("is-buried"),
          "第二层被掩埋");

        SY.tests.equal(SY.gates.record(SY.state.current(), "nietzsche").interaction, null,
          "第三层处理完之前不结算");
        pressKey("1");
        pressKey("1");
        choices[data.layers[2].id] = "keep";

        requireNode(".excavate__summary.is-visible", "第三层之后展示总结");
        const expected = SY.interactions.excavationSummary(choices, data.layers);
        Object.keys(expected.marks).forEach(function (markId) {
          SY.tests.equal(SY.state.current().marks[markId], expected.marks[markId],
            "总结印记写入：" + markId);
        });
        const record = SY.gates.record(SY.state.current(), "nietzsche").interaction;
        SY.tests.assert(record, "机制写入门记录");
        SY.tests.equal(record.type, "excavate", "记录机制类型");
        SY.tests.equal(record.result.marks.critique, expected.marks.critique,
          "记录汇总的印记");
        SY.tests.assert(record.summary.indexOf("带走") !== -1, "摘要记下带走的层");

        requireNode(".excavate__continue", "应有收下谱系的按钮").click();
        requireNode(".dialogue-round", "结算后进入第一轮辩经");
        SY.tests.equal(SY.state.current().marks.critique, expected.marks.critique,
          "只结算一次");
      });
    });
  });

  SY.tests.suite("v2 谱系发掘：略过此节不结算", function () {
    withMemoryStorage(function () {
      withFreshState(function () {
        enterNietzscheInteraction();
        pressKey("1");
        requireNode(".interaction__skip", "机制应可跳过").click();
        requireNode(".dialogue-round", "跳过后进入第一轮");
        SY.tests.equal(SY.gates.record(SY.state.current(), "nietzsche").interaction, null,
          "跳过不写机制记录");
        SY.tests.equal(SY.state.current().marks.critique, 0, "跳过不结算印记");
      });
    });
  });

  SY.tests.suite("v2 谱系发掘：进行到一半刷新不重复结算", function () {
    withMemoryStorage(function () {
      withFreshState(function () {
        const gate = SY.gateById("nietzsche");
        let finished = 0;
        const next = function () {
          finished += 1;
        };
        SY.screens.interaction.render(gate, next);
        requireNode(".excavate", "首次渲染谱系发掘");
        pressKey("1");
        pressKey("1");

        /* 刷新：机制没有记录，重新渲染；此前的发掘不计分。 */
        SY.screens.interaction.render(gate, next);
        requireNode(".excavate", "刷新后重新渲染");
        SY.tests.equal(document.querySelectorAll(".excavate-layer.is-kept").length, 0,
          "刷新后重新发掘");
        pressKey("1");
        pressKey("1");
        pressKey("1");
        pressKey("2");
        pressKey("1");
        pressKey("1");
        requireNode(".excavate__continue", "应有收下谱系的按钮").click();
        SY.tests.equal(finished, 1, "结算后继续一次");

        const settledMarks = JSON.stringify(SY.state.current().marks);
        SY.screens.interaction.render(gate, next);
        SY.tests.equal(finished, 2, "已完成后直接继续");
        SY.tests.equal(JSON.stringify(SY.state.current().marks), settledMarks,
          "再进入不重复结算");
      });
    });
  });

  SY.tests.suite("v2 谱系发掘：减少动态时土层一步到位", function () {
    const previousMatchMedia = window.matchMedia;
    window.matchMedia = function (query) {
      return { matches: query.indexOf("prefers-reduced-motion") !== -1, media: query };
    };
    try {
      withMemoryStorage(function () {
        withFreshState(function () {
          let entered = false;
          SY.screens.interaction.render(SY.gateById("nietzsche"), function () {
            entered = true;
          });
          requireNode(".excavate", "机制应渲染");
          SY.tests.assert(query(".excavate--instant"), "减少动态时土层不做过渡");
          pressKey("1");
          SY.tests.assert(layerNode(excavateData().layers[0].id).classList.contains("is-open"),
            "土层直接挖开");
          query(".interaction__skip").click();
          SY.tests.equal(entered, true, "跳过后继续");
        });
      });
    } finally {
      window.matchMedia = previousMatchMedia;
    }
  });

  SY.tests.suite("v2 谱系发掘：数据缺字段时直接放行", function () {
    withMemoryStorage(function () {
      withFreshState(function () {
        const gate = SY.gateById("nietzsche");
        const previousInteraction = gate.interaction;
        let finished = 0;
        try {
          gate.interaction = { type: "excavate", title: "残缺的发掘" };
          SY.screens.interaction.render(gate, function () {
            finished += 1;
          });
        } finally {
          gate.interaction = previousInteraction;
        }
        SY.tests.equal(finished, 1, "缺土层时直接继续");
        SY.tests.equal(query(".excavate"), null, "不渲染残缺的机制");
      });
    });
  });

  SY.tests.suite("v2 谱系发掘：存档不可用时仍能结算", function () {
    const previousStorage = SY.storage;
    SY.storage = {
      read: function () {
        return null;
      },
      write: function () {
        throw new Error("存储不可用");
      },
    };
    try {
      withFreshState(function () {
        enterNietzscheInteraction();
        pressKey("1");
        pressKey("1");
        pressKey("1");
        pressKey("2");
        pressKey("1");
        pressKey("1");
        requireNode(".excavate__continue", "应有收下谱系的按钮").click();
        requireNode(".dialogue-round", "存档失败不阻止流程");
        SY.tests.assert(SY.gates.record(SY.state.current(), "nietzsche").interaction,
          "内存中的机制记录仍然生效");
      });
    } finally {
      SY.storage = previousStorage;
    }
  });

  /* ---------- v2 机制：花园布置 ---------- */

  function gardenData() {
    return SY.gateById("schiller").interaction;
  }

  /* 隐藏门只在审美 ≥ 3 且三道主门已过时开启：用公开状态接口布置前置条件。 */
  function enterSchillerInteraction() {
    const state = SY.state.current();
    state.marks.beauty = Math.max(3, state.marks.beauty);
    ["iliad", "thucydides", "hamlet"].forEach(function (gateId) {
      SY.gates.complete(state, SY.gateById(gateId));
    });
    SY.router.go("map");
    const nodes = Array.prototype.slice.call(document.querySelectorAll(".gate-node"));
    const target = nodes.filter(function (node) {
      return node.textContent.indexOf("《审美教育书简》") !== -1;
    })[0];
    SY.tests.assert(target, "门录上应有席勒门");
    target.querySelector(".btn").click();
    requireNode(".gate-intro .btn", "门内引言应有继续按钮").click();
    walkTopicsUntil(".interaction-screen");
  }

  function placeGarden(elementId, slotId) {
    requireNode('.garden-element[data-element-id="' + elementId + '"]',
      "花园里应有花木「" + elementId + "」").click();
    requireNode('.garden-plot[data-slot-id="' + slotId + '"]',
      "花园里应有位置「" + slotId + "」").click();
  }

  function arrangeGarden(placement) {
    Object.keys(placement).forEach(function (slotId) {
      placeGarden(placement[slotId], slotId);
    });
  }

  /* 枚举位置的全排列，返回所有摆法及其和谐度。 */
  function gardenArrangements(data) {
    const slotIds = data.slots.map(function (slot) {
      return slot.id;
    });
    function orders(ids) {
      if (ids.length <= 1) {
        return [ids.slice()];
      }
      const list = [];
      ids.forEach(function (id, index) {
        const rest = ids.slice(0, index).concat(ids.slice(index + 1));
        orders(rest).forEach(function (order) {
          list.push([id].concat(order));
        });
      });
      return list;
    }
    return orders(slotIds).map(function (order) {
      const placement = {};
      data.elements.forEach(function (element, index) {
        placement[order[index]] = element.id;
      });
      return { placement: placement, score: SY.interactions.harmonyScore(placement, data.elements) };
    });
  }

  function extremeGardenPlacement(data, takeBest) {
    return gardenArrangements(data).reduce(function (chosen, entry) {
      if (!chosen) {
        return entry;
      }
      const better = takeBest ? entry.score > chosen.score : entry.score < chosen.score;
      return better ? entry : chosen;
    }, null).placement;
  }

  function gardenElement(id) {
    return query('.garden-element[data-element-id="' + id + '"]');
  }

  SY.tests.suite("v2 花园：数字键摆放与实时和谐度", function () {
    withMemoryStorage(function () {
      withFreshState(function () {
        enterSchillerInteraction();
        const data = gardenData();
        requireNode(".garden", "花园布置应渲染");
        SY.tests.equal(document.querySelectorAll(".garden-plot").length, 3, "三个位置到场");
        SY.tests.equal(document.querySelectorAll(".garden-element").length, 3, "三件花木到场");
        SY.tests.equal(requireNode(".garden__confirm", "应有确认按钮").disabled, true,
          "未摆满时不能确认");
        SY.tests.equal(query(".garden__meter-value").textContent, "0", "初始和谐度为零");

        pressKey("1");
        SY.tests.equal(gardenElement(data.elements[0].id).getAttribute("aria-pressed"), "true",
          "数字键选中花木");
        pressKey("4");
        SY.tests.equal(query('.garden-plot[data-slot-id="' + data.slots[0].id + '"] ' +
          ".garden-plot__element").textContent, data.elements[0].label,
        "数字键把花木放进位置");
        const partial = SY.interactions.harmonyScore(
          { [data.slots[0].id]: data.elements[0].id }, data.elements);
        SY.tests.equal(query(".garden__meter-value").textContent, String(Math.round(partial)),
          "摆放后实时更新和谐度");

        placeGarden(data.elements[0].id, data.slots[1].id);
        SY.tests.equal(query('.garden-plot[data-slot-id="' + data.slots[0].id + '"] ' +
          ".garden-plot__element").textContent, "空地", "换位置后旧位置空出");
        SY.tests.assert(query(".garden__hint").textContent.indexOf("放进") !== -1,
          "放置后提示去向");
        requireNode('.garden-plot[data-slot-id="' + data.slots[1].id + '"]',
          "花园里应有位置").click();
        SY.tests.equal(query('.garden-plot[data-slot-id="' + data.slots[1].id + '"] ' +
          ".garden-plot__element").textContent, "空地", "空选择时再点位置会清空");
        SY.tests.assert(query(".garden__hint").textContent.indexOf("收起") !== -1,
          "清空后说明发生了什么");
        requireNode(".interaction__skip", "机制应可跳过").click();
      });
    });
  });

  SY.tests.suite("v2 花园：和谐度高时结算审美印记，只结算一次", function () {
    withMemoryStorage(function () {
      withFreshState(function () {
        enterSchillerInteraction();
        const data = gardenData();
        const beautyBefore = SY.state.current().marks.beauty;
        const best = extremeGardenPlacement(data, true);
        const bestScore = SY.interactions.harmonyScore(best, data.elements);
        SY.tests.assert(bestScore >= 70, "最佳摆法达到阈值");
        arrangeGarden(best);
        SY.tests.equal(query(".garden__meter-value").textContent, String(bestScore),
          "和谐度显示最佳摆法");
        const confirm = requireNode(".garden__confirm", "应有确认按钮");
        SY.tests.equal(confirm.disabled, false, "摆满后可以确认");
        SY.tests.equal(SY.gates.record(SY.state.current(), "schiller").interaction, null,
          "确认之前不结算");

        confirm.click();
        const record = SY.gates.record(SY.state.current(), "schiller").interaction;
        SY.tests.assert(record, "机制写入门记录");
        SY.tests.equal(record.type, "garden", "记录机制类型");
        SY.tests.equal(record.result.flags[0], "garden-harmony", "高和谐写入和谐旗帜");
        SY.tests.equal(SY.state.current().marks.beauty, beautyBefore + 1,
          "高和谐多给一枚审美印记");
        SY.tests.equal(query(".garden__result-title").textContent, "席勒的赞许", "席勒赞许");
        SY.tests.assert(record.summary.indexOf(String(bestScore)) !== -1, "摘要记下和谐度");

        requireNode(".garden__continue", "应有收下花园的按钮").click();
        requireNode(".dialogue-round", "结算后进入第一轮辩经");
        SY.tests.equal(SY.state.current().marks.beauty, beautyBefore + 1, "只结算一次");
      });
    });
  });

  SY.tests.suite("v2 花园：低和谐只得安慰，不结算审美印记", function () {
    withMemoryStorage(function () {
      withFreshState(function () {
        enterSchillerInteraction();
        const data = gardenData();
        const beautyBefore = SY.state.current().marks.beauty;
        arrangeGarden(extremeGardenPlacement(data, false));
        requireNode(".garden__confirm", "应有确认按钮").click();
        const record = SY.gates.record(SY.state.current(), "schiller").interaction;
        SY.tests.assert(record, "机制写入门记录");
        SY.tests.equal(record.result.flags[0], "garden-discord", "低和谐写入不和谐旗帜");
        SY.tests.equal(SY.state.current().marks.beauty, beautyBefore, "低和谐不给审美印记");
        SY.tests.equal(query(".garden__result-title").textContent, "席勒的安慰", "席勒安慰");
      });
    });
  });

  SY.tests.suite("v2 花园：略过此节不结算", function () {
    withMemoryStorage(function () {
      withFreshState(function () {
        enterSchillerInteraction();
        const beautyBefore = SY.state.current().marks.beauty;
        pressKey("1");
        pressKey("4");
        requireNode(".interaction__skip", "机制应可跳过").click();
        requireNode(".dialogue-round", "跳过后进入第一轮");
        SY.tests.equal(SY.gates.record(SY.state.current(), "schiller").interaction, null,
          "跳过不写机制记录");
        SY.tests.equal(SY.state.current().marks.beauty, beautyBefore, "跳过不结算印记");
      });
    });
  });

  SY.tests.suite("v2 键盘：数字键操作机制，Enter 确认并继续", function () {
    withMemoryStorage(function () {
      withFreshState(function () {
        enterSchillerInteraction();
        pressKey("1");
        pressKey("4");
        pressKey("2");
        pressKey("5");
        pressKey("3");
        pressKey("6");
        SY.tests.equal(requireNode(".garden__confirm", "应有确认按钮").disabled, false,
          "数字键摆满花园后可以确认");
        pressKey("Enter");
        requireNode(".garden__result.is-visible", "Enter 确认后展示结果");
        pressKey("Enter");
        requireNode(".dialogue-round", "Enter 收下结果后进入第一轮辩经");
        SY.tests.assert(SY.gates.record(SY.state.current(), "schiller").interaction,
          "键盘完成的机制也写入门记录");
      });
    });
  });

  SY.tests.suite("v2 键盘：花园未摆满时 Enter 不越过确认", function () {
    withMemoryStorage(function () {
      withFreshState(function () {
        enterSchillerInteraction();
        pressKey("1");
        pressKey("4");
        pressKey("Enter");
        SY.tests.equal(query(".garden__result.is-visible"), null, "未摆满时 Enter 不确认");
        pressKey("2");
        pressKey("5");
        pressKey("3");
        pressKey("6");
        pressKey("Enter");
        requireNode(".garden__result.is-visible", "摆满后 Enter 确认");
        pressKey("Enter");
        requireNode(".dialogue-round", "再次 Enter 收下结果并进入第一轮辩经");
      });
    });
  });

  SY.tests.suite("v2 花园：进行到一半刷新不重复结算", function () {
    withMemoryStorage(function () {
      withFreshState(function () {
        const gate = SY.gateById("schiller");
        let finished = 0;
        const next = function () {
          finished += 1;
        };
        SY.screens.interaction.render(gate, next);
        requireNode(".garden", "首次渲染花园");
        const data = gardenData();
        placeGarden(data.elements[0].id, data.slots[0].id);

        SY.screens.interaction.render(gate, next);
        requireNode(".garden", "刷新后重新渲染");
        SY.tests.equal(query(".garden__meter-value").textContent, "0", "刷新后重新布置");

        arrangeGarden(extremeGardenPlacement(data, true));
        requireNode(".garden__confirm", "应有确认按钮").click();
        requireNode(".garden__continue", "应有收下按钮").click();
        SY.tests.equal(finished, 1, "结算后继续一次");
        SY.tests.equal(SY.state.current().marks.beauty, 1, "只结算一次");

        SY.screens.interaction.render(gate, next);
        SY.tests.equal(finished, 2, "已完成后直接继续");
        SY.tests.equal(SY.state.current().marks.beauty, 1, "再进入不重复结算");
      });
    });
  });

  SY.tests.suite("v2 花园：减少动态时和谐度一步到位", function () {
    const previousMatchMedia = window.matchMedia;
    window.matchMedia = function (query) {
      return { matches: query.indexOf("prefers-reduced-motion") !== -1, media: query };
    };
    try {
      withMemoryStorage(function () {
        withFreshState(function () {
          let entered = false;
          SY.screens.interaction.render(SY.gateById("schiller"), function () {
            entered = true;
          });
          requireNode(".garden", "机制应渲染");
          SY.tests.assert(query(".garden--instant"), "减少动态时不做过渡");
          const data = gardenData();
          placeGarden(data.elements[0].id, data.slots[0].id);
          const score = SY.interactions.harmonyScore(
            { [data.slots[0].id]: data.elements[0].id }, data.elements);
          SY.tests.equal(query(".garden__meter-fill").style.width, score + "%",
            "和谐度条直接到位");
          query(".interaction__skip").click();
          SY.tests.equal(entered, true, "跳过后继续");
        });
      });
    } finally {
      window.matchMedia = previousMatchMedia;
    }
  });

  SY.tests.suite("v2 花园：数据缺字段时直接放行", function () {
    withMemoryStorage(function () {
      withFreshState(function () {
        const gate = SY.gateById("schiller");
        const previousInteraction = gate.interaction;
        let finished = 0;
        try {
          gate.interaction = { type: "garden", title: "残缺的花园" };
          SY.screens.interaction.render(gate, function () {
            finished += 1;
          });
        } finally {
          gate.interaction = previousInteraction;
        }
        SY.tests.equal(finished, 1, "缺花木时直接继续");
        SY.tests.equal(query(".garden"), null, "不渲染残缺的机制");
      });
    });
  });

  SY.tests.suite("v2 花园：存档不可用时仍能结算", function () {
    const previousStorage = SY.storage;
    SY.storage = {
      read: function () {
        return null;
      },
      write: function () {
        throw new Error("存储不可用");
      },
    };
    try {
      withFreshState(function () {
        enterSchillerInteraction();
        arrangeGarden(extremeGardenPlacement(gardenData(), true));
        requireNode(".garden__confirm", "应有确认按钮").click();
        requireNode(".garden__continue", "应有收下按钮").click();
        requireNode(".dialogue-round", "存档失败不阻止流程");
        SY.tests.assert(SY.gates.record(SY.state.current(), "schiller").interaction,
          "内存中的机制记录仍然生效");
      });
    } finally {
      SY.storage = previousStorage;
    }
  });

  /* ---------- Phase 3 回归：书房四物、藏卷阁与门内视差 ---------- */

  /* 启动由 main.js 在 DOMContentLoaded 时完成；本文件先于测试台注册监听，
     所以能在启动之后、套件运行之前记下“启动落在哪一屏”。 */
  const bootRoute = { name: null };

  function recordBootRoute() {
    bootRoute.name = SY.router.current().name;
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", recordBootRoute);
  } else {
    recordBootRoute();
  }

  SY.tests.suite("v2 回归：启动进入开场或书房", function () {
    /* 有开场过场时先落在 opening（可跳过），否则直接进书房。 */
    const expected = SY.screens.opening ? "opening" : "desk";
    SY.tests.equal(bootRoute.name, expected, "启动落在开场或书房");
  });

  SY.tests.suite("v2 回归：书房四物各通一处，藏卷阁可返回书房", function () {
    withMemoryStorage(function () {
      withFreshState(function () {
        SY.router.go("desk");
        requireNode(".desk__action--map", "书房应有古卷入口").click();
        SY.tests.equal(SY.router.current().name, "map", "古卷通往门录");

        SY.router.go("desk");
        requireNode(".desk__action--study", "书房应有卷轴入口").click();
        SY.tests.equal(SY.router.current().name, "study", "卷轴通往思想卷轴");
        SY.tests.equal(SY.router.current().params.from, "desk", "卷轴记住来处");

        SY.router.go("desk");
        requireNode(".desk__action--relics", "书房应有木匣入口").click();
        SY.tests.equal(SY.router.current().name, "relics", "木匣通往藏卷阁");
        requireNode(".relics-foot .btn", "藏卷阁应有返回按钮").click();
        SY.tests.equal(SY.router.current().name, "desk", "藏卷阁返回书房");

        SY.router.go("desk");
        requireNode(".desk__action--settings", "书房应有油灯入口").click();
        SY.tests.assert(query(".settings-backdrop"), "油灯打开设置");
        SY.tests.equal(SY.router.current().name, "desk", "设置不离开书房");
        pressKey("Escape");
        SY.tests.equal(query(".settings-backdrop"), null, "Esc 收起设置");
      });
    });
  });

  /* 视差只在允许动态时绑定；固定成“细指针、不减少动态”以摆脱环境差异。 */
  function withFinePointer(run) {
    const previous = window.matchMedia;
    window.matchMedia = function (query) {
      return { matches: false, media: query };
    };
    try {
      run();
    } finally {
      window.matchMedia = previous;
    }
  }

  function movePointer(node, clientX, clientY) {
    node.dispatchEvent(new PointerEvent("pointermove", {
      bubbles: true,
      clientX: clientX,
      clientY: clientY,
    }));
  }

  SY.tests.suite("v2 回归：门内绑定视差，离开后解绑", function () {
    withMemoryStorage(function () {
      withFreshState(function () {
        withFinePointer(function () {
          SY.state.gateRecord("iliad", SY.state.current()).status = "done";
          SY.router.go("gate", { gateId: "iliad" });
          const banner = requireNode(".gate-banner", "门内场景应渲染");
          banner.getBoundingClientRect = function () {
            return { left: 0, top: 0, width: 200, height: 100 };
          };

          movePointer(banner, 200, 100);
          SY.tests.equal(banner.style.getPropertyValue("--px"), "1",
            "门内指针移动写入 --px");
          SY.tests.equal(banner.style.getPropertyValue("--py"), "1",
            "门内指针移动写入 --py");

          requireNode(".gate-intro .btn", "已过之门应可回到门录").click();
          SY.tests.equal(SY.router.current().name, "map", "离开门内回到门录");

          movePointer(banner, 0, 0);
          SY.tests.equal(banner.style.getPropertyValue("--px"), "1",
            "离开后不再更新 --px");
          SY.tests.equal(banner.style.getPropertyValue("--py"), "1",
            "离开后不再更新 --py");
        });
      });
    });
  });
})();

/* ============================================================
   对照重演 · 系统级端到端：两次重演、两次判词、对照屏渲染。
   ============================================================ */
(function () {
  "use strict";

  const SY = window.SY;
  const STORAGE_KEY = "shuye-progress-v1";

  SY.tests.suite("对照重演 · 两次重演两份判词", function () {
    const snapshot = SY.storage.read(STORAGE_KEY);
    const state = SY.state.current();
    const record = SY.state.gateRecord("iliad", state);
    record.status = "done";
    record.verdict = SY.gates.verdict(state, SY.gateById("iliad")).title;
    /* 环境无关：清空历史基线，两次重演后恰为两条（不受每门三次忘却裁剪影响）。 */
    state.verdictHistory = [];

    /* 第一次重演：每轮选第一项，代价选第一项。 */
    SY.replay.start("iliad");
    let sandbox = SY.state.current();
    const gate = SY.gateById("iliad");
    gate.rounds.forEach(function (round, index) {
      SY.gates.choose(sandbox, gate, SY.gates.visibleChoices(sandbox, round)[0]);
      if (index === 1 && gate.stake) {
        SY.stakes.resolve(sandbox, gate, gate.stake.options[0].id);
      }
    });
    const firstEntry = SY.replay.finish();

    /* 第二次重演：每轮选第二项，代价选第二项。 */
    SY.replay.start("iliad");
    sandbox = SY.state.current();
    gate.rounds.forEach(function (round, index) {
      const options = SY.gates.visibleChoices(sandbox, round);
      SY.gates.choose(sandbox, gate, options[Math.min(1, options.length - 1)]);
      if (index === 1 && gate.stake) {
        SY.stakes.resolve(sandbox, gate, gate.stake.options[1].id);
      }
    });
    const secondEntry = SY.replay.finish();

    SY.tests.assert(SY.state.current().verdictHistory.length === 2,
      "两次重演各记一判");
    SY.tests.assert(secondEntry.title && secondEntry.title.length > 0, "第二次判词已捕获");

    SY.screens.replay.render({ gateId: "iliad" });
    const text = document.getElementById("app").textContent;
    SY.tests.assert(text.indexOf(secondEntry.title) !== -1, "对照屏左栏为本次重演");
    SY.tests.assert(text.indexOf(firstEntry.title) !== -1, "对照屏右栏为上一次判词");

    SY.storage.write(STORAGE_KEY, snapshot || "");
    SY.state.load();
  });
})();
