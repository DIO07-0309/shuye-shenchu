/* ============================================================
   书页深处 · js/screens/relics.js
   藏卷阁：摘句、结局收集与成就，供结局屏与书房木匣共用。
   ============================================================ */
(function () {
  "use strict";

  const SY = window.SY;
  const dom = SY.dom;
  const screens = (SY.screens = SY.screens || {});

  const PROFILES = {
    tragedy: {
      title: "与命运对饮的人",
      subtitle: "荷马的子嗣",
      text: "你选择了有限性的一边：人能够依靠理性生活，但理性并不保证成功与幸福。你愿意在明知结局的情况下行动，这正是悲剧意识最古老也最勇敢的形态。",
    },
    power: {
      title: "看穿城墙的人",
      subtitle: "修昔底德的学徒",
      text: "你总要先问：谁在说话，谁得利，谁承担代价。你看重审慎与真实，胜过漂亮的辞令；但也请记得，洞悉权力并不等于屈服于权力。",
    },
    reason: {
      title: "在怀疑中醒来的人",
      subtitle: "笛卡尔的梦游者",
      text: "你不肯接受未经审查的观念。你把一切悬置，只为找到不可动摇的起点。代价是孤独：当世界被还原为广延，那个“我”也必须独自承担真理。",
    },
    contract: {
      title: "在公意中寻找自由的人",
      subtitle: "卢梭的公民",
      text: "你相信自由不是为所欲为，而是共同为自己立法。你关心正当性，也关心共同体的纽带；但公意的名义，历史上也曾被滥用。愿你的契约始终留有余地。",
    },
    critique: {
      title: "为价值重新估价的人",
      subtitle: "尼采的锤子",
      text: "你不满足于“本来如此”。你追问道德背后的历史、代价与怨恨，愿意敲一敲那些看似坚固的价值。只是锤子之后，还需要一点建造的耐心。",
    },
    beauty: {
      title: "在游戏中成为人的人",
      subtitle: "席勒的同游者",
      text: "你希望感性与理性不是敌人。你不愿用压抑换取秩序，而是想让生命在审美中自由地舒展。这条路柔软，却并不容易。",
    },
  };

  /* ---------- 屏幕 ---------- */

  function isEmpty(state) {
    const hasAchievement = achievementList(state).some(function (item) {
      return item.unlocked;
    });
    return !state.quotes.length && !state.endingsSeen.length && !hasAchievement;
  }

  function renderHead(state) {
    const head = dom.el("div", "relics-screen__head");
    head.appendChild(dom.el("p", "kicker", "RELIQUARY"));
    head.appendChild(dom.el("h2", "relics-screen__title", "藏卷阁"));
    head.appendChild(dom.el("p", "relics-screen__hint", isEmpty(state)
      ? "匣中尚空。走过几道门，句子、判词与成就自会留在这里。"
      : "收下的句子、读到的判词与一路的成就，都存放在这只木匣里。"));
    return head;
  }

  function renderFoot() {
    const foot = dom.el("div", "relics-foot");
    foot.appendChild(dom.button("返回书房", "btn btn--ghost", function () {
      SY.router.go("desk");
    }));
    foot.appendChild(dom.el("span", "muted", "木匣里的旧物，会随你读过的每一卷增多。"));
    return foot;
  }

  function render() {
    const state = SY.state.current();
    const wrap = dom.el("div", "relics-screen");
    wrap.appendChild(renderHead(state));
    wrap.appendChild(collection(dom.el, state));
    wrap.appendChild(gallery(dom.el, state, null));
    wrap.appendChild(verdictArchive(dom.el, state));
    wrap.appendChild(achievements(dom.el, state));
    wrap.appendChild(renderFoot());
    dom.show(wrap);
  }

  /* ---------- 摘句 ---------- */

  function collection(el, state) {
    const section = el("div", "collection");
    section.appendChild(el("h3", "collection__title", "藏卷阁 · 你在途中收下的句子"));

    if (!state.quotes.length) {
      section.appendChild(el("p", "muted", "此卷尚空。重读一遍，也许会有不同的句子留下。"));
      return section;
    }

    const list = el("ul", "collection__list");
    state.quotes.forEach(function (quote) {
      const item = el("li", "collection__item");
      item.appendChild(document.createTextNode("「" + quote.text + "」"));
      const source = el("small", "", quote.source + " · " + quote.gate);
      item.appendChild(source);
      list.appendChild(item);
    });
    section.appendChild(list);
    return section;
  }

  /* ---------- 结局收集 ---------- */

  /* 十二格：清明与暮色各六。旧存档的裸印记键只点亮清明格。 */
  function gallery(el, state, currentKey) {
    const entries = SY.endings.galleryEntries();
    const seenKeys = state.endingsSeen || [];
    const seenCount = entries.filter(function (entry) {
      return seenKeys.indexOf(entry.key) !== -1;
    }).length;

    const section = el("div", "collection");
    section.appendChild(el("h3", "collection__title",
      "结局收集 · " + seenCount + " / " + entries.length));

    const grid = el("div", "ending-grid");
    entries.forEach(function (entry) {
      const seen = seenKeys.indexOf(entry.key) !== -1;
      const card = el("div", "ending-card ending-card--" + entry.tone +
        (seen ? "" : " ending-card--locked") +
        (entry.key === currentKey ? " ending-card--current" : ""));
      card.appendChild(el("strong", "", seen ? entry.title : "？？？"));
      card.appendChild(el("small", "", seen ? entry.subtitle : "尚未读到的判词"));
      grid.appendChild(card);
    });
    section.appendChild(grid);
    return section;
  }

  /* ---------- 判词对照 ---------- */

  /* 每门最多陈列三次历史判词（忘却规则由 SY.replay.remember 保证）。 */
  function verdictArchive(el, state) {
    const section = el("div", "collection verdict-archive");
    section.appendChild(el("h3", "collection__title", "判词对照 · 每门最近三次"));
    const history = state.verdictHistory || [];
    if (!history.length) {
      section.appendChild(el("p", "muted",
        "木匣中还没有对照的判词。过门之后，可从门录「重演此门」开始。"));
      return section;
    }
    SY.catalog.gates.forEach(function (gate) {
      const entries = history.filter(function (item) {
        return item.gateId === gate.id;
      });
      if (entries.length) {
        section.appendChild(renderGateHistory(el, gate, entries));
      }
    });
    return section;
  }

  function renderGateHistory(el, gate, entries) {
    const block = el("div", "verdict-archive__gate");
    block.appendChild(el("h4", "verdict-archive__book", gate.book));
    entries.forEach(function (entry, index) {
      const item = el("div", "verdict-archive__item");
      item.appendChild(el("p", "verdict-archive__head",
        "第 " + (index + 1) + " 次 · " + entry.title + formatDate(entry.finishedAt)));
      item.appendChild(el("p", "verdict-archive__text", entry.text));
      block.appendChild(item);
    });
    return block;
  }

  function formatDate(finishedAt) {
    const date = new Date(finishedAt);
    /* 防御：存档被手工编辑或将来教师模式导入脏数据时，不产生「NaN 月」文本。 */
    if (isNaN(date.getTime())) {
      return "（日期未知）";
    }
    return "（" + (date.getMonth() + 1) + " 月 " + date.getDate() + " 日）";
  }

  /* ---------- 成就 ---------- */

  function achievementList(state) {
    const doneGates = Object.keys(state.gates).filter(function (id) {
      return state.gates[id].status === "done";
    });
    const allMain = SY.mainGates().every(function (gate) {
      return state.gates[gate.id] && state.gates[gate.id].status === "done";
    });
    return [
      { name: "初入书页", desc: "走过第一道门", unlocked: doneGates.length >= 1 },
      { name: "六门皆过", desc: "读完六部经典", unlocked: allMain },
      { name: "雾中之门", desc: "找到第七扇门", unlocked: Boolean(state.gates.schiller && state.gates.schiller.status === "done") },
      { name: "藏卷十句", desc: "收下十句原文", unlocked: state.quotes.length >= 10 },
      { name: "藏卷十八", desc: "收下十八句原文", unlocked: state.quotes.length >= 18 },
      { name: "六印俱全", desc: "六枚印记均不低于 3", unlocked: SY.catalog.marks.every(function (mark) {
        return (state.marks[mark.id] || 0) >= 3;
      }) },
      { name: "歧路之人", desc: "读出三种不同的结局", unlocked: state.endingsSeen.length >= 3 },
    ];
  }

  function achievements(el, state) {
    const list = achievementList(state);
    const unlocked = list.filter(function (item) {
      return item.unlocked;
    }).length;

    const section = el("div", "collection");
    section.appendChild(el("h3", "collection__title",
      "成就 · " + unlocked + " / " + list.length));

    const ul = el("ul", "achievements");
    list.forEach(function (item) {
      const li = el("li", "achievement" + (item.unlocked ? " achievement--unlocked" : ""));
      li.appendChild(el("span", "achievement__mark", item.unlocked ? "●" : "○"));
      li.appendChild(el("span", "", item.name));
      li.appendChild(el("span", "achievement__desc", item.desc));
      ul.appendChild(li);
    });
    section.appendChild(ul);
    return section;
  }

  screens.relics = {
    render: render,
    collection: collection,
    gallery: gallery,
    achievements: achievements,
    verdictArchive: verdictArchive,
    profiles: PROFILES,
  };
  SY.router.register("relics", screens.relics);
})();
