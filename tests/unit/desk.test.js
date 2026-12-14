/* ============================================================
   书页深处 · tests/unit/desk.test.js
   书房：四物入口、设置浮层、声音偏好与重复进入。
   ============================================================ */
(function () {
  "use strict";

  const SY = window.SY;

  /* 界面测试会切换当前状态并写入存档；存储换成内存，结束后恢复。 */
  function withDesk(run) {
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
      SY.router.go("desk");
      run(state, memory);
    } finally {
      pressKey("Escape");
      SY.state.replace(previousState);
      SY.storage = previousStorage;
    }
  }

  /* 声音测试不依赖真实 WebAudio：替换开关与恢复，记录调用次数。 */
  function withStubSound(run) {
    const originals = {
      toggle: SY.fx.toggleSound,
      isOn: SY.fx.isSoundOn,
      resume: SY.fx.resume,
    };
    const calls = { toggle: 0, resume: 0 };
    let enabled = false;
    SY.fx.isSoundOn = function () {
      return enabled;
    };
    SY.fx.toggleSound = function () {
      calls.toggle += 1;
      enabled = !enabled;
      return enabled;
    };
    SY.fx.resume = function () {
      calls.resume += 1;
    };
    try {
      run({
        calls: calls,
        isEnabled: function () {
          return enabled;
        },
      });
    } finally {
      document.dispatchEvent(new Event("pointerdown", { bubbles: true }));
      SY.fx.toggleSound = originals.toggle;
      SY.fx.isSoundOn = originals.isOn;
      SY.fx.resume = originals.resume;
      SY.sound.sync();
    }
  }

  function query(selector) {
    return document.querySelector(selector);
  }

  function queryAll(selector) {
    return Array.prototype.slice.call(document.querySelectorAll(selector));
  }

  function buttonByText(scope, text) {
    return queryAll(scope + " button").filter(function (node) {
      return node.textContent.indexOf(text) !== -1;
    })[0] || null;
  }

  function pressKey(key, init) {
    document.dispatchEvent(new KeyboardEvent("keydown", Object.assign({
      key: key,
      bubbles: true,
      cancelable: true,
    }, init || {})));
  }

  function openSettings() {
    const lamp = query(".desk__action--settings");
    SY.tests.assert(lamp, "书房应有油灯入口");
    lamp.click();
    return query(".settings-backdrop");
  }

  SY.tests.suite("书房：渲染书桌与四个入口", function () {
    withDesk(function () {
      SY.tests.equal(typeof SY.screens.desk.render, "function", "书房导出 render");
      const actions = queryAll(".desk__action");
      SY.tests.equal(actions.length, 4, "书房四个入口");
      SY.tests.assert(query(".desk-map svg"), "书桌 SVG 已绘制");
      ["古卷", "卷轴", "木匣", "油灯"].forEach(function (name, index) {
        SY.tests.assert(actions[index].textContent.indexOf(name) !== -1,
          "第 " + (index + 1) + " 件是" + name);
        SY.tests.equal(actions[index].querySelector(".desk__number").textContent,
          String(index + 1), name + "带数字键提示");
      });
    });
  });

  SY.tests.suite("书房：四物各通一处", function () {
    withDesk(function () {
      query(".desk__action--map").click();
      SY.tests.equal(SY.router.current().name, "map", "古卷通往门录");
      const backToDesk = buttonByText(".map-screen__foot", "返回书房");
      SY.tests.assert(backToDesk, "门录页脚可返回书房");
      backToDesk.click();
      SY.tests.equal(SY.router.current().name, "desk", "门录返回书房");

      SY.router.go("desk");
      query(".desk__action--study").click();
      SY.tests.equal(SY.router.current().name, "study", "卷轴通往思想卷轴");
      SY.tests.equal(SY.router.current().params.from, "desk", "卷轴记住来处");

      SY.router.go("desk");
      query(".desk__action--relics").click();
      SY.tests.equal(SY.router.current().name, "relics", "木匣通往藏卷阁");

      SY.router.go("desk");
      SY.tests.assert(openSettings(), "油灯打开设置");
      SY.tests.equal(SY.router.current().name, "desk", "设置不离开书房");
    });
  });

  SY.tests.suite("书房：设置里的玩法说明与关于本卷", function () {
    withDesk(function () {
      openSettings();
      buttonByText(".settings-panel", "玩法说明").click();
      SY.tests.assert(query(".help-backdrop"), "打开玩法说明");
      SY.tests.equal(query(".settings-backdrop"), null, "说明打开时收起设置");
      query(".help-panel .btn").click();

      openSettings();
      buttonByText(".settings-panel", "关于本卷").click();
      SY.tests.equal(SY.router.current().name, "title", "关于本卷走题名屏");
      SY.tests.assert(query(".title-screen__epigraph"), "关于本卷展示题记");
      const back = query(".title-screen__actions .btn");
      SY.tests.equal(back.textContent, "返回书房", "关于本卷可返回书房");
      back.click();
      SY.tests.equal(SY.router.current().name, "desk", "返回书房");
    });
  });

  SY.tests.suite("书房：声音开关写入存档并同步两处按钮", function () {
    withDesk(function (state, memory) {
      withStubSound(function () {
        const option = openSettings().querySelector("[data-sound-toggle]");
        option.click();
        SY.tests.equal(state.settings.sound, true, "开声音写进状态");
        SY.tests.equal(query("#sound-toggle").getAttribute("aria-pressed"), "true",
          "卷首按钮同步");
        SY.tests.equal(option.querySelector("[data-sound-value]").textContent, "开",
          "设置按钮显示开");
        SY.tests.assert(memory["shuye-progress-v1"].indexOf('"sound":true') !== -1,
          "偏好写入存档");

        SY.state.load();
        SY.tests.equal(SY.state.current().settings.sound, true, "重新载入后偏好仍在");

        query("#sound-toggle").click();
        SY.tests.equal(SY.state.current().settings.sound, false, "卷首开关也写回状态");
        SY.tests.equal(option.querySelector("[data-sound-value]").textContent, "关",
          "设置按钮同步关闭");
      });
    });
  });

  SY.tests.suite("书房：刷新后首次手势恢复声音而不关闭偏好", function () {
    withDesk(function (state) {
      state.settings.sound = true;
      withStubSound(function (stub) {
        SY.sound.apply(state);
        SY.tests.equal(stub.calls.toggle, 1, "启动时按偏好开启一次");
        SY.tests.equal(stub.isEnabled(), true, "偏好为开");
        SY.tests.equal(stub.calls.resume, 0, "未解锁前不恢复");

        document.dispatchEvent(new Event("pointerdown", { bubbles: true }));
        SY.tests.equal(stub.calls.resume, 1, "第一次手势恢复音频上下文");
        SY.tests.equal(stub.isEnabled(), true, "恢复不关闭声音");
        document.dispatchEvent(new Event("pointerdown", { bubbles: true }));
        SY.tests.equal(stub.calls.resume, 1, "只解锁一次");

        SY.sound.apply(state);
        const masthead = query("#sound-toggle");
        masthead.dispatchEvent(new Event("pointerdown", { bubbles: true }));
        SY.tests.equal(stub.calls.resume, 1, "点开关本身时不提前解锁");
        masthead.click();
        SY.tests.equal(stub.calls.resume, 2, "第一次点开关只解锁");
        SY.tests.equal(stub.isEnabled(), true, "第一次点击不关闭声音");
        SY.tests.equal(state.settings.sound, true, "偏好保持为开");

        masthead.click();
        SY.tests.equal(stub.isEnabled(), false, "第二次点击才关闭");
        SY.tests.equal(state.settings.sound, false, "关闭写回状态");
      });
    });
  });

  SY.tests.suite("书房：存档不可用时设置仍能切换", function () {
    withDesk(function () {
      SY.storage.write = function () {
        throw new Error("存储不可用");
      };
      withStubSound(function () {
        openSettings().querySelector("[data-sound-toggle]").click();
        SY.tests.equal(SY.state.current().settings.sound, true, "内存中的偏好仍然生效");
      });
    });
  });

  SY.tests.suite("书房：无 WebAudio 时声音开关不报错", function () {
    withDesk(function (state) {
      const originalToggle = SY.fx.toggleSound;
      const originalIsOn = SY.fx.isSoundOn;
      SY.fx.toggleSound = function () {
        return false;
      };
      SY.fx.isSoundOn = function () {
        return false;
      };
      try {
        const option = openSettings().querySelector("[data-sound-toggle]");
        option.click();
        SY.tests.equal(state.settings.sound, false, "没有声音时保持关闭");
        SY.tests.equal(option.getAttribute("aria-pressed"), "false", "按钮显示关闭");
        SY.tests.equal(option.querySelector("[data-sound-value]").textContent, "关",
          "文案显示关闭");
      } finally {
        SY.fx.toggleSound = originalToggle;
        SY.fx.isSoundOn = originalIsOn;
        SY.sound.sync();
      }
    });
  });

  SY.tests.suite("书房：重新开始需确认，确认后回到书房", function () {
    withDesk(function (state) {
      state.flags["kept"] = true;
      state.settings.sound = true;
      const originalConfirm = window.confirm;
      try {
        window.confirm = function () {
          return false;
        };
        openSettings();
        buttonByText(".settings-panel", "重新开始").click();
        SY.tests.equal(SY.state.current().flags["kept"], true, "取消时不重置");
        SY.tests.assert(query(".settings-backdrop"), "取消时设置仍开着");

        window.confirm = function () {
          return true;
        };
        buttonByText(".settings-panel", "重新开始").click();
        SY.tests.equal(SY.state.current().flags["kept"], undefined, "确认后重置");
        SY.tests.equal(SY.state.current().settings.sound, true, "重置保留声音偏好");
        SY.tests.equal(query(".settings-backdrop"), null, "重置后收起设置");
        SY.tests.equal(SY.router.current().name, "desk", "重置后留在书房");
      } finally {
        window.confirm = originalConfirm;
      }
    });
  });

  SY.tests.suite("书房：数字键选择四物，Esc 收起设置", function () {
    withDesk(function () {
      pressKey("1");
      SY.tests.equal(SY.router.current().name, "map", "数字键 1 打开古卷");

      SY.router.go("desk");
      pressKey("4");
      SY.tests.assert(query(".settings-backdrop"), "数字键 4 点灯");
      pressKey("1");
      SY.tests.equal(SY.router.current().name, "desk", "设置打开时数字键不穿透");
      pressKey("Escape");
      SY.tests.equal(query(".settings-backdrop"), null, "Esc 收起设置");
    });
  });

  SY.tests.suite("书房：浮层内 Tab 循环，关闭后焦点归还", function () {
    withDesk(function () {
      const lamp = query(".desk__action--settings");
      lamp.focus();
      lamp.click();
      const settingsButtons = queryAll(".settings-panel button");
      SY.tests.assert(settingsButtons.length >= 2, "设置面板应有多个可操作项");
      settingsButtons[settingsButtons.length - 1].focus();
      pressKey("Tab");
      SY.tests.equal(document.activeElement, settingsButtons[0],
        "设置内 Tab 从末项回到首项");
      pressKey("Escape");
      SY.tests.equal(document.activeElement, lamp, "关闭设置后焦点归还油灯");

      lamp.focus();
      lamp.click();
      buttonByText(".settings-panel", "玩法说明").click();
      SY.tests.assert(query(".help-backdrop"), "打开玩法说明");
      const helpButtons = queryAll(".help-panel button");
      helpButtons[0].focus();
      pressKey("Tab", { shiftKey: true });
      SY.tests.equal(document.activeElement, helpButtons[helpButtons.length - 1],
        "说明内 Shift+Tab 从首项回到末项");
      query(".help-panel .btn").click();
      SY.tests.equal(document.activeElement, lamp, "关闭说明后焦点归还");
    });
  });

  SY.tests.suite("书房：重复进入不重复绑定键盘", function () {
    const original = document.addEventListener;
    let bindings = 0;
    SY.router.go("desk");
    document.addEventListener = function (type) {
      if (type === "keydown") {
        bindings += 1;
      }
      return original.apply(this, arguments);
    };
    try {
      SY.router.go("map");
      SY.router.go("desk");
      SY.router.go("map");
      SY.router.go("desk");
    } finally {
      document.addEventListener = original;
    }
    SY.tests.equal(bindings, 0, "来回切换书房不新增键盘监听");
  });
})();
