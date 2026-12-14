/* ============================================================
   书页深处 · tests/unit/relics.test.js
   藏卷阁：从结局屏抽取的摘句、结局收集与成就。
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

  function query(selector) {
    return document.querySelector(selector);
  }

  function queryAll(selector) {
    return Array.prototype.slice.call(document.querySelectorAll(selector));
  }

  function sectionTitles() {
    return queryAll(".collection__title").map(function (node) {
      return node.textContent;
    });
  }

  function hasSectionTitle(fragment) {
    return sectionTitles().some(function (text) {
      return text.indexOf(fragment) !== -1;
    });
  }

  SY.tests.suite("藏卷阁：注册为路由并渲染四节与返回", function () {
    withState(function () {
      const relics = SY.screens.relics;
      ["render", "collection", "gallery", "achievements", "verdictArchive"].forEach(function (name) {
        SY.tests.equal(typeof relics[name], "function", "藏卷阁导出 " + name);
      });
      SY.router.go("relics");
      SY.tests.assert(query(".collection__title"), "藏卷阁标题存在");
      SY.tests.assert(query(".ending-grid"), "结局收集网格存在");
      SY.tests.assert(query(".achievements"), "成就列表存在");
      SY.tests.assert(query(".verdict-archive"), "判词对照档案存在");
      SY.tests.equal(queryAll(".collection__title").length, 4, "四节各有一个标题");
      const back = query(".relics-foot .btn");
      SY.tests.assert(back, "藏卷阁应有返回按钮");
      SY.tests.equal(back.textContent, "返回书房", "返回按钮指向书房");
      back.click();
      SY.tests.equal(SY.router.current().name, "desk", "返回书房");
    });
  });

  SY.tests.suite("藏卷阁：空状态给出得体文案", function () {
    withState(function () {
      SY.router.go("relics");
      const hint = query(".relics-screen__hint");
      SY.tests.assert(hint && hint.textContent.length > 0, "空匣应有说明文字");
      const quoteHint = query(".collection .muted");
      SY.tests.assert(quoteHint && quoteHint.textContent.length > 0, "空摘句应有提示");
      SY.tests.equal(queryAll(".ending-card--locked").length, 12, "未见结局全部锁定");
      SY.tests.equal(queryAll(".ending-card--lucid").length, 6, "清明六格");
      SY.tests.equal(queryAll(".ending-card--dusk").length, 6, "暮色六格");
      SY.tests.assert(hasSectionTitle("结局收集 · 0 / 12"), "结局收集显示 0 / 12");
      SY.tests.assert(hasSectionTitle("成就 · 0 / 7"), "成就显示 0 / 7");
      SY.tests.equal(queryAll(".achievement--unlocked").length, 0, "尚无成就解锁");
    });
  });

  SY.tests.suite("藏卷阁：摘句来自传入的状态", function () {
    withState(function (state) {
      state.quotes.push({ id: "q1", text: "人是一根会思想的芦苇。", source: "帕斯卡", gate: "理性之门" });
      state.quotes.push({ id: "q2", text: "万物皆流。", source: "赫拉克利特", gate: "命运之门" });
      SY.router.go("relics");
      const items = queryAll(".collection__item");
      SY.tests.equal(items.length, 2, "两条摘句都列出");
      SY.tests.assert(items[0].textContent.indexOf("会思想的芦苇") !== -1, "摘句原文可见");
      SY.tests.equal(items[0].querySelector("small").textContent,
        "帕斯卡 · 理性之门", "出处与门名可见");
    });
  });

  SY.tests.suite("藏卷阁：结局收集显示已见判词", function () {
    withState(function (state) {
      state.endingsSeen = ["tragedy", "beauty"];
      SY.router.go("relics");
      const cards = queryAll(".ending-card");
      SY.tests.equal(cards.length, 12, "十二个结局格");
      SY.tests.equal(queryAll(".ending-card--locked").length, 10, "未见结局锁定");
      SY.tests.assert(hasSectionTitle("结局收集 · 2 / 12"), "结局收集显示进度");
      SY.tests.assert(cards[0].textContent.indexOf("与命运对饮的人") !== -1, "已见结局显示判词");
      SY.tests.assert(cards[1].textContent.indexOf("？？？") !== -1, "未见结局保持神秘");
    });
  });

  SY.tests.suite("藏卷阁：成就按状态解锁", function () {
    withState(function (state) {
      SY.state.gateRecord("iliad", state).status = "done";
      for (let index = 0; index < 10; index += 1) {
        state.quotes.push({ id: "q" + index, text: "句", source: "出处", gate: "门" });
      }
      SY.router.go("relics");
      SY.tests.equal(queryAll(".achievement--unlocked").length, 2, "初入书页与藏卷十句解锁");
      SY.tests.assert(hasSectionTitle("成就 · 2 / 7"), "成就显示进度");
    });
  });

  SY.tests.suite("藏卷阁：各节只依据传入的状态", function () {
    withState(function () {
      const current = SY.state.current();
      const other = SY.state.create();
      other.quotes.push({ id: "q1", text: "传入的句子", source: "出处", gate: "门" });
      other.endingsSeen = ["reason"];
      other.verdictHistory = [{
        gateId: "iliad", title: "传入的判词", text: "传入的正文", choices: [],
        stakeChoice: null, interactionSummary: "", finishedAt: 1,
      }];
      SY.state.gateRecord("iliad", other).status = "done";

      const el = SY.dom.el;
      const collection = SY.screens.relics.collection(el, other);
      SY.tests.equal(collection.querySelectorAll(".collection__item").length, 1,
        "摘句取自传入状态");
      SY.tests.assert(collection.textContent.indexOf("传入的句子") !== -1, "不读取当前状态");

      const gallery = SY.screens.relics.gallery(el, other, "reason");
      SY.tests.equal(gallery.querySelectorAll(".ending-card--current").length, 1,
        "当前结局高亮");

      const archive = SY.screens.relics.verdictArchive(el, other);
      SY.tests.assert(archive.textContent.indexOf("传入的判词") !== -1, "档案取自传入状态");
      SY.tests.assert(archive.textContent.indexOf("传入的正文") !== -1, "档案判词正文可见");

      const achievements = SY.screens.relics.achievements(el, other);
      SY.tests.assert(achievements.querySelector(".achievement--unlocked"),
        "成就算自传入状态");
      SY.tests.equal(current.quotes.length, 0, "不修改当前状态");
    });
  });

  SY.tests.suite("藏卷阁：结局屏复用同一组渲染", function () {
    withState(function (state) {
      state.quotes.push({ id: "q1", text: "同一句", source: "出处", gate: "门" });
      state.endingsSeen = ["reason"];
      const relics = SY.screens.relics;
      const originals = {
        collection: relics.collection,
        gallery: relics.gallery,
        achievements: relics.achievements,
      };
      const calls = [];
      Object.keys(originals).forEach(function (name) {
        relics[name] = function () {
          calls.push(name);
          return originals[name].apply(null, arguments);
        };
      });
      try {
        SY.router.go("ending");
      } finally {
        Object.assign(relics, originals);
      }
      SY.tests.equal(calls.join(","), "collection,gallery,achievements",
        "结局屏调用同一组函数");
      SY.tests.assert(query(".ending"), "结局屏仍渲染");
      SY.tests.assert(query(".ending .ending-grid"), "结局屏含结局收集");
      SY.tests.assert(query(".ending .achievements"), "结局屏含成就");
      SY.tests.assert(query(".ending .collection__item"), "结局屏含摘句");
      SY.tests.assert(query(".ending .notes-preview"), "结局屏含读书笔记");
      SY.tests.assert(query(".ending .epilogue"), "结局屏含余音");
    });
  });
})();
