# 公众号文章（两篇）

公众号稿按 WorkBuddy `wechat-tech-article` 规范写作和发布，归档源在 `D:\articles\`：

| 文章 | 归档目录 | 文件 |
| --- | --- | --- |
| 上篇：zicode 开发工具箱（插件介绍） | `D:\articles\2026-12-17-dsh-zicode-tools-intro\` | [article.md](2026-12-17-dsh-zicode-tools-intro/article.md)、[index.html](2026-12-17-dsh-zicode-tools-intro/index.html) |
| 下篇：DSH 插件开发实战（其余内容） | `D:\articles\2026-12-17-dsh-plugin-development\` | [article.md](2026-12-17-dsh-plugin-development/article.md)、[index.html](2026-12-17-dsh-plugin-development/index.html) |

归档目录里的 `index.html` 用 `images/` 相对路径；在只接受单文件的预览器里（例如 DSH 右侧 HTML 预览）图片不会加载，这时打开同目录的 `preview-embedded.html`，图片已经内嵌为 base64。

## 上篇：zicode 开发工具箱：20 个本地开发工具装进 DeepSeek Harness

- `images/toolbox-json.png` — JSON 面板预览
- `images/dsh-entry-menu.png` — **真机**：DSH 主界面左下角的开发工具箱菜单
- `images/dsh-entry-settings.png` — **真机**：设置 → 菜单设置（本插件的 settings.section）
- `images/dsh-entry-composer.png` — **真机**：输入框工具行的工具箱按钮
- `images/toolbox-jwt.png`、`images/toolbox-cidr.png`、`images/toolbox-qr.png` — 组件渲染的界面预览
- `images/cover.jpg` / `images/cover-wechat.jpg` — 16:9 / 2.35:1 封面

## 下篇：DeepSeek Harness 插件开发实战：从创造模式到发布推广

- 模式对比（DSH 0.3.0-rc.3 的 preset 源码差异）
- 插件能力地图、UI 槽位表
- 2026-12-17 的 dshmarket 热度榜（9 个筛后推荐 + 排除原因）
- zicode 开发工具箱的骨架、踩坑、发布与推广复盘
- 封面：`images/cover.jpg` / `images/cover-wechat.jpg`

## 公众号草稿状态

- 上篇草稿 media_id：`qAewqDXXxPuZgyfRt6pkDKSXahccqSAusPtTTk0DUiswUcSVbdpdCJ-KU3Xkg-X_`
- 下篇草稿 media_id：`qAewqDXXxPuZgyfRt6pkDJzDGHe8cO29mh8lTLY6AfEcnNP4PTA4D_ddZYxT5a1E`
- 两篇都已进入公众号草稿箱（**未群发、未发布**）。发布前可在草稿箱里预览；声明原创需在后台手动勾选。
- 公众号正文 API 只接受 jpg/png（`media/uploadimg`），所以 drafts 里用的是静态截图；GIF 在 `../docs/screenshots/demo-json.gif` 与 `../docs/screenshots/demo-jwt.gif`，供 README/博客使用，也可在公众号编辑器中手动换入。

## 数据口径

- 模式说明与差异：本机 DSH 0.3.0-rc.3 的 `dsh-client-ui-agent-preset` 文案与 `dsh-sdk-preset/presets/{standard,cordis}.patch.yml`。
- 槽位：本机运行时 Slots 目录与 `dsh-cordis-client-runner/src/client/slot-catalog.ts`。
- 热门插件：dshmarket.com 首页 Most installed（2026-12-17 快照，npm 近 30 天下载 + GitHub stars）与 dshmarket.com/report（2026-12-16：16,018 个插件）。
- 本插件：npm `dsh-zicode-tools@0.5.1`；写稿时 GitHub 1 star、0 fork，npm 近 30 天 651 次下载。

## 发布前记得

如果隔了几天才发，可重新抓 dshmarket.com 的 Most installed 榜单更新下载量；文章中的数字都是 2026-12-17 的快照。
