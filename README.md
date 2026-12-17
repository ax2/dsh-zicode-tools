# zicode 开发工具箱 · dsh-zicode-tools

[![npm version](https://img.shields.io/npm/v/dsh-zicode-tools.svg)](https://www.npmjs.com/package/dsh-zicode-tools)
[![npm downloads](https://img.shields.io/npm/dm/dsh-zicode-tools.svg)](https://www.npmjs.com/package/dsh-zicode-tools)
[![CI](https://github.com/ax2/dsh-zicode-tools/actions/workflows/check.yml/badge.svg)](https://github.com/ax2/dsh-zicode-tools/actions/workflows/check.yml)
[![license](https://img.shields.io/github/license/ax2/dsh-zicode-tools.svg)](https://github.com/ax2/dsh-zicode-tools/blob/main/LICENSE)

![zicode 开发工具箱：JSON 格式化](docs/screenshots/toolbox-json.png)

给开发者用的 DSH 工具集合：左侧栏底部有「开发工具箱」入口，**设置**里有一个分区，聊天里选中文字可以把内容直接送进工具箱，输入框工具行也有一个快捷按钮；完整面板里有 **20 个工具**、官网与公众号二维码。浏览器里的工具全部本地计算，不联网、不读会话内容；Host 侧另注册了一个只读的确定性工具 `zicode_toolbox`（见下文）。

当前版本：**0.5.1**

更多界面预览见 [docs/screenshots](docs/screenshots/README.md)（JSON、JWT 本地验签、CIDR、二维码、设置页）。

公众号文章（已拆成两篇）：[上篇：zicode 开发工具箱](articles/2026-12-17-dsh-zicode-tools-intro/article.md)（插件介绍与真实 DSH 入口截图）；[下篇：DSH 插件开发实战](articles/2026-12-17-dsh-plugin-development/article.md)（模式、UI 槽位、热门插件、发布与推广）。

## 入口

| 入口 | 位置 | 说明 |
| --- | --- | --- |
| 「开发工具箱」菜单 | 左侧栏底部、账号入口上方 | 点开是二级菜单（标题「zicode 开发工具箱」），直接列出常用工具；侧栏收起时显示为图标 |
| 菜单底部 | 菜单内 | 「全部工具…」「菜单设置…」「关于 zicode…」「GitHub / Star…」 |
| 设置分区 | **设置 → 菜单设置**（`settings.section`） | 同一个菜单设置页；导航里带工具箱图标 |
| 聊天选区 | 选中聊天文本后的悬浮胶囊 | 「用工具箱打开」：自动识别 JSON / JWT / URL，其余进文本工具 |
| 输入框工具行 | 输入框左侧（`conversation.input.left`） | 一个工具箱图标按钮，会话内快捷打开面板 |
| 完整面板页脚 | 面板底部 | 显示 **www.zicode.com** 链接与公众号二维码缩略图，点二维码进入「关于 zicode」 |
| 快捷键 | 默认 `Alt+Shift+Z`（Web 版 `Ctrl+Alt+Z`） | 打开完整面板；在 **设置 → 快捷键** 里可改 |

**二级菜单规则**

- 默认显示 **6 个**工具，可在「菜单设置」里改成 3–20 个。
- 排序默认「常用优先」：按你显式打开该工具的次数从多到少，次数相同按手动顺序。方向键浏览 tab 不会计入次数。
- 也可切到「手动排序」，用 ↑/↓ 调整全部 20 个工具的顺序；侧栏面板的工具列表同步使用这个手动顺序。
- 设置页可按工具点 ☆ 置顶收藏；收藏的工具排在菜单最前面。
- 使用次数、排序与收藏保存在浏览器本地（`localStorage`，键 `dsh-zicode-tools:prefs`），不经过 Host。
- 面板关闭后保持挂载并隐藏，已输入的草稿在本次页面生命周期内保留。

## 工具（20 个）

| 工具 | 能力 |
| --- | --- |
| **JSON** | 格式化（2/4 空格、Tab）、压缩、校验（行列位置）、键排序；导出 YAML / TOML / CSV / TypeScript 类型；从 YAML / TOML / CSV 导入为 JSON；JSONPath 查询（`$`、`.`、`[n]`、`[*]`、`['key']`）；JSON Schema（子集）校验 |
| **编码转换** | Base64（URL-safe / 无 padding）、URL 编码、表单 URL 编码（`+` ↔ 空格）、HTML 实体、Unicode 转义、UTF-8 十六进制，双向转换；把文件读成 Base64 data URL |
| **密码生成** | 长度 4–64，大写/小写/数字/符号任选，排除 `Il1O0o`、可自定义排除字符；`crypto.getRandomValues` 无偏随机；实时熵值、强度与离线破解耗时估算 |
| **正则测试** | 模式 + g/i/m/s/u/y/d 标志、实时高亮、匹配位置与捕获组、替换预览；文本超过 200000 字符时停止实时匹配 |
| **时间戳** | 实时秒/毫秒/本地/UTC/ISO；秒、毫秒或自动单位；时间戳 ↔ 日期双向转换；非法日期提示 |
| **颜色** | HEX / RGB / HSL / OKLCH 互转，支持 `#rgb`、`#rrggbb(aa)`、`rgb()`、`rgba()`、`hsl()`、`hsla()` 与常用颜色名；取色器与透明色块预览；对白/对黑 WCAG 对比度与 AA/AAA 等级 |
| **ASCII 码表** | 0–127 的 DEC/HEX/OCT/BIN/字符/名称；输入字符、十进制或 `0x41` 直接查；方向键浏览、回车复制 |
| **哈希** | SHA-1 / SHA-256 / SHA-384 / SHA-512；可选 HMAC 密钥；选择文件对字节求哈希；输出十六进制与 Base64；与已知摘要/Base64 比对 |
| **UUID** | UUID v4、UUID v7（时间有序）、ULID、NanoID；批量生成（1–50 个），可大写、可去短横线（v4/v7） |
| **文本对比** | 逐行 LCS diff，自动统一 CRLF，可忽略空白/大小写/空行，交换左右；标出新增/删除，可复制展示结果或 unified diff 格式 |
| **URL 解析** | 拆分协议/主机/端口/路径/查询串/锚点，解码查询参数，复制为 JSON |
| **文本工具** | 字符、UTF-8 字节、词、行、中文数统计；大小写与 camel/snake/kebab/CONSTANT 命名转换；压缩空白；行排序/去重/去首尾空白；转义/去转义；高频词 |
| **JWT 解码** | 解码 header/payload，显示 exp/iat/nbf、过期状态与 `alg`；用密钥（HS256/384/512）、PEM 公钥（RS/ES）或公开 JWK 在本地校验签名；不发送任何数据 |
| **Cron 解析** | 五段或六段式 Cron，支持 `?`、月份/星期英文缩写；解析字段 + 接下来 10 次运行时间（处理 DOM/DOW 的 OR 语义）；可选 UTC；未来 4 年无匹配时给出提示 |
| **CIDR / 子网计算器** | IPv4 地址/前缀或点分掩码；网段、广播地址、子网掩码、反掩码、首个/最后可用主机、可用主机数、地址总数、二进制掩码；/31 与 /32 按 RFC 3021 处理 |
| **cURL → 代码** | 解析常见 cURL 参数（`-X`、`-H`、`-d`、`--json`、`-u`、`-b`、`-A`、`-e`、`-G`、`-I`、`--url` 等）；生成 fetch、axios 或 Python requests 代码；`-k`/`-L`/未知参数会提示 |
| **Markdown 表格** | Markdown ↔ JSON ↔ CSV；支持转义竖线和引号；JSON → Markdown 接受对象数组或二维数组 |
| **.env 解析器** | 解析 `KEY=value`、`export` 前缀、单/双引号、转义、行内注释；重复键提示；输出 JSON |
| **Token 估算** | 按中英文/数字/符号分类估算 LLM token 数（区间）；同时统计字符、字节、词、行数。**不是精确 tokenizer** |
| **二维码** | 文本 → SVG 二维码（L/M/Q/H 纠错等级，可下载）；本地读取图片并解码（jsQR）；不联网 |

## DSH 原生集成

| 能力 | 槽位 / 服务 | 说明 |
| --- | --- | --- |
| 设置分区 | `settings.section` + `settings.section.icon` | id `zicode-tools`，复用菜单设置页（设置与插件详情页都会渲染） |
| 聊天选区动作 | `conversation.chat.selection-actions` | id `zicode-tools.selection`；用 `readText()` 取文本，关闭选区并把文本交给识别的工具 |
| 输入框按钮 | `conversation.input.left` | id `zicode-tools`，会话内的小图标按钮 |
| Agent 工具 | Host `ctx.tools.register` → `zicode_toolbox` | 只读、确定性、不读文件/会话；见下 |

### Host 工具 `zicode_toolbox`

Host 半边通过 `ctx.tools.register` 注册一个工具，供 Agent 直接计算：

- `transform`：Base64 / Base64URL / URL / HTML / Unicode / hex 编码或解码（`options.mode`、`options.direction`）
- `hash`：sha1 / sha256 / sha384 / sha512 / md5，可带 HMAC `key`、可选 `encoding`
- `cron_next`：5/6 段 Cron 的下几次运行时间（ISO 8601，可选 `count`、`utc`）
- `cidr`：IPv4 CIDR 详情
- `jwt_decode`：只解码，**不**校验签名
- `token_estimate`：粗略 token 估算

`zicode_toolbox` 不会写文件、不会发网络请求，也不会读取会话。它只依赖 `tools` 服务（`export const inject = ['tools']`），因此在任何 DSH profile 下都可加载。浏览器侧的工具与 Host 工具是两套实现，互不依赖。

## 按钮层级

- 每个工具最多一个**填充主按钮**：JSON「格式化」、编码「编码」、密码「生成」、UUID「生成」、Cron「接下来 10 次」、表格转 JSON；其余动作统一为描边按钮。
- 开关/多选使用胶囊（chip）；紧凑操作用 24px 图标按钮；侧栏导航与二级菜单行不带边框。
- 主按钮使用 DSH 的 `button-primary-fill` + `label-primary-foreground`：浅色主题近黑底白字，深色主题近白底深字，文字跟随主题翻转。这是宿主的语义令牌，不是写死的颜色，所以**不同主题下同一个按钮会呈现相反明暗**，属于预期行为。

## 品牌与官网

- 菜单标题、完整面板标题与插件详情页标题都显示 **zicode 开发工具箱**。
- 完整面板页脚常驻显示 **www.zicode.com** 与公众号二维码缩略图；点二维码或「公众号」进入 **关于 zicode** 页。
- 「关于 zicode」页包含：版本、官网链接与复制、软件模块入口、180px 公众号二维码（可直接扫码关注「字与码」），以及“软件模块入口与 DSH 插件落地页将在这里上线”的说明。
- 二维码原图来自 `https://zicode.com/qrcode_zicode.jpg`，以内嵌 data URL 形式随插件分发，离线可用；原图也随包保留在 [assets/qrcode_zicode.jpg](assets/qrcode_zicode.jpg) 以便替换。
- 后续在 www.zicode.com 软件模块上线入口/落地页后，只需改 `client.js` 顶部的 `BRAND_HOME` / `BRAND_SOFTWARE` 两个常量。

## 项目与 Star

- 源码与 Issue：[github.com/ax2/dsh-zicode-tools](https://github.com/ax2/dsh-zicode-tools)
- 二级菜单底部有 **GitHub / Star…** 入口；「关于 zicode」页有 GitHub 仓库、复制链接和 **Star 这个项目** 按钮。
- 如果这个工具箱帮到你，欢迎在 GitHub 点个 Star。

## 收录与推广 / Listings

以下提交均为公开记录，状态以各链接为准：

| 渠道 | 提交 |
| --- | --- |
| awesome-dsh-plugin（awesome-dsh-plugin.com、dsh-market 与 Discover 索引的数据源） | [PR #23861](https://github.com/awesome-dsh-plugin/awesome-dsh-plugin/pull/23861) |
| kejixiaoliang/awesome-dsh-plugins | [PR #297](https://github.com/kejixiaoliang/awesome-dsh-plugins/pull/297) |
| beancookie/awesome-dsh-plugin | [PR #355](https://github.com/beancookie/awesome-dsh-plugin/pull/355) |
| Alex-Yanggg/awesome-DSH-plugin | [PR #221](https://github.com/Alex-Yanggg/awesome-DSH-plugin/pull/221) |
| cccakeee/awesome-dsh-plugins（3132 条核验目录 + deepseekharnessplugins.com） | [Issue #106](https://github.com/cccakeee/awesome-dsh-plugins/issues/106) |
| ZASENJC/dsh-plugins-store（dshmk.com，topic 自动收录） | [Issue #16](https://github.com/ZASENJC/dsh-plugins-store/issues/16)（申请补充同步到 0.5.1） |
| dshhub.org | [Issue #120](https://github.com/coderPerseus/dsh-hub/issues/120)（自动页已存在，申请刷新到 0.5.1） |
| deepseekplugin.store | [Issue #331](https://github.com/Ericwong5021/deepseek-plugin-store/issues/331) → [PR #332](https://github.com/Ericwong5021/deepseek-plugin-store/pull/332) |

市场展示素材见 [screenshots.json](screenshots.json)、[docs/screenshots](docs/screenshots/README.md) 与 [assets/icon-256.png](assets/icon-256.png)。

## 安装

### 桌面版

1. 左侧栏 **插件** → **Add plugin**
2. 选择本目录 `dsh-zicode-tools`（本地目录安装会链接源码，改完重启/刷新即可生效）

### 命令行

```sh
dsh plugin --profile <profile> add link:/绝对路径/dsh-zicode-tools
# 或从 GitHub
dsh plugin --profile <profile> add github:ax2/dsh-zicode-tools
# npm 上也有这个包
dsh plugin --profile <profile> add dsh-zicode-tools
```

### 声明

`package.json` 里的 `engines.dsh` 为 `^0.3.0-rc.3`，与当前运行版本一致；更低或更高的大版本会被 DSH 拒绝加载。

## 实现说明

```
dsh-zicode-tools/
├── package.json        # dsh.bundle.patch + dsh.client + engines.dsh
├── cordis.patch.yml    # 插入 zicode-tools 一行
├── index.js            # Host：注册 zicode_toolbox
├── client.js           # 浏览器半边：槽位、二级菜单、设置、20 个工具
├── vendor/             # 内嵌的 qrcode-generator、jsQR 及其许可证
├── scripts/            # embed-vendor.mjs：把 vendor 文件嵌入 client.js
├── locale/en.json      # 插件管理器展示用的英文元数据
├── locale/zh.json      # 中文元数据
├── icon.svg            # 插件图标
├── docs/               # 详情页插图
├── assets/             # 公众号二维码原图（运行时用内嵌 data URL）
└── test/               # smoke.mjs（Client）与 host.mjs（Host 工具）
```

- 槽位：`sidebar.footer.action`、`shell.overlay`、`settings.section`、`settings.section.icon`、`conversation.chat.selection-actions`、`conversation.input.left`，全部通过 `ctx.slots.inject` + `ctx.slots.register` 注册，随插件卸载自动清理。
- 二级菜单：自绘 `role="menu"` 浮层（固定定位、测量锚点），支持 ↑/↓/Enter/Esc、点击外部关闭、焦点归位。
- 快捷键通过 `ctx.shortcuts.register` 注册，出现在「设置 → 快捷键」，冲突由宿主检查。
- 文案走 `ctx.locale` 命名空间 `zicode-tools`，内置中英文；其余语言回退英文。
- 样式只用 `--dsw-alias-*` / `--dsh-font-family-code` 主题变量，浅色/深色跟随宿主；不 import 任何 DSH Client 包，也不操作其他插件的 DOM。
- 每个工具面板包在错误边界里；关闭面板不卸载工具面板，所以草稿保留、也不会丢输入。
- **二维码库**：`qrcode-generator`（MIT）与 `jsQR`（Apache-2.0）已内嵌到 `client.js`，无需运行时安装或联网；许可证与来源见 [vendor/NOTICE.md](vendor/NOTICE.md)。修改 vendor 文件后运行 `npm run vendor` 重新嵌入。

## 兼容性

- 在 DeepSeek Harness `0.3.0-rc.3`（desktop profile）上重新验证。
- 哈希、随机数、UUID、JWT 校验依赖 `crypto.subtle` / `crypto.getRandomValues`；`http://127.0.0.1` 属于安全上下文，正常可用。

## 已知限制 / 安全边界

- JSON Path 是常用子集（`.`、`[n]`、`[*]`、`['key']`），不是完整的 JSONPath 实现。
- JSON Schema 校验覆盖常用关键字：`type`、`enum`、`const`、`properties`、`required`、`additionalProperties`、`items`、数值/字符串/数组长度边界、`pattern`、`uniqueItems`、`allOf`/`anyOf`/`oneOf`；不支持 `$ref`、`format`、`if`/`then` 等。
- YAML / TOML 都是常用子集：没有 anchors/aliases、多行块标量；TOML 只支持顶层为对象，不支持 null。
- ASCII 表固定 0–127；128 以上字符在查询卡里按 Unicode 码点显示。
- HTML 实体解码覆盖常用命名实体与全部数字实体，不覆盖 HTML5 的完整实体表。
- 复制依赖 `navigator.clipboard`（安全上下文）。
- 正则匹配在主线程同步执行，200000 字符以上停用实时匹配，但仍有灾难性回溯风险；请避免用不可信的正则模式对不可信文本做实时匹配。
- 二维码生成优先输出 SVG；解码图片尺寸很大时会占用较多内存。
- JWT 校验支持 HS256/384/512、RS256/384/512、ES256/384/512；不支持 `alg: none`，也不校验 `iss`/`aud` 等声明。
- cURL 转换只覆盖常见参数，`-F` multipart 暂不支持，会给出提示。
- 一些平台把折叠侧栏收成 0 宽时，侧栏菜单不可见；此时用快捷键打开完整面板。
- 面板页头显示的快捷键为默认值；改键后在「设置 → 快捷键」查看实际绑定。

## 开发自检

```sh
npm run check   # 语法检查
npm test        # smoke（Client 渲染与纯函数）+ host（zicode_toolbox）
npm run vendor  # 改了 vendor/ 后重新嵌入 client.js
```

- `test/smoke.mjs` 用最小 React 桩执行客户端模块，检查 6 个槽位、快捷键、中英词典一致性、20 个工具与设置页的默认渲染，以及一批纯函数（CIDR、编码、Cron、JWT 解码、JSON/YAML/TOML 转换、表格、cURL、dotenv、UUID v7/ULID 等）。
- `test/host.mjs` 直接调用 `zicode_toolbox` 的实现并检查注册形状。
- 两者都不模拟浏览器，也不替代真机视觉验证。

## English

A local-first developer toolbox for DeepSeek Harness **0.5.1**. Entry points: the sidebar-foot **Developer toolbox** menu with a second-level list of most-used tools (6 by default, adjustable, ordered by usage or manually, favoritable), a **Settings → Developer toolbox** section, an "Open in toolbox" action in the chat text-selection pill, a composer toolbar button, and `Alt+Shift+Z` (`Ctrl+Alt+Z` on the web). The full panel has 20 tools: JSON (format, validate, YAML/TOML/CSV export & import, TypeScript types, JSONPath subset, JSON Schema subset), encoding, password generator, regex tester, timestamps, color (OKLCH + WCAG contrast), ASCII, hashing (HMAC, files, compare), UUID v4/v7 + ULID/NanoID, text diff (unified diff), URL parsing, text tools, JWT decode with local HS/RS/ES signature verification, cron (5/6 fields, names, UTC), CIDR, cURL → fetch/axios/Python, Markdown table ↔ JSON/CSV, dotenv, token estimate (heuristic, not a tokenizer) and QR generate/scan. Everything in the browser runs locally; the Host half registers one read-only tool, `zicode_toolbox`, for deterministic helpers (transform, hash, cron_next, cidr, jwt_decode, token_estimate). Compatible with DSH `^0.3.0-rc.3`.

## License

MIT © 2026 ax2. Bundled qrcode-generator (MIT) and jsQR (Apache-2.0) retain their own licenses — see [vendor/NOTICE.md](vendor/NOTICE.md).
