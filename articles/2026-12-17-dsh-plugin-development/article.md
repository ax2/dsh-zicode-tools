# DeepSeek Harness 插件开发实战：从创造模式到发布推广

> 上篇《zicode 开发工具箱：20 个本地开发工具装进 DeepSeek Harness》介绍了插件本身。这篇换到开发者的视角：模式怎么选、插件能做什么、UI 入口在哪、现在流行什么，以及一个插件从 0 到 0.5.1 的完整复盘。

![zicode 开发工具箱的 JSON 工具界面](images/toolbox-json.png)

## 创造模式 vs 标准模式：差别不只是「多几个工具」

在 DSH 里新建任务时，选完模型，还要选一个 <strong>Agent 预设（preset）</strong>：一份「用哪些插件、用什么提示词」的清单。同一个模型，换个预设，就是一个不同的工作方式。

DSH 0.3.0-rc.3 内置的模式里，和写插件最相关的是这两个：

| | 标准模式 | 创造模式 |
| --- | --- | --- |
| 官方说明里的定位 | 日常编程、文件处理、资料整理 | 专注于定制 DSH |
| 能做什么 | 直接调用工具读写文件、检索、执行终端命令；包含 Skills、计划、目标、子 Agent、工作流、插件管理、只读运行时检查、上下文压缩 | 与标准模式共用只读运行时检查和 <code>dsh-doc</code> 指引；可以创建插件来添加能力或界面，也可以创建预设来组合工具和提示词 |
| 结果怎么生效 | 修改代码或文件 | 让 Agent 完成安装并验证；插件可能即时加载，也可能需要重启；新建的预设在新任务里选择 |

上面这几句来自 DSH 0.3.0-rc.3 的「模式说明」原文。DSH 里还有 PTC、极简、聊天等模式，这里只比较和插件开发最密切的两个。

我又翻了本机安装包里的预设源码（同样是 0.3.0-rc.3），看到两件事：

- 标准预设的 id 是 <code>standard</code>，创造预设的 id 是 <code>cordis</code>；两者共享绝大多数工具行。<code>tool-cordis</code>（只读运行时检查）和 <code>dsh-doc</code> 指引，两边都有。
- 创造模式的人设里多了一句 “You help the user customize DeepSeek Harness itself.”（你帮助用户定制 DeepSeek Harness 本身）；在有 <code>profileContext</code> 时，它还会启用 <code>plugin_market</code> 工具（标准预设里这一行是禁用的）；两个 skill 的白名单也略有不同。

所以别被名字骗了：<strong>创造模式不是一个单独的插件 IDE，也不是标准模式的「高级版」</strong>。改变的是任务目标、文档和工具上下文，让 Agent 的注意力放在「改 DSH 自己」这件事上。

写插件时它更顺手的原因，主要是四点：

1. <strong>角色设定明确</strong>：Agent 知道自己在帮你定制 DSH，而不是顺手写个脚本。
2. <strong>有 dsh-doc 这条文档路径</strong>：引导 Agent 用运行时检查、已安装文档、包源码找事实，而不是靠旧博客猜槽位名。
3. <strong>有只读运行时检查和插件管理工具</strong>：能查 Service、Event、Config、Runtime、Tool 和当前页面的 Slot 与主题 token；能写、能装、还能验证。
4. <strong>官方帮助明确建议</strong>：要求 Agent「完成安装并验证实际效果」。

当然，标准模式也能写插件。真正决定结果的是需求、入口和验收有没有说清楚。在创造模式里，可以直接用下面这个模板：

```text
新建任务 → 选择「创造模式」。
帮我写一个 DSH 插件：<名字>。
要解决的问题：<一句话>。
交互入口：<侧栏底部 / 设置页 / 输入框左侧 / 聊天选区…>。
验收标准：<能做什么；关闭再打开；刷新后；异常输入>。
约束：<只读 / 不联网 / 不读取会话 / 不改哪些文件>。
请先检查当前 DSH 版本、已有插件和槽位，再实现、安装，并验证入口真的可用。
最后告诉我改了哪些文件、如何卸载回滚、是否需要重启。
```

还有一个容易忽略的点：<strong>模式选择不等于权限设置</strong>。模式决定 Agent 拿了哪些工具、用什么提示行事；能不能写文件、跑命令，仍受 DSH 的权限和审批约束。

## DSH 插件能干什么？

DSH 的插件是一个 Cordis 模块：导出 <code>apply(ctx)</code>，通过 <code>ctx</code> 注册能力；需要别的服务，就写 <code>export const inject = ['tools']</code>。注册的东西在插件卸载时会自动清理；需要手动收尾（连接、定时器等）就放进 <code>ctx.effect(() => cleanup)</code>。

