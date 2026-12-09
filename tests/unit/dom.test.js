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
})();
