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

  /* 卷末灯色：同伴关系三档各一句，语气随档位冷热。 */
  const LAMP_LINES = {
    warm: "灯芯正亮。菲洛斯仍在你身侧，陪你读完最后一页。",
    neutral: "灯火平稳。菲洛斯不远不近地坐着，像一页还没翻过去的光。",
    cold: "灯影已退到墙角。菲洛斯退回灯影里，只留一盏安静的余火。",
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
    const relics = SY.screens.relics;
    const profile = SY.endings.profile(state);
    SY.state.recordEnding(profile.key, state);
    const notes = buildNotes(entries, profile);

    const wrap = el("div", "ending");
    wrap.appendChild(renderHead(el, profile, entries));
    const illustration = endingIllustration(profile.tone);
    if (illustration) {
      wrap.appendChild(dom.bannerImage(illustration, "gate-banner ending-banner"));
    }
    wrap.appendChild(el("p", "ending__text", profile.text));
    wrap.appendChild(el("p", "ending__lamp", lampLine(state)));
    wrap.appendChild(renderRadarSection(el, entries));
    wrap.appendChild(relics.collection(el, state));
    wrap.appendChild(relics.gallery(el, state, profile.key));
    wrap.appendChild(relics.achievements(el, state));
    wrap.appendChild(renderEpilogues(el));
    wrap.appendChild(renderReplayHistory(el));
    wrap.appendChild(el("h3", "collection__title", notesHeading(profile.tone)));
    wrap.appendChild(el("pre", "notes-preview", notes));
    wrap.appendChild(renderActions(el, notes));
    dom.show(wrap);
  }

  /* 暮色优先用暮色插画；资产未配置时回到普通结局插画。 */
  function endingIllustration(tone) {
    if (!SY.assets || !SY.assets.screenImage) {
      return null;
    }
    const dusk = tone === "dusk" ? SY.assets.screenImage("endingDusk") : null;
    return dusk || SY.assets.screenImage("ending");
  }

  function notesHeading(tone) {
    return "你的读书笔记 · 「" + (tone === "dusk" ? "暮色" : "清明") + "」（可导出）";
  }

  /* 卷末灯色：只依据传入状态里的同伴关系档位。 */
  function lampLine(state) {
    const bond = state && state.companion ? state.companion.bond : 0;
    return LAMP_LINES[SY.bonds.tier(bond)];
  }

  /* 第二印记与最高印记相差不超过两分时，回到一页提示。
     并列零分不算：那只是还没有任何印记。 */
  function secondInk(entries) {
    if (!entries || entries.length < 2) {
      return null;
    }
    const first = entries[0];
    const second = entries[1];
    if (second.value <= 0 || first.value - second.value > 2) {
      return null;
    }
    return { mark: second.mark, value: second.value };
  }

  function renderHead(el, profile, entries) {
    const head = el("div", "ending__head");
    head.appendChild(el("p", "ending__kicker", "FINIS · 合卷"));
    head.appendChild(renderTitleRow(el, profile.title, profile.tone));
    const second = secondInk(entries);
    if (second) {
      head.appendChild(el("p", "ending__dual-ink",
        "你同时靠近「" + second.mark.name + "」（" + second.value + "）"));
    }
    head.appendChild(el("p", "ending__subtitle", profile.subtitle));
    return head;
  }

  /* 结局标题与朱印并排；印章取标题里的关键字。暮色改用墨色。 */
  function renderTitleRow(el, title, tone) {
    const row = el("div", "ending__heading");
    row.appendChild(el("h2", "ending__title", title));
    if (SY.seals) {
      const seal = SY.seals.forTitle(title);
      if (tone === "dusk") {
        seal.classList.add("seal-badge--dusk");
      }
      row.appendChild(seal);
    }
    return row;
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
    const cards = SY.thoughts.unlocked(state);
    const picker = dom.el("div", "carry-picker");
    picker.appendChild(dom.el("p", "carry-picker__label", "再读一卷 · 可带一张思想卡"));
    picker.appendChild(renderCarryOptions(cards, defaultCarry(state, cards)));
    picker.appendChild(dom.button("再读一卷", "btn btn--ghost", function () {
      beginNextRun(readCarry(picker));
    }));
    actions.appendChild(picker);
  }

  /* 默认带本周目最先内化的卡；它若已不可携带，就默认空手。 */
  function defaultCarry(state, cards) {
    const candidate = carryCandidate(state);
    const known = cards.some(function (card) {
      return card.id === candidate;
    });
    return known ? candidate : null;
  }

  function renderCarryOptions(cards, selected) {
    const row = dom.el("div", "carry-picker__options");
    cards.forEach(function (card) {
      row.appendChild(carryOption(card.id, card.name, card.id === selected));
    });
    row.appendChild(carryOption("", "不带", !selected));
    return row;
  }

  function carryOption(thoughtId, label, selected) {
    const node = dom.el("button", "carry-option" + (selected ? " is-selected" : ""), label);
    node.type = "button";
    node.dataset.thoughtId = thoughtId;
    node.setAttribute("aria-pressed", selected ? "true" : "false");
    node.addEventListener("click", function () {
      selectCarryOption(node);
    });
    return node;
  }

  /* 同组按钮互斥：选中的按下，其余抬起。 */
  function selectCarryOption(node) {
    const options = node.parentNode.querySelectorAll(".carry-option");
    Array.prototype.forEach.call(options, function (other) {
      const isMine = other === node;
      other.classList.toggle("is-selected", isMine);
      other.setAttribute("aria-pressed", isMine ? "true" : "false");
    });
  }

  function readCarry(picker) {
    const chosen = picker.querySelector('.carry-option[aria-pressed="true"]');
    return chosen && chosen.dataset.thoughtId ? chosen.dataset.thoughtId : null;
  }

  function beginNextRun(thoughtId) {
    SY.state.beginNewRun(thoughtId);
    SY.router.go("map");
  }

  function goMap() {
    SY.router.go("map");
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

  /* ---------- 重读记录 ---------- */

  /* 重读判词按门分组：门序取自目录，组内保持历史顺序。
     结局屏与读书笔记共用，避免两处视图走样。 */
  function groupedHistory(state) {
    const history = state.verdictHistory || [];
    return SY.catalog.gates.map(function (gate) {
      const entries = history.filter(function (item) {
        return item.gateId === gate.id;
      });
      return { gate: gate, entries: entries };
    }).filter(function (group) {
      return group.entries.length > 0;
    });
  }

  /* 结局屏上的「重读记录」：紧凑列出每门每次重演的日期与判词。 */
  function renderReplayHistory(el) {
    const section = el("div", "collection replay-history");
    section.appendChild(el("h3", "collection__title", "重读记录"));
    const groups = groupedHistory(SY.state.current());
    if (!groups.length) {
      section.appendChild(el("p", "muted", "尚无重读记录"));
      return section;
    }
    const list = el("ul", "collection__list");
    groups.forEach(function (group) {
      list.appendChild(renderReplayGroup(el, group));
    });
    section.appendChild(list);
    return section;
  }

  function renderReplayGroup(el, group) {
    const item = el("li", "collection__item replay-history__gate");
    item.appendChild(el("strong", "", "第 " + group.gate.order + " 门 · " + group.gate.book));
    group.entries.forEach(function (entry) {
      item.appendChild(el("small", "replay-history__entry",
        formatNoteDate(entry.finishedAt) + " · " + (entry.title || "（无判词）")));
    });
    return item;
  }

  /* ---------- 读书笔记 ---------- */

  function buildNotes(entries, profile) {
    const state = SY.state.current();
    const lines = notesHeader(entries, profile)
      .concat(notesGates(state))
      .concat(notesQuotes(state))
      .concat(notesEpilogues(state))
      .concat(notesReplay(state))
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

  function notesReplay(state) {
    const lines = [];
    lines.push("## 五、重读对照");
    lines.push("");
    const groups = groupedHistory(state);
    if (!groups.length) {
      lines.push("（尚无重读记录）");
      lines.push("");
      return lines;
    }
    groups.forEach(function (group) {
      appendReplayGate(lines, group.gate, group.entries);
    });
    return lines;
  }

  function appendReplayGate(lines, gate, entries) {
    lines.push("### 第 " + gate.order + " 门 · " + gate.book);
    entries.forEach(function (entry) {
      lines.push("- " + formatNoteDate(entry.finishedAt) + " · " +
        (entry.title || "（无判词）") + stakeSuffix(gate, entry));
    });
    lines.push("");
  }

  function stakeSuffix(gate, entry) {
    if (!entry.stakeChoice || !gate.stake) {
      return "";
    }
    const option = gate.stake.options.filter(function (candidate) {
      return candidate.id === entry.stakeChoice;
    })[0];
    return option ? " · 代价抉择：" + option.label : "";
  }

  function formatNoteDate(finishedAt) {
    const date = new Date(finishedAt);
    if (isNaN(date.getTime())) {
      return "（日期未知）";
    }
    return date.getFullYear() + " 年 " + (date.getMonth() + 1) + " 月 " +
      date.getDate() + " 日";
  }

  function notesClosing(profile) {
    const lines = [];
    lines.push("## 六、合卷之思");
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
      SY.router.go("desk");
    }
  }

  SY.ending = { lampLine: lampLine };
  screens.ending = { render: render, secondInk: secondInk };
  SY.router.register("ending", screens.ending);
})();
