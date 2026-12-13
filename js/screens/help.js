/* ============================================================
   书页深处 · js/screens/help.js
   玩法说明浮层：打开、关闭与键盘 Esc 的落点。
   ============================================================ */
(function () {
  "use strict";

  const SY = (window.SY = window.SY || {});
  const dom = SY.dom;
  const screens = (SY.screens = SY.screens || {});

  /* 焦点陷阱的释放函数：关闭时解绑键盘并把焦点还给打开者。 */
  let releaseTrap = null;

  const HELP_ENTRIES = [
    ["六枚印记", "每一次选择都会在悲剧、权力、理性、契约、谱系、审美六枚印记上留下分值；结局的谱系图由此绘成。"],
    ["回响", "标有“回响”的选项，是因为你在前面的门里说过的话。经典之间彼此回响，你的立场也会被后来的人追问。"],
    ["判词", "每道门的判词由你的具体选择决定，同一道门可以读出不同的判词。没有标准答案，只有你愿意承担的立场。"],
    ["隐藏门", "当审美印记足够、且走过至少三道门之后，门录深处会显现第七扇门。"],
    ["键盘", "按 1–3 选择回答；Enter 或空格继续；Esc 关闭本说明。"],
    ["读书笔记", "通关后可导出 Markdown 笔记，包含你的回答、判词与沿途收下的摘句。"],
  ];

  function open() {
    if (document.querySelector(".help-backdrop")) {
      return;
    }
    const opener = document.activeElement;
    const backdrop = dom.el("div", "help-backdrop");
    const panel = buildPanel();
    backdrop.appendChild(panel);
    backdrop.addEventListener("click", function (event) {
      if (event.target === backdrop) {
        close();
      }
    });
    document.body.appendChild(backdrop);
    document.addEventListener("keydown", handleKeydown);
    releaseTrap = SY.focus.trap(panel, opener);
    const closeButton = panel.querySelector("button");
    if (closeButton) {
      closeButton.focus();
    }
  }

  /* 浮层打开时由它自己接管 Esc，全局键盘处理会主动让路。 */
  function handleKeydown(event) {
    if (event.key === "Escape") {
      event.preventDefault();
      close();
    }
  }

  function buildPanel() {
    const panel = dom.el("div", "help-panel");
    panel.setAttribute("role", "dialog");
    panel.setAttribute("aria-modal", "true");
    panel.setAttribute("aria-label", "玩法说明");
    panel.appendChild(dom.el("h3", "help-panel__title", "玩法说明"));

    HELP_ENTRIES.forEach(function (entry) {
      const item = dom.el("p");
      item.appendChild(dom.el("strong", "", entry[0] + "："));
      item.appendChild(document.createTextNode(entry[1]));
      panel.appendChild(item);
    });

    const actions = dom.el("div", "help-panel__actions");
    actions.appendChild(dom.button("知道了", "btn", close));
    panel.appendChild(actions);
    return panel;
  }

  function close() {
    const backdrop = document.querySelector(".help-backdrop");
    if (!backdrop) {
      return;
    }
    backdrop.remove();
    document.removeEventListener("keydown", handleKeydown);
    if (releaseTrap) {
      releaseTrap();
      releaseTrap = null;
    }
  }

  screens.help = { open: open, close: close };
})();
