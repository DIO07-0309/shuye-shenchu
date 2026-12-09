/* ============================================================
   书页深处 · main.js
   启动入口：加载古卷、点亮氛围、接上键盘，然后打开题名屏。
   ============================================================ */
(function () {
  "use strict";

  const SY = (window.SY = window.SY || {});

  function isTypingTarget(node) {
    const tag = node && node.tagName;
    return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT";
  }

  function selectChoiceByNumber(event) {
    const choices = Array.prototype.slice.call(document.querySelectorAll(".choice, .topic, .stake-option"));
    if (!choices.length || !/^[1-9]$/.test(event.key)) {
      return false;
    }
    const target = choices[Number(event.key) - 1];
    if (target) {
      target.click();
      event.preventDefault();
    }
    return true;
  }

  function continuePrimary(event) {
    const onButton = event.target && event.target.tagName === "BUTTON";
    const primary = document.querySelector(".verdict__actions .btn, .gate-intro .btn, .topics__proceed, .stake__proceed");
    if (primary && !onButton) {
      primary.click();
      event.preventDefault();
    }
  }

  function handleKey(event) {
    if (event.defaultPrevented || isTypingTarget(event.target)) {
      return;
    }
    /* 说明浮层打开时，键盘交给浮层自己处理（Esc 关闭、焦点归还）。 */
    if (document.querySelector(".help-backdrop")) {
      return;
    }
    if (selectChoiceByNumber(event)) {
      return;
    }
    if (event.key === "Enter" || event.key === " ") {
      continuePrimary(event);
    }
  }

  function describeSoundToggle(toggle) {
    const enabled = SY.fx.isSoundOn();
    toggle.title = enabled ? "关闭生成式音乐" : "开启生成式音乐";
    toggle.setAttribute("aria-label", toggle.title);
  }

  function wireSoundToggle() {
    const toggle = document.getElementById("sound-toggle");
    if (!toggle) {
      return;
    }
    toggle.addEventListener("click", function () {
      SY.sound.toggle(SY.state.current());
      describeSoundToggle(toggle);
    });
    describeSoundToggle(toggle);
  }

  function boot() {
    SY.state.load();
    SY.sound.apply(SY.state.current());
    SY.fx.startDust(document.getElementById("dust"));
    wireSoundToggle();
    document.addEventListener("keydown", handleKey);
    SY.router.go("desk");
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
