/* ============================================================
   书页深处 · tests/unit/interactions.test.js
   签名机制：注册表、门内调度、只结算一次、跳过与容错。
   ============================================================ */
(function () {
  "use strict";

  const SY = window.SY;
  const withMemoryStorage = SY.testHelpers.withMemoryStorage;

  /* 调度器读取当前状态；测试里换成一块干净的画布，结束后原样归还。 */
  function withFreshState(run) {
    const previous = SY.state.current();
    const state = SY.state.create();
    SY.state.replace(state);
    try {
      run(state);
    } finally {
      SY.state.replace(previous);
    }
  }

  function probeGate(id, type) {
    return {
      id: id,
      order: 1,
      chapter: "试章",
      book: "试书",
      place: "试地",
      interaction: { type: type, title: "试机制", prompt: "试提示" },
    };
  }

  SY.tests.suite("机制注册表：登记、查询与未知类型", function () {
    SY.tests.equal(SY.interactions.has("probe"), false, "未注册时不可查");
    SY.interactions.register("probe", {
      render: function (container, context, done) {
        context.apply({ marks: { reason: 1 }, summary: "测试机制" });
        done();
      },
    });
    SY.tests.equal(SY.interactions.has("probe"), true, "注册后可查");
    SY.tests.equal(typeof SY.interactions.get("probe").render, "function", "可取出渲染器");
    SY.tests.equal(SY.interactions.get("missing"), null, "未登记的类型取出为空");
    SY.tests.equal(SY.interactions.get("toString"), null, "注册表不继承原型链成员");
    SY.interactions.register("probe-bad", {});
    SY.tests.equal(SY.interactions.has("probe-bad"), false, "缺少渲染器的登记无效");
  });

  SY.tests.suite("机制调度：无数据、未登记或已完成时直接继续", function () {
    withFreshState(function (state) {
      let finished = 0;
      const next = function () {
        finished += 1;
      };

      SY.screens.interaction.render(null, next);
      SY.tests.equal(finished, 1, "没有门时直接继续");

      SY.screens.interaction.render({ id: "probe-none", order: 1 }, next);
      SY.tests.equal(finished, 2, "没有机制数据时直接继续");

      SY.screens.interaction.render(probeGate("probe-unknown", "never-registered"), next);
      SY.tests.equal(finished, 3, "类型未登记时直接继续");

      SY.interactions.register("probe-done-type", {
        render: function () {
          throw new Error("已完成的机制不应再次渲染");
        },
      });
      SY.state.gateRecord("probe-done", state).interaction = {
        type: "probe-done-type",
        summary: "已经结算",
        result: {},
      };
      SY.screens.interaction.render(probeGate("probe-done", "probe-done-type"), next);
      SY.tests.equal(finished, 4, "已完成时直接继续");
    });
  });

  SY.tests.suite("机制调度：结算印记、旗帜、关系并只结算一次", function () {
    withMemoryStorage(function () {
      withFreshState(function (state) {
        let finished = 0;
        SY.interactions.register("probe-settle", {
          render: function (container, context, done) {
            context.apply({
              marks: { reason: 2 },
              flags: ["probe-flag"],
              bond: 1,
              companion: -1,
              summary: "第一次结算",
            });
            context.apply({ marks: { reason: 5 }, summary: "第二次结算" });
            done();
          },
        });

        const gate = probeGate("probe-settle-gate", "probe-settle");
        SY.screens.interaction.render(gate, function () {
          finished += 1;
        });

        SY.tests.equal(finished, 1, "机制完成后继续流程");
        SY.tests.equal(state.marks.reason, 2, "只应用第一次结算");
        SY.tests.equal(state.flags["probe-flag"], true, "旗帜写入状态");
        SY.tests.equal(SY.state.gateRecord(gate.id, state).bond, 1, "门内关系写入");
        SY.tests.equal(state.companion.bond, -1, "同伴关系写入");
        const record = SY.state.gateRecord(gate.id, state).interaction;
        SY.tests.equal(record.type, "probe-settle", "记录机制类型");
        SY.tests.equal(record.summary, "第一次结算", "记录摘要");
        SY.tests.equal(record.result.marks.reason, 2, "记录结算结果");
      });
    });
  });

  SY.tests.suite("机制调度：外壳完整，跳过不结算", function () {
    withMemoryStorage(function () {
      withFreshState(function (state) {
        let finished = 0;
        SY.interactions.register("probe-skip", {
          render: function (container) {
            container.appendChild(document.createTextNode("机制正文"));
          },
        });

        const gate = probeGate("probe-skip-gate", "probe-skip");
        SY.screens.interaction.render(gate, function () {
          finished += 1;
        });

        SY.tests.assert(document.querySelector(".gate-plate"), "外壳应有门牌");
        SY.tests.equal(document.querySelector(".interaction__title").textContent,
          "试机制", "外壳标题来自机制数据");
        SY.tests.assert(document.querySelector(".topics__hint"), "外壳应有提示");
        const skip = document.querySelector(".interaction__skip");
        SY.tests.assert(skip, "外壳应有跳过按钮");
        skip.click();
        SY.tests.equal(finished, 1, "跳过后继续流程");
        SY.tests.equal(state.marks.reason, 0, "跳过不结算印记");
        SY.tests.equal(SY.state.gateRecord(gate.id, state).interaction, null, "跳过不写记录");
      });
    });
  });

  SY.tests.suite("机制调度：渲染器出错时不锁住流程", function () {
    withMemoryStorage(function () {
      withFreshState(function () {
        let finished = 0;
        SY.interactions.register("probe-broken", {
          render: function () {
            throw new Error("数据缺字段");
          },
        });
        SY.screens.interaction.render(probeGate("probe-broken-gate", "probe-broken"),
          function () {
            finished += 1;
          });
        SY.tests.equal(finished, 1, "出错后仍然继续");
      });
    });
  });

  SY.tests.suite("命运天平：砝码力矩、主导者与边界", function () {
    const weights = [
      { id: "honor", label: "荣誉", marks: { tragedy: 1 } },
      { id: "life", label: "生命", marks: { beauty: 1 } },
      { id: "city", label: "城邦", marks: { contract: 1 } },
    ];

    SY.tests.equal(SY.interactions.balanceTilt(["honor"], weights).angle, -18, "单枚砝码倾斜");
    SY.tests.equal(SY.interactions.balanceTilt(["honor", "life"], weights).angle, 0, "对立砝码平衡");
    SY.tests.equal(SY.interactions.balanceTilt(["city", "city"], weights).dominant, "city", "同一枚叠加");

    const empty = SY.interactions.balanceTilt([], weights);
    SY.tests.equal(empty.angle, 0, "空天平水平");
    SY.tests.equal(empty.dominant, "", "空天平没有主导者");

    SY.tests.equal(SY.interactions.balanceTilt(["honor", "city", "honor"], weights).angle, -18,
      "力矩超过极限时夹取到 -18");
    SY.tests.equal(SY.interactions.balanceTilt(["life", "life", "life"], weights).angle, 18,
      "力矩超过极限时夹取到 18");
    SY.tests.equal(SY.interactions.balanceTilt(["ghost"], weights).angle, 0, "未知砝码不计入力矩");
    SY.tests.equal(SY.interactions.balanceTilt(["ghost"], weights).dominant, "", "未知砝码不主导");
    SY.tests.equal(SY.interactions.balanceTilt(["honor"], [null]).angle, 0, "空砝码条目被忽略");
    SY.tests.equal(SY.interactions.balanceTilt(["honor"], [null, weights[0]]).dominant, "honor",
      "空条目不影响主导者");
    SY.tests.equal(SY.interactions.balanceTilt(["honor", "life"], weights).dominant, "honor",
      "力矩相同时按砝码次序取先者");
    SY.tests.equal(SY.interactions.balanceTilt(["life"], weights).angle, 18, "第二枚压右盘");

    const placed = ["honor"];
    const snapshot = JSON.stringify({ placed: placed, weights: weights });
    SY.interactions.balanceTilt(placed, weights);
    SY.tests.equal(JSON.stringify({ placed: placed, weights: weights }), snapshot,
      "纯函数不修改输入");

    SY.tests.equal(SY.interactions.has("balance"), true, "命运天平已登记为机制");
  });

  SY.tests.suite("议会投票：票数、弃权与发言偏移", function () {
    const voters = [
      { name: "甲", stance: 1, weight: 2 },
      { name: "乙", stance: -1, weight: 1 },
      { name: "丙", stance: 0, weight: 1 },
    ];

    SY.tests.equal(SY.interactions.tally(voters, {}).yes, 2, "基础赞成票");
    SY.tests.equal(SY.interactions.tally(voters, {}).no, 1, "基础反对票");
    SY.tests.equal(SY.interactions.tally(voters, {}).passed, true, "基础动议通过");
    SY.tests.equal(SY.interactions.tally(voters, { 乙: 2 }).passed, true, "发言改变结果");
    SY.tests.equal(SY.interactions.tally(voters, { 乙: 2 }).no, 0, "被说服的反对者不再计反对票");
    SY.tests.equal(SY.interactions.tally(voters, { 甲: -2 }).yes, 0, "反向偏移清空赞成票");
    SY.tests.equal(SY.interactions.tally(voters, { 丙: 1 }).yes, 3, "弃权者被说动后计入赞成");
    SY.tests.equal(SY.interactions.tally(voters, { 丁: 5 }).yes, 2, "未知议员的名字被忽略");
    SY.tests.equal(SY.interactions.tally(voters, { 乙: "2" }).no, 1, "非数字偏移被忽略");

    const tied = [
      { name: "甲", stance: 1, weight: 1 },
      { name: "乙", stance: -1, weight: 1 },
    ];
    SY.tests.equal(SY.interactions.tally(tied, {}).passed, false, "平票不算通过");

    const malformed = [{ name: "甲", stance: 1 }, null, { name: "乙", weight: 3 }];
    const resilient = SY.interactions.tally(malformed, null);
    SY.tests.equal(resilient.yes, 0, "缺票权的议员不计票数");
    SY.tests.equal(resilient.no, 0, "缺立场的议员视为弃权");
    SY.tests.equal(SY.interactions.tally(null, {}).passed, false, "没有议员时动议不通过");

    const snapshot = JSON.stringify(voters);
    SY.interactions.tally(voters, { 甲: 1 });
    SY.tests.equal(JSON.stringify(voters), snapshot, "纯函数不修改输入");
    SY.tests.equal(SY.interactions.has("vote"), true, "议会投票已登记为机制");
  });

  SY.tests.suite("议会投票：小数票权与展示百分比一致", function () {
    const voters = [
      { name: "甲", stance: 1, weight: 0.5 },
      { name: "乙", stance: 1, weight: 1.25 },
      { name: "丙", stance: -1, weight: 0.75 },
    ];

    const base = SY.interactions.tally(voters, {});
    SY.tests.equal(base.yes, 1.75, "赞成票按小数票权累加");
    SY.tests.equal(base.no, 0.75, "反对票按小数票权累加");
    SY.tests.equal(base.passed, true, "赞成多于反对时通过");
    SY.tests.equal(SY.interactions.voteShare(base), 70,
      "展示百分比由票数四舍五入：1.75 / 2.5");

    const persuaded = SY.interactions.tally(voters, { 丙: 2 });
    SY.tests.equal(persuaded.yes, 2.5, "被说动的议员连票权一起转向");
    SY.tests.equal(persuaded.no, 0, "转向后不再计反对票");
    SY.tests.equal(SY.interactions.voteShare(persuaded), 100, "全票赞成展示 100%");

    const tied = SY.interactions.tally(voters, { 甲: -2 });
    SY.tests.equal(tied.yes, 1.25, "反向偏移后赞成票减半");
    SY.tests.equal(tied.no, 1.25, "反向偏移后反对票相等");
    SY.tests.equal(tied.passed, false, "平票不算通过");
    SY.tests.equal(SY.interactions.voteShare(tied), 50, "平票展示 50%");

    SY.tests.equal(SY.interactions.voteShare({ yes: 0, no: 0 }), 50, "没有票时取中");
    SY.tests.equal(SY.interactions.voteShare({ yes: 0, no: 2 }), 0, "全反对为 0%");
    SY.tests.equal(SY.interactions.voteShare({ yes: 3, no: 0 }), 100, "全赞成 100%");
  });

  SY.tests.suite("议会投票：修昔底德门的机制数据完整", function () {
    const gate = SY.gateById("thucydides");
    const data = gate && gate.interaction;
    SY.tests.equal(data && data.type, "vote", "修昔底德门配置议会投票");
    SY.tests.assert(data.motion && data.motion.indexOf("米洛斯") !== -1,
      "动议指向米洛斯");
    SY.tests.assert(Array.isArray(data.electorate) && data.electorate.length >= 3,
      "议员名单完整");

    const outcomes = data.speeches.map(function (speech) {
      return SY.interactions.tally(data.electorate, speech.shift).passed;
    });
    SY.tests.assert(outcomes.indexOf(true) !== -1, "至少一种发言能让动议通过");
    SY.tests.assert(outcomes.indexOf(false) !== -1, "至少一种发言能让动议被否决");

    /* 每段发言的投票效果必须与它的修辞一致；新增发言时这里会强制补上断言。 */
    const expected = { empire: true, justice: false, prudence: false };
    data.speeches.forEach(function (speech) {
      SY.tests.equal(SY.interactions.tally(data.electorate, speech.shift).passed,
        expected[speech.id], "发言「" + speech.id + "」的结果与修辞一致");
    });
    SY.tests.assert(data.outcomes.reject.summary.indexOf("架空") !== -1,
      "否决摘要标明架空");

    SY.tests.assert(data.outcomes.pass.text && data.outcomes.reject.text,
      "两种结果都有结果段落");
    SY.tests.assert(data.outcomes.pass.flag && data.outcomes.reject.flag,
      "两种结果都写入旗帜");
    SY.tests.assert(data.outcomes.pass.flag !== data.outcomes.reject.flag,
      "两种结果写入不同旗帜");
  });

  SY.tests.suite("怀疑之树：remaining 只留下未划掉的枝条", function () {
    const branches = [
      { id: "senses", label: "感官", strikeable: true },
      { id: "math", label: "数学", strikeable: true },
      { id: "cogito", label: "我思", strikeable: false },
    ];
    SY.tests.equal(SY.interactions.remaining(branches, ["senses"]).length, 2, "划掉一条");
    SY.tests.equal(SY.interactions.remaining(branches, ["cogito"]).length, 3, "我思不可划");
    SY.tests.equal(SY.interactions.remaining(branches, []).length, 3, "未划时全部留下");
    SY.tests.equal(SY.interactions.remaining(branches, ["ghost"]).length, 3, "未知的枝条不生效");
    SY.tests.equal(SY.interactions.remaining(branches, ["senses", "math"]).length, 1, "划掉两条");
    SY.tests.equal(SY.interactions.remaining(branches, ["senses"])[0].label, "数学",
      "保留标签与次序");
    SY.tests.equal(SY.interactions.remaining(null, ["senses"]).length, 0, "空数据返回空表");
    SY.tests.equal(SY.interactions.remaining(branches, null).length, 3, "缺省划痕视为未划");

    const snapshot = JSON.stringify(branches);
    SY.interactions.remaining(branches, ["senses"]);
    SY.tests.equal(JSON.stringify(branches), snapshot, "纯函数不修改输入");
  });

  SY.tests.suite("怀疑之树：至少划掉三条可划枝条才可继续", function () {
    const branches = [
      { id: "senses", strikeable: true },
      { id: "math", strikeable: true },
      { id: "god", strikeable: true },
      { id: "cogito", strikeable: false },
    ];
    SY.tests.equal(SY.interactions.doubtCanContinue(branches, []), false, "一条未划不能继续");
    SY.tests.equal(SY.interactions.doubtCanContinue(branches, ["senses", "math"]), false,
      "两条不够");
    SY.tests.equal(SY.interactions.doubtCanContinue(branches, ["senses", "math", "cogito"]),
      false, "我思不计入三条");
    SY.tests.equal(SY.interactions.doubtCanContinue(branches, ["senses", "math", "god"]), true,
      "三条可继续");

    const two = [{ id: "a", strikeable: true }, { id: "b", strikeable: true }];
    SY.tests.equal(SY.interactions.doubtCanContinue(two, ["a", "b"]), true,
      "不足三条时划完所有可划枝条即可");
    SY.tests.equal(SY.interactions.doubtCanContinue([{ id: "c", strikeable: false }], ["c"]),
      false, "没有可划枝条时不可继续");
    SY.tests.equal(SY.interactions.has("doubt-tree"), true, "怀疑之树已登记为机制");
  });

  SY.tests.suite("怀疑之树：笛卡尔门的机制数据完整", function () {
    const gate = SY.gateById("descartes");
    const data = gate && gate.interaction;
    SY.tests.equal(data && data.type, "doubt-tree", "笛卡尔门配置怀疑之树");
    SY.tests.assert(Array.isArray(data.branches) && data.branches.length >= 4, "至少四条枝条");
    const ids = data.branches.map(function (branch) {
      return branch.id;
    });
    SY.tests.equal(ids.filter(function (id, index) {
      return ids.indexOf(id) === index;
    }).length, ids.length, "枝条 id 不重复");
    const cogito = data.branches.filter(function (branch) {
      return branch.id === "cogito";
    })[0];
    SY.tests.assert(cogito && cogito.strikeable === false, "我思不可划");
    SY.tests.assert(data.branches.filter(function (branch) {
      return branch.strikeable;
    }).length >= 3, "至少三条可划枝条");
    data.branches.forEach(function (branch) {
      SY.tests.assert(branch.label && branch.detail, "枝条「" + branch.id + "」有名称与正文");
    });
  });

  SY.tests.suite("起草法条：支持率累加、夹取与未知选项", function () {
    const support = { base: 40, weights: { a: 10, b: -5 } };
    SY.tests.equal(SY.interactions.supportScore({ subject: "a" }, support), 50, "选项加分");
    SY.tests.equal(SY.interactions.supportScore({ subject: "b" }, support), 35, "选项减分");
    SY.tests.equal(SY.interactions.supportScore({ subject: "unknown" }, support), 40,
      "未知选项不加分");
    SY.tests.equal(SY.interactions.supportScore({ subject: "a", predicate: "b" }, support), 45,
      "多段选项累加");
    SY.tests.equal(SY.interactions.supportScore({}, support), 40, "未选时取基础支持率");
    SY.tests.equal(SY.interactions.supportScore(null, support), 40, "空选择不崩溃");
    SY.tests.equal(SY.interactions.supportScore({ subject: "a" }, null), 0, "缺支持率数据时为零");
    SY.tests.equal(SY.interactions.supportScore({ subject: "a" },
      { base: 95, weights: { a: 10 } }), 100, "超过 100 时夹取到 100");
    SY.tests.equal(SY.interactions.supportScore({ subject: "b" },
      { base: 2, weights: { b: -5 } }), 0, "低于 0 时夹取到 0");
    SY.tests.equal(SY.interactions.supportScore({ subject: "a" },
      { base: 40, weights: { a: "10" } }), 40, "非数字权重被忽略");

    const snapshot = JSON.stringify(support);
    SY.interactions.supportScore({ subject: "a" }, support);
    SY.tests.equal(JSON.stringify(support), snapshot, "纯函数不修改输入");
    SY.tests.equal(SY.interactions.has("clause"), true, "起草法条已登记为机制");
  });

  function bestOrWorstSelection(parts, weights, takeBest) {
    const selection = {};
    Object.keys(parts).forEach(function (partId) {
      const sorted = parts[partId].slice().sort(function (left, right) {
        return (weights[right.id] || 0) - (weights[left.id] || 0);
      });
      selection[partId] = takeBest ? sorted[0].id : sorted[sorted.length - 1].id;
    });
    return selection;
  }

  SY.tests.suite("起草法条：卢梭门的机制数据完整", function () {
    const gate = SY.gateById("rousseau");
    const data = gate && gate.interaction;
    SY.tests.equal(data && data.type, "clause", "卢梭门配置起草法条");
    const parts = data.parts || {};
    const ids = [];
    ["subject", "predicate", "proviso"].forEach(function (partId) {
      const options = parts[partId];
      SY.tests.assert(Array.isArray(options) && options.length >= 2,
        "第「" + partId + "」段至少两项");
      options.forEach(function (option) {
        SY.tests.assert(option.id && option.text, "第「" + partId + "」段的选项完整");
        ids.push(option.id);
      });
    });
    SY.tests.equal(ids.filter(function (id, index) {
      return ids.indexOf(id) === index;
    }).length, ids.length, "选项 id 不重复");

    const weights = data.support.weights;
    Object.keys(weights).forEach(function (id) {
      SY.tests.assert(ids.indexOf(id) !== -1, "权重只指向已知选项：" + id);
    });
    const best = bestOrWorstSelection(parts, weights, true);
    const worst = bestOrWorstSelection(parts, weights, false);
    SY.tests.assert(SY.interactions.supportScore(best, data.support) >= 50,
      "存在支持率过半的组合");
    SY.tests.assert(SY.interactions.supportScore(worst, data.support) < 50,
      "存在支持率低于半数的组合，卢梭才有机会嘲讽");

    const partial = SY.interactions.composeClause({ subject: parts.subject[0].id }, parts);
    SY.tests.assert(partial.indexOf("……") !== -1, "缺选的一段留作省略号");
    const whole = SY.interactions.composeClause(best, parts);
    SY.tests.equal(whole.indexOf("……"), -1, "选齐后拼出完整法条");
  });

  SY.tests.suite("谱系发掘：逐层带走或掩埋，印记汇总", function () {
    const layers = [
      { id: "moral", keep: { marks: { critique: 1 } }, bury: { marks: { contract: 1 } } },
      { id: "guilt", keep: { marks: { tragedy: 2 } }, bury: { marks: { reason: 1 } } },
      { id: "ascetic", keep: { marks: { critique: 1 } }, bury: { marks: { beauty: 1 } } },
    ];

    SY.tests.equal(SY.interactions.excavationSummary({ moral: "keep" }, layers).kept.length, 1,
      "带走一层");
    SY.tests.equal(SY.interactions.excavationSummary({ moral: "bury" }, layers).marks.contract, 1,
      "掩埋计分");

    const allKept = SY.interactions.excavationSummary(
      { moral: "keep", guilt: "keep", ascetic: "keep" }, layers);
    SY.tests.equal(allKept.kept.length, 3, "三层全部带走");
    SY.tests.equal(allKept.buried.length, 0, "没有掩埋");
    SY.tests.equal(allKept.marks.critique, 2, "同枚印记累加");
    SY.tests.equal(allKept.marks.tragedy, 2, "不同层的印记都计入");

    const mixed = SY.interactions.excavationSummary(
      { moral: "bury", guilt: "keep", ascetic: "bury" }, layers);
    SY.tests.equal(mixed.kept.indexOf("guilt") !== -1, true, "kept 记下层 id");
    SY.tests.equal(mixed.buried.indexOf("moral") !== -1, true, "buried 记下层 id");
    SY.tests.equal(mixed.buried.length, 2, "两层被掩埋");
    SY.tests.equal(mixed.marks.contract, 1, "掩埋的印记计入");
    SY.tests.equal(mixed.marks.reason, undefined, "未选择的层不计分");

    SY.tests.equal(SY.interactions.excavationSummary({ moral: "dig" }, layers).kept.length +
      SY.interactions.excavationSummary({ moral: "dig" }, layers).buried.length, 0,
    "无效选择被忽略");
    SY.tests.equal(SY.interactions.excavationSummary({ ghost: "keep" }, layers).marks.critique,
      undefined, "未知的土层不生效");
    SY.tests.equal(SY.interactions.excavationSummary(null, layers).kept.length, 0,
      "空选择返回空总结");
    SY.tests.equal(SY.interactions.excavationSummary({ moral: "keep" }, null).kept.length, 0,
      "空土层不崩溃");

    const odd = [{ id: "odd", keep: { marks: { critique: "1", power: 2 } }, bury: {} }];
    SY.tests.equal(SY.interactions.excavationSummary({ odd: "keep" }, odd).marks.critique,
      undefined, "非数字印记被忽略");
    SY.tests.equal(SY.interactions.excavationSummary({ odd: "keep" }, odd).marks.power, 2,
      "数字印记保留");

    const doubled = [layers[0], layers[0]];
    SY.tests.equal(SY.interactions.excavationSummary({ moral: "keep" }, doubled).kept.length, 1,
      "同一层只算一次");

    const choices = { moral: "keep" };
    const snapshot = JSON.stringify({ choices: choices, layers: layers });
    SY.interactions.excavationSummary(choices, layers);
    SY.tests.equal(JSON.stringify({ choices: choices, layers: layers }), snapshot,
      "纯函数不修改输入");

    SY.tests.equal(SY.interactions.has("excavate"), true, "谱系发掘已登记为机制");
  });

  SY.tests.suite("谱系发掘：尼采门的机制数据完整", function () {
    const gate = SY.gateById("nietzsche");
    const data = gate && gate.interaction;
    SY.tests.equal(data && data.type, "excavate", "尼采门配置谱系发掘");
    SY.tests.assert(Array.isArray(data.layers), "土层是数组");
    SY.tests.equal(data.layers.length, 3, "恰有三层土");

    const ids = data.layers.map(function (layer) {
      return layer.id;
    });
    SY.tests.equal(ids.filter(function (id, index) {
      return ids.indexOf(id) === index;
    }).length, ids.length, "土层 id 不重复");

    const depths = [];
    data.layers.forEach(function (layer, index) {
      SY.tests.assert(layer.id && layer.label && layer.text, "第 " + index + " 层有 id、名称与正文");
      SY.tests.assert(layer.depth, "第 " + index + " 层有深度标记");
      SY.tests.assert(depths.indexOf(layer.depth) === -1, "深度标记不重复");
      depths.push(layer.depth);
      ["keep", "bury"].forEach(function (choice) {
        const marks = layer[choice] && layer[choice].marks;
        SY.tests.assert(marks && Object.keys(marks).length,
          "第 " + index + " 层的「" + choice + "」留下印记");
        Object.keys(marks).forEach(function (markId) {
          SY.tests.assert(SY.markById(markId), "印记存在：" + markId);
          SY.tests.equal(typeof marks[markId], "number", "印记是数字：" + markId);
        });
      });
    });

    const themes = ["道德", "负罪", "禁欲"];
    themes.forEach(function (theme, index) {
      SY.tests.assert(data.layers[index].label.indexOf(theme) !== -1,
        "第 " + index + " 层讲「" + theme + "」");
    });

    const allKeep = {};
    const allBury = {};
    data.layers.forEach(function (layer) {
      allKeep[layer.id] = "keep";
      allBury[layer.id] = "bury";
    });
    const kept = SY.interactions.excavationSummary(allKeep, data.layers);
    SY.tests.equal(kept.kept.length, 3, "全部带走的总结");
    SY.tests.equal(kept.buried.length, 0, "全部带走没有掩埋");
    SY.tests.assert(kept.marks.critique >= 1, "带走至少留下批判印记");
    const buried = SY.interactions.excavationSummary(allBury, data.layers);
    SY.tests.equal(buried.buried.length, 3, "全部掩埋的总结");
  });

  /* ---------- 花园布置 ---------- */

  /* 枚举位置的全排列，用来穷举所有摆法。 */
  function slotOrders(slotIds) {
    if (slotIds.length <= 1) {
      return [slotIds.slice()];
    }
    const orders = [];
    slotIds.forEach(function (slotId, index) {
      const rest = slotIds.slice(0, index).concat(slotIds.slice(index + 1));
      slotOrders(rest).forEach(function (order) {
        orders.push([slotId].concat(order));
      });
    });
    return orders;
  }

  /* 把花木依次放进每个位置，返回所有摆法的和谐度。 */
  function allHarmonies(data) {
    return slotOrders(data.slots.map(function (slot) {
      return slot.id;
    })).map(function (order) {
      const placement = {};
      data.elements.forEach(function (element, index) {
        placement[order[index]] = element.id;
      });
      return SY.interactions.harmonyScore(placement, data.elements);
    });
  }

  SY.tests.suite("花园布置：和谐度累加、夹取与未知元素", function () {
    const elements = [
      { id: "tree", harmony: { left: 30, right: 10 } },
      { id: "lamp", harmony: { left: 5, right: 30 } },
    ];
    SY.tests.equal(SY.interactions.harmonyScore({ left: "tree", right: "lamp" }, elements),
      60, "和谐度累加");
    SY.tests.equal(SY.interactions.harmonyScore({ left: "lamp", right: "tree" }, elements),
      15, "错位则低");
    SY.tests.equal(SY.interactions.harmonyScore({}, elements), 0, "空布置为零");
    SY.tests.equal(SY.interactions.harmonyScore(null, elements), 0, "空布置不崩溃");
    SY.tests.equal(SY.interactions.harmonyScore({ left: "ghost" }, elements), 0, "未知元素不计");
    SY.tests.equal(SY.interactions.harmonyScore({ left: "tree" }, null), 0, "缺元素数据为零");
    SY.tests.equal(SY.interactions.harmonyScore({ left: "tree" },
      [{ id: "tree", harmony: { left: "30" } }]), 0, "非数字和谐值被忽略");
    SY.tests.equal(SY.interactions.harmonyScore({ left: "tree" },
      [{ id: "tree", harmony: { right: 30 } }]), 0, "没有对应位置的和谐值不计");

    const heavy = [
      { id: "a", harmony: { one: 80 } },
      { id: "b", harmony: { two: 80 } },
    ];
    SY.tests.equal(SY.interactions.harmonyScore({ one: "a", two: "b" }, heavy), 100,
      "超过 100 时夹取到 100");
    SY.tests.equal(SY.interactions.harmonyScore({ one: "a" },
      [{ id: "a", harmony: { one: -10 } }]), 0, "低于 0 时夹取到 0");

    const snapshot = JSON.stringify(elements);
    SY.interactions.harmonyScore({ left: "tree", right: "lamp" }, elements);
    SY.tests.equal(JSON.stringify(elements), snapshot, "纯函数不修改输入");
    SY.tests.equal(SY.interactions.has("garden"), true, "花园布置已登记为机制");
  });

  SY.tests.suite("花园布置：席勒门的机制数据完整", function () {
    const gate = SY.gateById("schiller");
    const data = gate && gate.interaction;
    SY.tests.equal(data && data.type, "garden", "席勒门配置花园布置");
    SY.tests.assert(data.title && data.prompt, "有标题与提示");
    SY.tests.equal(data.slots.length, 3, "恰有三个位置");
    SY.tests.equal(data.elements.length, 3, "恰有三件花木");

    const slotIds = data.slots.map(function (slot) {
      return slot.id;
    });
    SY.tests.equal(slotIds.filter(function (id, index) {
      return slotIds.indexOf(id) === index;
    }).length, slotIds.length, "位置 id 不重复");
    const elementIds = data.elements.map(function (element) {
      return element.id;
    });
    SY.tests.equal(elementIds.filter(function (id, index) {
      return elementIds.indexOf(id) === index;
    }).length, elementIds.length, "花木 id 不重复");

    data.slots.forEach(function (slot) {
      SY.tests.assert(slot.label, "位置「" + slot.id + "」有名称");
    });
    data.elements.forEach(function (element) {
      SY.tests.assert(element.label, "花木「" + element.id + "」有名称");
      slotIds.forEach(function (slotId) {
        SY.tests.equal(typeof element.harmony[slotId], "number",
          "花木「" + element.id + "」在「" + slotId + "」有和谐值");
      });
    });

    const harmonies = allHarmonies(data);
    SY.tests.assert(Math.max.apply(null, harmonies) >= 70, "存在和谐度达到阈值的摆法");
    SY.tests.assert(Math.min.apply(null, harmonies) < 70, "存在和谐度不足的摆法");
  });

  SY.tests.suite("机制调度：重进时摘要为空也标为已完成", function () {
    withFreshState(function (state) {
      const record = SY.state.gateRecord("iliad", state);
      record.interaction = { type: "balance", summary: "", result: {} };
      SY.router.go("gate", { gateId: "iliad" });
      const note = document.querySelector(".gate-intro__interaction");
      SY.tests.assert(note, "重进时应显示机制结果");
      SY.tests.equal(note.textContent, "门内机制 · 机制已完成", "空摘要回退为「机制已完成」");
    });
  });

  SY.tests.suite("机制调度：存档不可用时仍能结算", function () {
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
      withFreshState(function (state) {
        let finished = 0;
        SY.interactions.register("probe-nosave", {
          render: function (container, context, done) {
            context.apply({ marks: { beauty: 1 }, summary: "无存档结算" });
            done();
          },
        });
        SY.screens.interaction.render(probeGate("probe-nosave-gate", "probe-nosave"),
          function () {
            finished += 1;
          });
        SY.tests.equal(finished, 1, "存档失败不阻止流程");
        SY.tests.equal(state.marks.beauty, 1, "内存中的结算仍然生效");
      });
    } finally {
      SY.storage = previousStorage;
    }
  });

  SY.tests.suite("机制共用：contenteditable 算输入焦点", function () {
    const editor = document.createElement("div");
    editor.setAttribute("contenteditable", "true");
    document.body.appendChild(editor);
    try {
      SY.tests.equal(SY.interactionShared.isTypingTarget(editor), true,
        "可编辑区域内的按键交给编辑器");
      ["input", "textarea", "select"].forEach(function (tag) {
        SY.tests.equal(SY.interactionShared.isTypingTarget(document.createElement(tag)),
          true, tag + " 算输入焦点");
      });
      SY.tests.equal(SY.interactionShared.isTypingTarget(document.createElement("button")),
        false, "按钮不算输入焦点");
      SY.tests.equal(SY.interactionShared.isTypingTarget(null), false, "空目标不算输入焦点");
    } finally {
      document.body.removeChild(editor);
    }
  });

  SY.tests.suite("全局键盘：contenteditable 中的数字键不选选项", function () {
    const app = document.getElementById("app");
    const editor = document.createElement("div");
    editor.setAttribute("contenteditable", "true");
    const choice = document.createElement("button");
    choice.type = "button";
    choice.className = "choice";
    let clicked = 0;
    choice.addEventListener("click", function () {
      clicked += 1;
    });
    document.body.appendChild(editor);
    app.insertBefore(choice, app.firstChild);
    try {
      editor.dispatchEvent(new KeyboardEvent("keydown", {
        key: "1", bubbles: true, cancelable: true,
      }));
      SY.tests.equal(clicked, 0, "编辑中的数字键不选择选项");
      document.body.dispatchEvent(new KeyboardEvent("keydown", {
        key: "1", bubbles: true, cancelable: true,
      }));
      SY.tests.equal(clicked, 1, "编辑器之外的数字键照常选择");
    } finally {
      app.removeChild(choice);
      document.body.removeChild(editor);
    }
  });
})();
