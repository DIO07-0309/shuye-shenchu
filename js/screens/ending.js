/* ============================================================
   书页深处 · js/screens/ending.js
   结局：思想谱系雷达图、综合判词、可导出的读书笔记。
   ============================================================ */
(function () {
  "use strict";

  const SY = window.SY;
  const dom = SY.dom;
  const screens = (SY.screens = SY.screens || {});
  const SVG_NS = "http://www.w3.org/2000/svg";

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

  /* ---------- SVG 小工具 ---------- */

  function svgEl(tag, attrs) {
    const node = document.createElementNS(SVG_NS, tag);
    Object.keys(attrs).forEach(function (key) {
      node.setAttribute(key, attrs[key]);
    });
    return node;
  }

  function axisPoint(index, ratio, center, radius, count) {
    const angle = -Math.PI / 2 + (index * 2 * Math.PI) / count;
    return {
      x: center.x + Math.cos(angle) * radius * ratio,
      y: center.y + Math.sin(angle) * radius * ratio,
    };
  }

  function polygonPoints(entries, center, radius, scale) {
    return entries.map(function (entry, index) {
      const ratio = Math.min(1, entry.value / scale);
      const point = axisPoint(index, ratio, center, radius, entries.length);
      return point.x.toFixed(1) + "," + point.y.toFixed(1);
    }).join(" ");
  }

  /* ---------- 雷达图 ---------- */

  function buildRadar(entries) {
    const center = { x: 160, y: 146 };
    const radius = 100;
    const maxValue = Math.max.apply(null, entries.map(function (entry) {
      return entry.value;
    }));
    const svg = svgEl("svg", {
      viewBox: "0 0 320 300",
      class: "radar",
      role: "img",
      "aria-label": "思想谱系雷达图",
    });
    drawRadarGrid(svg, entries, center, radius);
    drawRadarAxes(svg, entries, center, radius);
    svg.appendChild(svgEl("polygon", {
      points: polygonPoints(entries, center, radius, Math.max(4, maxValue)),
      class: "radar__shape",
    }));
    drawRadarLabels(svg, entries, center, radius);
    return svg;
  }

  function drawRadarGrid(svg, entries, center, radius) {
    [0.25, 0.5, 0.75, 1].forEach(function (ratio) {
      const points = entries.map(function (_, index) {
        const point = axisPoint(index, ratio, center, radius, entries.length);
        return point.x.toFixed(1) + "," + point.y.toFixed(1);
      }).join(" ");
      svg.appendChild(svgEl("polygon", { points: points, class: "radar__grid" }));
    });
  }

  function drawRadarAxes(svg, entries, center, radius) {
    entries.forEach(function (_, index) {
      const point = axisPoint(index, 1, center, radius, entries.length);
      svg.appendChild(svgEl("line", {
        x1: center.x,
        y1: center.y,
        x2: point.x.toFixed(1),
        y2: point.y.toFixed(1),
        class: "radar__axis",
      }));
    });
  }

  function drawRadarLabels(svg, entries, center, radius) {
    entries.forEach(function (entry, index) {
      const point = axisPoint(index, 1.2, center, radius, entries.length);
      const anchor = point.x > center.x + 6 ? "start" : point.x < center.x - 6 ? "end" : "middle";
      const label = svgEl("text", {
        x: point.x.toFixed(1),
        y: point.y.toFixed(1),
        "text-anchor": anchor,
        class: "radar__label",
      });
      label.textContent = entry.mark.short;
      svg.appendChild(label);
    });
  }

  /* ---------- 结局屏 ---------- */

  function render() {
    const el = dom.el;
    const state = SY.state.current();
    const entries = SY.marks.entries(state);
    const topId = entries[0].mark.id;
    const profile = PROFILES[topId] || PROFILES.reason;
    SY.state.recordEnding(topId, state);
    const notes = buildNotes(entries, profile);

    const wrap = el("div", "ending");
    wrap.appendChild(renderHead(el, profile));
    wrap.appendChild(el("p", "ending__text", profile.text));
    wrap.appendChild(renderRadarSection(el, entries));
    wrap.appendChild(renderCollection(el));
    wrap.appendChild(renderGallery(el, topId));
    wrap.appendChild(renderAchievements(el));
    wrap.appendChild(renderEpilogues(el));
    wrap.appendChild(el("h3", "collection__title", "你的读书笔记（可导出）"));
    wrap.appendChild(el("pre", "notes-preview", notes));
    wrap.appendChild(renderActions(el, notes));
    dom.show(wrap);
  }

  function renderHead(el, profile) {
    const head = el("div", "ending__head");
    head.appendChild(el("p", "ending__kicker", "FINIS · 合卷"));
    head.appendChild(el("h2", "ending__title", profile.title));
    head.appendChild(el("p", "ending__subtitle", profile.subtitle));
    return head;
  }

  function renderRadarSection(el, entries) {
    const radarWrap = el("div", "radar-wrap");
    radarWrap.appendChild(buildRadar(entries));

    const legend = el("ul", "radar-legend");
    entries.forEach(function (entry) {
      const item = el("li");
      item.appendChild(el("span", "radar-legend__name", entry.mark.name));
      item.appendChild(el("span", "radar-legend__value", String(entry.value)));
      legend.appendChild(item);
    });
    radarWrap.appendChild(legend);
    return radarWrap;
  }

  function renderActions(el, notes) {
    const actions = el("div", "ending__actions");
    actions.appendChild(makeDownloadButton("导出读书笔记 .md", notes));
    actions.appendChild(makeCopyButton("复制笔记", notes));
    actions.appendChild(dom.button("回到门录", "btn btn--ghost", goMap));
    actions.appendChild(dom.button("重新开始", "btn btn--ghost", restart));
    appendNewRun(actions);
    return actions;
  }

  /* 只有走完全部正门，才谈得上“再读一卷”。 */
  function isRunComplete(state) {
    return SY.gates.completedMainCount(state) === SY.mainGates().length;
  }

  /* 本周目内化的第一张卡随你进入下一周目。 */
  function carryCandidate(state) {
    const active = state.thoughts && Array.isArray(state.thoughts.active)
      ? state.thoughts.active : [];
    return active[0] || null;
  }

  function appendNewRun(actions) {
    const state = SY.state.current();
    if (!isRunComplete(state)) {
      return;
    }
    const button = dom.button("再读一卷", "btn btn--ghost", beginNextRun);
    const carried = SY.thoughts.cards().filter(function (card) {
      return card.id === carryCandidate(state);
    })[0];
    if (carried) {
      button.title = "带上「" + carried.name + "」进入下一周目";
    }
    actions.appendChild(button);
  }

  function beginNextRun() {
    SY.state.beginNewRun(carryCandidate(SY.state.current()));
    SY.router.go("map");
  }

  function goMap() {
    SY.router.go("map");
  }

  function renderCollection(el) {
    const state = SY.state.current();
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

  /* ---------- 结局收集与成就 ---------- */

  function renderGallery(el, currentId) {
    const state = SY.state.current();
    const ids = Object.keys(PROFILES);
    const section = el("div", "collection");
    section.appendChild(el("h3", "collection__title",
      "结局收集 · " + state.endingsSeen.length + " / " + ids.length));

    const grid = el("div", "ending-grid");
    ids.forEach(function (id) {
      const profile = PROFILES[id];
      const seen = state.endingsSeen.indexOf(id) !== -1;
      const card = el("div", "ending-card" +
        (seen ? "" : " ending-card--locked") +
        (id === currentId ? " ending-card--current" : ""));
      card.appendChild(el("strong", "", seen ? profile.title : "？？？"));
      card.appendChild(el("small", "", seen ? profile.subtitle : "尚未读到的判词"));
      grid.appendChild(card);
    });
    section.appendChild(grid);
    return section;
  }

  function achievements(state) {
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

  function renderAchievements(el) {
    const state = SY.state.current();
    const list = achievements(state);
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

  /* ---------- 余音 ---------- */

  function renderEpilogues(el) {
    const entries = SY.epilogues.for(SY.state.current());
    const section = el("div", "collection epilogue");
    section.appendChild(el("h3", "collection__title", "余音 · 人物之后"));

    const list = el("ul", "collection__list");
    entries.forEach(function (entry) {
      const item = el("li", "collection__item");
      item.appendChild(el("strong", "", entry.character));
      item.appendChild(document.createTextNode("　" + entry.text));
      list.appendChild(item);
    });
    section.appendChild(list);
    return section;
  }

  /* ---------- 读书笔记 ---------- */

  function buildNotes(entries, profile) {
    const state = SY.state.current();
    const lines = notesHeader(entries, profile)
      .concat(notesGates(state))
      .concat(notesQuotes(state))
      .concat(notesEpilogues(state))
      .concat(notesClosing(profile));
    return lines.join("\n");
  }

  function notesHeader(entries, profile) {
    const lines = [];
    lines.push("# 书页深处 · 我的辩经笔记");
    lines.push("");
    lines.push("姓名：＿＿＿＿＿＿　学号：＿＿＿＿＿＿　小组：＿＿＿＿＿＿");
    lines.push("日期：" + new Date().toLocaleDateString("zh-CN"));
    lines.push("");
    lines.push("> 这份笔记由《书页深处》互动辩经生成：它记录的不是“正确答案”，");
    lines.push("> 而是我在六部经典之间做出的选择，以及这些选择留下的印记。");
    lines.push("");
    lines.push("## 一、思想谱系");
    lines.push("");
    lines.push("综合判词：**" + profile.title + "**（" + profile.subtitle + "）");
    lines.push("");
    entries.forEach(function (entry) {
      lines.push("- " + entry.mark.name + "：" + entry.value);
    });
    lines.push("");
    lines.push("## 二、六门辩经");
    lines.push("");
    return lines;
  }

  function notesGates(state) {
    const lines = [];
    SY.catalog.gates.forEach(function (gate) {
      const record = state.gates[gate.id];
      if (!record || !record.choices.length) {
        return;
      }
      lines.push("### 第 " + gate.order + " 门 · " + gate.book);
      if (record.verdict) {
        lines.push("**判词：**" + record.verdict);
      }
      record.choices.forEach(function (chosen) {
        lines.push("- " + chosen.text);
        if (chosen.note) {
          lines.push("  > " + chosen.note);
        }
      });
      lines.push("");
    });
    return lines;
  }

  function notesQuotes(state) {
    const lines = [];
    lines.push("## 三、藏卷阁");
    lines.push("");
    if (!state.quotes.length) {
      lines.push("（尚无摘句）");
    } else {
      state.quotes.forEach(function (quote) {
        lines.push("> 「" + quote.text + "」");
        lines.push("> —— " + quote.source + "（" + quote.gate + "）");
        lines.push("");
      });
    }
    return lines;
  }

  function notesEpilogues(state) {
    const lines = [];
    lines.push("## 四、卷末余音");
    lines.push("");
    SY.epilogues.for(state).forEach(function (entry) {
      lines.push("- **" + entry.character + "**：" + entry.text);
    });
    lines.push("");
    return lines;
  }

  function notesClosing(profile) {
    const lines = [];
    lines.push("## 五、合卷之思");
    lines.push("");
    lines.push(profile.text);
    lines.push("");
    lines.push("（请在此处补写你自己的感想：哪一场辩经最让你动摇？为什么？）");
    lines.push("");
    return lines;
  }

  function makeDownloadButton(label, content) {
    return dom.button(label, "btn", function () {
      const blob = new Blob([content], { type: "text/markdown;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = "书页深处-辩经笔记.md";
      document.body.appendChild(anchor);
      anchor.click();
      document.body.removeChild(anchor);
      URL.revokeObjectURL(url);
    });
  }

  function makeCopyButton(label, content) {
    return dom.button(label, "btn btn--ghost", function () {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(content);
      }
    });
  }

  function restart() {
    if (window.confirm("重新开始会抹去当前进度、藏卷与结局收集，确定吗？")) {
      SY.state.reset();
      SY.router.go("title");
    }
  }

  screens.ending = { render: render };
  SY.router.register("ending", screens.ending);
})();
