# 从「创造模式」到一个 20 合 1 的 DSH 插件：DeepSeek Harness 插件开发实战

> 写给想给 DeepSeek Harness 写插件的你：模式选择、能力地图、UI 槽位、热门插件、从 0 到发布的完整复盘。
> 文末有能直接装的插件，和一个很小、但很有用的请求。

![zicode 开发工具箱的 JSON 工具界面](../docs/screenshots/toolbox-json.png)

*图：zicode 开发工具箱的主面板（由插件真实 React 组件渲染的界面预览）*

DeepSeek Harness（下称 DSH）最特别的地方，不是它多会写代码，而是它把自己也做成了插件：模型接入、工具、会话存储、终端、沙箱、界面，甚至 Agent 的工作方式，都可以换、可以加、可以重排。

这意味着：**给 DSH 加功能，不用改它的源码，写一个插件就行。**

我用 DSH 的「创造模式」做出了 **zicode 开发工具箱（dsh-zicode-tools）**：一个包含 20 个本地开发工具、接入 6 个 UI 槽位、还带一个只读 Host 工具的插件，目前版本 0.5.1。这篇文章把整个过程摊开来讲——它为什么能被做出来、怎么做、怎么发布、怎么让别人找到。

---

## 01 创造模式 vs 标准模式：差别不只是「多几个工具」

在 DSH 里新建任务时，选完模型，还要选一个 **Agent 预设（preset）**：一份「用哪些插件、用什么提示词」的清单。同一个模型，换个预设，就是一个不同的工作方式。

DSH 0.3.0-rc.3 内置的模式里，和我们写插件最相关的是这两个：

| | 标准模式 | 创造模式 |
| --- | --- | --- |
| 官方说明里的定位 | 日常编程、文件处理、资料整理 | 专注于定制 DSH |
| 能做什么 | 直接调用工具读写文件、检索、执行终端命令；包含 Skills、计划、目标、子 Agent、工作流、插件管理、只读运行时检查、上下文压缩 | 与标准模式共用只读运行时检查和 `dsh-doc` 指引；可以创建插件来添加能力或界面，也可以创建预设来组合工具和提示词 |
| 结果怎么生效 | 修改代码或文件 | 让 Agent 完成安装并验证；插件可能即时加载，也可能需要重启；新建的预设在新任务里选择 |

上面这几句不是我的概括，而是 DSH 0.3.0-rc.3 里「模式说明」的原文。

（DSH 里还有 PTC、极简、聊天等模式，这里只比较和插件开发关系最密切的两个。）

### 源码里到底差在哪？

我翻了本机安装包里的预设源码（0.3.0-rc.3）：

- 标准预设的 id 是 `standard`，创造预设的 id 是 `cordis`。
- 两者共享**绝大多数工具行**。`tool-cordis`（只读运行时检查）和 `dsh-doc` 指引，两边都有。
- 创造模式的人设里多了一句：**“You help the user customize DeepSeek Harness itself.”**（你帮助用户定制 DeepSeek Harness 本身）。
- 有 `profileContext` 时，创造模式会启用 `plugin_market` 工具（标准预设里这一行是禁用的）。
- 工具说明的白名单略有不同（创造模式排除了 `official-plugins` 和 `personalized-pages` 两个 skill）。

所以别被名字骗了：**创造模式不是一个单独的插件 IDE，也不是标准模式的「高级版」。** 它并没有换内核；改变的是任务目标、文档和工具上下文——让 Agent 的注意力放在「改 DSH 自己」这件事上。

当然，标准模式也能写插件；真正决定结果的是你有没有把需求、入口和验收说清楚。但如果你想做的是「给 DSH 加一个工具／界面／一个新预设」，创造模式是更顺手的默认工作台。它把这几件事放在了一起：

1. **有明确的角色设定**：Agent 知道自己在帮你定制 DSH，而不是顺手写个脚本。
2. **有 `dsh-doc` 这条文档路径**：它会引导 Agent 用运行时检查、已安装文档、包源码来找事实，而不是靠旧博客猜槽位名。
3. **有只读运行时检查**：能查 Service、Event、Config、Runtime、Tool，以及当前页面的 Slot 和主题 token。
4. **有插件管理工具**：能写、能装、能验证，而不是只生成代码。
5. **官方帮助明确建议**：要求 Agent「完成安装并验证实际效果」——这一点非常关键。

