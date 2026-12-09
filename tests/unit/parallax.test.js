/* ============================================================
   书页深处 · tests/unit/parallax.test.js
   场景视差：指针换算、CSS 变量、触摸与减少动态降级、门内解绑。
   ============================================================ */
(function () {
  "use strict";

  const SY = window.SY;

  const CENTER_RECT = { left: 0, top: 0, width: 200, height: 100 };

  function withMatchMedia(matches, run) {
    const previous = window.matchMedia;
    window.matchMedia = function (query) {
      return { matches: matches(query), media: query };
    };
    try {
      run();
    } finally {
      window.matchMedia = previous;
    }
  }

  /* 门内测试会切换当前状态并写入存档；存储换成内存，结束后恢复。 */
  function withGate(run) {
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

  function makeRoot() {
    const root = document.createElement("div");
    document.body.appendChild(root);
    root.getBoundingClientRect = function () {
      return CENTER_RECT;
    };
    return root;
  }

  function movePointer(node, clientX, clientY) {
    node.dispatchEvent(new PointerEvent("pointermove", {
      bubbles: true,
      clientX: clientX,
      clientY: clientY,
    }));
  }

  function cssVar(node, name) {
    return Number(node.style.getPropertyValue(name));
  }

  SY.tests.suite("视差：指针偏移是纯函数", function () {
    const rect = { left: 0, top: 0, width: 200, height: 100 };
    SY.tests.equal(SY.parallax.offset(100, 50, rect).px, 0, "中心为零");
    SY.tests.equal(SY.parallax.offset(200, 0, rect).px, 1, "右边缘为一");
    SY.tests.equal(SY.parallax.offset(0, 100, rect).py, 1, "下边缘为一");
    SY.tests.equal(SY.parallax.offset(0, 0, rect).px, -1, "左边缘为负一");
    SY.tests.equal(SY.parallax.offset(0, 0, rect).py, -1, "上边缘为负一");
    SY.tests.equal(SY.parallax.offset(400, -100, rect).px, 1, "越界向右钳制");
    SY.tests.equal(SY.parallax.offset(400, -100, rect).py, -1, "越界向上钳制");
    const shifted = SY.parallax.offset(150, 60, { left: 100, top: 10, width: 100, height: 100 });
    SY.tests.equal(shifted.px, 0, "容器偏移后的中心为零");
    SY.tests.equal(shifted.py, 0, "容器偏移后的中心为零");
  });

  SY.tests.suite("视差：指针移动写入 CSS 变量，解绑后停止", function () {
    withMatchMedia(function () { return false; }, function () {
      const root = makeRoot();
      const detach = SY.parallax.attach(root);
      SY.tests.equal(typeof detach, "function", "attach 返回解绑函数");

      movePointer(root, 200, 100);
      SY.tests.equal(cssVar(root, "--px"), 1, "右边缘 px 为一");
      SY.tests.equal(cssVar(root, "--py"), 1, "下边缘 py 为一");

      movePointer(root, 0, 0);
      SY.tests.equal(cssVar(root, "--px"), -1, "左边缘 px 为负一");
      SY.tests.equal(cssVar(root, "--py"), -1, "上边缘 py 为负一");

      detach();
      movePointer(root, 100, 50);
      SY.tests.equal(cssVar(root, "--px"), -1, "解绑后不再更新");
      root.remove();
    });
  });

  SY.tests.suite("视差：触摸设备不绑定", function () {
    withMatchMedia(function (query) {
      return query.indexOf("(pointer: coarse)") !== -1;
    }, function () {
      const root = makeRoot();
      const detach = SY.parallax.attach(root);
      SY.tests.equal(typeof detach, "function", "仍返回解绑函数");
      movePointer(root, 200, 100);
      SY.tests.equal(root.style.getPropertyValue("--px"), "", "不写入变量");
      detach();
      root.remove();
    });
  });

  SY.tests.suite("视差：减少动态时不绑定", function () {
    withMatchMedia(function (query) {
      return query.indexOf("prefers-reduced-motion") !== -1;
    }, function () {
      const root = makeRoot();
      const detach = SY.parallax.attach(root);
      SY.tests.equal(typeof detach, "function", "仍返回解绑函数");
      movePointer(root, 200, 100);
      SY.tests.equal(root.style.getPropertyValue("--px"), "", "不写入变量");
      detach();
      root.remove();
    });
  });

  SY.tests.suite("视差：门内场景接入，换屏时解绑", function () {
    withGate(function (state) {
      SY.state.gateRecord("iliad", state).status = "done";
      withMatchMedia(function () { return false; }, function () {
        const originalRemove = Element.prototype.removeEventListener;
        let removed = 0;
        Element.prototype.removeEventListener = function (type) {
          if (type === "pointermove") {
            removed += 1;
          }
          return originalRemove.apply(this, arguments);
        };
        try {
          SY.router.go("gate", { gateId: "iliad" });
          SY.tests.assert(query(".gate-banner"), "门内场景已渲染");
          SY.router.go("gate", { gateId: "iliad" });
          SY.tests.assert(removed >= 1, "再次进入先解绑旧监听");
          query(".gate-intro .btn").click();
          SY.tests.equal(SY.router.current().name, "map", "回到门录");
          SY.tests.assert(removed >= 2, "离开门内解绑监听");
        } finally {
          Element.prototype.removeEventListener = originalRemove;
        }
      });
    });
  });
})();
