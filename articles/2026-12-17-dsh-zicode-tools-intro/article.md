# zicode 开发工具箱：20 个本地开发工具装进 DeepSeek Harness

> 不联网、不读会话，入口就在 DSH 左下角。这篇先看插件本身；开发过程、UI 槽位、热门插件榜放在下一篇。

![zicode 开发工具箱的 JSON 工具界面](images/toolbox-json.png)

我在 DeepSeek Harness（下称 DSH）里做了一个开发小工具集合：<strong>zicode 开发工具箱</strong>（dsh-zicode-tools）。JSON 格式化、Base64、JWT 验签、Cron、CIDR、正则、二维码……20 个平时要来回开网页的小工具，现在都收进了一个面板里。

当前版本 0.5.1，已经发布到 npm 和 GitHub，可以直接装进 DSH 用。这篇文章讲三件事：插件有哪些入口、20 个工具能做什么、怎么安装；下一篇文章再讲它是怎么开发出来的，以及 DSH 的模式、UI 槽位和最新插件热榜。

## 入口不只在侧栏

先看主界面左下角：账号入口上面多了一个「开发工具箱」。点开是二级菜单，默认列出常用的 6 个工具，下面还有「全部工具…」「菜单设置…」「关于 zicode…」「GitHub / Star…」。菜单里的数量是真实的打开次数。

![DSH 主界面左下角的开发工具箱菜单](images/dsh-entry-menu.png)

菜单里的「全部工具…」会打开完整面板。左边是 20 个工具的导航和搜索，右边是当前工具的输入与结果。关闭面板后重新打开，刚才的输入还在；快捷键是 <code>Alt+Shift+Z</code>（Web 版 <code>Ctrl+Alt+Z</code>），懒得找菜单时直接按它。

除了侧栏菜单，这个插件还往 DSH 的四个位置放了入口：

- <strong>设置 → 菜单设置</strong>：同一套菜单设置页，可以改显示数量（3–20 个）、切换「常用优先 / 手动排序」、点星标收藏置顶。
- <strong>输入框工具行的工具栏按钮</strong>：在「完全权限」右边那个小工具箱图标，点一下打开完整面板。
- <strong>聊天选区动作</strong>：在聊天里选中一段文字，悬浮胶囊里会多出「用工具箱打开」；插件会先判断它是不是 JSON、JWT 或 URL，再送进对应工具。
- <strong>只读 Host 工具 zicode_toolbox</strong>：给 Agent 用的 6 个确定性计算 action，不经过浏览器界面。

![设置里的「菜单设置」就是本插件的设置分区](images/dsh-entry-settings.png)

![输入框工具行里的工具箱按钮（完全权限右侧）](images/dsh-entry-composer.png)

设置页里可以调整「常用优先 / 手动排序」、显示数量和每个工具的星标；所有偏好只保存在浏览器的 <code>localStorage</code>，不经过 Host。

## 20 个工具都在本地算

这些工具分成五组，打开面板就能看到：

| 类别 | 工具 |
| --- | --- |
| 数据格式 | JSON（含 YAML / TOML / CSV 互转、TypeScript 类型、JSONPath、JSON Schema 子集）、Markdown 表格、.env 解析 |
| 编码与安全 | 编码转换（Base64、URL、HTML 实体、Unicode、UTF-8 十六进制）、哈希（HMAC / 文件 / 对比）、JWT 解码与本地验签 |
| 开发日常 | 正则测试、时间戳、Cron、CIDR 子网、cURL 转 fetch / axios / Python、URL 解析 |
| 文本 | 文本对比（含 unified diff）、文本工具、Token 估算 |
| 生成器 | 密码、UUID v4/v7、ULID、NanoID、二维码、颜色 / OKLCH / WCAG 对比度、ASCII 码表 |

几个值得先试的：

