/* ============================================================
   书页深处 · js/screens/desk.js
   书房 hub：桌面四物（门录、卷轴、藏卷阁、设置）与设置浮层。
   ============================================================ */
(function () {
  "use strict";

  const SY = window.SY;
  const dom = SY.dom;
  const screens = (SY.screens = SY.screens || {});

  const DESK_ITEMS = [
    { action: "map", number: "1", name: "古卷", hint: "门录" },
    { action: "study", number: "2", name: "卷轴", hint: "思想" },
    { action: "relics", number: "3", name: "木匣", hint: "藏卷阁" },
    { action: "settings", number: "4", name: "油灯", hint: "设置" },
  ];

  /* 设置浮层的焦点陷阱释放函数：关闭时解绑并把焦点还给打开者。 */
  let releaseSettingsTrap = null;

  /* ---------- 书房屏幕 ---------- */

  function render() {
    const state = SY.state.current();
    const wrap = dom.el("div", "desk-screen");
    wrap.appendChild(renderHead());
    wrap.appendChild(renderStage());
    wrap.appendChild(renderFoot(state));
    dom.show(wrap);
  }

  function renderHead() {
    const head = dom.el("div", "desk-screen__head");
    head.appendChild(dom.el("p", "kicker", "THE STUDY"));
    head.appendChild(dom.el("h2", "desk-screen__title", "书房"));
    head.appendChild(dom.el("p", "desk-screen__hint",
      "灯还亮着。桌上的四样旧物，各自通向一段路。"));
    return head;
  }

  function renderStage() {
    const stage = dom.el("div", "desk-stage");
    const map = dom.el("div", "desk-map");
    map.innerHTML = deskDrawing();
    stage.appendChild(map);
    const actions = dom.el("div", "desk-actions");
    DESK_ITEMS.forEach(function (item) {
      actions.appendChild(renderAction(item));
    });
    stage.appendChild(actions);
    return stage;
  }

  function renderAction(item) {
    const button = dom.el("button", "desk__action desk__action--" + item.action);
    button.type = "button";
    button.setAttribute("aria-label", item.number + " " + item.name + " · " + item.hint);
    button.appendChild(dom.el("span", "desk__number", item.number));
    button.appendChild(dom.el("span", "desk__label", item.name));
    button.appendChild(dom.el("span", "desk__hint", item.hint));
    button.addEventListener("click", function () {
      goTo(item.action);
    });
    return button;
  }

  function goTo(action) {
    if (action === "settings") {
      openSettings();
    } else if (action === "study") {
      SY.router.go("study", { from: "desk" });
    } else {
      SY.router.go(action);
    }
  }

  function renderFoot(state) {
    const foot = dom.el("div", "desk-foot");
    foot.appendChild(dom.el("p", "desk-foot__hint", "按 1–4 也可触碰桌上的旧物。"));
    const done = SY.gates.completedMainCount(state);
    foot.appendChild(dom.el("p", "desk-foot__progress",
      "门录 · 已过 " + done + " / " + SY.mainGates().length +
      " · 藏卷 " + state.quotes.length + " 句"));
    return foot;
  }

  /* ---------- 书桌俯视图（纯 SVG） ---------- */

  function deskDrawing() {
    return '<svg class="desk-map__svg" viewBox="0 0 640 400" role="img" ' +
      'aria-label="书桌俯视图：古卷、卷轴、木匣与油灯">' +
      "<defs>" + deskGradients() + "</defs>" +
      deskTabletop() + deskScroll() + deskStudy() + deskBox() + deskLamp() +
      "</svg>";
  }

  function deskGradients() {
    return '<radialGradient id="desk-lamp-glow" cx="50%" cy="50%" r="50%">' +
      '<stop offset="0%" stop-color="var(--gold)" stop-opacity="0.5"/>' +
      '<stop offset="70%" stop-color="var(--gold)" stop-opacity="0.12"/>' +
      '<stop offset="100%" stop-color="var(--gold)" stop-opacity="0"/>' +
      "</radialGradient>" +
      '<linearGradient id="desk-wood" x1="0" y1="0" x2="0" y2="1">' +
      '<stop offset="0%" stop-color="var(--paper)"/>' +
      '<stop offset="100%" stop-color="var(--paper-deep)"/>' +
      "</linearGradient>";
  }

  function deskTabletop() {
    return '<rect x="14" y="14" width="612" height="372" rx="10" ' +
      'fill="url(#desk-wood)" stroke="var(--ink-soft)" stroke-width="1.6"/>' +
      '<g stroke="var(--ink-faint)" stroke-width="0.8" fill="none" opacity="0.28">' +
      '<path d="M40,96 C180,88 300,104 600,92"/>' +
      '<path d="M40,210 C200,202 380,218 600,206"/>' +
      '<path d="M40,324 C190,316 400,332 600,320"/>' +
      "</g>";
  }

  function deskScroll() {
    return '<g transform="translate(64,56)">' +
      '<rect x="-10" y="-8" width="12" height="118" rx="6" ' +
      'fill="var(--paper-deep)" stroke="var(--ink-soft)"/>' +
      '<rect x="176" y="-8" width="12" height="118" rx="6" ' +
      'fill="var(--paper-deep)" stroke="var(--ink-soft)"/>' +
      '<rect x="0" y="0" width="178" height="102" rx="4" ' +
      'fill="var(--paper)" stroke="var(--ink-soft)" stroke-width="1.2"/>' +
      '<g stroke="var(--ink-faint)" stroke-width="1" opacity="0.55">' +
      '<path d="M20,24 H154"/><path d="M20,42 H142"/>' +
      '<path d="M20,60 H154"/><path d="M20,78 H120"/>' +
      "</g>" +
      '<circle cx="150" cy="82" r="10" fill="none" stroke="var(--vermilion)" ' +
      'stroke-width="1.4" opacity="0.8"/>' +
      "</g>";
  }

  function deskStudy() {
    return '<g transform="translate(466,46)">' +
      '<rect x="-8" y="-10" width="86" height="16" rx="8" ' +
      'fill="var(--paper-deep)" stroke="var(--ink-soft)"/>' +
      '<rect x="-8" y="132" width="86" height="16" rx="8" ' +
      'fill="var(--paper-deep)" stroke="var(--ink-soft)"/>' +
      '<rect x="0" y="0" width="70" height="138" rx="5" ' +
      'fill="var(--paper)" stroke="var(--ink-soft)" stroke-width="1.2"/>' +
      '<g stroke="var(--ink-faint)" stroke-width="1" opacity="0.55">' +
      '<path d="M20,16 V122"/><path d="M35,16 V108"/><path d="M50,16 V122"/>' +
      "</g>" +
      '<circle cx="35" cy="70" r="22" fill="none" stroke="var(--vermilion)" ' +
      'stroke-width="1.2" stroke-dasharray="4 4" opacity="0.7"/>' +
      "</g>";
  }

  function deskBox() {
    return '<g transform="translate(76,252)">' +
      '<rect x="0" y="18" width="156" height="92" rx="5" ' +
      'fill="var(--paper-deep)" stroke="var(--ink-soft)" stroke-width="1.3"/>' +
      '<rect x="-8" y="0" width="172" height="34" rx="4" ' +
      'fill="var(--paper)" stroke="var(--ink-soft)" stroke-width="1.3"/>' +
      '<path d="M0,70 H156" stroke="var(--ink-faint)" opacity="0.4"/>' +
      '<rect x="66" y="32" width="24" height="26" rx="3" ' +
      'fill="var(--gold)" opacity="0.75" stroke="var(--ink-soft)"/>' +
      '<circle cx="78" cy="44" r="3" fill="var(--ink)"/>' +
      "</g>";
  }

  function deskLamp() {
    return '<g transform="translate(462,262)">' +
      '<circle cx="56" cy="46" r="72" fill="url(#desk-lamp-glow)"/>' +
      '<ellipse cx="56" cy="96" rx="64" ry="12" fill="var(--ink)" opacity="0.12"/>' +
      '<path d="M18,92 Q56,108 94,92 L84,68 H28 Z" fill="var(--gold)" ' +
      'opacity="0.7" stroke="var(--ink-soft)" stroke-width="1.2"/>' +
      '<path d="M56,68 C46,58 48,44 56,32 C64,44 66,58 56,68 Z" ' +
      'fill="var(--vermilion)" opacity="0.85"/>' +
      '<path d="M56,46 C52,42 53,37 56,33 C59,37 60,42 56,46 Z" ' +
      'fill="var(--paper)" opacity="0.9"/>' +
      "</g>";
  }

  /* ---------- 设置浮层 ---------- */

  function openSettings() {
    if (document.querySelector(".settings-backdrop")) {
      return;
    }
    const opener = document.activeElement;
    const backdrop = dom.el("div", "settings-backdrop");
    const panel = buildSettingsPanel();
    backdrop.appendChild(panel);
    backdrop.addEventListener("click", function (event) {
      if (event.target === backdrop) {
        closeSettings();
      }
    });
    document.body.appendChild(backdrop);
    document.addEventListener("keydown", handleSettingsKey);
    releaseSettingsTrap = SY.focus.trap(panel, opener);
    SY.sound.sync();
    const first = panel.querySelector("button");
    if (first) {
      first.focus();
    }
  }

  function closeSettings() {
    const backdrop = document.querySelector(".settings-backdrop");
    if (!backdrop) {
      return;
    }
    backdrop.remove();
    document.removeEventListener("keydown", handleSettingsKey);
    if (releaseSettingsTrap) {
      releaseSettingsTrap();
      releaseSettingsTrap = null;
    }
  }

  /* 浮层打开时由它自己接管 Esc；书房全局键盘会主动让路。 */
  function handleSettingsKey(event) {
    if (event.key === "Escape") {
      event.preventDefault();
      closeSettings();
    }
  }

  function buildSettingsPanel() {
    const panel = dom.el("div", "settings-panel");
    panel.setAttribute("role", "dialog");
    panel.setAttribute("aria-modal", "true");
    panel.setAttribute("aria-label", "设置");
    panel.appendChild(dom.el("h3", "settings-panel__title", "设置"));
    panel.appendChild(dom.el("p", "settings-panel__hint", "灯下的小事：声音、说明与来处。"));
    panel.appendChild(settingsList());
    const actions = dom.el("div", "settings-panel__actions");
    actions.appendChild(dom.button("回到书桌", "btn btn--ghost", closeSettings));
    panel.appendChild(actions);
    return panel;
  }

  function settingsList() {
    const list = dom.el("div", "settings-list");
    list.appendChild(soundOption());
    list.appendChild(settingsOption("玩法说明", "重读书房的规矩", openHelp));
    list.appendChild(settingsOption("关于本卷", "版本与制作", openAbout));
    list.appendChild(settingsOption("重新开始", "抹去进度，从头读起", restart,
      "settings-option--danger"));
    return list;
  }

  function soundOption() {
    const button = dom.el("button", "settings-option");
    button.type = "button";
    button.setAttribute("data-sound-toggle", "");
    button.appendChild(dom.el("span", "settings-option__name", "声音"));
    button.appendChild(dom.el("span", "settings-option__desc", "缓慢音阶与钟声"));
    const value = dom.el("span", "settings-option__value");
    value.setAttribute("data-sound-value", "");
    button.appendChild(value);
    button.addEventListener("click", function () {
      SY.sound.toggle(SY.state.current());
    });
    return button;
  }

  function settingsOption(name, desc, handler, extraClass) {
    const button = dom.el("button", "settings-option" + (extraClass ? " " + extraClass : ""));
    button.type = "button";
    button.appendChild(dom.el("span", "settings-option__name", name));
    button.appendChild(dom.el("span", "settings-option__desc", desc));
    button.appendChild(dom.el("span", "settings-option__value", "›"));
    button.addEventListener("click", handler);
    return button;
  }

  function openHelp() {
    closeSettings();
    SY.screens.help.open();
  }

  function openAbout() {
    closeSettings();
    SY.router.go("title");
  }

  /* 重开只抹去进度；声音等偏好由 SY.state.reset 保留。 */
  function restart() {
    if (!window.confirm("重新开始会抹去当前进度、藏卷与结局收集，确定吗？")) {
      return;
    }
    SY.state.reset();
    closeSettings();
    SY.router.go("desk");
  }

  /* ---------- 键盘 ---------- */

  /* 只在书房生效，且模块只在载入时绑定一次，反复进入不会叠加监听。 */
  function handleDeskKey(event) {
    if (SY.router.current().name !== "desk" || event.defaultPrevented) {
      return;
    }
    if (document.querySelector(".settings-backdrop, .help-backdrop")) {
      return;
    }
    /* 带修饰键的组合留给浏览器（Ctrl+L、Alt+左 等），不吞快捷键。 */
    if (event.ctrlKey || event.metaKey || event.altKey) {
      return;
    }
    if (!/^[1-4]$/.test(event.key)) {
      return;
    }
    const actions = document.querySelectorAll(".desk__action");
    const target = actions[Number(event.key) - 1];
    if (target) {
      target.click();
      event.preventDefault();
    }
  }

  document.addEventListener("keydown", handleDeskKey);

  screens.desk = { render: render };
  SY.router.register("desk", screens.desk);
})();
