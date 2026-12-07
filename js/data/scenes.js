/* ============================================================
   书页深处 · scenes.js
   每道门的水墨场景（纯 SVG，可离线、可动画）。
   ============================================================ */
(function () {
  "use strict";

  const SY = (window.SY = window.SY || {});

  /* ---------- 共用元素 ---------- */

  function sun(cx, cy, radius) {
    return '<circle class="scene__sun" cx="' + cx + '" cy="' + cy + '" r="' + radius +
      '" fill="var(--vermilion)" opacity="0.8"/>';
  }

  function mountains() {
    return [
      '<path class="scene__far" d="M0,150 C60,122 110,136 160,120 C210,104 260,130 320,114 ' +
        'C380,98 430,126 490,110 C550,94 610,122 660,106 C690,96 710,102 720,98 L720,214 L0,214 Z" />',
      '<path class="scene__mid" d="M0,176 C70,160 120,172 180,158 C240,144 300,170 360,160 ' +
        'C420,150 480,172 540,162 C600,152 660,170 720,160 L720,214 L0,214 Z" />',
    ].join("");
  }

  function mist() {
    return [
      '<ellipse class="scene__mist" cx="220" cy="168" rx="180" ry="10" fill="var(--paper)" opacity="0.6"/>',
      '<ellipse class="scene__mist scene__mist--slow" cx="520" cy="184" rx="220" ry="9" fill="var(--paper)" opacity="0.55"/>',
    ].join("");
  }

  function birds() {
    return '<g class="scene__birds" stroke="var(--ink)" stroke-width="1" fill="none" opacity="0.35">' +
      '<path d="M470,62 q6,-5 12,0 q6,-5 12,0"/>' +
      '<path d="M500,50 q5,-4 10,0 q5,-4 10,0"/>' +
      '<path d="M540,58 q4,-3 8,0 q4,-3 8,0"/>' +
      "</g>";
  }

  function frame(content) {
    return '<svg class="scene" viewBox="0 0 720 240" role="img" aria-hidden="true" ' +
      'preserveAspectRatio="xMidYMid slice">' + content + "</svg>";
  }

  function stroke(d, width, opacity, extra) {
    return '<path d="' + d + '" fill="none" stroke="var(--ink)" stroke-width="' +
      width + '" opacity="' + opacity + '"' + (extra || "") + "/>";
  }

  /* ---------- 各门图景 ---------- */

  function iliad() {
    const ships =
      '<g transform="translate(96,146)" opacity="0.8">' +
        '<path d="M0,40 Q44,60 88,40 L80,48 Q44,64 8,48 Z" fill="var(--ink)" opacity="0.5"/>' +
        stroke("M44,42 L44,2", 1.4, 0.55) +
        '<path d="M44,6 Q76,16 44,34 Z" fill="var(--ink)" opacity="0.22"/>' +
        stroke("M12,8 L12,-6", 1, 0.35) +
      "</g>" +
      '<g transform="translate(196,164) scale(0.7)" opacity="0.7">' +
        '<path d="M0,40 Q44,60 88,40 L80,48 Q44,64 8,48 Z" fill="var(--ink)" opacity="0.45"/>' +
        stroke("M44,42 L44,2", 1.4, 0.5) +
        '<path d="M44,6 Q76,16 44,34 Z" fill="var(--ink)" opacity="0.2"/>' +
      "</g>";
    const walls =
      '<g transform="translate(548,106)" fill="var(--ink)" opacity="0.4">' +
        '<path d="M0,108 L0,34 L16,34 L16,18 L32,18 L32,34 L48,34 L48,10 L66,10 L66,34 L82,34 ' +
          'L82,18 L98,18 L98,34 L114,34 L114,108 Z"/>' +
        '<rect x="50" y="58" width="14" height="22" fill="var(--paper)" opacity="0.8"/>' +
      "</g>";
    return frame(sun(560, 60, 26) + mountains() + walls + ships + mist() + birds());
  }

  function thucydides() {
    const trireme =
      '<g transform="translate(120,158)" opacity="0.85">' +
        '<path d="M0,18 Q68,44 136,18 L126,28 Q68,50 10,28 Z" fill="var(--ink)" opacity="0.5"/>' +
        stroke("M68,18 L68,-18", 1.4, 0.55) +
        '<path d="M68,-14 Q100,0 68,12 Z" fill="var(--ink)" opacity="0.22"/>' +
        '<g stroke="var(--ink)" stroke-width="0.9" opacity="0.35">' +
          '<path d="M22,26 L12,40"/><path d="M38,30 L30,44"/><path d="M54,33 L48,47"/>' +
          '<path d="M70,34 L66,48"/><path d="M86,33 L90,47"/><path d="M102,30 L110,44"/>' +
        "</g>" +
      "</g>";
    const waves =
      '<g stroke="var(--ink)" fill="none" opacity="0.22" stroke-width="1">' +
        '<path class="scene__wave" d="M40,196 q18,-6 36,0 q18,6 36,0 q18,-6 36,0 q18,6 36,0"/>' +
        '<path class="scene__wave scene__wave--slow" d="M300,206 q18,-6 36,0 q18,6 36,0 q18,-6 36,0"/>' +
      "</g>";
    const walls =
      '<g transform="translate(560,122)" fill="var(--ink)" opacity="0.35">' +
        '<path d="M0,90 L0,30 L14,30 L14,16 L30,16 L30,30 L44,30 L44,6 L62,6 L62,30 L78,30 L78,90 Z"/>' +
      "</g>";
    return frame(sun(150, 56, 22) + mountains() + walls + trireme + waves + mist());
  }

  function hamlet() {
    const castle =
      '<g transform="translate(448,92)" fill="var(--ink)" opacity="0.42">' +
        '<path d="M0,122 L0,44 L18,44 L18,28 L36,28 L36,44 L54,44 L54,10 L76,10 L76,44 L94,44 ' +
          'L94,28 L112,28 L112,44 L130,44 L130,122 Z"/>' +
        '<rect x="62" y="52" width="12" height="18" fill="var(--paper)" opacity="0.85"/>' +
        '<rect x="20" y="70" width="10" height="16" fill="var(--paper)" opacity="0.85"/>' +
        '<rect x="100" y="70" width="10" height="16" fill="var(--paper)" opacity="0.85"/>' +
      "</g>";
    const moon =
      '<g class="scene__moon" transform="translate(560,52)">' +
        '<circle cx="0" cy="0" r="20" fill="var(--ink)" opacity="0.12"/>' +
        '<circle cx="8" cy="-4" r="18" fill="var(--paper)"/>' +
      "</g>";
    const ghost =
      '<g class="scene__ghost" transform="translate(180,110)" fill="var(--ink)" opacity="0.28">' +
        '<path d="M0,60 Q10,30 8,12 Q8,-8 26,-8 Q44,-8 44,12 Q42,30 52,60 Q36,50 26,54 Q16,50 0,60 Z"/>' +
      "</g>";
    const candle =
      '<g transform="translate(330,182)">' +
        '<rect x="-3" y="0" width="6" height="26" fill="var(--ink)" opacity="0.35"/>' +
        '<path class="scene__flame" d="M0,0 Q-6,-12 0,-22 Q6,-12 0,0 Z" fill="var(--vermilion)" opacity="0.8"/>' +
      "</g>";
    return frame(moon + mountains() + castle + ghost + candle + mist());
  }

  function descartes() {
    const window_ =
      '<g transform="translate(120,74)" opacity="0.75">' +
        '<rect x="0" y="0" width="128" height="96" fill="none" stroke="var(--ink)" stroke-width="1.2" opacity="0.5"/>' +
        stroke("M64,0 L64,96 M0,48 L128,48", 0.9, 0.4) +
        '<path class="scene__beam" d="M8,96 L48,150 L92,150 L120,96 Z" fill="var(--gold)" opacity="0.10"/>' +
      "</g>";
    const table =
      '<g transform="translate(420,176)">' +
        stroke("M-90,44 L90,44", 1.4, 0.45) +
        stroke("M-76,44 L-84,72 M76,44 L84,72", 1.1, 0.35) +
        '<ellipse cx="-18" cy="36" rx="18" ry="7" fill="var(--ink)" opacity="0.3"/>' +
        '<g transform="translate(46,20)">' +
          '<rect x="-3" y="0" width="6" height="24" fill="var(--ink)" opacity="0.4"/>' +
          '<path class="scene__flame" d="M0,0 Q-7,-14 0,-26 Q7,-14 0,0 Z" fill="var(--vermilion)" opacity="0.85"/>' +
        "</g>" +
      "</g>";
    return frame(sun(590, 58, 20) + mountains() + window_ + table + mist());
  }

  function rousseau() {
    const trees =
      '<g class="scene__tree" transform="translate(150,120)" opacity="0.8">' +
        stroke("M0,94 L0,18", 1.6, 0.45) +
        '<ellipse cx="0" cy="-2" rx="42" ry="26" fill="var(--ink)" opacity="0.12"/>' +
      "</g>" +
      '<g class="scene__tree scene__tree--slow" transform="translate(248,130) scale(0.8)" opacity="0.7">' +
        stroke("M0,94 L0,18", 1.6, 0.4) +
        '<ellipse cx="0" cy="-2" rx="38" ry="24" fill="var(--ink)" opacity="0.1"/>' +
      "</g>";
    const fountain =
      '<g transform="translate(520,132)">' +
        '<path d="M-44,58 L44,58 L32,78 L-32,78 Z" fill="var(--ink)" opacity="0.35"/>' +
        stroke("M0,56 L0,18", 1.2, 0.4) +
        '<path class="scene__water" d="M0,18 Q-14,32 -9,50 M0,18 Q14,32 9,50" fill="none" stroke="var(--vermilion)" stroke-width="1" opacity="0.45"/>' +
      "</g>";
    const figures =
      '<g fill="var(--ink)" opacity="0.35">' +
        '<circle cx="360" cy="182" r="5"/><path d="M360,187 L360,204 M354,194 L366,194 M360,204 L354,214 M360,204 L366,214"/>' +
        '<circle cx="386" cy="186" r="4.4"/><path d="M386,190 L386,205 M381,196 L391,196 M386,205 L381,213 M386,205 L391,213"/>' +
      "</g>";
    return frame(sun(600, 52, 20) + mountains() + trees + fountain + figures + mist());
  }

  function nietzsche() {
    const window_ =
      '<g transform="translate(500,60)" opacity="0.8">' +
        '<rect x="0" y="0" width="120" height="92" fill="none" stroke="var(--ink)" stroke-width="1.2" opacity="0.45"/>' +
        '<path d="M0,92 L34,52 L54,72 L76,34 L120,92 Z" fill="var(--ink)" opacity="0.18"/>' +
        '<path d="M76,34 L84,48 L68,48 Z" fill="var(--paper)" opacity="0.9"/>' +
      "</g>";
    const desk =
      '<g transform="translate(250,186)">' +
        stroke("M-130,34 L130,34", 1.5, 0.5) +
        stroke("M-112,34 L-122,66 M112,34 L122,66", 1.1, 0.35) +
        '<g fill="var(--ink)" opacity="0.35">' +
          '<path d="M-96,34 L-86,6 L-56,6 L-66,34 Z"/>' +
          '<path d="M-60,34 L-52,12 L-28,12 L-36,34 Z"/>' +
          '<path d="M-84,6 L-78,-8 L-60,-8 L-64,6 Z"/>' +
        "</g>" +
        '<g transform="translate(40,10)">' +
          stroke("M-12,24 L12,24", 1.2, 0.4) +
          '<path class="scene__flame" d="M0,22 Q-9,4 0,-14 Q9,4 0,22 Z" fill="var(--vermilion)" opacity="0.8"/>' +
        "</g>" +
      "</g>";
    return frame(sun(120, 54, 18) + mountains() + window_ + desk + mist());
  }

  function schiller() {
    const tree =
      '<g transform="translate(190,118)">' +
        stroke("M0,98 L0,14", 1.8, 0.45) +
        stroke("M0,52 Q-24,36 -34,18", 1.2, 0.35) +
        stroke("M0,44 Q26,28 34,10", 1.2, 0.35) +
        '<ellipse cx="0" cy="-4" rx="54" ry="28" fill="var(--ink)" opacity="0.12"/>' +
      "</g>";
    const lamp =
      '<g transform="translate(470,96)">' +
        stroke("M0,0 L64,0", 1.2, 0.4) +
        stroke("M64,0 L64,18", 0.9, 0.35) +
        '<circle class="scene__lamp" cx="64" cy="32" r="12" fill="var(--gold)" opacity="0.5"/>' +
        '<circle cx="64" cy="32" r="3" fill="var(--vermilion)" opacity="0.7"/>' +
      "</g>";
    const column =
      '<g transform="translate(580,124)" fill="var(--ink)" opacity="0.32">' +
        '<rect x="-16" y="96" width="32" height="8"/>' +
        '<rect x="-12" y="14" width="24" height="82"/>' +
        '<rect x="-18" y="6" width="36" height="10"/>' +
      "</g>";
    return frame(sun(620, 50, 18) + mountains() + tree + lamp + column + mist());
  }

  SY.scenes = {
    iliad: iliad(),
    thucydides: thucydides(),
    hamlet: hamlet(),
    descartes: descartes(),
    rousseau: rousseau(),
    nietzsche: nietzsche(),
    schiller: schiller(),
  };
})();