- <strong>JSON</strong>：格式化、压缩、校验、键排序之外，可以直接把结果导出为 YAML / TOML / CSV / TypeScript 类型，也能反过来导入；还带 JSONPath 查询和 JSON Schema 校验。
- <strong>JWT</strong>：不只是解码。填入 HMAC 密钥、PEM 公钥或公开 JWK，会在本地校验 HS / RS / ES 签名，显示「签名有效」还是「不匹配」。
- <strong>CIDR</strong>：输入 <code>192.168.1.10/24</code> 或地址加掩码，得到网段、广播地址、反掩码、首个可用主机和可用主机数。
- <strong>二维码</strong>：输入文本生成 L / M / Q / H 纠错等级的 SVG 二维码，也能上传图片在本地识别。
- <strong>文本对比</strong>：可以忽略大小写、空白、空行，除展示 diff 外还能复制 unified diff 格式。

![JWT 工具：填入密钥后显示「签名有效」](images/toolbox-jwt.png)

![CIDR 子网计算器](images/toolbox-cidr.png)

![二维码工具：本地生成 SVG，也能识别图片里的二维码](images/toolbox-qr.png)

## 三个常用的瞬间

<strong>调接口拿到一段 JWT：</strong>贴进 JWT 工具，先看 Header、Payload 和时间声明；把密钥或公钥填进「校验密钥」，本地确认签名是否匹配。不用把 token 或密钥发给任何在线服务。

<strong>临时要看一份 JSON：</strong>贴进 JSON 工具点「格式化」，缺什么一眼能看到；要写进 TypeScript 就点「TypeScript」，要把数据搬进表格就导出 CSV，或者从 YAML / TOML 导入。

<strong>排一次定时任务、配一个子网：</strong>把 Cron 表达式贴进 Cron 工具，能看接下来 10 次运行时间，也可以切到 UTC；把 <code>10.0.0.8/29</code> 贴进 CIDR，网段、广播地址和可用主机数一次算清。这两个工具最适合在写配置之前先核一遍。

其它常用的小动作还有：改配置前用时间戳换本地时间、对密码做一次熵值检查、对比两版文本、把 Markdown 表格转成 CSV。它们都不需要离开当前窗口。
## 隐私、边界和一点坦诚

浏览器里的 20 个工具全部在页面本地计算：不联网、不读取会话内容，不需要 API Key。唯一的例外是用户自己挑选的本地文件（文件哈希、文件转 Base64、二维码图片识别），也只通过浏览器 <code>FileReader</code> 在本机读取。Host 的 <code>zicode_toolbox</code> 只做确定性计算，不读写文件或会话、不联网。

它不是万能的，边界都写在 README 里：JSONPath、JSON Schema、YAML、TOML 是常用子集；Token 估算是启发式估算，不是真实 tokenizer 的结果；JWT 不校验 <code>iss</code> / <code>aud</code> 这类声明；cURL 转换暂不支持 <code>-F</code>；正则匹配在主线程跑，超长文本会停用实时匹配。

## 怎么安装

在 DSH 的「插件 → Add plugin」里填 <code>dsh-zicode-tools</code>；或者用命令行：

```sh
dsh plugin --profile <profile> add dsh-zicode-tools
```

本插件在 DSH 0.3.0-rc.3 的 desktop profile 上验证，<code>engines.dsh</code> 是 <code>^0.3.0-rc.3</code>。如果「发现」标签页里搜不到它，那是正常的——DSH 默认没有内置索引源，要先在实验性插件里开启「自定义插件索引」，再加入一个第三方索引，例如 <code>https://cdn.jsdelivr.net/npm/dsh-plugin-catalog/index.json</code>。当然，直接从 npm 或下面的 GitHub 地址装也可以。

## 如果你觉得有用

这个插件目前还很小众，但工具是每天都在用的。如果它帮你省了一点时间，欢迎到 GitHub 点一个 Star：

https://github.com/ax2/dsh-zicode-tools

npm：https://www.npmjs.com/package/dsh-zicode-tools

如果这个项目对你有用，欢迎在 GitHub 上点一个 Star。

下一篇，我会把它背后的开发过程拆开讲：DSH 的「创造模式」和「标准模式」到底差在哪，插件可以往哪些 UI 槽位加入口，2026 年 12 月最流行的插件有哪些，以及从 0 到 npm 发布与推广的完整清单。
