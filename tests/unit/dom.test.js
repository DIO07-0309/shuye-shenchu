/* ============================================================
   书页深处 · tests/unit/dom.test.js
   DOM 小工具与屏幕路由：元素创建、挂载与参数传递。
   ============================================================ */
(function () {
  "use strict";

  const SY = window.SY;

  SY.tests.suite("DOM 工具：元素、按钮、段落与挂载", function () {
    const node = SY.dom.el("p", "lede", "墨");
    SY.tests.equal(node.tagName, "P", "创建段落");
    SY.tests.equal(node.className, "lede", "设置类名");
    SY.tests.equal(node.textContent, "墨", "设置文本");

    let clicked = false;
    const action = SY.dom.button("确认", "btn", function () {
      clicked = true;
    });
    action.click();
    SY.tests.equal(clicked, true, "按钮绑定点击回调");

    const fragment = SY.dom.paragraphs(["一", "二"], "line");
    SY.tests.equal(fragment.childNodes.length, 2, "生成两段");
    SY.tests.equal(fragment.firstChild.className, "line", "段落带类名");

    SY.dom.show(SY.dom.el("div", "probe-screen"));
    SY.tests.assert(document.querySelector("#app .screen .probe-screen"),
      "挂载到 #app 的屏幕包裹中");
  });

  SY.tests.suite("路由：注册、切换与传参", function () {
    SY.router.register("probe", {
      render: function (params) {
        SY.router.lastParams = params;
      },
    });
    SY.router.go("probe", { id: 3 });
    SY.tests.equal(SY.router.current().name, "probe", "切换屏幕");
    SY.tests.equal(SY.router.lastParams.id, 3, "传递参数");
  });

  SY.tests.suite("路由：current 返回参数副本，外部改动不污染路由", function () {
    SY.router.register("probe-copy", { render: function () {} });
    SY.router.go("probe-copy", { id: 3 });
    const snapshot = SY.router.current();
    snapshot.params.id = 99;
    snapshot.params.injected = true;
    const again = SY.router.current();
    SY.tests.equal(again.params.id, 3, "改动返回值不改变路由内部参数");
    SY.tests.equal("injected" in again.params, false, "返回值不携带外部新增字段");

    SY.router.go("probe-copy");
    SY.tests.equal(SY.router.current().params, null, "无参数时仍为 null");
  });

  SY.tests.suite("路由：门内缺少 gateId 时回到门录", function () {
    SY.router.go("gate");
    SY.tests.equal(SY.router.current().name, "map", "缺少 gateId 落到门录");
    SY.router.go("gate", { gateId: "missing-gate" });
    SY.tests.equal(SY.router.current().name, "map", "未知 gateId 落到门录");
  });

  SY.tests.suite("DOM 工具：缺少 #app 时抛出明确错误", function () {
    const app = document.getElementById("app");
    const parent = app.parentNode;
    const nextSibling = app.nextSibling;
    parent.removeChild(app);
    let caught = null;
    try {
      SY.dom.show(SY.dom.el("div", "orphan-screen"));
    } catch (error) {
      caught = error;
    } finally {
      parent.insertBefore(app, nextSibling);
    }
    SY.tests.assert(caught instanceof Error, "缺少挂载点时应抛出 Error");
    SY.tests.assert(caught.message.indexOf("#app") !== -1, "错误信息应指明 #app");
  });
})();
