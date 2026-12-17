![The Zicode toolbox panel](preview.svg)

# zicode 开发工具箱 0.5.1

20 个本地开发工具，外加 DSH 原生入口与一个只读的 Host 工具。

## 界面预览

![JSON 格式化](screenshots/toolbox-json.png)

![JWT 解码与本地签名校验](screenshots/toolbox-jwt.png)

![CIDR / 子网计算](screenshots/toolbox-cidr.png)

![二维码生成](screenshots/toolbox-qr.png)

![设置 → 开发工具箱](screenshots/settings.png)

## 入口

- **侧栏底部 → 开发工具箱**：二级菜单列出常用工具，可在菜单设置里调整数量、排序或收藏置顶。
- **设置 → 开发工具箱**：与菜单设置同一页。
- **聊天选区**：选中聊天文本，点「用工具箱打开」；自动识别 JSON / JWT / URL，其余进入文本工具。
- **输入框工具行**：一个工具箱图标按钮。
- **快捷键**：`Alt+Shift+Z`（桌面）/ `Ctrl+Alt+Z`（Web），可在「设置 → 快捷键」修改。

## 工具

- **JSON**：格式化、压缩、校验、键排序；导出 YAML / TOML / CSV / TypeScript 类型；从 YAML / TOML / CSV 导入；JSONPath 查询；JSON Schema（常用关键字子集）校验。
- **编码转换**：Base64（URL-safe / 无 padding）、URL 编码、表单 URL 编码、HTML 实体、Unicode 转义、UTF-8 十六进制；文件 → Base64 data URL。
- **密码生成**：长度 4–64，自定义字符集，排除易混淆字符与指定字符；熵值、强度与离线破解耗时估算。
- **正则测试**：g/i/m/s/u/y/d 标志，匹配高亮与捕获组，替换预览。
- **时间戳**：秒 / 毫秒 / 自动单位，时间戳 ↔ 本地/UTC 双向转换。
- **颜色**：HEX / RGB / HSL / OKLCH 互转，WCAG 对比度。
- **ASCII 码表**：0–127，按字符或码值查询。
- **哈希**：SHA-1/256/384/512，可选 HMAC，文件哈希，摘要比对。
- **UUID**：UUID v4 / v7、ULID、NanoID 批量生成。
- **文本对比**：逐行 diff，忽略空白/大小写/空行，可复制 unified diff。
- **URL 解析**：拆分并解码查询参数。
- **文本工具**：统计、大小写/命名转换、行排序去重、转义、高频词。
- **JWT 解码**：解码 header/payload，时间声明；用密钥、PEM 公钥或 JWK 在本地校验 HS/RS/ES 签名。
- **Cron 解析**：5/6 段，月份/星期名称，`?`，UTC，接下来 10 次运行时间，4 年无匹配提示。
- **CIDR / 子网计算器**：网段、广播地址、掩码、反掩码、可用主机数。
- **cURL → 代码**：生成 fetch、axios、Python requests 代码。
- **Markdown 表格**：Markdown ↔ JSON ↔ CSV。
- **.env 解析器**：引号、转义、export、注释，重复键提示，输出 JSON。
- **Token 估算**：中英文混合文本的启发式估算（**不是精确 tokenizer**）。
- **二维码**：文本 → SVG 二维码；本地读取图片并解码。

## Host 工具 `zicode_toolbox`

Agent 可以调用一个只读、确定性的工具：`transform`、`hash`、`cron_next`、`cidr`、`jwt_decode`、`token_estimate`。它不读文件、不读会话、不联网。浏览器里的 20 个工具不依赖它。

## 隐私

所有浏览器计算都在本地进行，不发送输入内容。偏好（排序、使用次数、收藏）存在浏览器 `localStorage`。二维码库（qrcode-generator、jsQR）已内嵌，离线可用。

## 已知限制

- JSONPath 与 JSON Schema 是常用子集；YAML / TOML 解析是常用子集。
- 正则匹配在主线程运行，超大文本或灾难性回溯模式会卡顿。
- JWT 校验支持 HS/RS/ES，不支持 `alg: none`，不校验 `iss`/`aud`。
- cURL 转换不支持 `-F` multipart。
- Token 估算只是启发式估算，不是模型 tokenizer 的结果。
- 二维码与部分大文件操作依赖浏览器内存。