### 一句提示词，决定它是「写代码」还是「做插件」

不要只说「帮我写一个插件」。下面这个模板，是我实际用过、也推荐你在创造模式里使用的：

```text
新建任务 → 选择「创造模式」。

帮我写一个 DSH 插件：<名字>。
要解决的问题：<一句话>。
交互入口：<侧栏底部 / 设置页 / 输入框左侧 / 聊天选区…>。
验收标准：<能做什么；关闭再打开；刷新后；异常输入怎么处理>。
约束：<只读 / 不联网 / 不读取会话 / 不修改哪些文件>。
请先检查当前 DSH 版本、已有插件和槽位，再实现、安装，并验证入口真的可用。
最后告诉我改了哪些文件、如何卸载回滚、是否还需要重启。
```

还有一个容易忽略的点：**模式选择不等于权限设置**。模式决定 Agent 拿了哪些工具、用什么提示行事；它到底能不能写文件、跑命令，仍受 DSH 的权限和审批约束。

---

## 02 DSH 插件能干什么？一张能力地图

DSH 的插件是一个 Cordis 模块：导出一个 `apply(ctx)`，通过 `ctx` 注册能力；需要别的服务，就写 `export const inject = ['tools']`。注册的东西在插件卸载时会自动清理；如果需要手动收尾（关闭连接、定时器等），放进 `ctx.effect(() => cleanup)`。

从「一个插件能加什么」看，大致是这些方向：

- **给 Agent 加工具**：通过 `ctx.tools.register(tool)` 注册带参数 schema、返回值和展示方式的新工具。文件、终端、搜索、子 Agent，本质上都是这种插件。本文的 `zicode_toolbox` 也是。
- **接模型或模型 provider**：通过 LLM 适配器接入新的模型、账号或协议。像一个免费模型聚合、自定义 provider，都是这一类。
- **改运行流程**：监听工具执行前后、模型请求、系统提示词组装等事件，做拦截、改写、放行或补充上下文。更强的拦法还有 `guard`。
- **提供服务和状态**：注册 Service 给别的插件用；提供设置、存储、会话投影、凭据能力；把状态持久化或从会话日志推导出来。
- **加界面（UI）**：往 DSH 的各个「槽位」注册 React 组件，做侧栏入口、设置页、输入框按钮、工具卡片、弹窗、右键菜单……下一节专门讲。
- **创造新「模式」**：用一个 `@deepseek-ai/dsh-agent-preset` 组合包，把工具和提示词组合成新的 Agent 预设。它本身也是一个插件。
- **接入 MCP / 技能**：挂 MCP 服务器、提供 Skill、把外部服务的能力接进会话。
- **其它体验**：主题、快捷键、命令、通知、音视频、视觉……DSH 里几乎所有看得见、调得动的东西，背后都可能是一个插件。

记住一个结构就够了：

```text
package.json（dsh.bundle.patch）
  └─ cordis.patch.yml（insert / 覆盖插件行）
       ├─ Host 插件 → ctx.tools / 事件 / Service / 存储
       └─ Client 插件 → slots（React UI）+ 快捷键 + 多语言
```

---

## 03 如果想加 UI，能加在哪里？

DSH 的界面扩展不是「塞一个 iframe」。它是一套 React 槽位系统：你在 Client 模块里把组件注册进某个 slot，宿主页面在那个位置渲染它。

一个最小的注册长这样：

```js
ctx.slots.inject('settings.section', () => ctx.slots.register({
  name: 'settings.section',        // 槽位名
  id: 'zicode-tools',              // 你的条目 id，避免和别人的冲突
  order: 100,
  label: () => translate('settings.title'),
}, SettingsSection))                // 你的 React 组件
```

`inject` 让注册跟着「槽位的归属」走：拥有者卸载了，你的注册也会被移除；拥有者恢复，它才会重新注册。不要越过槽位去改 DOM。

0.3.0-rc.3 的 slot 目录有一百多个槽位（有 list、single、keyed、hoc、chain 等类型），**最容易上手的入口**大概是这些：