从「一个插件能加什么」看，大致是这些方向：

- <strong>给 Agent 加工具</strong>：用 <code>ctx.tools.register()</code> 注册带参数 schema、返回值和展示方式的新工具。文件、终端、搜索、子 Agent，本质上都是这种插件。
- <strong>接模型或 provider</strong>：通过 LLM 适配器接入新的模型、账号或协议。
- <strong>改运行流程</strong>：监听工具执行前后、模型请求、系统提示词组装等事件，做拦截、改写、放行或补充上下文；更强的拦法还有 <code>guard</code>。
- <strong>提供服务和状态</strong>：注册 Service 给别的插件用；提供设置、存储、会话投影、凭据能力。
- <strong>加界面</strong>：往 DSH 的各个「槽位」注册 React 组件，做侧栏入口、设置页、输入框按钮、工具卡片、弹窗、右键菜单。
- <strong>创造新模式、接 MCP / 技能、其它体验</strong>：Agent 预设本身是插件；挂 MCP 服务器、提供 Skill 也是插件；主题、快捷键、命令、通知同样如此。

记住一个结构就够了：

```text
package.json（dsh.bundle.patch）
  └─ cordis.patch.yml（insert / 覆盖插件行）
       ├─ Host 插件 → ctx.tools / 事件 / Service / 存储
       └─ Client 插件 → slots（React UI）+ 快捷键 + 多语言
```

## 想加 UI，能加在哪里？

DSH 的界面扩展不是塞 iframe。它是一套 React 槽位系统：在 Client 模块里把组件注册进某个 slot，宿主页面在那个位置渲染它。一个最小的注册长这样：

```js
ctx.slots.inject('settings.section', () => ctx.slots.register({
  name: 'settings.section',
  id: 'zicode-tools',
  order: 100,
  label: () => translate('settings.title'),
}, SettingsSection))
```

<code>inject</code> 让注册跟着「槽位的归属」走：拥有者卸载，你的注册也会被移除。不要越过槽位去改别的插件的 DOM。0.3.0-rc.3 的 slot 目录有一百多个槽位，常见入口有：

| 入口场景 | 槽位 | 说明 |
| --- | --- | --- |
| 侧栏底部常驻按钮 | <code>sidebar.footer.action</code> | 在账号/设置入口旁边，适合工具箱入口 |
| 整窗浮层或弹窗 | <code>shell.overlay</code> | 盖在所有列之上，不依赖侧栏宽度 |
| 设置页 | <code>settings.section</code> + <code>settings.section.icon</code> | 单独的设置页面；用同一个 id 注册图标 |
| 输入框工具条 | <code>conversation.input.left</code> / <code>conversation.input.right</code> | 工具行左右两侧的紧凑控件 |
| 输入框下方 | <code>conversation.composer.dock</code> | 环境型入口，不抢输入焦点 |
| 一条完成回复的操作行 | <code>conversation.chat.assistant-actions</code> | 对回答做点什么：导出、分享、分析 |
| 文本选区胶囊 | <code>conversation.chat.selection-actions</code> | 「引用文本」后面的次级动作；owner 提供 <code>readText()</code>、<code>clearSelection()</code>、<code>dismiss()</code> |
| Markdown 代码块 | <code>conversation.chat.markdown.fence</code> | 按语言包一层，让代码块可交互 |
| 工具调用卡片 | <code>tool.call.toolview</code> | 按工具名 key 路由，自定义结果展示 |
| 插件页扩展 | <code>plugins.tab</code>、<code>plugins.detail.section</code>、<code>plugins.add.actions</code> | 标签页、详情页区块、添加插件后的操作项 |
| 会话右键菜单 | <code>contextMenu.content</code> | 按 owner 派发的 key 渲染（<code>session</code>、<code>tab</code>） |
| 会话行悬停按钮 | <code>sidebar.workspaces.session.row.action</code> | 会话行尾部的快捷动作 |

![zicode 开发工具箱的侧栏底部菜单，就是 sidebar.footer.action 的例子](images/dsh-entry-menu.png)

![设置里的菜单设置，是 settings.section 的一个例子](images/dsh-entry-settings.png)

几条硬约束：

- 槽位名以<strong>当前运行实例</strong>为准，用运行时检查查 Slot 目录，别从旧文章里照抄。
- React 用模块加载器给的 <code>require('react')</code>，不要自己再打一份 React；不要 import DSH 的 Client 内部包。
- 样式用 DSH 主题 token（<code>--dsw-alias-*</code> 等），文案走 <code>ctx.locale</code>；这样浅色、深色主题切换时才跟着变。
- 给 UI 用 <code>aria-*</code>、键盘焦点，Esc 能关闭。这些不是加分项，是底线。

