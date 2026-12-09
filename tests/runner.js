/* ============================================================
   书页深处 · tests/runner.js
   浏览器内的轻量测试框架：套件注册、断言与运行汇总。
   ============================================================ */
(function () {
  "use strict";

  const SY = (window.SY = window.SY || {});
  const suites = [];

  function suite(name, testFn) {
    suites.push({ name: name, testFn: testFn });
  }

  function assert(condition, message) {
    if (!condition) {
      throw new Error(message || "断言失败：条件为假");
    }
  }

  function describeValue(value) {
    try {
      return JSON.stringify(value);
    } catch (error) {
      return String(value);
    }
  }

  function equal(actual, expected, message) {
    if (actual === expected) {
      return;
    }
    const detail = "actual = " + describeValue(actual) + "，expected = " + describeValue(expected);
    throw new Error(message ? message + "（" + detail + "）" : detail);
  }

  function runOne(entry) {
    try {
      entry.testFn();
      return { suite: entry.name, name: entry.name, ok: true, message: "" };
    } catch (error) {
      const message = error && error.message ? error.message : String(error);
      return { suite: entry.name, name: entry.name, ok: false, message: message };
    }
  }

  function run() {
    const results = suites.map(runOne);
    const passed = results.filter(function (result) {
      return result.ok;
    }).length;
    return { passed: passed, failed: results.length - passed, results: results };
  }

  SY.tests = {
    suite: suite,
    run: run,
    assert: assert,
    equal: equal,
  };
})();
