/* ============================================================
   书页深处 · tests/unit/replay.test.js
   回忆重演：存档挂起、判词历史、沙盒生命周期与忘却裁剪。
   ============================================================ */
(function () {
  "use strict";

  const SY = window.SY;
  const STORAGE_KEY = "shuye-progress-v1";

  /* 测试后把真实存档写回去，避免污染后续套件；
     若上一步套件留下活跃的重演，先结束它，防止沙盒状态泄漏给后续套件。 */
  function restoreSave(snapshot) {
    if (SY.replay.isActive()) {
      SY.replay.abort();
    }
    SY.storage.write(STORAGE_KEY, snapshot || "");
    SY.state.load();
  }

  function makeEntry(gateId, title, stamp) {
    return {
      gateId: gateId,
      title: title,
      text: "",
      choices: [],
      stakeChoice: null,
      interactionSummary: "",
      finishedAt: stamp,
    };
  }

  SY.tests.suite("回忆重演 · 存档挂起与恢复", function () {
    const snapshot = SY.storage.read(STORAGE_KEY);
    const probe = SY.state.create();
    probe.marks.tragedy = 9;
    SY.state.suspendSave(true);
    SY.state.save(probe);
    SY.tests.equal(SY.storage.read(STORAGE_KEY), snapshot, "挂起期间不写盘");
    SY.state.suspendSave(false);
    SY.state.save(probe);
    SY.tests.assert(SY.storage.read(STORAGE_KEY) !== snapshot, "解除后恢复写盘");
    restoreSave(snapshot);
  });

  SY.tests.suite("回忆重演 · 旧档归一化", function () {
    const migrated = SY.state.migrate({ version: 2, marks: { tragedy: 1 } });
    SY.tests.assert(Array.isArray(migrated.verdictHistory), "缺失字段补为空数组");
    const bad = SY.state.migrate({ version: 2, verdictHistory: "不是数组" });
    SY.tests.equal(bad.verdictHistory.length, 0, "非法字段归一化");
  });

  SY.tests.suite("回忆重演 · 周目与重置", function () {
    const snapshot = SY.storage.read(STORAGE_KEY);
    const state = SY.state.current();
    state.verdictHistory = [makeEntry("iliad", "旧判词", 1)];
    SY.state.beginNewRun(null);
    SY.tests.equal(SY.state.current().verdictHistory.length, 1, "跨周目保留判词历史");
    SY.state.reset();
    SY.tests.equal(SY.state.current().verdictHistory.length, 0, "重新开始时清空");
    restoreSave(snapshot);
  });

  SY.tests.suite("回忆重演 · 生命周期", function () {
    const snapshot = SY.storage.read(STORAGE_KEY);
    const saved = SY.state.current();
    const record = SY.state.gateRecord("iliad", saved);
    record.status = "done";
    const historyBefore = saved.verdictHistory.length;

    SY.tests.assert(SY.replay.start("iliad"), "过门后可以发起重演");
    SY.tests.assert(SY.replay.isActive(), "重演进行中");
    const sandbox = SY.state.current();
    SY.tests.assert(sandbox !== saved, "当前状态已切换为沙盒");
    SY.tests.equal(sandbox.marks.tragedy, 0, "沙盒是白纸");
    const storedAtStart = SY.storage.read(STORAGE_KEY);

    const gate = SY.gateById("iliad");
    const choice = SY.gates.visibleChoices(sandbox, gate.rounds[0])[0];
    SY.gates.choose(sandbox, gate, choice);
    SY.tests.equal(sandbox.gates.iliad.choices.length, 1, "引擎在沙盒上照常结算");
    SY.tests.equal(SY.storage.read(STORAGE_KEY), storedAtStart, "挂起期间选签不落盘");

    const entry = SY.replay.finish();
    SY.tests.assert(entry && entry.gateId === "iliad", "finish 返回判词条目");
    SY.tests.assert(entry.title && entry.title.length > 0, "判词标题已捕获");
    SY.tests.equal(entry.choices.length, 1, "选择快照随条目入档");
    SY.tests.equal(entry.stakeChoice, null, "未到代价则记录为 null");
    SY.tests.assert(SY.state.current() === saved, "真实状态引用已恢复");
    SY.tests.equal(saved.verdictHistory.length, historyBefore + 1, "历史新增一条");
    SY.tests.equal(SY.storage.read(STORAGE_KEY), JSON.stringify(saved), "真实存档已写盘");
    SY.tests.assert(!SY.replay.isActive(), "重演已结束");
    restoreSave(snapshot);
  });

  SY.tests.suite("回忆重演 · 中途离开", function () {
    const snapshot = SY.storage.read(STORAGE_KEY);
    const saved = SY.state.current();
    const record = SY.state.gateRecord("iliad", saved);
    record.status = "done";
    const historyBefore = saved.verdictHistory.length;
    const body = JSON.stringify(saved);

    SY.tests.assert(SY.replay.start("iliad"), "发起重演");
    const gate = SY.gateById("iliad");
    const choice = SY.gates.visibleChoices(SY.state.current(), gate.rounds[0])[0];
    SY.gates.choose(SY.state.current(), gate, choice);
    SY.replay.abort();
    SY.tests.assert(SY.state.current() === saved, "真实状态引用已恢复");
    SY.tests.equal(JSON.stringify(SY.state.current()), body, "真实状态内容分毫未动");
    SY.tests.equal(saved.verdictHistory.length, historyBefore, "中途离开不写历史");
    SY.tests.assert(!SY.replay.isActive(), "重演已结束");
    SY.replay.abort();
    SY.tests.assert(SY.state.current() === saved, "abort 幂等，不改变状态");
    restoreSave(snapshot);
  });

  SY.tests.suite("回忆重演 · 三次为限", function () {
    const state = SY.state.current();
    const keep = state.verdictHistory;
    state.verdictHistory = [];
    [1, 2, 3, 4].forEach(function (n) {
      state.verdictHistory = SY.replay.remember(
        state.verdictHistory, makeEntry("iliad", "判词" + n, n));
    });
    SY.tests.equal(state.verdictHistory.length, 3, "每门只留最近三次");
    SY.tests.equal(state.verdictHistory[0].title, "判词2", "最旧的被忘却");
    SY.tests.equal(state.verdictHistory[2].title, "判词4", "最新一条在末尾");
    state.verdictHistory = SY.replay.remember(
      state.verdictHistory, makeEntry("thucydides", "别门判词", 5));
    SY.tests.equal(state.verdictHistory.length, 4, "不同门互不影响");
    state.verdictHistory = keep;
  });

  SY.tests.suite("回忆重演 · 门内横幅", function () {
    const snapshot = SY.storage.read(STORAGE_KEY);
    const saved = SY.state.current();
    SY.state.gateRecord("iliad", saved).status = "done";
    SY.replay.start("iliad");
    SY.screens.gate.render({ gateId: "iliad" });
    const text = document.getElementById("app").textContent;
    SY.tests.assert(text.indexOf("回忆重演") !== -1, "横幅提示回忆模式");
    SY.tests.assert(text.indexOf("离开回忆") !== -1, "横幅带离开按钮");
    SY.replay.abort();
    restoreSave(snapshot);
  });

  SY.tests.suite("回忆重演 · 门录入口与判词分支", function () {
    const snapshot = SY.storage.read(STORAGE_KEY);
    const saved = SY.state.current();
    const record = SY.state.gateRecord("iliad", saved);
    record.status = "done";
    record.verdict = "有限者之勇";
    SY.screens.map.render();
    SY.tests.assert(document.getElementById("app").textContent.indexOf("重演此门") !== -1,
      "已过的门显示重演按钮");

    SY.replay.start("iliad");
    const sandbox = SY.state.current();
    const gate = SY.gateById("iliad");
    SY.gates.complete(sandbox, gate);
    SY.screens.gate.renderVerdict(gate);
    const verdictText = document.getElementById("app").textContent;
    SY.tests.assert(verdictText.indexOf("对照判词") !== -1, "重演中判词屏提供对照入口");
    SY.tests.assert(verdictText.indexOf("收下判词") === -1, "重演中不显示回到门录按钮");
    /* 本套件不再往下点：对照屏属于 Task 4 的测试范围。 */
    SY.replay.abort();
    restoreSave(snapshot);
  });

  SY.tests.suite("回忆重演 · 对照屏", function () {
    const state = SY.state.current();
    const keep = state.verdictHistory;
    state.verdictHistory = [
      makeEntry("iliad", "荣誉的影子", 1),
      makeEntry("iliad", "有限者之勇", 2),
    ];
    state.verdictHistory[0].text = "旧读法的正文";
    state.verdictHistory[1].text = "新读法的正文";

    SY.screens.replay.render({ gateId: "iliad" });
    let text = document.getElementById("app").textContent;
    SY.tests.assert(text.indexOf("本次重演") !== -1, "左栏标题存在");
    SY.tests.assert(text.indexOf("新读法的正文") !== -1, "左栏为本次判词");
    SY.tests.assert(text.indexOf("旧读法的正文") !== -1, "右栏默认对比上一次");

    SY.screens.replay.render({ gateId: "iliad", compare: 0 });
    text = document.getElementById("app").textContent;
    SY.tests.assert(text.indexOf("第 1 次") !== -1, "可切换历史对象");

    state.verdictHistory = [makeEntry("iliad", "孤本判词", 3)];
    SY.screens.replay.render({ gateId: "iliad" });
    text = document.getElementById("app").textContent;
    SY.tests.assert(text.indexOf("此门尚无更早的判词") !== -1, "单条时给出空状态");

    state.verdictHistory = [];
    SY.screens.replay.render({ gateId: "iliad" });
    SY.tests.assert(document.getElementById("app").textContent.indexOf("此门尚无判词记录") !== -1,
      "无历史时引导文案");
    state.verdictHistory = keep;
  });

  SY.tests.suite("回忆重演 · 判词对照跳转", function () {
    const snapshot = SY.storage.read(STORAGE_KEY);
    const saved = SY.state.current();
    const record = SY.state.gateRecord("iliad", saved);
    record.status = "done";
    SY.replay.start("iliad");
    const sandbox = SY.state.current();
    const gate = SY.gateById("iliad");
    SY.gates.complete(sandbox, gate);
    SY.screens.gate.renderVerdict(gate);
    const compareButton = document.querySelector(".verdict__actions .btn");
    compareButton.click();
    const compareText = document.getElementById("app").textContent;
    SY.tests.assert(compareText.indexOf("本次重演") !== -1, "点击对照判词进入对照屏");
    SY.tests.assert(!SY.replay.isActive(), "对照时重演已结算");
    SY.tests.assert(saved.verdictHistory.length >= 1, "判词已入历史");
    restoreSave(snapshot);
  });

  SY.tests.suite("回忆重演 · 藏卷阁档案", function () {
    const state = SY.state.current();
    const keep = state.verdictHistory;
    state.verdictHistory = [
      makeEntry("iliad", "荣誉的影子", 1),
      makeEntry("iliad", "有限者之勇", 2),
    ];
    state.verdictHistory[1].text = "第二次读法的正文";

    const section = SY.screens.relics.verdictArchive(SY.dom.el, state);
    const text = section.textContent;
    SY.tests.assert(text.indexOf("判词对照") !== -1, "档案区标题存在");
    SY.tests.assert(text.indexOf("《伊利亚特》") !== -1, "按门分组陈列");
    SY.tests.assert(text.indexOf("第 2 次") !== -1, "条目带次序");
    SY.tests.assert(text.indexOf("第二次读法的正文") !== -1, "判词正文可见");

    const empty = SY.screens.relics.verdictArchive(SY.dom.el, { verdictHistory: [] });
    SY.tests.assert(empty.textContent.indexOf("木匣中还没有对照的判词") !== -1, "空状态文案");

    /* 防御：非法时间戳（手工编辑/将来导入脏数据）不产生 NaN 文本。 */
    const dirty = SY.screens.relics.verdictArchive(SY.dom.el, {
      verdictHistory: [makeEntry("iliad", "坏时间判词", "垃圾")],
    });
    SY.tests.assert(dirty.textContent.indexOf("NaN") === -1, "非法时间不产生 NaN 文本");
    SY.tests.assert(dirty.textContent.indexOf("日期未知") !== -1, "非法时间给出兜底文案");
    state.verdictHistory = keep;
  });

  SY.tests.suite("回忆重演 · 首过入史", function () {
    const snapshot = SY.storage.read(STORAGE_KEY);
    const state = SY.state.current();
    const historyBefore = state.verdictHistory.length;
    const gate = SY.gateById("iliad");
    /* 环境无关：无论存档里此门是否已过，都先把门记录拨回未过再验证首过入史。 */
    SY.state.gateRecord("iliad", state).status = "open";

    SY.gates.complete(state, gate);
    SY.tests.equal(state.verdictHistory.length, historyBefore + 1, "首次过门判词入历史");
    const entry = state.verdictHistory[state.verdictHistory.length - 1];
    SY.tests.assert(entry.title && entry.title.length > 0, "正式判词标题已捕获");
    SY.tests.equal(entry.gateId, "iliad", "条目归属此门");

    SY.gates.complete(state, gate);
    SY.tests.equal(state.verdictHistory.length, historyBefore + 1, "重复结算不重复入史");

    SY.replay.start("iliad");
    SY.gates.complete(SY.state.current(), gate);
    SY.tests.equal(state.verdictHistory.length, historyBefore + 1, "沙盒结算不入史");
    SY.replay.abort();
    restoreSave(snapshot);
  });

  SY.tests.suite("回忆重演 · 异常安全网", function () {
    const snapshot = SY.storage.read(STORAGE_KEY);
    const saved = SY.state.current();
    SY.state.gateRecord("iliad", saved).status = "done";
    const historyBefore = saved.verdictHistory.length;
    SY.replay.start("iliad");
    SY.tests.assert(SY.replay.isActive(), "重演进行中");
    /* 模拟重演期间任何未捕获异常 */
    window.dispatchEvent(new ErrorEvent("error", { message: "模拟重演异常" }));
    SY.tests.assert(!SY.replay.isActive(), "异常后重演自动恢复");
    SY.tests.assert(SY.state.current() === saved, "真实状态引用已恢复");
    SY.tests.equal(saved.verdictHistory.length, historyBefore, "异常不写判词历史");
    const before = SY.storage.read(STORAGE_KEY);
    const probe = SY.state.create();
    probe.marks.reason = 6;
    SY.state.save(probe);
    SY.tests.assert(SY.storage.read(STORAGE_KEY) !== before, "挂起已解除，存档恢复写入");
    restoreSave(snapshot);
  });

  SY.tests.suite("回忆重演 · Esc 退出", function () {
    const snapshot = SY.storage.read(STORAGE_KEY);
    const saved = SY.state.current();
    SY.state.gateRecord("iliad", saved).status = "done";
    SY.replay.start("iliad");
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    SY.tests.assert(!SY.replay.isActive(), "Esc 退出重演");
    SY.tests.assert(SY.state.current() === saved, "真实状态已恢复");
    SY.tests.equal(SY.router.current().name, "map", "Esc 后回到门录");

    /* 机制屏把 Esc 让给机制自身的"略过"：交互屏存在时不退出。 */
    SY.replay.start("iliad");
    const shell = document.createElement("div");
    shell.className = "topics-screen interaction-screen";
    document.getElementById("app").appendChild(shell);
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    SY.tests.assert(SY.replay.isActive(), "机制屏上 Esc 不退出重演");
    shell.remove();
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    SY.tests.assert(!SY.replay.isActive(), "机制屏关闭后 Esc 正常退出");
    restoreSave(snapshot);
  });
})();