## 最流行的 DSH 插件（2026-12-17 数据）

数据来自 dshmarket.com 首页的 <strong>Most installed</strong> 榜，2026-12-17 抓取：下载量是 npm 近 30 天下载，星数来自同一页面。dshmarket 的生态报告显示，截至 2026-12-16，目录里有 <strong>16,018</strong> 个插件。这些数字只说明「装的人多」，不是安全审计，也不是质量背书。

我按这份榜去掉已被 DSH 0.3.0-rc.3 内置能力覆盖的、作者或安全信号明显异常的、使用量过小的。按下载量排序，值得先看的 9 个是：

| 插件 | 它做什么 | Stars | 近 30 天下载 |
| --- | --- | ---: | ---: |
| WNLUO/dsh-mobile-plugin | 用手机/平板访问 DSH：会话、工作区、审批、文件管理 | 969 | 11,732,329 |
| ranxianglei/billion-context | 长上下文压缩，少花 token，撑更长会话 | 9,427 | 4,023,926 |
| bowenliang123/dsh-context | 上下文洞察：token、缓存、工具加载、活动热力图 | 5,622 | 687,099 |
| flymysql/dsh-remote | 通过 SSH 用远程工作区：文件、终端、Git、构建 | 448 | 577,591 |
| lijiaqi-AI-Product-Manager/dsh-agent-compare | 2–6 个回答/文件/网页并排比较，盲选后采用 | 582 | 520,156 |
| omdsh-dev/DSH-better-sidebar | 把侧栏做成工作台：文件编辑、终端、Git、子 Agent | 5,497 | 414,948 |
| drscrewdriver/dsh-browser-cdp | 给 Agent 一个可见的、通过 CDP 驱动的浏览器 | 79 | 407,510 |
| PC2005-cloud/dsh-pet | DSH 桌宠：透明动画、状态气泡、互动 | 7,254 | 392,154 |
| Han-1413141/dsh-cost-meter | 每个会话、每天花了多少钱，预算与成本监控 | 852 | 285,105 |

排在前面的并不都是「再加一个工具」。让 DSH 上手机、压上下文、看成本、换工作台、做对比——这些用的时候真正会疼的地方，一样能做成热门插件。

下载量不低、但我没有放进首推表的：

- <strong>dsh-windows-mcp</strong>（★3,795，898,531 次/30 天）和 <strong>dsh-windows-parallel-mcp</strong>（★7，342,172 次/30 天）：DSH 0.3.0-rc.3 已经内置 Computer Use / CUA，这台机器上就启用了 Windows provider。第三方 Windows-MCP 桥接不是没用了，但不再是必须装的首选。
- <strong>dsh-tokenbank</strong>（★5，719,307 次/30 天）：下载量很高，但只有 5 个 star；dshmarket 的描述还提醒它「HTTP 路由没有 DSH 访问校验，浏览器里打开的网页可能调用它」。热度不等于可以放心装。
- DSH 已内置的终端、文件预览、右侧栏浏览器标签、定时任务、会话统计、上下文压缩等，不再作为必装插件推荐。

看榜的正确姿势：点进详情页看它最近有没有更新、兼容哪些 DSH 版本、静态扫描标了什么、安装命令是不是 npm 预构建包。先用临时 profile 试，再放进日常环境。

## 从 0 到 0.5.1：zicode 开发工具箱的复盘

故事的开头很朴素：我天天在做 JSON 格式化、Base64、时间戳转换、JWT 解码、Cron、子网计算、正则测试……每次都要开网页工具，数据还要贴来贴去。于是想，能不能把这些塞进 DSH，变成一个本地、离线、随手打开的开发工具箱？

### 最小骨架

<strong>package.json 里要声明 dsh.bundle（必须）和 dsh.client（有界面才需要）。</strong> 这是最常见的坑之一——只写 dsh.client 的包能装，但不会被当作插件激活。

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

（这里省略了 <code>dsh.client.inject</code> 的完整列表。）<code>cordis.patch.yml</code> 只插入一行：

```yaml
- insert:
    - id: zicode-tools
      name: dsh-zicode-tools
```

Host 半边（<code>index.js</code>）只做一件事：注册一个只读工具 <code>zicode_toolbox</code>，有 <code>transform</code>、<code>hash</code>、<code>cron_next</code>、<code>cidr</code>、<code>jwt_decode</code>、<code>token_estimate</code> 六个 action。它不读文件、不读会话、不联网，<code>inject = ['tools']</code>，用 <code>ctx.effect(() => ctx.tools.register(TOOL))</code> 注册：