| 入口场景 | 槽位 | 说明 |
| --- | --- | --- |
| 侧栏底部常驻按钮 | `sidebar.footer.action` | 在「设置」旁边。工具箱 / 常驻入口最合适 |
| 整窗浮层或弹窗 | `shell.overlay` | 盖在所有列之上的全框架浮层，不依赖侧栏宽度；我们的完整面板放这里 |
| 设置页 | `settings.section` + `settings.section.icon` | 一个单独的设置页面；用同一个 id 注册图标 |
| 设置页标题栏动作 | `settings.action` | 设置页内容列头部、关闭按钮前的小动作 |
| 输入框工具条 | `conversation.input.left` / `conversation.input.right` | 输入框工具行左右两侧的紧凑控件 |
| 输入框上方整行 | `conversation.input.dock` | 适合提示条、状态条 |
| 输入框下方 | `conversation.composer.dock` | 环境型入口，不抢输入焦点 |
| 一条完成回复的操作行 | `conversation.chat.assistant-actions` | 对回答做点什么：导出、分享、分析 |
| 文本选区胶囊 | `conversation.chat.selection-actions` | 「引用文本」后面的次级动作；owner 会给你 `readText()`、`clearSelection()`、`dismiss()` |
| 一轮结束后的挂件 | `conversation.chat.turnTail` | 放在已完成 Turn 的操作行之前 |
| Markdown 代码块 | `conversation.chat.markdown.fence` | 按语言包一层：代码块可交互化 |
| 工具调用卡片 | `tool.call.toolview` | 按工具名（wire name）key 路由；自定义工具结果的展示 |
| 文件预览工具栏 | `sidebar.right.tab.document.actions` | 知道文件 Host 路径后，在预览工具条里加动作 |
| 插件页扩展 | `plugins.tab`、`plugins.detail.section`、`plugins.detail.actions`、`plugins.add.actions` | 加标签页、详情页区块、详情按钮、添加插件后的操作项 |
| 会话右键菜单 | `contextMenu.content` | 按 owner 派发的 key 渲染（`session`、`tab` 等） |
| 会话行悬停按钮 | `sidebar.workspaces.session.row.action` | 会话行尾部、`...` 菜单之后的按钮 |

一个经验：

- **常驻入口** → `sidebar.footer.action`
- **需要大空间** → `shell.overlay`（或找一个已经分配空间的区域，不硬挪宿主布局）
- **设置** → `settings.section`
- **贴着输入框** → `conversation.input.left`、`conversation.input.dock`
- **贴着消息或工具结果** → `conversation.chat.*`、`tool.call.toolview`
- **贴着插件管理** → `plugins.*`

### 写 UI 插件时的几个硬约束

- 具体槽位名以**当前运行实例**为准。用创造模式的运行时检查查 Slot 目录，别从旧文章里复制一个好几年没变的槽位名。
- 全屏浮层放 `shell.overlay`；如果组件在输入框里而你又用了 `position:fixed`，文档明确要求挂到 `document.body`，否则会被输入框容器困住。
- React 用模块加载器给你的 `require('react')`（我们就是这样写的），不要自己再打一份 React；不要 import DSH 的 Client 内部包。
- 样式用 DSH 的主题 token（`--dsw-alias-*` 等），这样浅色、深色、主题切换时才跟着变；文案走 `ctx.locale`。
- `ctx.slots.inject` 负责归属和自动卸载，别自己 `document.body.appendChild` 一个永久节点。
- 给 UI 用 `aria-*`、键盘焦点、Esc 关闭；这些在 DSH 里不是「加分项」，是能不能用的底线。

---

## 04 最流行的 DSH 插件有哪些？（2026-12-17 数据）

先说数据口径，因为「热度」这件事很容易被滥用：

- 来源是 **dshmarket.com** 首页的 **Most installed** 榜，抓取时间是 **2026-12-17**；
- 下载量是 **npm 近 30 天下载**，星数来自同一页面；dshmarket 的生态报告显示，截至 2026-12-16，目录里有 **16,018** 个插件；
- 这些数字只说明「装的人多」，**不是安全审计，也不是质量背书**——详情页的静态扫描只做提示，而且有的插件还没被扫描过。

我按这份榜，做了三步筛选：去掉已被 DSH 0.3.0-rc.3 内置能力覆盖的，去掉作者/安全信号明显异常的，去掉使用量过小的。**按下载量排序，值得先看的 9 个是：**

