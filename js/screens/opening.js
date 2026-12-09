/* ============================================================
   书页深处 · opening.js
   开场过场：每个会话只播放一次，可跳过，视频不可用时直接进入书房。
   ============================================================ */
(function () {
  "use strict";

  const SY = window.SY;
  const dom = SY.dom;
  const SESSION_KEY = "shuye-opening-seen";

  function alreadySeen() {
    try {
      return window.sessionStorage.getItem(SESSION_KEY) === "1";
    } catch (error) {
      return false;
    }
  }

  function markSeen() {
    try {
      window.sessionStorage.setItem(SESSION_KEY, "1");
    } catch (error) {
      /* 无痕模式等场景下静默降级。 */
    }
  }

  function reducedMotion() {
    return Boolean(window.matchMedia) &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }

  function goNext() {
    markSeen();
    SY.router.go("desk");
  }

  function buildVideo() {
    const video = dom.el("video", "opening__video");
    video.muted = true;
    video.autoplay = true;
    video.playsInline = true;
    video.poster = "assets/img/opening.webp";
    video.setAttribute("aria-hidden", "true");
    const source = document.createElement("source");
    source.src = "assets/video/opening.mp4";
    source.type = "video/mp4";
    video.appendChild(source);
    video.addEventListener("ended", goNext, { once: true });
    video.addEventListener("error", goNext, { once: true });
    return video;
  }

  function play(video) {
    const attempt = video.play && video.play();
    if (attempt && attempt.catch) {
      attempt.catch(function () {
        /* 自动播放被拦截时保留跳过按钮，由玩家自行继续。 */
      });
    }
  }

  function render() {
    if (alreadySeen() || reducedMotion()) {
      goNext();
      return;
    }

    const wrap = dom.el("div", "opening");
    const video = buildVideo();
    wrap.appendChild(video);
    wrap.appendChild(dom.button("跳过", "opening__skip btn btn--ghost", goNext));
    dom.show(wrap);
    play(video);
  }

  SY.screens = SY.screens || {};
  SY.screens.opening = { render: render };
  SY.router.register("opening", SY.screens.opening);
})();
