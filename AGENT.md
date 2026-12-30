# AGENT.md — AI 开发指南

本文件供 AI 开发和维护 `@stealthyi/dsh-mermaid-renderer` 时读取。修改代码前先阅读本文件、`README.md`、`ACCEPTANCE.md` 和 `UPGRADE_0.4.md`。

## 项目身份

- 包名：`@stealthyi/dsh-mermaid-renderer`。
- 当前版本以 `package.json` 为准，不手工维护其他文件中的独立版本号。
- 支持 DSH：`^0.3.0-rc.2 || ^0.4.0-alpha.2`。
- `dev` 用于开发，`main` 对应稳定代码和正式 Release。
- PR 使用普通 merge commit 合并，不使用 squash。

## 代码结构

- `src/client-plugin.js`：DSH 注册、Slot、locale、工具面板。
- `src/markdown.js`：复用官方 Markdown，通过 `renderCode` 接入 Mermaid。
- `src/diagram.js`：图表外框、缩放、右键拖动、全屏、导出。
- `src/renderer.js`：Mermaid 配置、配色、渲染队列和 SVG 处理。
- `src/security.js`：DOMPurify、SVG 净化和 CSS 解析。
- `src/export.js`：PNG 尺寸限制与浏览器导出。
- `src/workbench.js`：源码编辑、示例、自检和本机草稿。
- `src/styles.js`：图表外框和工具面板样式。
- `docs/releases/`：按版本号归档的发布说明，不放根目录。
- `research/mermaid/`：开发调试和检查工具，不进入正式安装包。

## 不可破坏的渲染规则

- 只渲染 `mermaid` 代码块。
- 不根据 `sequenceDiagram`、`flowchart` 等内容猜测图表。
- 不渲染 `mmd`、普通代码或正文中的关键字。
- Mermaid 图必须显示在原代码块位置，错误也在原位置显示并保留源码。
- Markdown 文档直接复用官方 Markdown 组件。
- 非 Mermaid 代码优先保留已有 `renderCode`，否则使用官方代码/数学组件。
- 不维护第二套 Markdown 渲染器。

## 官方 Markdown 接入风险

当前接入使用 `@deepseek-ai/dsh-client-ui-primitives/client`：

- `MarkdownDelegateProvider`
- `useMarkdownDelegate`
- `FenceCodeBlock`
- `FenceMathBlock`

官方文档说明 Harness Client 包可能不经通知变化。修改时必须：

1. 核对当前 DSH 安装包中的真实源码，不凭记忆。
2. 保持 DSH 0.3/0.4 兼容声明。
3. 在兼容文档中保留升级风险提示。
4. 每次 DSH 升级后验证对话、Markdown、工具面板三个注册。

## 外框与图表内部

- 外框参考 PlantUML：白底、`#f5f5f5` 细边框、8px 圆角、`#61666b` 文字和图标。
- 顶部：标题、源码、复制、SVG、PNG。
- 底部：缩小、缩放比例、放大、适应宽度、全屏。
- SVG 下载按钮保留“图标 + SVG 文字”。
- 图表内部 SVG、节点和连线配色不得随外框修改而改变。
- 内部采用蓝白组件、深蓝黑连线。

## 交互

- `Ctrl + 滚轮` 每格增加或减少 10 个百分点。
- 触控板捏合平滑缩放。
- 图表放大后按住右键拖动平移，拖动时不弹菜单。
- 普通右键点击保留系统菜单。
- 全屏支持 Escape 退出并恢复焦点。

## 安全要求

- 保持 Mermaid `securityLevel: strict`。
- SVG 经 DOMPurify 处理，CSS 经 css-tree 解析。
- SVG ID 必须按视图命名空间隔离。
- 不执行图表内点击动作和外部链接。
- 拒绝脚本、外部资源、危险链接和可执行事件。
- 源码外部资源检查包括 `@import`、非片段 `url(...)`、`img:`、HTML `src/href`、`image()`、`src()`、`image-set()`。
- 不在渲染过程中启动服务器、调用模型或使用 CDN。

## 草稿兼容

- 新草稿键前缀：`@stealthyi/dsh-mermaid-renderer/workbench/`。
- 旧草稿键前缀：`@local/dsh-mermaid-renderer/workbench/`。
- 新键不存在时读取旧键作为回退，新内容写入新键。

## 构建与验证

```powershell
npm install
npm run build
npm run check
npm run check:private
```

- 不使用模拟 DOM 冒充浏览器视觉验收。
- 页面渲染、点击、下载和主题效果需在真实 DSH 页面确认。
- 安装后检查无版本兼容警告，并核对对话、Markdown 内联渲染和工具面板注册。

## 私人信息要求

不得在文档、代码、测试、日志或安装包中写入：

- Windows 用户目录绝对路径。
- 个人邮箱、电话、机器名或私人账号信息。
- 本机端口、附件路径、会话 ID 或临时文件路径。
- 本机 DSH 配置目录和本机服务地址。

仓库公开地址和 `@stealthyi` 包名属于项目身份，不属于私人信息。`npm run check:private` 检查个人绝对路径、非示例邮箱及回环/本机服务地址，并解析检查源码树中的 `.tgz` 安装包内容；机器名等其余信息仍需人工复核。

## 文档与发布

- 同步更新 `README.md`、`ACCEPTANCE.md`、`docs/releases/`、`VERSIONING.md` 和 `beta/README.md`。
- 历史 Release 说明保留历史状态，不改写为当前版本。
- 正式版使用语义化版本，测试版使用 `-beta.N`。
- 正式 Release 对应独立标签和安装包，不覆盖历史资产。
