/* ============================================================
   书页深处 · js/ui/sound.js
   声音偏好：同步 WebAudio 开关、存档与页面上所有开关按钮。
   ============================================================ */
(function () {
  "use strict";

  const SY = (window.SY = window.SY || {});

  function savedPreference(state) {
    return Boolean(state && state.settings && state.settings.sound);
  }

  function describe(button, enabled) {
    button.setAttribute("aria-pressed", String(enabled));
    const value = button.querySelector("[data-sound-value]");
    if (value) {
      value.textContent = enabled ? "开" : "关";
    } else {
      button.textContent = enabled ? "声" : "静";
    }
  }

  function sync() {
    const enabled = SY.fx.isSoundOn();
    Array.prototype.forEach.call(
      document.querySelectorAll("#sound-toggle, [data-sound-toggle]"),
      function (button) {
        describe(button, enabled);
      }
    );
  }

  /* 启动时把存档里的偏好应用到 WebAudio；浏览器不支持时静默保持关闭。 */
  function apply(state) {
    if (savedPreference(state) !== SY.fx.isSoundOn()) {
      SY.fx.toggleSound();
    }
    sync();
  }

  /* 点击开关：翻转声音，把实际结果写回存档并同步所有按钮。 */
  function toggle(state) {
    const enabled = SY.fx.toggleSound();
    if (state && state.settings) {
      state.settings.sound = enabled;
      SY.state.save(state);
    }
    sync();
    return enabled;
  }

  SY.sound = { apply: apply, toggle: toggle, sync: sync };
})();
