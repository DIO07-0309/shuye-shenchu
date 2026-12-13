/* ============================================================
   书页深处 · js/screens/study.js
   思想卷轴屏：六枚印记的墨点、思想卡与内化选择。
   ============================================================ */
(function () {
  "use strict";

  const SY = (window.SY = window.SY || {});
  const dom = SY.dom;
  const screens = (SY.screens = SY.screens || {});

  const ORIGINS = {
    desk: "回到书房",
    title: "回到题名",
    map: "回到门录",
  };

  function originOf(params) {
    const from = params && params.from;
    return ORIGINS[from] ? from : "map";
  }

  function render(params) {
    const state = SY.state.current();
    const origin = originOf(params);
    SY.thoughts.sync(state);
    SY.state.save(state);

    const wrap = dom.el("div", "study-screen");
    wrap.appendChild(renderHead());
    wrap.appendChild(renderMarks(state));
    wrap.appendChild(renderActive(state));
    wrap.appendChild(renderCards(state, origin));
    wrap.appendChild(renderFoot(origin));
    dom.show(wrap);
  }

  function renderHead() {
    const head = dom.el("div", "study-screen__head");
    head.appendChild(dom.el("p", "kicker", "THOUGHT SCROLL"));
    head.appendChild(dom.el("h2", "study-screen__title", "思想卷轴"));
    head.appendChild(dom.el("p", "study-screen__hint",
      "印记是你在辩经中留下的墨迹。某枚印记积到五分，会凝成一张思想卡；同时至多内化两张。"));
    return head;
  }

  /* 墨点随印记分值变大，超过上限后不再增长。 */
  function dotSize(value) {
    return 12 + Math.min(value, 12) * 1.6;
  }

  function renderMarks(state) {
    const wrap = dom.el("div", "study-marks");
    SY.catalog.marks.forEach(function (mark) {
      const value = state.marks[mark.id] || 0;
      const item = dom.el("div", "study-mark");
      item.setAttribute("data-mark", mark.id);
      const dot = dom.el("span", "study-mark__dot");
      dot.style.width = dotSize(value) + "px";
      dot.style.height = dotSize(value) + "px";
      item.appendChild(dot);
      item.appendChild(dom.el("span", "study-mark__name", mark.short));
      item.appendChild(dom.el("span", "study-mark__value", String(value)));
      wrap.appendChild(item);
    });
    return wrap;
  }

  function findCard(id) {
    return SY.thoughts.cards().filter(function (card) {
      return card.id === id;
    })[0] || null;
  }

  function renderActive(state) {
    const section = dom.el("div", "study-active");
    section.appendChild(dom.el("p", "study-active__kicker", "内化 · 至多两张"));
    const active = state.thoughts.active.map(findCard).filter(Boolean);
    if (!active.length) {
      section.appendChild(dom.el("p", "study-active__empty", "尚未内化任何思想。"));
      return section;
    }
    const list = dom.el("ul", "study-active__list");
    active.forEach(function (card) {
      list.appendChild(dom.el("li", "study-active__item", card.name));
    });
    section.appendChild(list);
    return section;
  }

  function renderCards(state, origin) {
    const unlockedIds = SY.thoughts.unlocked(state).map(function (card) {
      return card.id;
    });
    const list = dom.el("div", "thought-cards");
    SY.thoughts.cards().forEach(function (card) {
      list.appendChild(renderCard(state, card, unlockedIds, origin));
    });
    return list;
  }

  function renderCard(state, card, unlockedIds, origin) {
    const isUnlocked = unlockedIds.indexOf(card.id) !== -1;
    const isActive = SY.thoughts.hasActive(state, card.id);
    const isFull = !isActive && SY.thoughts.activeCount(state) >= SY.thoughts.MAX_ACTIVE;
    const cardNode = dom.el("article", "thought-card" +
      (isUnlocked ? "" : " thought-card--locked") +
      (isActive ? " thought-card--active" : ""));
    cardNode.setAttribute("data-thought", card.id);

    const head = dom.el("div", "thought-card__head");
    head.appendChild(dom.el("p", "thought-card__mark", markLabel(card)));
    head.appendChild(dom.el("p", "thought-card__threshold",
      isUnlocked ? "已解锁" : progressLabel(state, card)));
    cardNode.appendChild(head);
    cardNode.appendChild(dom.el("h3", "thought-card__name", card.name));
    cardNode.appendChild(dom.el("p", "thought-card__blurb", card.blurb));
    cardNode.appendChild(dom.el("p", "thought-card__effect", "效果 · " + card.effect));

    if (isUnlocked) {
      cardNode.appendChild(renderCardAction(card, isActive, isFull, origin));
    }
    return cardNode;
  }

  function markLabel(card) {
    const mark = SY.markById(card.mark);
    return mark ? mark.short : card.mark;
  }

  function progressLabel(state, card) {
    return "印记 " + (state.marks[card.mark] || 0) + " / " + card.threshold;
  }

  function renderCardAction(card, isActive, isFull, origin) {
    const actions = dom.el("div", "thought-card__actions");
    const button = dom.button(isActive ? "取消内化" : "内化", "btn", function () {
      const state = SY.state.current();
      if (!SY.thoughts.toggle(state, card.id)) {
        return;
      }
      render({ from: origin });
      restoreCardFocus(card.id);
    });
    button.setAttribute("aria-pressed", String(isActive));
    button.disabled = isFull;
    if (isFull) {
      button.title = "至多同时内化两张思想卡";
    }
    actions.appendChild(button);
    return actions;
  }

  /* 重渲染会替换整屏节点：把焦点送回刚切换的卡片，键盘用户不掉回 body。 */
  function restoreCardFocus(cardId) {
    const cards = document.querySelectorAll(".thought-card");
    for (let index = 0; index < cards.length; index += 1) {
      if (cards[index].getAttribute("data-thought") !== cardId) {
        continue;
      }
      const target = cards[index].querySelector("button");
      if (target) {
        target.focus();
      }
      return;
    }
  }

  function renderFoot(origin) {
    const foot = dom.el("div", "study-foot");
    foot.appendChild(dom.button(ORIGINS[origin], "btn btn--ghost", function () {
      SY.router.go(origin);
    }));
    foot.appendChild(dom.el("span", "muted", "卷上的墨迹，会跟着你走进下一道门。"));
    return foot;
  }

  screens.study = { render: render };
  SY.router.register("study", screens.study);
})();
