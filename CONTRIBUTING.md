# 协作指南（CONTRIBUTING）

欢迎加入《书页深处》的开发。本文件说明如何在不互相踩坑的前提下把改动送进仓库。

## 一、拿到项目

```powershell
git clone https://github.com/DIO07-0309/shuye-shenchu.git
cd shuye-shenchu
```

在浏览器里打开 `index.html` 即可试玩；打开 `tests/harness.html` 会自动跑完整测试台（当前应全部通过）。

## 二、工作流

1. **不要直接改 `main`**。每人从最新 `main` 开一个分支：
   ```powershell
   git checkout main
   git pull origin main
   git checkout -b feature/<你的名字>-<简短主题>
   ```
2. 小步提交，一次提交只做一件事：
   ```
   feat(gate): add an echo option to the Nietzsche gate
   fix(topics): keep the proceed button after the budget ends
   ```
3. 推送并发起 PR：
   ```powershell
   git push -u origin feature/<你的名字>-<简短主题>
   ```
4. 至少一位组员在 PR 里评审后合并。合并请用 **merge commit**（不要 squash），这样每个人的提交历史会保留在 `main` 上，贡献统计才有依据。

## 三、提交前自查

- [ ] `tests/harness.html` 全部通过（有失败必须修好再提交）
- [ ] 新功能带测试；测试写真实行为，不写空断言
- [ ] 函数不超过 40 行，一个文件只负责一件事
- [ ] 文本为简体中文；引用经典时标注出处，无法确证的标“大意”
- [ ] 没有引入外部库或网络请求（作品必须离线可运行）
- [ ] 动效尊重 `prefers-reduced-motion`

## 四、什么算贡献

`docs/contributions.md` 记录了每个人的贡献。以下都算，且都应在表里登记：

| 类别 | 例子 |
|---|---|
| 代码 | 功能、修复、重构、测试 |
| 内容 | 门的文本、话题、代价、判词、尾声、文档 |
| 评审 | 在 PR 里指出问题、提出修改建议并被采纳 |
| 测试 | 补充回归用例、手工试玩并报告问题 |
| 设计 | 界面、插画提示词、排版 |
| 展示与组织 | 上台报告、演示准备、会议组织、任务协调 |

建议每周更新一次，按 `docs/contributions.md` 里的权重计算总分。

## 五、代码地图

- `js/data/gates-*.js`：每门经典的全部文本与选项（最常改）
- `js/data/assets.js` / `assets/img/`：位图与立绘清单
- `js/systems/`：印记、门、话题、代价、关系、思想卡等机制
- `js/screens/`：各屏幕的渲染
- `tests/`：测试台与各套件
- `docs/`：设计文档、实施计划、H3 接入说明

改内容优先改 `js/data/`；机制有疑问先看 `docs/2026-12-07-叙事升级-设计.md`。
