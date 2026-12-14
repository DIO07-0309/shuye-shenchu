/* ============================================================
   书页深处 · js/data/endings.js
   结局的语调：暮色（拆解、索取、服从强者）与清明（宽恕、共死、立法）。
   语调由门中留下的旗帜计数，平手或一分之差时交给同伴关系改判。
   ============================================================ */
(function () {
  "use strict";

  const SY = (window.SY = window.SY || {});

  /* 只收门数据真正会产出的旗帜；同一旗帜不得同时出现在两张表里。 */
  const SIGNALS = {
    dusk: [
      "might-makes-right",
      "milos-condemned",
      "vengeance",
      "glory-over-life",
      "honor-first",
      "hamlet-kill",
      "master-morality",
      "burned-manuscripts",
      "forced-free",
      "radical-law",
      "form-first",
      "radical-doubt",
    ],
    lucid: [
      "shared-mortality",
      "family-first",
      "justice-over-power",
      "milos-spared",
      "hamlet-mercy",
      "hamlet-care",
      "pity-defender",
      "aesthetic-affirmation",
      "conscience-right",
      "gentle-petition",
      "play-drive",
      "prudent-doubt",
    ],
  };

  /* 暮色判词：仍是六枚印记的声音，只是被推到各自传统的尽头。 */
  const DUSK_PROFILES = {
    tragedy: {
      title: "与命运同谋的人",
      subtitle: "荷马的幽灵",
      text: "你把有限性当作唯一的真实：结局既已定下，便替英雄把杯子斟满，看他饮尽。可悲剧一旦只剩下壮烈，就会替苦难辩护。你赞美的那份勇气，有时正是让别人去死的理由。",
    },
    power: {
      title: "城墙阴影里的人",
      subtitle: "修昔底德的回声",
      text: "你太懂得谁在说话、谁得利、谁承担代价，于是把看穿当成了允许。强者的逻辑被你复述得太好，弱者的沉默也成了论证的一部分。洞悉权力却不同情它的代价，最后不过是替权力磨刀。",
    },
    reason: {
      title: "把世界拆成零件的人",
      subtitle: "笛卡尔的夜巡者",
      text: "你怀疑一切，直到只剩那个正在怀疑的“我”。世界被还原为广延，他人被还原为机制，连爱也可以写成运动。你得到了不可动摇的起点，却也把自己关进一间只有镜子的屋子。",
    },
    contract: {
      title: "为公意加冕的人",
      subtitle: "卢梭的影子",
      text: "你相信自由是为共同体立法，于是愿意替它回答一切异议。可公意一旦被当作不会错的声音，被强迫的人也被告知那就是他的自由。殿堂越庄严，被留在门外的名字就越多。",
    },
    critique: {
      title: "在废墟上继续挥锤的人",
      subtitle: "尼采的晚钟",
      text: "你擅长追问价值背后的历史、代价与怨恨，久而久之只认得拆解。锤子落下之后，你没有建造的耐心，也不肯再相信任何温柔的东西。最锋利的批判终会回过头来，问你还剩下什么可以爱。",
    },
    beauty: {
      title: "在审美中越冬的人",
      subtitle: "席勒的越冬者",
      text: "你想要感性与理性和解，于是把希望押在美与游戏上。可美也会让人忘却不义：舞台亮着的时候，城外的哭声更远。你教会人自由地感受，却可能忘了自由还需要有人承担代价。",
    },
  };

  function countFlags(state, flags) {
    const raised = state.flags || {};
    return flags.filter(function (flag) {
      return Boolean(raised[flag]);
    }).length;
  }

  function bondTier(state) {
    const bond = state.companion && typeof state.companion.bond === "number"
      ? state.companion.bond : 0;
    return SY.bonds ? SY.bonds.tier(bond) : "neutral";
  }

  /* 两分以上直接定调；平手或一分之差由同伴冷暖改判。 */
  function tone(state) {
    const lead = countFlags(state, SIGNALS.dusk) - countFlags(state, SIGNALS.lucid);
    if (lead >= 2) {
      return "dusk";
    }
    if (lead <= -2) {
      return "lucid";
    }
    return bondTier(state) === "cold" ? "dusk" : "lucid";
  }

  function topMarkId(state) {
    return SY.marks.entries(state)[0].mark.id;
  }

  function lucidProfiles() {
    const relics = SY.screens && SY.screens.relics;
    return (relics && relics.profiles) || {};
  }

  function profileFor(markId, toneValue) {
    const source = toneValue === "dusk" ? DUSK_PROFILES[markId] : lucidProfiles()[markId];
    const fallback = toneValue === "dusk" ? DUSK_PROFILES.reason : lucidProfiles().reason;
    return source || fallback || { title: "无题", subtitle: "", text: "" };
  }

  function keyFor(markId, toneValue) {
    return toneValue === "dusk" ? markId + ":dusk" : markId;
  }

  function profile(state) {
    const markId = topMarkId(state);
    const toneValue = tone(state);
    const data = profileFor(markId, toneValue);
    return {
      key: keyFor(markId, toneValue),
      title: data.title,
      subtitle: data.subtitle,
      text: data.text,
      tone: toneValue,
    };
  }

  /* 结局收集的十二格：先清明六格，再暮色六格。 */
  function galleryEntries() {
    const entries = [];
    ["lucid", "dusk"].forEach(function (toneValue) {
      SY.catalog.marks.forEach(function (mark) {
        const data = profileFor(mark.id, toneValue);
        entries.push({
          key: keyFor(mark.id, toneValue),
          markId: mark.id,
          tone: toneValue,
          title: data.title,
          subtitle: data.subtitle,
        });
      });
    });
    return entries;
  }

  /* 旧存档只有裸印记键（清明）；新键带 :dusk。
     只去重、剔除坏条目，未知条目原样保留，不丢玩家已收的结局。 */
  function migrateSeen(seen) {
    if (!Array.isArray(seen)) {
      return [];
    }
    const result = [];
    seen.forEach(function (entry) {
      if (typeof entry === "string" && entry && result.indexOf(entry) === -1) {
        result.push(entry);
      }
    });
    return result;
  }

  SY.endings = {
    signals: SIGNALS,
    tone: tone,
    duskProfiles: DUSK_PROFILES,
    profile: profile,
    galleryEntries: galleryEntries,
    migrateSeen: migrateSeen,
  };
})();
