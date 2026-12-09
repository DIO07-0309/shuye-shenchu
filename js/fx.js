/* ============================================================
   书页深处 · fx.js
   氛围：浮尘粒子、合成音效与生成式音乐（无外部素材）。
   ============================================================ */
(function () {
  "use strict";

  const SY = (window.SY = window.SY || {});
  const REDUCE_MOTION = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- 浮尘 ---------- */

  let dustRaf = null;

  function sizeCanvas(canvas) {
    const rect = canvas.getBoundingClientRect();
    const ratio = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.max(1, Math.round(rect.width * ratio));
    canvas.height = Math.max(1, Math.round(rect.height * ratio));
    const ctx = canvas.getContext("2d");
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    return { ctx: ctx, width: rect.width, height: rect.height };
  }

  function spawnMotes(width, height) {
    const count = Math.min(46, Math.max(14, Math.round((width * height) / 26000)));
    return Array.from({ length: count }, function () {
      return {
        x: Math.random() * width,
        y: Math.random() * height,
        radius: 0.4 + Math.random() * 1.5,
        driftX: (Math.random() - 0.5) * 0.08,
        driftY: -0.04 - Math.random() * 0.12,
        alpha: 0.04 + Math.random() * 0.14,
        phase: Math.random() * Math.PI * 2,
      };
    });
  }

  function drawMote(ctx, mote, time) {
    const shimmer = 0.65 + 0.35 * Math.sin(time / 1400 + mote.phase);
    ctx.beginPath();
    ctx.arc(mote.x, mote.y, mote.radius, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(156, 58, 38, " + (mote.alpha * shimmer).toFixed(3) + ")";
    ctx.fill();
  }

  function stepMotes(motes, width, height) {
    motes.forEach(function (mote) {
      mote.x += mote.driftX;
      mote.y += mote.driftY;
      if (mote.y < -4) {
        mote.y = height + 4;
        mote.x = Math.random() * width;
      }
      if (mote.x < -4) {
        mote.x = width + 4;
      }
      if (mote.x > width + 4) {
        mote.x = -4;
      }
    });
  }

  function startDust(canvas) {
    if (!canvas || REDUCE_MOTION) {
      return;
    }
    const surface = sizeCanvas(canvas);
    const motes = spawnMotes(surface.width, surface.height);

    const frame = function (time) {
      surface.ctx.clearRect(0, 0, surface.width, surface.height);
      motes.forEach(function (mote) {
        drawMote(surface.ctx, mote, time);
      });
      stepMotes(motes, surface.width, surface.height);
      dustRaf = window.requestAnimationFrame(frame);
    };

    window.addEventListener("resize", function () {
      const next = sizeCanvas(canvas);
      surface.ctx = next.ctx;
      surface.width = next.width;
      surface.height = next.height;
    });

    if (dustRaf) {
      window.cancelAnimationFrame(dustRaf);
    }
    dustRaf = window.requestAnimationFrame(frame);
  }

  /* ---------- 音效与生成式音乐 ---------- */

  /* D 小调五声音阶，跨两个八度：D3 F3 G3 A3 C4 D4 F4 G4 A4 C5。 */
  const SCALE = [146.83, 174.61, 196, 220, 261.63, 293.66, 349.23, 392, 440, 523.25];
  const NOTE_GAP = { min: 1.6, max: 2.4 };
  const PHRASE_REST = { min: 2.6, max: 3.2 };
  const PHRASE_NOTES = { min: 3, max: 5 };

  const audio = {
    context: null,
    master: null,
    enabled: false,
  };

  const music = {
    timer: null,
    voices: [],
    step: 0,
    phraseLeft: 0,
  };

  function scaleIndex(step) {
    const length = SCALE.length;
    return ((Math.floor(step) % length) + length) % length;
  }

  /* 纯函数：第 step 个音的频率与钟声时值；十步一循环。 */
  function nextNote(step) {
    const index = scaleIndex(step);
    return {
      frequency: SCALE[index],
      duration: 2.6 + (index % 3) * 0.4,
    };
  }

  function ensureContext() {
    if (audio.context) {
      return audio.context;
    }
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) {
      return null;
    }
    audio.context = new Ctx();
    audio.master = audio.context.createGain();
    audio.master.gain.value = 0.5;
    audio.master.connect(audio.context.destination);
    return audio.context;
  }

  function randomBetween(range) {
    return range.min + Math.random() * (range.max - range.min);
  }

  function beginPhrase() {
    const span = PHRASE_NOTES.max - PHRASE_NOTES.min + 1;
    music.phraseLeft = PHRASE_NOTES.min + Math.floor(Math.random() * span);
  }

  /* 一声远处的钟：正弦为体，三角波添一点金属光泽，短起音、长衰减。 */
  function playNote(context, note) {
    const now = context.currentTime;
    const envelope = context.createGain();
    envelope.gain.setValueAtTime(0.0001, now);
    envelope.gain.exponentialRampToValueAtTime(0.02, now + 0.05);
    envelope.gain.exponentialRampToValueAtTime(0.0001, now + note.duration);
    envelope.connect(audio.master);

    const shimmer = context.createGain();
    shimmer.gain.value = 0.3;
    shimmer.connect(envelope);

    const sine = context.createOscillator();
    sine.type = "sine";
    sine.frequency.value = note.frequency;
    sine.connect(envelope);

    const triangle = context.createOscillator();
    triangle.type = "triangle";
    triangle.frequency.value = note.frequency;
    triangle.connect(shimmer);

    sine.start(now);
    triangle.start(now);
    sine.stop(now + note.duration);
    triangle.stop(now + note.duration);

    const voice = { oscillators: [sine, triangle], gains: [envelope, shimmer] };
    sine.onended = function () {
      releaseVoice(voice);
    };
    music.voices.push(voice);
  }

  function releaseVoice(voice) {
    const index = music.voices.indexOf(voice);
    if (index !== -1) {
      music.voices.splice(index, 1);
    }
    voice.gains.forEach(function (gain) {
      gain.disconnect();
    });
  }

  function scheduleNext() {
    music.timer = null;
    if (!audio.enabled) {
      return;
    }
    const context = ensureContext();
    if (!context) {
      return;
    }
    if (music.phraseLeft <= 0) {
      beginPhrase();
    }
    playNote(context, nextNote(music.step));
    music.step += 1;
    music.phraseLeft -= 1;
    const gap = music.phraseLeft > 0
      ? randomBetween(NOTE_GAP)
      : randomBetween(PHRASE_REST);
    music.timer = window.setTimeout(scheduleNext, gap * 1000);
  }

  function startMusic() {
    if (!audio.enabled || music.timer) {
      return;
    }
    if (!ensureContext() || audio.context.state !== "running") {
      return;
    }
    music.step = 0;
    music.phraseLeft = 0;
    scheduleNext();
  }

  function stopMusic() {
    if (music.timer) {
      window.clearTimeout(music.timer);
      music.timer = null;
    }
    const voices = music.voices;
    music.voices = [];
    voices.forEach(function (voice) {
      voice.oscillators.forEach(function (oscillator) {
        oscillator.onended = null;
        oscillator.stop();
        oscillator.disconnect();
      });
      voice.gains.forEach(function (gain) {
        gain.disconnect();
      });
    });
    music.step = 0;
    music.phraseLeft = 0;
  }

  /* 释放音频上下文：停掉音乐、尽力关闭上下文，回到未初始化的静音状态。
     测试台用它抹平“启动时已按存档偏好建好真实上下文”的环境差异。 */
  function resetAudio() {
    stopMusic();
    const context = audio.context;
    audio.context = null;
    audio.master = null;
    audio.enabled = false;
    if (context && typeof context.close === "function" && context.state !== "closed") {
      const closing = context.close();
      if (closing && typeof closing.catch === "function") {
        closing.catch(function () {
          /* 上下文已不可关闭时忽略，保持静音即可。 */
        });
      }
    }
  }

  function toggle() {
    const context = ensureContext();
    if (!context) {
      return false;
    }
    audio.enabled = !audio.enabled;
    if (audio.enabled) {
      resume();
    } else {
      stopMusic();
    }
    return audio.enabled;
  }

  /* 浏览器自动播放策略会挂起音频：在用户手势里恢复，恢复后接上音序器。
     state 除 "suspended" 外还可能是 Safari 的 "interrupted"，因此只要不是
     "running" 就重试恢复；startMusic 自身有防重入，重复调用不会重复排程。 */
  function resume() {
    if (!audio.context || typeof audio.context.resume !== "function") {
      return;
    }
    if (audio.context.state === "running") {
      startMusic();
      return;
    }
    const attempt = audio.context.resume();
    if (attempt && typeof attempt.then === "function") {
      attempt.then(startMusic).catch(function () {
        /* 浏览器仍拒绝恢复时，保持静音即可，不打断游戏。 */
      });
    }
  }

  function bell(frequency, duration) {
    if (!audio.enabled) {
      return;
    }
    const ctx = ensureContext();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.value = frequency || 660;
    gain.gain.setValueAtTime(0.0001, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.08, ctx.currentTime + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + (duration || 1.2));
    osc.connect(gain);
    gain.connect(audio.master);
    osc.start();
    osc.stop(ctx.currentTime + (duration || 1.2));
  }

  function brush() {
    if (!audio.enabled) {
      return;
    }
    const ctx = ensureContext();
    const length = Math.floor(ctx.sampleRate * 0.09);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let index = 0; index < length; index += 1) {
      data[index] = (Math.random() * 2 - 1) * (1 - index / length);
    }
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = 2400;
    const gain = ctx.createGain();
    gain.gain.value = 0.05;
    source.connect(filter);
    filter.connect(gain);
    gain.connect(audio.master);
    source.start();
  }

  SY.fx = {
    startDust: startDust,
    toggleSound: toggle,
    resume: resume,
    resetAudio: resetAudio,
    isSoundOn: function () {
      return audio.enabled;
    },
    nextNote: nextNote,
    bell: bell,
    brush: brush,
  };
})();
