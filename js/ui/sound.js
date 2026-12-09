/* ============================================================
   书页深处 · js/ui/sound.js
   声音偏好：同步 WebAudio 开关、存档与页面上所有开关按钮。
   ============================================================ */
(function () {
  "use strict";

  const SY = (window.SY = window.SY || {});

  /* 启动时若偏好为开，浏览器仍会挂起音频：等第一次手势再恢复。 */
  let pendingUnlock = false;

  function savedPreference(state) {
    return Boolean(state && state.settings && state.settings.sound);
  }

  function describe(button, enabled) {
    button.setAttribute("aria-pressed", String(enabled));
    button.title = enabled ? "关闭生成式音乐" : "开启生成式音乐";
    button.setAttribute("aria-label", button.title);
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

  function isSoundControl(node) {
    return Boolean(node && node.closest &&
      node.closest("#sound-toggle, [data-sound-toggle]"));
  }

  function cancelUnlock() {
    pendingUnlock = false;
    document.removeEventListener("pointerdown", unlock, true);
    document.removeEventListener("keydown", unlock, true);
  }

  function releaseUnlock() {
    cancelUnlock();
    SY.fx.resume();
  }

  function unlock(event) {
    if (!pendingUnlock || isSoundControl(event.target)) {
      return;
    }
    releaseUnlock();
  }

  function armUnlock() {
    pendingUnlock = true;
    document.addEventListener("pointerdown", unlock, true);
    document.addEventListener("keydown", unlock, true);
  }

  /* 启动时应用存档里的偏好；若声音已开却被挂起，等一次手势解锁。 */
  function apply(state) {
    const wanted = savedPreference(state);
    if (wanted !== SY.fx.isSoundOn()) {
      SY.fx.toggleSound();
    }
    if (wanted && SY.fx.isSoundOn()) {
      armUnlock();
    } else {
      cancelUnlock();
    }
    sync();
  }

  /* 点击开关：第一次点击只负责解锁，不把刚恢复的声音关掉。 */
  function toggle(state) {
    if (pendingUnlock) {
      releaseUnlock();
      return SY.fx.isSoundOn();
    }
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
