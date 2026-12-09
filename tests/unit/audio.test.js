/* ============================================================
   书页深处 · tests/unit/audio.test.js
   生成式音乐：音阶纯函数、无 WebAudio 降级与音序器生命周期。
   ============================================================ */
(function () {
  "use strict";

  const SY = window.SY;

  /* 十音音阶：D 小调五声，跨两个八度。 */
  const SCALE = [146.83, 174.61, 196, 220, 261.63, 293.66, 349.23, 392, 440, 523.25];

  /* 假音频上下文：只记录增益包络与停止调用，不真正发声。 */
  function fakeAudioContext() {
    const stops = [];
    const ramps = [];
    function param() {
      return {
        value: 0,
        setValueAtTime: function () {},
        exponentialRampToValueAtTime: function (value, time) {
          ramps.push({ value: value, time: time });
        },
      };
    }
    function node() {
      return {
        connect: function () {},
        disconnect: function () {},
        start: function () {},
        stop: function () {
          stops.push(1);
        },
        frequency: param(),
        gain: param(),
        type: "sine",
      };
    }
    return {
      currentTime: 0,
      state: "running",
      destination: {},
      sampleRate: 44100,
      createGain: node,
      createOscillator: node,
      resume: function () {
        return Promise.resolve();
      },
      stops: stops,
      ramps: ramps,
    };
  }

  /* 换掉全局定时器：记录排程与清除，不真正等待。 */
  function withFakeClock(run) {
    const originalSet = window.setTimeout;
    const originalClear = window.clearTimeout;
    const timers = [];
    const cleared = [];
    let nextId = 1;
    window.setTimeout = function (callback, delay) {
      const timer = { id: nextId, callback: callback, delay: delay };
      nextId += 1;
      timers.push(timer);
      return timer.id;
    };
    window.clearTimeout = function (id) {
      cleared.push(id);
    };
    try {
      run(timers, cleared);
    } finally {
      window.setTimeout = originalSet;
      window.clearTimeout = originalClear;
    }
  }

  /* 用假构造器替换 AudioContext：验证排程，而不真正发声。
     先释放启动时可能已按存档偏好建好的真实上下文，否则 ensureContext
     会一直复用旧上下文，假构造器根本轮不到。 */
  function withFakeAudio(run) {
    const AudioCtor = window.AudioContext;
    const WebkitCtor = window.webkitAudioContext;
    const fake = fakeAudioContext();
    SY.fx.resetAudio();
    window.AudioContext = function () {
      return fake;
    };
    window.webkitAudioContext = undefined;
    try {
      run(fake);
    } finally {
      SY.fx.resetAudio();
      window.AudioContext = AudioCtor;
      window.webkitAudioContext = WebkitCtor;
    }
  }

  /* 逐个执行已排程的回调，收集每次的间隔（毫秒）。 */
  function playSteps(timers, count) {
    const delays = [];
    for (let index = 0; index < count; index += 1) {
      const timer = timers.shift();
      delays.push(timer.delay);
      timer.callback();
    }
    return delays;
  }

  /* 间隔达到“句间呼吸”的长度时，前一句结束；统计每句的音数。 */
  function phraseLengths(delays) {
    const lengths = [];
    let notes = 1;
    delays.forEach(function (delay) {
      if (delay >= 2600) {
        lengths.push(notes);
        notes = 1;
      } else {
        notes += 1;
      }
    });
    return lengths;
  }

  SY.tests.suite("音乐：D 小调五声，十音一循环", function () {
    SCALE.forEach(function (frequency, step) {
      SY.tests.equal(SY.fx.nextNote(step).frequency, frequency,
        "第 " + (step + 1) + " 个音");
    });
    SY.tests.equal(SY.fx.nextNote(0).frequency, 146.83, "第一个音是 D3");
    SY.tests.equal(SY.fx.nextNote(10).frequency, SY.fx.nextNote(0).frequency, "十步一循环");
    SY.tests.equal(SY.fx.nextNote(-1).frequency, SY.fx.nextNote(9).frequency, "负步数回绕");
    SY.tests.assert(SY.fx.nextNote(2).duration > 0, "时值大于零");
  });

  /* 需在页面尚未创建音频上下文时运行：无构造器时开关必须安全降级。 */
  SY.tests.suite("音乐：无 WebAudio 时开关返回 false 且不报错", function () {
    const AudioCtor = window.AudioContext;
    const WebkitCtor = window.webkitAudioContext;
    window.AudioContext = undefined;
    window.webkitAudioContext = undefined;
    try {
      SY.tests.equal(SY.fx.toggleSound(), false, "开关返回 false");
      SY.tests.equal(SY.fx.isSoundOn(), false, "保持关闭");
    } finally {
      window.AudioContext = AudioCtor;
      window.webkitAudioContext = WebkitCtor;
    }
  });

  SY.tests.suite("音乐：音序器按乐句排程，关闭时清空", function () {
    withFakeClock(function (timers, cleared) {
      withFakeAudio(function (fake) {
        SY.tests.equal(SY.fx.toggleSound(), true, "开启音乐");
        try {
          SY.tests.equal(timers.length, 1, "开启后立即排下第一个音");

          const delays = playSteps(timers, 24);
          delays.forEach(function (delay) {
            SY.tests.assert(delay >= 1600 && delay <= 3200, "音符间隔在 1.6–3.2 秒之间");
          });
          phraseLengths(delays).forEach(function (length) {
            SY.tests.assert(length >= 3 && length <= 5, "每句 3–5 个音");
          });

          const peak = Math.max.apply(null, fake.ramps.map(function (ramp) {
            return ramp.value;
          }));
          SY.tests.assert(peak <= 0.02, "音量不超过 0.02");

          const times = fake.ramps.map(function (ramp) {
            return ramp.time;
          });
          SY.tests.assert(Math.min.apply(null, times) <= 0.1, "起音短促");
          SY.tests.assert(Math.max.apply(null, times) >= 2, "衰减悠长");

          const stopsBefore = fake.stops.length;
          const pending = timers[0].id;
          SY.tests.equal(SY.fx.toggleSound(), false, "关闭音乐");
          SY.tests.assert(cleared.indexOf(pending) !== -1, "清除已排程的定时器");
          SY.tests.assert(fake.stops.length > stopsBefore, "停止已排程的音");
          SY.tests.equal(SY.fx.isSoundOn(), false, "状态为关");
        } finally {
          /* 断言失败时也要关掉声音，免得假上下文影响后续套件。 */
          if (SY.fx.isSoundOn()) {
            SY.fx.toggleSound();
          }
        }
      });
    });
  });
})();