```js
export const inject = ['tools']

export function apply(ctx) {
  ctx.effect(() => ctx.tools.register(TOOL))
}
```

Client 半边（<code>client.js</code>）是浏览器模块：用 <code>window.__ModuleLoader__.load({ id, factory(require) { ... } })</code> 注册；React 来自 <code>require('react')</code>。<code>apply</code> 里注册了 <strong>6 个槽位</strong>（侧栏底部菜单、完整面板、设置页、设置图标、聊天选区动作、输入框按钮）、1 个快捷键和 372 个中英文词典 key。

### 只有真做过才知道的坑

<strong>焦点陷阱不能只看「焦点在不在弹窗里」。</strong> 我们最初的 Esc/Tab 焦点陷阱先判断「焦点在弹窗内才处理」；点一下弹窗里的普通文字，焦点落到 <code>document.body</code>，Esc 就没反应，Tab 也跑出去了。后来改成：弹窗开着就处理 Esc；聚焦点跑出去时，Tab 主动把它拉回第一个可聚焦元素。

<strong>关闭时不卸载，草稿才留得住。</strong> 原来是 <code>if (!open) return null</code>，关一次面板，JSON、JWT、对比里的输入全清空。改成隐藏、保持挂载后输入保住了——但 <code>.zct-backdrop</code> 的 <code>display:flex</code> 会覆盖 <code>hidden</code> 属性，还得显式写 <code>.zct-backdrop[hidden]{display:none}</code>。

<strong>__proto__ 会让 JSON 键排序丢数据。</strong> <code>JSON.parse('{"__proto__":{"a":1},"z":2}')</code> 里的 <code>__proto__</code> 是真实的自有属性；用 <code>sorted[key] = value</code> 排序会被当成原型 setter。我们改成 <code>Object.fromEntries(...)</code> 并补了测试。

<strong>长标签会盖住值。</strong> CIDR 工具沿用了颜色工具的 row，左边标签固定 44px，只够放 HEX、RGB 这种短词，结果「首个可用主机」「可用主机数」压到了值上。单元测试看不出来，渲染出截图才发现。把标签列改成 96px 就好了。

![CIDR 工具：标签列后来加宽到了 96px](images/toolbox-cidr.png)

<strong>其它几点：</strong>每个工具外套一层 React 错误边界，一个工具抛错只显示错误卡片和「重试」；正则超过 20 万字符停止实时匹配；二维码库 <code>qrcode-generator</code>（MIT）与 <code>jsQR</code>（Apache-2.0）放进 <code>vendor/</code>，保留许可证，再用脚本内联到 <code>client.js</code> — 别人的许可证要留着，别只复制代码。

![二维码工具：生成与识别都在本地](images/toolbox-qr.png)

### 验证、发布和推广

这个插件最终有 2 套测试：<code>test/smoke.mjs</code> 用 React 桩渲染 20 个工具，检查 6 个槽位、快捷键、中英文词典和纯函数；<code>test/host.mjs</code> 测 Host 工具的 6 个 action。CI 还会检查 vendor 重新嵌入后字节一致。版本 0.5.1，MIT 许可，<code>engines.dsh: ^0.3.0-rc.3</code>，没有运行时依赖和安装脚本。npm 包 <code>npm pack --dry-run</code> 为 25 个文件、约 861 kB。

发布那天的两个细节：<code>npm publish</code> 返回成功后，立刻 <code>npm view</code> 却是 404，npm 提示「正在处理，可能要几分钟」；等几分钟 0.5.1 才在 registry 出现。<strong>发布后要再查一遍版本和 tarball 内容，别只信本地成功提示。</strong>

推广比发布更难。DSH 本身没有内置索引源：要在「插件 → 发现」里看到社区插件，需要开启实验性的「自定义插件索引」并添加第三方索引 URL，比如 <code>https://cdn.jsdelivr.net/npm/dsh-plugin-catalog/index.json</code>。真正分发流量的是社区目录。

我们做的是：仓库根放 <code>screenshots.json</code>（5 张市场截图）、PNG 图标、中英文 README 和 GitHub Release；向 awesome-dsh-plugin 之类的目录提 PR 或 Issue。写稿时，awesome-dsh-plugin 的收录 PR 已经通过它的 Submission gate，其余 PR/Issue 仍在等待。别把「提交了」当「收录了」。

<strong>如果这个插件对你有用，欢迎到 GitHub 点一个 Star：https://github.com/ax2/dsh-zicode-tools</strong>
