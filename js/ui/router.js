/* ============================================================
   书页深处 · js/ui/router.js
   屏幕注册表与切换：维护当前屏幕及其参数。
   ============================================================ */
(function () {
  "use strict";

  const SY = (window.SY = window.SY || {});
  const registry = {};
  let currentScreen = { name: null, params: null };

  function register(name, screen) {
    registry[name] = screen;
  }

  function go(name, params) {
    const screen = registry[name];
    if (!screen || typeof screen.render !== "function") {
      return;
    }
    currentScreen = { name: name, params: params || null };
    screen.render(currentScreen.params);
  }

  /* 返回参数副本：调用方改动返回值不会改到路由内部状态。 */
  function current() {
    return {
      name: currentScreen.name,
      params: currentScreen.params ? Object.assign({}, currentScreen.params) : null,
    };
  }

  SY.router = {
    register: register,
    go: go,
    current: current,
  };
})();
