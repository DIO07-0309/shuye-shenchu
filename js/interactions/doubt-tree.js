/* ============================================================
   书页深处 · js/interactions/doubt-tree.js
   笛卡尔 · 怀疑之树：逐条划去经不起怀疑的信念；
   划到最后，只剩“我思”留在枝头发光。
   ============================================================ */
(function () {
  "use strict";

  const SY = (window.SY = window.SY || {});
  const dom = SY.dom;
  const shared = SY.interactionShared;
  const prefersReducedMotion = shared.prefersReducedMotion;
  const isTypingTarget = shared.isTypingTarget;
  const skipMechanism = shared.skipMechanism;
  const CONTINUE_THRESHOLD = 3;

  /* ---------- 纯计算 ---------- */

  function validBranches(branches) {
    return (Array.isArray(branches) ? branches : []).filter(function (branch) {
      return Boolean(branch) && typeof branch.id === "string" && branch.id.length > 0;
    });
  }

  function struckIds(struck) {
    return Array.isArray(struck) ? struck : [];
  }

  function isStruck(branch, struck) {
    return Boolean(branch.strikeable) && struckIds(struck).indexOf(branch.id) !== -1;
  }

  /* 未划掉的枝条：不可划的枝条永远留下；返回值只有 id 与 label。 */
  function remaining(branches, struck) {
    return validBranches(branches).filter(function (branch) {
      return !isStruck(branch, struck);
    }).map(function (branch) {
      return {
        id: branch.id,
        label: typeof branch.label === "string" ? branch.label : "",
      };
    });
  }

  function strikeableTotal(branches) {
    return validBranches(branches).filter(function (branch) {
      return branch.strikeable;
    }).length;
  }

  function strikeableLeft(branches, struck) {
    return validBranches(branches).filter(function (branch) {
      return branch.strikeable && !isStruck(branch, struck);
    }).length;
  }

  /* 至少划掉三条；可划枝条不足三条时，划完即可。 */
  function doubtCanContinue(branches, struck) {
    const total = strikeableTotal(branches);
    if (!total) {
      return false;
    }
    const needed = Math.min(CONTINUE_THRESHOLD, total);
    return total - strikeableLeft(branches, struck) >= needed;
  }

  function sumMarks(branches, struck) {
    const totals = {};
    validBranches(branches).forEach(function (branch) {
      if (!isStruck(branch, struck) || !branch.marks) {
        return;
      }
      Object.keys(branch.marks).forEach(function (markId) {
        if (typeof branch.marks[markId] === "number") {
          totals[markId] = (totals[markId] || 0) + branch.marks[markId];
        }
      });
    });
    return totals;
  }

  /* ---------- 数据校验 ---------- */

  function isBranch(branch) {
    return Boolean(branch) &&
      typeof branch.id === "string" && branch.id.length > 0 &&
      typeof branch.label === "string" && branch.label.length > 0;
  }

  function normalizeBranch(branch) {
    return {
      id: branch.id,
      label: branch.label,
      detail: typeof branch.detail === "string" ? branch.detail : "",
      strikeable: branch.strikeable === true,
      marks: branch.marks && typeof branch.marks === "object" ? branch.marks : {},
    };
  }

  /* 数据缺字段时不崩溃：返回 null，由 render 直接放行。 */
  function normalize(raw) {
    if (!raw || !Array.isArray(raw.branches)) {
      return null;
    }
    const branches = raw.branches.filter(isBranch).map(normalizeBranch);
    if (!branches.length || branches.length !== raw.branches.length) {
      return null;
    }
    const hasStrikeable = branches.some(function (branch) {
      return branch.strikeable;
    });
    return hasStrikeable ? { branches: branches } : null;
  }

  /* ---------- 渲染 ---------- */

  function toChineseIndex(index) {
    return ["一", "二", "三", "四", "五", "六"][index] || String(index + 1);
  }

  /* 枝条 id 进 HTML id 前先收敛成安全字符，避免空格等破坏选择器。 */
  function detailIdFor(branchId) {
    return "doubt-detail-" + branchId.replace(/[^A-Za-z0-9_-]/g, "-");
  }

  function buildBranch(branch, index) {
    const className = "doubt-branch" + (branch.strikeable ? "" : " doubt-branch--cogito");
    const item = dom.el("li", className);
    item.setAttribute("data-branch-id", branch.id);
    const detailId = detailIdFor(branch.id);
    const button = dom.el("button", "doubt-branch__button");
    button.type = "button";
    button.setAttribute("data-branch-id", branch.id);
    if (branch.strikeable) {
      button.setAttribute("aria-pressed", "false");
    } else {
      button.setAttribute("aria-expanded", "false");
      button.setAttribute("aria-controls", detailId);
    }
    button.appendChild(dom.el("span", "doubt-branch__index", toChineseIndex(index)));
    const body = dom.el("span", "doubt-branch__body");
    body.appendChild(dom.el("span", "doubt-branch__label", branch.label));
    body.appendChild(dom.el("span", "doubt-branch__state",
      branch.strikeable ? "可划去" : "划不掉"));
    button.appendChild(body);
    const detail = dom.el("p", "doubt-branch__detail", branch.detail);
    detail.id = detailId;
    detail.hidden = true;
    item.appendChild(button);
    item.appendChild(detail);
    return {
      branch: branch,
      item: item,
      button: button,
      detail: detail,
      state: button.querySelector(".doubt-branch__state"),
    };
  }

  function buildView(container, data) {
    const root = dom.el("div",
      "doubt-tree" + (prefersReducedMotion() ? " doubt-tree--instant" : ""));
    const trunk = dom.el("div", "doubt-tree__trunk");
    trunk.appendChild(dom.el("p", "doubt-tree__kicker", "怀疑之树"));
    trunk.appendChild(dom.el("p", "doubt-tree__note", "每一条枝条，都是一条你曾经相信的路。"));
    const list = dom.el("ul", "doubt-tree__branches");
    const entries = data.branches.map(function (branch, index) {
      const entry = buildBranch(branch, index);
      list.appendChild(entry.item);
      return entry;
    });
    const status = dom.el("p", "doubt-tree__status");
    status.setAttribute("aria-live", "polite");
    const actions = dom.el("div", "doubt-tree__actions");
    const proceed = dom.el("button", "btn doubt-tree__continue", "继续");
    proceed.type = "button";
    proceed.hidden = true;
    actions.appendChild(proceed);
    root.appendChild(trunk);
    root.appendChild(list);
    root.appendChild(dom.el("p", "doubt-tree__keyhint", "数字键划去枝条，Esc 略过。"));
    root.appendChild(status);
    root.appendChild(actions);
    container.appendChild(root);
    return { root: root, entries: entries, status: status, proceed: proceed };
  }

  /* ---------- 状态刷新 ---------- */

  function entryById(view, id) {
    return view.entries.filter(function (entry) {
      return entry.branch.id === id;
    })[0] || null;
  }

  function updateStatus(session) {
    const left = strikeableLeft(session.data.branches, session.struck);
    if (!left) {
      session.view.status.textContent = hasKeptBranch(session.data.branches)
        ? "只剩我思。它在发光。"
        : "可划的枝条都已划去。";
      return;
    }
    const struckCount = strikeableTotal(session.data.branches) - left;
    session.view.status.textContent = struckCount
      ? "已划去 " + struckCount + " 条，还剩 " + left + " 条可划的枝条。"
      : "还有 " + left + " 条可划的枝条。";
  }

  function hasKeptBranch(branches) {
    return validBranches(branches).some(function (branch) {
      return !branch.strikeable;
    });
  }

  function updateGlow(session) {
    const alone = strikeableLeft(session.data.branches, session.struck) === 0;
    session.view.entries.forEach(function (entry) {
      if (!entry.branch.strikeable) {
        entry.item.classList.toggle("is-glowing", alone);
      }
    });
  }

  function updateContinue(session) {
    const allowed = doubtCanContinue(session.data.branches, session.struck);
    const wasHidden = session.view.proceed.hidden;
    session.view.proceed.hidden = !allowed;
    if (allowed) {
      shared.hideSkip();
    }
    if (allowed && wasHidden) {
      session.view.proceed.focus();
    }
  }

  function refresh(session) {
    updateStatus(session);
    updateGlow(session);
    updateContinue(session);
  }

  /* ---------- 划去与结算 ---------- */

  function revealCogito(entry) {
    entry.detail.hidden = false;
    entry.button.setAttribute("aria-expanded", "true");
    entry.item.classList.add("is-revealed");
  }

  function strikeBranch(session, entry) {
    entry.item.classList.add("is-struck");
    entry.button.setAttribute("aria-pressed", "true");
    entry.button.disabled = true;
    entry.state.textContent = "已划去";
    entry.detail.hidden = false;
    session.struck.push(entry.branch.id);
    refresh(session);
  }

  function strike(session, id) {
    if (session.settled) {
      return;
    }
    const entry = entryById(session.view, id);
    if (!entry) {
      return;
    }
    if (!entry.branch.strikeable) {
      revealCogito(entry);
      return;
    }
    if (session.struck.indexOf(id) === -1) {
      strikeBranch(session, entry);
    }
  }

  function struckLabels(session) {
    return session.data.branches.filter(function (branch) {
      return session.struck.indexOf(branch.id) !== -1;
    }).map(function (branch) {
      return branch.label;
    });
  }

  function buildResult(session) {
    const labels = struckLabels(session);
    const survivors = session.data.branches.filter(function (branch) {
      return session.struck.indexOf(branch.id) === -1;
    }).map(function (branch) {
      return branch.label;
    });
    return {
      marks: sumMarks(session.data.branches, session.struck),
      summary: labels.length
        ? "怀疑之树：" + labels.join("、") + "被划去，只剩下" + survivors.join("、") + "。"
        : "怀疑之树：你保留了所有枝条。",
    };
  }

  function settle(session) {
    if (session.settled || !doubtCanContinue(session.data.branches, session.struck)) {
      return;
    }
    session.settled = true;
    session.context.apply(buildResult(session));
    session.detachKeyboard();
    session.done();
  }

  /* ---------- 绑定 ---------- */

  function bindBranches(session) {
    session.view.entries.forEach(function (entry) {
      entry.button.addEventListener("click", function () {
        strike(session, entry.branch.id);
      });
    });
  }

  function bindActions(session) {
    session.view.proceed.addEventListener("click", function () {
      settle(session);
    });
  }

  function handleNumberKey(session, event) {
    const entry = session.view.entries[Number(event.key) - 1];
    if (entry && !entry.button.disabled) {
      entry.button.click();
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
        handleNumberKey(session, event);
      } else if (event.key === "Escape") {
        if (doubtCanContinue(session.data.branches, session.struck)) {
          settle(session);
          event.preventDefault();
        } else {
          skipMechanism(event);
        }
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
      struck: [],
      settled: false,
      detachKeyboard: function () {},
    };
    session.view = buildView(container, data);
    bindBranches(session);
    bindActions(session);
    bindKeyboard(session);
    refresh(session);
  }

  SY.interactions.remaining = remaining;
  SY.interactions.doubtCanContinue = doubtCanContinue;
  SY.interactions.register("doubt-tree", { render: render });
})();
