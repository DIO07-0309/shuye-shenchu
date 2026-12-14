/* ============================================================
   书页深处 · tests/unit/focus.test.js
   焦点陷阱：Tab 在浮层内循环，Escape 留给浮层，释放后归还焦点。
   ============================================================ */
(function () {
  "use strict";

  const SY = window.SY;

  function pressTab(shiftKey) {
    const event = new KeyboardEvent("keydown", {
      key: "Tab",
      shiftKey: shiftKey,
      bubbles: true,
      cancelable: true,
    });
    document.dispatchEvent(event);
    return event;
  }

  function pressEscape() {
    const event = new KeyboardEvent("keydown", {
      key: "Escape",
      bubbles: true,
      cancelable: true,
    });
    document.dispatchEvent(event);
    return event;
  }

  function buildFixture() {
    const opener = document.createElement("button");
    opener.type = "button";
    opener.textContent = "打开者";
    const wrap = document.createElement("div");
    wrap.className = "focus-fixture";
    ["第一项", "中间项", "最后一项"].forEach(function (label) {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = label;
      wrap.appendChild(button);
    });
    document.body.appendChild(opener);
    document.body.appendChild(wrap);
    return {
      opener: opener,
      wrap: wrap,
      first: wrap.children[0],
      middle: wrap.children[1],
      last: wrap.children[2],
    };
  }

  function removeFixture(fixture) {
    fixture.wrap.remove();
    fixture.opener.remove();
  }

  SY.tests.suite("焦点：Tab 在浮层内循环，释放后归还打开者", function () {
    const fixture = buildFixture();
    const release = SY.focus.trap(fixture.wrap, fixture.opener);
    try {
      fixture.opener.focus();
      pressTab(false);
      SY.tests.equal(document.activeElement, fixture.first,
        "焦点在浮层外时 Tab 进入第一项");

      fixture.last.focus();
      const wrapForward = pressTab(false);
      SY.tests.equal(document.activeElement, fixture.first, "末项 Tab 回到首项");
      SY.tests.equal(wrapForward.defaultPrevented, true, "循环时接管默认行为");

      const wrapBackward = pressTab(true);
      SY.tests.equal(document.activeElement, fixture.last, "首项 Shift+Tab 回到末项");
      SY.tests.equal(wrapBackward.defaultPrevented, true, "反向循环时接管默认行为");

      fixture.middle.focus();
      const middleTab = pressTab(false);
      SY.tests.equal(middleTab.defaultPrevented, false, "中间项交给浏览器默认移动");

      const escape = pressEscape();
      SY.tests.equal(escape.defaultPrevented, false, "Escape 留给浮层自己处理");
    } finally {
      release();
      SY.tests.equal(document.activeElement, fixture.opener, "释放后焦点归还打开者");
      removeFixture(fixture);
    }
  });
})();