| 插件 | 它做什么 | Stars | 近 30 天下载 |
| --- | --- | ---: | ---: |
| [WNLUO/dsh-mobile-plugin](https://github.com/WNLUO/dsh-mobile-plugin) | 用手机/平板访问你的 DSH：会话、工作区、审批、文件管理 | 969 | 11,732,329 |
| [ranxianglei/billion-context](https://github.com/ranxianglei/billion-context) | 长上下文压缩，少花 token，撑更长的单会话 | 9,427 | 4,023,926 |
| [bowenliang123/dsh-context](https://github.com/bowenliang123/dsh-context) | 上下文洞察：token、缓存、工具加载、活动热力图 | 5,622 | 687,099 |
| [flymysql/dsh-remote](https://github.com/flymysql/dsh-remote) | 通过 SSH 用远程工作区：文件、终端、Git、远程构建 | 448 | 577,591 |
| [lijiaqi-AI-Product-Manager/dsh-agent-compare](https://github.com/lijiaqi-AI-Product-Manager/dsh-agent-compare) | 2–6 个回答/文件/网页并排比较，盲选或公开对比，再采用 | 582 | 520,156 |
| [omdsh-dev/DSH-better-sidebar](https://github.com/omdsh-dev/DSH-better-sidebar) | 把侧栏做成完整工作台：文件编辑、终端、Git、子 Agent | 5,497 | 414,948 |
| [drscrewdriver/dsh-browser-cdp](https://github.com/drscrewdriver/dsh-browser-cdp) | 给 Agent 一个可见的、通过 CDP 驱动的浏览器 | 79 | 407,510 |
| [PC2005-cloud/dsh-pet](https://github.com/PC2005-cloud/dsh-pet) | DSH 桌宠：透明动画、状态气泡、互动 | 7,254 | 392,154 |
| [Han-1413141/dsh-cost-meter](https://github.com/Han-1413141/dsh-cost-meter) | 每个会话、每天花了多少钱，预算和成本监控 | 852 | 285,105 |

注意到没有：**排在前面的并不都是「再给 Agent 加一个工具」**。让 DSH 上手机、压上下文、看成本、换工作台、做对比——这些「用它的时候真正会疼的地方」，一样能做成热门插件。

### 下载量不低，但我没有放进首推表的

- **dsh-windows-mcp**（★3,795，898,531 次/30 天）和 **dsh-windows-parallel-mcp**（★7，342,172 次/30 天）：DSH 0.3.0-rc.3 已经内置了 Computer Use / CUA（这台机器上就启用了 Windows provider）。第三方 Windows-MCP 桥接不是没用了，但它不再是「必须装」的首选。
- **dsh-tokenbank**（★5，719,307 次/30 天）：下载量很高，但只有 5 个 star，dshmarket 的描述还特别提醒「它的 HTTP 路由没有 DSH 访问校验，浏览器里打开的网页可能调用它」。热度不等于可以放心装。
- 另外，DSH 已内置的终端、文件预览、右侧栏浏览器标签、定时任务、会话统计、上下文压缩等，不再作为「必装插件」推荐。

**看榜的正确姿势**：点进详情页看它最近有没有更新、兼容哪些 DSH 版本、静态扫描标了什么、安装命令是不是 npm 预构建包。然后在临时 profile 里先试，再放进日常环境。

---

## 05 实战：zicode 开发工具箱是怎么做出来的

故事的开头很朴素：我天天在做 JSON 格式化、Base64、时间戳转换、JWT 解码、Cron 表达式、子网计算、正则测试……这些事每次都要开网页版工具，数据还要贴来贴去。

于是就想到：能不能把这些小工具塞进 DSH，变成一个「本地、离线、随手打开」的开发工具箱？

### 5.1 先选定一个「真问题」，再列验收

最后做出来的 zicode 开发工具箱有 **20 个工具**：

| 类别 | 工具 |
| --- | --- |
| 数据格式 | JSON（含 YAML/TOML/CSV 互转、TS 类型、JSONPath、JSON Schema 子集）、Markdown 表格、.env |
| 编解码与哈希 | 编码转换、哈希（HMAC、文件、比对）、JWT 解码与本地验签 |
| 开发日常 | 正则测试、时间戳、Cron、CIDR、cURL 转 fetch/axios/Python、URL 解析 |
| 文本 | 文本对比、文本工具、Token 估算 |
| 生成器 | 密码、UUID v4/v7 + ULID/NanoID、二维码（生成与识别）、颜色与对比度、ASCII 表 |

有**三个约束**是贯穿始终的：全部在浏览器本地计算、不联网、不读取会话；每个工具最多一个主按钮；界面必须跟随 DSH 的浅色/深色主题。

![JSON 格式化的实际操作：输入 → 点格式化 → 结果](../docs/screenshots/demo-json.gif)

*图：JSON 工具的真实交互（GIF）*

### 5.2 一个 DSH 插件的最小骨架

**第一步，`package.json` 里声明 `dsh.bundle`（必须）和 `dsh.client`（有界面才需要）。** 这是最常见的踩坑点之一——只写 `dsh.client` 的包能装但不会被当作插件激活。

```json
{
  "name": "dsh-zicode-tools",
  "version": "0.5.1",
  "type": "module",
  "exports": {
    ".": "./index.js",
    "./client": "./client.js",
    "./locale/*.json": "./locale/*.json",
    "./icon": "./icon.svg"
  },
  "dsh": {
    "bundle": { "patch": "./cordis.patch.yml" },
    "client": { "platform": "web", "immediately": true }
  },
  "engines": { "dsh": "^0.3.0-rc.3" }
}
```

> 这里省略了 `dsh.client.inject` 的完整列表。`engines.dsh` 写上你**真的验证过**的范围，让宿主在版本不兼容时直接拒绝加载。

**第二步，`cordis.patch.yml` 插入你的组合包：**

```yaml
- insert:
    - id: zicode-tools
      name: dsh-zicode-tools
```

**第三步，Host 半边（`index.js`）：给 Agent 一个只读的确定性工具。**

```js
export const inject = ['tools']

export function apply(ctx) {
  ctx.effect(() => ctx.tools.register(TOOL))
}
```

`TOOL` 的名字叫 `zicode_toolbox`，声明了 `host: 'independent'`，有 `transform`、`hash`、`cron_next`、`cidr`、`jwt_decode`、`token_estimate` 六个 action。它不读文件、不读会话、不联网，让 Agent 在对话里也能直接算 Base64、哈希、Cron 或 CIDR，而不用多开网页。

**第四步，Client 半边（`client.js`）：一个普通的浏览器模块。**

```js
window.__ModuleLoader__.load({
  id: 'dsh-zicode-tools',
  factory(require) {
    const React = require('react')
    // ... 20 个工具组件、词典、快捷键
    return { inject: ['slots', 'locale', 'shortcuts'], apply }
  },
})
```

`apply` 里注册了 **6 个槽位**和 **1 个快捷键**：

| 槽位 | 做什么 |
| --- | --- |
| `sidebar.footer.action` | 侧栏底部「开发工具箱」菜单 |
| `shell.overlay` | 完整的 20 工具面板 |
| `settings.section` + `settings.section.icon` | 「设置 → 开发工具箱」页（这一行是两个槽位） |
| `conversation.chat.selection-actions` | 聊天里选中文字后的「用工具箱打开」 |
| `conversation.input.left` | 输入框工具条上的快捷按钮 |

还有一个 `Alt+Shift+Z`（Web 是 `Ctrl+Alt+Z`）快捷键，以及 372 个中英文词典 key。用户还可以在设置里调整菜单显示的工具数量（3–20）、按使用次数或手动排序、收藏置顶——这些只存在浏览器 `localStorage`，不经过 Host。

### 5.3 那些「只有真做过才知道」的坑

**① 焦点陷阱不能只看「焦点在不在弹窗里」。**

我们最初的 `Escape` / Tab 焦点陷阱，第一步判断是「当前焦点在弹窗内才处理」。结果：点了一下弹窗里的普通文字，浏览器把焦点移到 `document.body`，再按 Esc 就没反应了，Tab 也跑出去了。

修复思路：弹窗开着就要处理 `Escape`；如果发现焦点跑出去了，Tab 时主动把它拉回弹窗的第一个可聚焦元素，而不是直接 `return`。

**② 关闭时不卸载，草稿才留得住。**

我们本来 `if (!open) return null`，关一次面板，JSON、JWT、对比里的文本全清空了。改成「关闭 = 隐藏、保持挂载」后，输入保住了。但要注意：`.zct-backdrop` 自己写了 `display:flex`，会覆盖 HTML 的 `hidden` 属性，必须额外写 `.zct-backdrop[hidden]{display:none}`。

**③ `__proto__` 会让你的 JSON「键排序」悄悄丢数据。**

`JSON.parse('{"__proto__":{"a":1},"z":2}')` 里 `__proto__` 是真实的自有属性。如果排序时用 `sorted[key] = value`，它会被当成原型 setter，键就没了。后来改成 `Object.fromEntries(keys.sort().map(k => [k, sortDeep(value[k])]))`。

**④ 超长标签会盖住值。**

做 CIDR 工具时，值行沿用了颜色工具的 row：左边标签固定 44px，原来只够放 `HEX`、`RGB` 这种短词。结果「首个可用主机」「可用主机数」这种长标签压到了值上——**单元测试完全看不出来，是渲染出截图才发现的**。把标签列改成 96px 就好了。

**⑤ 每个工具都加错误边界，别让一颗老鼠屎坏一锅汤。**

20 个工具的面板一开始全部挂载。某个工具 render 时抛错，会把整个 slot 入口打空。于是每个工具外面都套了 React 的 `ToolErrorBoundary`：一个工具炸了，只显示错误卡片和「重试」。

**⑥ 打不开就降级，别把浏览器卡死。**

正则工具在超过 20 万字符时停止实时匹配，避免主线程被正则回溯卡住；JSON、Markdown 表格等都给出明确的错误信息，不抛整页异常。

**⑦ 第三方库怎么「塞进」单文件 Client？**

二维码需要生成库和识别库。我们把 `qrcode-generator`（MIT）和 `jsQR`（Apache-2.0）的 dist 文件放进 `vendor/`，保留 LICENSE，再用 `scripts/embed-vendor.mjs` 把它们内联到 `client.js` 的标记之间。CI 里会重新跑一次脚本并比较文件是否一致。**别人的许可证要留着，别只复制代码。**

**⑧ 发布不是「按一下 Enter」就完了。**

`npm publish` 返回成功后，我立刻 `npm view` 却是 404——npm 提示「正在处理，可能要几分钟」。等几分钟，0.5.1 才在 registry 出现。**发布后要再查一遍版本和 tarball 内容**（`npm pack --dry-run`），别只相信本地的成功提示。

### 5.4 验证和发布：把「能跑」变成「可交付」

这个插件最终有：

- **2 套测试**：`test/smoke.mjs` 用最小的 React 桩渲染 20 个工具，检查 6 个槽位、快捷键、中英文词典、纯函数；`test/host.mjs` 测试 Host 工具的 6 个 action。CI 上还检查 vendor 重新嵌入后字节一致。
- **版本 0.5.1**，MIT 许可，`engines.dsh: ^0.3.0-rc.3`，没有运行时依赖、没有安装脚本。
- **npm 预构建包**：`npm pack --dry-run` 显示 25 个文件、约 861 kB。用 GitHub 源码安装会触发构建授权；发到 npm 后用户安装的是预构建代码，体验好得多。
- **5 张界面预览 + 2 张 GIF**，用一个无头 Chromium 的临时工具加载真实 `client.js` 组件、套上 DSH 的主题 CSS 渲染出来。它和「真机窗口截图」不是一回事，但足够用来看交互和验证布局。
- **一份 `screenshots.json`** 放在仓库根，告诉市场展示哪几张图；还有一张 256px 的 PNG 图标（市场只收位图，不收 SVG）。
- **GitHub Release**：`v0.5.1`，附 changelog；**npm**：`dsh-zicode-tools@0.5.1`。

安装就一条命令（把 `<profile>` 换成你的 profile 名）：

```sh
dsh plugin --profile <profile> add dsh-zicode-tools
```

也可以直接在 DSH 的「插件 → Add plugin」里填 `dsh-zicode-tools`。

### 5.5 推广：插件写完只是开始

这件事我也走过弯路——以为发布到 npm、提交到某个市场就结束了。实际上 DSH 的生态分发是这样的：

- **DSH 本身没有内置索引源。** 要在「插件 → 发现」里看到社区插件，需要在实验性插件里开启「自定义插件索引」，然后添加第三方索引源，比如 `https://cdn.jsdelivr.net/npm/dsh-plugin-catalog/index.json`。插件页里能直接搜到的，只有你自己加进去的索引。
- **真正分发流量的是社区目录**：`awesome-dsh-plugin`（它的索引驱动 awesome-dsh-plugin.com、dsh-market 和 Discover）、dshhub.org、deepseekplugin.store、dshmarket 等。
- 所以要让插件「可被发现」，得做三件事：

1. **素材**：README 首屏放截图/GIF 和一行安装命令；根目录放 `screenshots.json`、PNG 图标；中英文描述、topic（`dsh-plugin`、`deepseek-harness`）、npm 包、GitHub Release 齐全。
2. **提交**：按每个目录的规则去提 PR / Issue。awesome-dsh-plugin 的规则是「一个 PR 只加一个 `data/plugins/<owner>__<repo>.yml`」；其他目录可能是改 README、加一行分类，或者用 Issue 模板。
3. **等审核 + 更新**：收录 PR 审核期间，`dshmarket` 等页面可能还是旧版本或没有你。要留意各目录的自动扫描节奏。

写稿时的进展是：awesome-dsh-plugin 的 PR 已通过它的 **Submission gate**；另外还向 kejixiaoliang/awesome-dsh-plugins、beancookie/awesome-dsh-plugin、Alex-Yanggg/awesome-DSH-plugin 提了 PR，向 cccakeee/awesome-dsh-plugins、dshhub.org、deepseekplugin.store、ZASENJC/dsh-plugins-store 提了 Issue（deepseekplugin.store 的治理机器人自动创建了 PR）。它们还都在等待合并或回复——如果你也在做插件，别把「提交了」当「收录了」。

---

## 06 现在就可以试试

如果你每天也在和 JSON、JWT、Cron、CIDR、正则、时间戳、哈希打交道，欢迎装上试试：

- GitHub：**https://github.com/ax2/dsh-zicode-tools**
- npm：**https://www.npmjs.com/package/dsh-zicode-tools**
- Release：https://github.com/ax2/dsh-zicode-tools/releases/tag/v0.5.1

```sh
dsh plugin --profile <profile> add dsh-zicode-tools
```

![JWT 本地签名校验：填入密钥后显示「签名有效」](../docs/screenshots/demo-jwt.gif)

*图：JWT 工具的本地验签演示（GIF）。解码和验签都在浏览器里完成。*

![CIDR 子网计算器](../docs/screenshots/toolbox-cidr.png)

*图：CIDR 工具：网段、掩码、地址范围和可用主机数*

![二维码生成工具](../docs/screenshots/toolbox-qr.png)

*图：二维码工具：本地生成 SVG，也可以识别图片里的二维码*

![设置 → 开发工具箱](../docs/screenshots/settings.png)

*图：菜单设置：显示数量、排序、收藏置顶*

**一个很小的请求：如果这个插件帮你省了一点时间，请去 GitHub 给项目点一个 Star。**

写插件、补测试、做截图、发版、写这篇文章——这些都不容易，一个 Star 就是最直接的「有人在用，值得继续维护」的信号。也欢迎在 GitHub Issues 里告诉我：你还想要什么工具、哪里不好用、在哪个 DSH 版本上遇到了问题。

如果你因为这篇文章做出了自己的第一个 DSH 插件，也欢迎回来告诉我。2026 年的插件生态还很新，很多「每天都会用一次」的小工具，还没人做。

---

### 数据与事实来源

- 模式说明原文、预设差异：本机安装的 DeepSeek Harness **0.3.0-rc.3** 里的 `dsh-client-ui-agent-preset` 模式说明（`guide-locales.ts`）与 `dsh-sdk-preset/presets/standard.patch.yml`、`cordis.patch.yml`。
- 插件机制与发布流程：DSH 安装版文档 `docs/user/develop/basic/index.zh.md`、`publish.zh.md`、`docs/subsystems/README.zh.md`、`docs/user/guide/plugin-market.zh.md`。
- UI 槽位说明：本机 0.3.0-rc.3 的运行时 Slots 目录与 `dsh-cordis-client-runner/src/client/slot-catalog.ts`。
- 插件热度：dshmarket.com 首页「Most installed」榜（2026-12-17 抓取，npm 近 30 天下载 + GitHub stars）与 dshmarket.com/report（2026-12-16：16,018 个插件）。
- zicode 开发工具箱自身数据：GitHub API 与 npm registry（写稿时为 **1 star、0 fork；npm 近 30 天 651 次下载**，版本 0.5.1）。
- 界面预览与 GIF：由插件真实 React 组件在无头 Chromium 中按 DSH 浅色主题 token 渲染；是 UI 预览，不是整个 DSH 窗口的截图。
