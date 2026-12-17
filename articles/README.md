# 公众号文章稿：DSH 插件开发实战

本目录是公众号《DeepSeek Harness 插件开发实战：从「创造模式」到一个 20 合 1 的 DSH 插件》的发布素材。

| 文件 | 用途 |
| --- | --- |
| [dsh-plugin-development.md](dsh-plugin-development.md) | 文章源稿（Markdown，含图片/GIF 相对路径） |
| [dsh-plugin-development.html](dsh-plugin-development.html) | 浏览器阅读版（用 Python-Markdown 由源稿生成） |
| [cover.png](cover.png) | 公众号封面（900×383，2.35:1） |
| [cover-square.png](cover-square.png) | 方形封面备选（460×460） |
| [../docs/screenshots/](../docs/screenshots/README.md) | 文章用截图与 GIF（5 张 PNG + 2 张 GIF） |

## 建议的标题 / 摘要

- 标题：**从「创造模式」到一个 20 合 1 的 DSH 插件：DeepSeek Harness 插件开发实战**
- 备选：**DeepSeek Harness 插件开发实战：模式、槽位、热榜与发布推广，一次讲清**
- 摘要：拆解 DSH 创造模式与标准模式、插件能力地图与 UI 槽位，附 2026-12 最新热门插件榜，并复盘 zicode 开发工具箱从 0 到 0.5.1 的发布与推广。

## 截图与 GIF 清单

1. `../docs/screenshots/toolbox-json.png` — 头图：JSON 工具主界面
2. `../docs/screenshots/demo-json.gif` — JSON 格式化操作（5 帧，4.6 秒）
3. `../docs/screenshots/demo-jwt.gif` — JWT 本地验签（5 帧，5.5 秒）
4. `../docs/screenshots/toolbox-cidr.png` — CIDR 子网计算器
5. `../docs/screenshots/toolbox-qr.png` — 二维码工具
6. `../docs/screenshots/settings.png` — 设置 → 开发工具箱

## 发布提示

- 公众号编辑器不直接吃 Markdown。可以在 mdnice / doocs/md 等工具中打开
  `dsh-plugin-development.md`，渲染后复制到公众号编辑器；图片需要按提示重新上传。
- 封面用 `cover.png`；文内 GIF 可当作图片上传（两张 GIF 各约 0.3 MB）。
- 正文里的相对路径只适合作者本地/浏览器阅读版，搬进公众号后要换成上传后的图片。
- 截图是**插件真实 React 组件**在无头 Chromium 中按 DSH 浅色主题 token 渲染的
  界面预览（并加了宣传用的背景/标题条），不是完整 DSH 窗口的截图；正文末尾也已注明。

## 数据口径（写稿时间 2026-12-17）

- 模式说明、预设差异：本机 DSH **0.3.0-rc.3** 的 `dsh-client-ui-agent-preset`
  模式说明文案与 `dsh-sdk-preset/presets/{standard,cordis}.patch.yml`。
- 槽位：本机运行时 Slots 目录 + `dsh-cordis-client-runner/src/client/slot-catalog.ts`。
- 热门插件：`dshmarket.com` 首页 **Most installed**（npm 近 30 天下载 + GitHub stars）
  与 `dshmarket.com/report/`（截至 2026-12-16，目录 16,018 个插件）的 2026-12-17 快照。
- 本插件数据：GitHub API（1 star、0 fork）与 npm downloads API（近 30 天 651 次，
  数据区间 2026-11-16 ～ 2026-12-15），版本 0.5.1。
- 收录进展：awesome-dsh-plugin 的 PR 已过 **Submission gate**，其余 PR/Issue 仍
  在等待；写稿时未合并。具体链接见正文「5.5 推广」和仓库 README 的收录表。

## 编辑时请核对

- 文章里所有下载量/star 数都是 2026-12-17 的快照，发布前如已过几天，可重新抓取
  dshmarket.com 首页的 `Most installed` 榜单再更新数字。
- 文中「DSH 没有内置索引源」「需要开启实验性自定义插件索引」的说法出自 DSH
  0.3.0-rc.3 的 `docs/user/guide/plugin-market.zh.md`。
