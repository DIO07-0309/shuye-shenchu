/* ============================================================
   书页深处 · js/data/epilogues.js
   人物尾声：合卷之后，每个人后来如何。
   条目 { character, requires?, text }：同一角色取第一条满足条件的。
   requires 与选项条件同形（flags / marks），另支持
   { bond: "cold" | "neutral" | "warm" } 读取同伴关系档位。
   ============================================================ */
(function () {
  "use strict";

  const SY = (window.SY = window.SY || {});

  const EPILOGUES = [
    /* ---------- 阿喀琉斯 ---------- */
    {
      character: "阿喀琉斯",
      requires: { flags: ["shared-mortality"] },
      text: "你让他看见了父亲、衰老与眼泪。后来他把赫克托耳的尸体还给了普里阿摩斯，帐中的火第一次不是为了愤怒而燃。",
    },
    {
      character: "阿喀琉斯",
      requires: { flags: ["vengeance"] },
      text: "你拒绝用眼泪换回尸体，他便把愤怒钉进了战车。赫克托耳被拖行十二日，而帕特罗克洛斯没有回来。",
    },
    {
      character: "阿喀琉斯",
      requires: { flags: ["glory-over-life"] },
      text: "你把荣誉放在生命之前，他便活成了歌里的样子：短暂、耀眼、不肯低头。",
    },
    {
      character: "阿喀琉斯",
      requires: { flags: ["lent-armor"] },
      text: "你把神甲借了出去。帕特罗克洛斯死在赫克托耳枪下，阿喀琉斯从此再没有为自己作战；他后来问你：那副甲，到底护住了谁？",
    },
    {
      character: "阿喀琉斯",
      requires: { flags: ["finite-action"] },
      text: "你在营帐里同他谈过限度。多年后他仍记得那句：不是不怕死，而是明知会死，仍肯为一个理由起身。",
    },
    {
      character: "阿喀琉斯",
      requires: { flags: ["thought:tragedy"] },
      text: "你在营帐里与他说起有死者的清明。他不再问「为何是我」，只问「这一生够不够真」；火光照着他，像照着一个终于肯承认限度的人。",
    },
    {
      character: "阿喀琉斯",
      text: "他仍在特洛伊城下，愤怒与悲伤轮流占据他。人们会记得：他不是不怕死，只是不肯死得无名。",
    },

    /* ---------- 赫克托耳 ---------- */
    {
      character: "赫克托耳",
      requires: { flags: ["family-first"] },
      text: "你替赫克托耳选了留下。城破那天，安德洛玛刻也许仍能看见他站在城门内，而不是倒在地上。",
    },
    {
      character: "赫克托耳",
      requires: { flags: ["city-before-self"] },
      text: "你替赫克托耳选了出城。他死在阿喀琉斯的枪下，城墙也随之倒下；可特洛伊人记住了他，他的儿子也记住了。",
    },
    {
      character: "赫克托耳",
      requires: { flags: ["glory-over-life"] },
      text: "你把荣誉递给了他，他便用生命去换。后人唱他时，很少唱城墙里的那顿晚饭。",
    },
    {
      character: "赫克托耳",
      requires: { bond: "cold" },
      text: "城墙上风很冷。赫克托耳没有回头，你也没有叫他；后来他把孩子举过头顶，又轻轻放下，像放下一个不必说出口的请求。",
    },
    {
      character: "赫克托耳",
      text: "赫克托耳的名字写在城墙的石缝里。他不是最强者，却是那个总把别人挡在身后的人。",
    },

    /* ---------- 普里阿摩斯 ---------- */
    {
      character: "普里阿摩斯",
      requires: { flags: ["shared-mortality"] },
      text: "你们在帐篷里交换了眼泪。他带回了赫克托耳，也带回了一段休战，在休战里睡了久违的一觉。",
    },
    {
      character: "普里阿摩斯",
      requires: { flags: ["vengeance"] },
      text: "你劝他复仇，可老人只有赎礼和一双手。后来特洛伊陷落，他在祭坛边死去，复仇的代价由整座城承担。",
    },
    {
      character: "普里阿摩斯",
      requires: { flags: ["political-exchange"] },
      text: "你把吻手礼换算成筹码，老人沉默地接受了。政治救不回儿子，但有时能换来几天停战。",
    },
    {
      character: "普里阿摩斯",
      requires: { bond: "warm" },
      text: "老王的帐里多了一盏灯。他说：有人肯听一个父亲讲完，比停战更难得。",
    },
    {
      character: "普里阿摩斯",
      text: "老王抱着儿子的尸体走过战场。那一段路没有英雄，只有一个父亲。",
    },

    /* ---------- 修昔底德 ---------- */
    {
      character: "修昔底德",
      requires: { flags: ["might-makes-right"] },
      text: "他把雅典人的话原样写下，也写下米洛斯人的结局。你认同强权，他便请你看清强权怎样对待弱者。",
    },
    {
      character: "修昔底德",
      requires: { flags: ["milos-saved-people"] },
      text: "船上的妇孺活着离开了。他继续写史，却始终记得：自己笔下的米洛斯，是由雅典人叙述的。",
    },
    {
      character: "修昔底德",
      requires: { flags: ["milos-saved-record"] },
      text: "史稿与证词留了下来。他写道：后人会读到米洛斯，可读到时，城中已无人可问。",
    },
    {
      character: "修昔底德",
      requires: { flags: ["milos-condemned"] },
      text: "你让处死米洛斯人的动议通过了。他照实录下：成年男子被杀，妇孺被卖。多年后雅典在西西里也尝到强权的账单，他没有写报应，只写下数字。",
    },
    {
      character: "修昔底德",
      requires: { flags: ["milos-spared"] },
      text: "你改写了那一次表决，米洛斯暂得幸存。他把你的版本夹进史稿，旁边仍是真实的一页：城终究陷落。他问：一次未被采纳的宽恕，算不算证据？",
    },
    {
      character: "修昔底德",
      requires: { flags: ["justice-over-power"] },
      text: "你在城墙上顶回了雅典使节。他把你这句话收进史稿，又在旁边写下雅典的结局：公理常常输，可输过之后，仍有人引用它。",
    },
    {
      character: "修昔底德",
      requires: { flags: ["milos-surrender"] },
      text: "你劝米洛斯人投降以保存城邦。他在史稿里补了一行：选择活下来的人，往往没有资格讲述自己为什么活下来。",
    },
    {
      character: "修昔底德",
      requires: { flags: ["thought:power"] },
      text: "你已经不再假装中立。他在史稿里记下你的名字，又在旁边写：看穿强权的人，也要交代自己站在哪里。",
    },
    {
      character: "修昔底德",
      text: "他仍在写那场战争。他相信：不追问谁得利，就看不见历史的真相。",
    },

    /* ---------- 哈姆雷特 ---------- */
    {
      character: "哈姆雷特",
      requires: { flags: ["hamlet-act"] },
      text: "他终于在迟疑之后动手。结局仍是悲剧，但至少他不再只是站在舞台上想。",
    },
    {
      character: "哈姆雷特",
      requires: { flags: ["thinking-prisoner"] },
      text: "你把他的迟疑看作牢笼。他在独白里越走越深，直到舞台尽头只剩一个人的呼吸。",
    },
    {
      character: "哈姆雷特",
      requires: { flags: ["hamlet-mercy"] },
      text: "你劝他收起刀。也许克劳狄斯因此多活了一夜，也许他自己因此多活了一夜。",
    },
    {
      character: "哈姆雷特",
      requires: { flags: ["stage-evidence"] },
      text: "你的戏让克劳狄斯失态，证据不再只是鬼魂的话。哈姆雷特却更沉了：知道是谁做的，不等于知道该怎么做。",
    },
    {
      character: "哈姆雷特",
      requires: { flags: ["stage-danger"] },
      text: "你的戏让国王记住了你的脸。哈姆雷特此后每一步都被人盯着，连独白都像在向谁交代。他说：在这个宫里，不被提防才是怪事。",
    },
    {
      character: "哈姆雷特",
      requires: { flags: ["stage-doubt"] },
      text: "哑剧演完，国王毫无失态。哈姆雷特只得到更多怀疑，也得到更多迟疑。他问你：如果证据永远不够，人是该动手，还是该承认自己永远不会知道？",
    },
    {
      character: "哈姆雷特",
      requires: { flags: ["hamlet-proof"] },
      text: "你用一场戏逼出了国王的失态。哈姆雷特却更清楚：证据能证明别人有罪，不能告诉他下一步该怎么做。",
    },
    {
      character: "哈姆雷特",
      requires: { flags: ["hamlet-justice"] },
      text: "你要他当众审判叔父。宫廷没有给他这个舞台，他却在最后一幕把真相说了出来：正义来晚了，但总算不是悄悄来的。",
    },
    {
      character: "哈姆雷特",
      requires: { flags: ["thought:reason"] },
      text: "你要求他先想清楚再动手。他想了很久，最后说：清楚明白的，只有「我还在想」这件事。",
    },
    {
      character: "哈姆雷特",
      requires: { bond: "cold" },
      text: "戏散之后，他没有叫住你，你也没有回头。舞台上那盏灯还亮着，照着一个人独自收场。",
    },
    {
      character: "哈姆雷特",
      text: "哈姆雷特还在舞台上。他问的问题没有答案，可每个看戏的人都要自己回答一次。",
    },

    /* ---------- 笛卡尔 ---------- */
    {
      character: "笛卡尔",
      requires: { flags: ["radical-doubt"] },
      text: "他烧掉了所有可烧的信念，最后在灰烬里拣出「我思」。你也许觉得太少，可他说：这是唯一不会灭的火。",
    },
    {
      character: "笛卡尔",
      requires: { flags: ["extension-thesis"] },
      text: "他把世界还原为广延与运动。于是身体成了一部精密的机器，而那个「我」仍站在机器之外。",
    },
    {
      character: "笛卡尔",
      requires: { flags: ["autonomy"] },
      text: "他不肯把根据交给权威，宁可自己承担错误。独立就是这样：自由与孤独是同一件事。",
    },
    {
      character: "笛卡尔",
      requires: { flags: ["published-manuscript"] },
      text: "你替他把手稿付印。教会皱眉，学生偷读，他有一天发现：思想一旦公开，就连他的恐惧也成了别人的养料。",
    },
    {
      character: "笛卡尔",
      requires: { flags: ["will-exceeds"] },
      text: "你把错误归给意志越界。他点头：人最大的自由，也是人最大的风险；从此他每下一个判断，都先问自己是否真的明白。",
    },
    {
      character: "笛卡尔",
      requires: { flags: ["thought:reason"] },
      text: "火炉旁，他把「清楚明白」又写了一遍。你带来的思想卡放在桌上，他没有读，只说：你已经会自己怀疑了。",
    },
    {
      character: "笛卡尔",
      text: "笛卡尔仍在灯下。他把一切悬置，只为找到那根不可动摇的钉子。",
    },

    /* ---------- 卢梭 ---------- */
    {
      character: "卢梭",
      requires: { flags: ["general-will-faith"] },
      text: "他相信公意可以为每个人立法。后来的人用这句话做了太多事：有正义，也有暴政。",
    },
    {
      character: "卢梭",
      requires: { flags: ["forced-free"] },
      text: "你接受了「强迫他自由」的说法。它听起来矛盾，而历史证明：这种矛盾可以很危险。",
    },
    {
      character: "卢梭",
      requires: { flags: ["community-skeptic"] },
      text: "你对共同体保持警惕。他也曾警惕，却仍然写下：人生而自由，却无往不在枷锁之中。",
    },
    {
      character: "卢梭",
      requires: { flags: ["clause-affirmed"] },
      text: "你起草的法条得到了公意的支持。卢梭在页边画下记号，又提醒：今天站在你这边的人，明天可能用同一部法律对付你。",
    },
    {
      character: "卢梭",
      requires: { flags: ["clause-contested"] },
      text: "你的法条被公意驳回。卢梭没有撕掉它：被公开质疑过的法律，比没人敢质疑的法律更接近自由。",
    },
    {
      character: "卢梭",
      requires: { flags: ["radical-law"] },
      text: "你替他落笔，把荒地还给穷人。有人因此流血，也有人第一次拿到自己的地契；他不确定该谢你，还是怪你。",
    },
    {
      character: "卢梭",
      requires: { flags: ["public-reason"] },
      text: "你要求公意接受公开的检验。他把这句话抄在扉页：谁替人民说话，谁就得让人民反驳。",
    },
    {
      character: "卢梭",
      requires: { flags: ["thought:contract"] },
      text: "他看见你胸前的「公意之民」，苦笑了一下：相信公意的人，最后总要回答一个问题：谁替你数票？",
    },
    {
      character: "卢梭",
      text: "卢梭把自由与共同体放在同一张纸上。后人争论了两百年，还没有把纸上的两句话拆开。",
    },

    /* ---------- 尼采 ---------- */
    {
      character: "尼采",
      requires: { flags: ["master-morality"] },
      text: "他看见主人道德里的力量，也看见其中的残酷。你与他一起赞美强者时，别忘了问：谁在强者脚下。",
    },
    {
      character: "尼采",
      requires: { flags: ["slave-morality"] },
      text: "他看见弱者如何用道德保卫自己。你可以把这称作怨恨，也可以把它看作弱者难得的武器。",
    },
    {
      character: "尼采",
      requires: { flags: ["eternal-return"] },
      text: "他请你接受永恒轮回：同一生再来一次，你还愿意吗？这是他的试金石，也是他的重负。",
    },
    {
      character: "尼采",
      requires: { flags: ["sent-press"] },
      text: "你把书稿全部寄出。之后二十年无人读，再后来人人都在引用；他若知道，大概会说：我早说过，我为还没有出生的人写作。",
    },
    {
      character: "尼采",
      requires: { flags: ["both-morals"] },
      text: "你承认两种道德都住在人身上。他没有嘲笑你，只在纸上画了一根绳索：人就是这样，悬在动物与超人之间，也悬在深渊之上。",
    },
    {
      character: "尼采",
      requires: { flags: ["thought:critique"] },
      text: "你带着锤子来，他没有生气。他说：肯敲自己价值的人，才配谈创造；又补了一句，敲碎容易，重建很难。",
    },
    {
      character: "尼采",
      requires: { bond: "cold" },
      text: "你走时没有道别。他望着灯影说：孤独的人有两种，一种在等人，一种在等自己；后者更难。",
    },
    {
      character: "尼采",
      text: "尼采把锤子敲在价值上。锤子之后，他还想建造；可惜他留下的多半是碎片。",
    },

    /* ---------- 席勒 ---------- */
    {
      character: "席勒",
      requires: { flags: ["play-drive"] },
      text: "他把游戏看作自由的活动。你在其中也许体验过：不是逃避，而是人终于不必只做工具的时刻。",
    },
    {
      character: "席勒",
      requires: { flags: ["aesthetic-education"] },
      text: "他相信审美教育能弥合理性与感性的裂口。这也许太慢，可他说过：快的办法早已把人撕裂。",
    },
    {
      character: "席勒",
      requires: { flags: ["art-refuge"] },
      text: "你把艺术当作避难所。他也懂：在一个不够好的世界里，美先保住人的完整，再谈改造。",
    },
    {
      character: "席勒",
      requires: { marks: { beauty: 4 } },
      text: "你的审美印记已经很深。他会说：这不是天赋，是你曾认真看过一些无用之物。",
    },
    {
      character: "席勒",
      requires: { flags: ["garden-harmony"] },
      text: "花园各得其所，席勒在其中看见了他所说的游戏。他后来写道：美不证明什么，可它让人愿意再试一次。",
    },
    {
      character: "席勒",
      requires: { flags: ["garden-discord"] },
      text: "花园并不和谐，席勒却坐了很久。他说：不和谐也是一种布置，只要你知道自己为什么这样放。后来这句话进了他的书简。",
    },
    {
      character: "席勒",
      requires: { flags: ["parallel-lanes"] },
      text: "你说审美与政治应当并行。他点头：不把艺术当统治工具，也别指望它替政治斗争；这大概是他能接受的温和。",
    },
    {
      character: "席勒",
      requires: { flags: ["staged-risk"] },
      text: "你让那部影射时政的戏上演。剧院也许会被禁，可那晚观众看见了自己；他在后台低声说：这就是我写戏的理由。",
    },
    {
      character: "席勒",
      requires: { flags: ["thought:beauty"] },
      text: "花园里，他看见你手中的「游戏冲动」，便不再讲道理，只指着一株开得正好的花：你看，它不证明什么，也照样完整。",
    },
    {
      character: "席勒",
      text: "席勒在花园里散步。他相信人只有在游戏时才完整，而完整从来不是一件容易的事。",
    },

    /* ---------- 菲洛斯（同伴） ---------- */
    {
      character: "菲洛斯",
      requires: { bond: "warm" },
      text: "「你走到卷尾了，我还在。」菲洛斯拨亮灯芯，「下一卷若还翻，我陪你。」",
    },
    {
      character: "菲洛斯",
      requires: { bond: "cold" },
      text: "菲洛斯没有走近，只把灯留在桌上：「你不需要我，也能读完。」灯芯轻轻一响，「可我还是等到了卷尾。」",
    },
    {
      character: "菲洛斯",
      requires: { bond: "neutral" },
      text: "菲洛斯把书签夹在你停下的那一页：「不急。你读到的，已经是你自己的了。」",
    },
  ];

  function bondTierMet(tier, state) {
    const bond = state.companion ? state.companion.bond : 0;
    return SY.bonds.tier(bond) === tier;
  }

  function met(requires, state) {
    if (!requires) {
      return true;
    }
    if (requires.bond && !bondTierMet(requires.bond, state)) {
      return false;
    }
    return SY.requirements.met({ flags: requires.flags, marks: requires.marks }, state);
  }

  /* 按条目在数据中首次出现的顺序分组，每位角色一组。 */
  function groupedByCharacter() {
    const order = [];
    const groups = {};
    EPILOGUES.forEach(function (entry) {
      if (!groups[entry.character]) {
        groups[entry.character] = [];
        order.push(entry.character);
      }
      groups[entry.character].push(entry);
    });
    return order.map(function (character) {
      return groups[character];
    });
  }

  function firstMet(entries, state) {
    const match = entries.find(function (entry) {
      return met(entry.requires, state);
    });
    return match ? { character: match.character, text: match.text } : null;
  }

  /* 纯函数：只读传入的状态，每位角色输出恰好一条。 */
  function forState(state) {
    return groupedByCharacter().map(function (entries) {
      return firstMet(entries, state);
    }).filter(Boolean);
  }

  SY.epilogues = {
    for: forState,
    all: function () {
      return EPILOGUES.slice();
    },
  };
})();
