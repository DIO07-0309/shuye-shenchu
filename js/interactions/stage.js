/* ============================================================
   书页深处 · js/interactions/stage.js
   哈姆雷特 · 戏中戏：从三场戏里挑一场上演，试探克劳狄斯。
   三选一：上演即结算，反应与摘句留在台上，落幕后才继续。
   ============================================================ */
(function () {
  "use strict";

  const SY = (window.SY = window.SY || {});
  const dom = SY.dom;
  const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";

  /* ---------- 数据校验 ---------- */

  function isScene(scene) {
    return Boolean(scene) &&
      typeof scene.id === "string" && scene.id.length > 0 &&
      typeof scene.title === "string" && scene.title.length > 0 &&
      typeof scene.reaction === "string" && scene.reaction.length > 0 &&
      typeof scene.flag === "string" && scene.flag.length > 0;
  }

  function normalizeScene(scene) {
    return {
      id: scene.id,
      title: scene.title,
      excerpt: typeof scene.excerpt === "string" ? scene.excerpt : "",
      reaction: scene.reaction,
      flag: scene.flag,
      marks: scene.marks && typeof scene.marks === "object" ? scene.marks : {},
    };
  }

  /* 数据缺字段时不崩溃：返回 null，由 render 直接放行。 */
  function normalize(raw) {
    if (!raw || !Array.isArray(raw.scenes)) {
      return null;
    }
    const scenes = raw.scenes.filter(isScene).map(normalizeScene);
    if (!scenes.length || scenes.length !== raw.scenes.length) {
      return null;
    }
    return { scenes: scenes };
  }

  /* ---------- 渲染 ---------- */

  function prefersReducedMotion() {
    return Boolean(window.matchMedia && window.matchMedia(REDUCED_MOTION).matches);
  }

  function toChineseIndex(index) {
    return ["一", "二", "三", "四", "五", "六"][index] || String(index + 1);
  }

  function buildPlaybill() {
    const bill = dom.el("div", "stage__playbill");
    bill.appendChild(dom.el("p", "stage__kicker", "伶人献艺 · 捕鼠机"));
    bill.appendChild(dom.el("p", "stage__marquee", "今晚的戏单"));
    bill.appendChild(dom.el("p", "stage__note", "只演一场。演什么，决定克劳狄斯露出什么。"));
    return bill;
  }

  function buildSceneButton(scene, index) {
    const button = dom.el("button", "stage-scene");
    button.type = "button";
    button.setAttribute("data-scene-id", scene.id);
    button.setAttribute("aria-pressed", "false");
    button.appendChild(dom.el("span", "stage-scene__index", toChineseIndex(index)));
    const body = dom.el("span", "stage-scene__body");
    body.appendChild(dom.el("span", "stage-scene__title", scene.title));
    if (scene.excerpt) {
      body.appendChild(dom.el("span", "stage-scene__excerpt", scene.excerpt));
    }
    body.appendChild(dom.el("span", "stage-scene__state", "上演此场"));
    button.appendChild(body);
    return button;
  }

  function buildScenes(data) {
    const list = dom.el("ul", "stage__scenes");
    data.scenes.forEach(function (scene, index) {
      const item = dom.el("li");
      item.appendChild(buildSceneButton(scene, index));
      list.appendChild(item);
    });
    return list;
  }

  function buildView(container, data) {
    const root = dom.el("div", "stage" + (prefersReducedMotion() ? " stage--instant" : ""));
    const result = dom.el("div", "stage__result");
    result.setAttribute("aria-live", "polite");
    root.appendChild(buildPlaybill());
    root.appendChild(buildScenes(data));
    root.appendChild(dom.el("p", "stage__keyhint", "数字键挑选戏目，Esc 略过。"));
    root.appendChild(result);
    container.appendChild(root);
    return { root: root, result: result };
  }

  function sceneButtons(view) {
    return Array.prototype.slice.call(view.root.querySelectorAll(".stage-scene"));
  }

  function marksHint(marks) {
    return Object.keys(marks || {}).map(function (markId) {
      const mark = SY.markById(markId);
      return (mark ? mark.short : markId) + " +" + marks[markId];
    }).join(" · ");
  }

  /* ---------- 上演与结算 ---------- */

  function lockCards(view, stagedId) {
    sceneButtons(view).forEach(function (button) {
      const staged = button.getAttribute("data-scene-id") === stagedId;
      button.classList.toggle("is-staged", staged);
      button.setAttribute("aria-pressed", staged ? "true" : "false");
      button.disabled = true;
      const label = button.querySelector(".stage-scene__state");
      if (label) {
        label.textContent = staged ? "已上演" : "今夜不演";
      }
    });
  }

  function showResult(session, scene) {
    const result = session.view.result;
    result.appendChild(dom.el("p", "stage__result-kicker", "戏毕 · 幕落"));
    result.appendChild(dom.el("p", "stage__reaction", scene.reaction));
    const hint = marksHint(scene.marks);
    if (hint) {
      result.appendChild(dom.el("p", "stage__marked", "戏台记下的印记：" + hint));
    }
    result.appendChild(dom.button("收下这场戏 · 继续", "btn stage__continue", function () {
      finish(session);
    }));
    result.classList.add("is-visible");
    const action = result.querySelector(".stage__continue");
    if (action) {
      action.focus();
    }
  }

  /* 一场戏只上演一次：选中即经 context.apply 结算，绝不重复。 */
  function stageScene(session, sceneId) {
    if (session.staged) {
      return;
    }
    const scene = session.data.scenes.filter(function (candidate) {
      return candidate.id === sceneId;
    })[0];
    if (!scene) {
      return;
    }
    session.staged = scene;
    lockCards(session.view, scene.id);
    session.context.apply({
      marks: scene.marks,
      flags: [scene.flag],
      summary: scene.reaction,
    });
    showResult(session, scene);
  }

  function finish(session) {
    if (session.finished) {
      return;
    }
    session.finished = true;
    session.detachKeyboard();
    session.done();
  }

  /* ---------- 键盘 ---------- */

  function isTypingTarget(node) {
    const tag = node && node.tagName;
    return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT";
  }

  function skipMechanism(event) {
    const skip = document.querySelector(".interaction__skip");
    if (skip) {
      skip.click();
      event.preventDefault();
    }
  }

  function bindKeyboard(session) {
    const handler = function (event) {
      if (!document.body.contains(session.view.root)) {
        document.removeEventListener("keydown", handler);
        return;
      }
      if (event.defaultPrevented || isTypingTarget(event.target) ||
          document.querySelector(".help-backdrop")) {
        return;
      }
      if (/^[1-9]$/.test(event.key)) {
        const button = sceneButtons(session.view)[Number(event.key) - 1];
        if (button && !button.disabled) {
          button.click();
          event.preventDefault();
        }
      } else if (event.key === "Escape") {
        skipMechanism(event);
      }
    };
    session.detachKeyboard = function () {
      document.removeEventListener("keydown", handler);
    };
    document.addEventListener("keydown", handler);
    const skip = document.querySelector(".interaction__skip");
    if (skip) {
      skip.addEventListener("click", session.detachKeyboard, { once: true });
    }
  }

  function bindScenes(session) {
    sceneButtons(session.view).forEach(function (button) {
      button.addEventListener("click", function () {
        stageScene(session, button.getAttribute("data-scene-id"));
      });
    });
  }

  /* ---------- 入口 ---------- */

  function render(container, context, done) {
    const data = normalize(context && context.gate && context.gate.interaction);
    if (!data) {
      done();
      return;
    }
    const session = {
      data: data,
      context: context,
      done: done,
      staged: null,
      finished: false,
      detachKeyboard: function () {},
    };
    session.view = buildView(container, data);
    bindScenes(session);
    bindKeyboard(session);
  }

  SY.interactions.register("stage", { render: render });
})();
