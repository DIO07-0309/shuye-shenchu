/* ============================================================
   书页深处 · opening.test.js
   开场过场：会话记忆、减少动态、跳过低与视频失败回退。
   ============================================================ */
(function () {
  "use strict";

  const SY = window.SY;
  const KEY = "shuye-opening-seen";

  function withSession(value, run) {
    let original = null;
    try {
      original = sessionStorage.getItem(KEY);
      if (value === null) {
        sessionStorage.removeItem(KEY);
      } else {
        sessionStorage.setItem(KEY, value);
      }
    } catch (error) {
      original = null;
    }
    try {
      run();
    } finally {
      try {
        if (original === null) {
          sessionStorage.removeItem(KEY);
        } else {
          sessionStorage.setItem(KEY, original);
        }
      } catch (error) {
        /* 存储不可用时忽略。 */
      }
    }
  }

  function withMatchMedia(matches, run) {
    const original = window.matchMedia;
    window.matchMedia = function () {
      return { matches: matches, media: "", addEventListener: function () {}, removeEventListener: function () {} };
    };
    try {
      run();
    } finally {
      window.matchMedia = original;
    }
  }

  SY.tests.suite("开场：已看过则直接进书房", function () {
    withSession("1", function () {
      SY.router.go("opening");
      SY.tests.equal(SY.router.current().name, "desk", "已看过的会话直接进入书房");
    });
  });

  SY.tests.suite("开场：减少动态时跳过", function () {
    withSession(null, function () {
      withMatchMedia(true, function () {
        SY.router.go("opening");
        SY.tests.equal(SY.router.current().name, "desk", "减少动态时不播放开场");
      });
    });
  });

  SY.tests.suite("开场：视频失败时回退书房", function () {
    withSession(null, function () {
      withMatchMedia(false, function () {
        SY.router.go("opening");
        SY.tests.equal(SY.router.current().name, "opening", "首次进入显示开场");
        const video = document.querySelector(".opening__video");
        SY.tests.assert(video, "渲染出视频元素");
        video.dispatchEvent(new Event("error"));
        SY.tests.equal(SY.router.current().name, "desk", "视频失败后进入书房");
      });
    });
  });

  SY.tests.suite("开场：点击跳过进入书房", function () {
    withSession(null, function () {
      withMatchMedia(false, function () {
        SY.router.go("opening");
        document.querySelector(".opening__skip").click();
        SY.tests.equal(SY.router.current().name, "desk", "跳过进入书房");
        SY.tests.equal(sessionStorage.getItem(KEY), "1", "记住本会话已播放");
      });
    });
  });
})();
