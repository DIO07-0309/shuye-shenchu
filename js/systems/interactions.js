/* ============================================================
   书页深处 · js/systems/interactions.js
   签名机制注册表：按类型登记与查询机制。
   机制的实现与纯函数在 js/interactions/ 中，此处只管登记。
   ============================================================ */
(function () {
  "use strict";

  const SY = (window.SY = window.SY || {});
  /* 无原型映射：类型名不会撞上 toString 之类的继承成员。 */
  const registry = Object.create(null);

  function isSpec(spec) {
    return Boolean(spec) && typeof spec.render === "function";
  }

  function register(type, spec) {
    if (typeof type !== "string" || !type || !isSpec(spec)) {
      return;
    }
    registry[type] = spec;
  }

  function get(type) {
    return registry[type] || null;
  }

  function has(type) {
    return Boolean(get(type));
  }

  SY.interactions = {
    register: register,
    get: get,
    has: has,
  };
})();
