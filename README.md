# DSH Mermaid 图表工具

DSH Web/Desktop 插件，在对话和 Markdown 文档中本地渲染 Mermaid 图。

当前正式版本：**1.1.0**。版本规则见 `VERSIONING.md`，发布说明见 `docs/releases/README.md`。

包名：`@stealthyi/dsh-mermaid-renderer`。支持 DSH `0.3.0-rc.2` 至 `0.4.x`；DSH `0.4.0-alpha.2` 的安装与 Slot 注册已验证，页面渲染与交互仍需人工验收。升级与包名迁移见 `UPGRADE_0.4.md`。

当前 DSH `0.4.0-alpha.2` 安装验证通过：无版本兼容警告，对话、Markdown 内联渲染和工具面板注册均已激活。

AI 开发与维护请先阅读 `AGENT.md`。

## 功能

- 对话中的 ```` ```mermaid ```` 代码块自动内联渲染；流式输出完成后显示图表。
- Markdown 文档直接复用 DSH 官方 Markdown 组件。插件通过官方 `renderCode` 接口把 `mermaid` 代码块替换为内联图表，非 Mermaid 代码优先保留已有 `renderCode`，未提供时使用官方代码/数学组件；正文、图片、链接和脚注继续使用官方实现。
- 支持 Mermaid 内置图表，例如流程图、时序图、类图、状态图、ER 图、甘特图、饼图和思维导图。
- Mermaid 工具面板支持源码编辑、8 类示例、实时预览、本机草稿、复制为对话 Markdown，以及 `.mmd`、SVG、PNG 导出。
- 支持缩放、适应宽度、全屏查看、`Ctrl + 滚轮`、触控板捏合和放大后右键拖动。
- 单张图错误在原位置显示并保留源码，不影响其他图和文档正文。
- 本机渲染，不调用模型或 CDN，不修改 Markdown 文件或对话记录。

## 安装与启用

在 DSH 的 **插件（Plugins）→ 添加插件（Add plugin）** 中选择本插件目录即可安装并启用。插件名为 **Mermaid 图表工具**，包名为 `@stealthyi/dsh-mermaid-renderer`。

构建产物 `client.js` 已包含 Mermaid 等运行依赖，DSH 官方 Markdown primitives 由宿主提供；不需要额外运行 `npm install` 或启动其他服务。支持 DSH `^0.3.0-rc.2 || ^0.4.0-alpha.2`，安装后若当前页面尚未显示插件，刷新一次即可。

## 使用

### 对话中使用

````markdown
```mermaid
flowchart LR
    A[需求] --> B[DSH] --> C[图表]
```
````

回复完成后，代码块会自动显示为图。

### Markdown 文档中使用

在右侧 Sidebar 打开 `.md` / `.markdown` 文件，Mermaid 图会直接出现在正文原来的位置。文档菜单保持原样。

只有 ```` ```mermaid ```` 代码块会渲染。`mmd`、普通代码和正文中的关键字不会触发 Mermaid 渲染。

### Mermaid 工具面板

展开右侧 Sidebar，在指南页选择 **Mermaid 工具**，可以编辑源码、选择示例、实时预览、导出图表或执行功能自检。输入暂停后自动预览，`Ctrl/⌘ + Enter` 可立即刷新。

源码草稿仅保存在本机浏览器，按 Session 与侧栏面板区分，不写入对话日志，也不会上传。

### 图表操作

图表外框采用白色背景、浅灰色细边框和中性灰文字/图标，接近 PlantUML 示例配色。顶部放置源码、复制、SVG 和 PNG 操作，底部放置缩小、缩放比例、放大、适应宽度和全屏查看。图表内部 SVG 与配色不变。

- **Ctrl + 滚轮**：鼠标滚轮每格增加或减少 10 个百分点；触控板捏合保持平滑缩放。
- **放大后按住右键拖动**：平移查看，拖动时不弹出右键菜单。
- **源码 / 图表**：切换原始源码和图表；旁边提供复制源码、SVG 和 PNG 导出。
- **适应宽度**：恢复适合容器的尺寸。
- **全屏查看**：按 `Escape` 退出并恢复焦点；全屏外框同样使用白底、浅灰边框和中性灰控制。

## 实现与限制

插件使用 DSH 原生的 `conversation.chat.markdown.fence`、`sidebar.right.tab.document` 和右侧标签/指南扩展点，不扫描其他插件的 DOM，不额外扫描会话日志。

Markdown 文档直接复用 DSH 官方 Markdown 组件。插件通过官方 `renderCode` 接口把 `mermaid` 代码块替换为内联图表，不维护第二套 Markdown 渲染器。非 Mermaid 代码优先保留已有 `renderCode`，未提供时使用官方代码/数学组件；正文、图片、链接和 YAML 内容继续使用官方实现。

这项接入使用 `@deepseek-ai/dsh-client-ui-primitives/client`，属于未承诺稳定的 Harness Client 接口。1.1.0 已在当前 DSH 验证，后续 DSH 升级仍可能需要适配。

如果文档级渲染发生异常，错误边界会回退到 DSH 原生 Markdown，并显示错误信息，不会使插件的文档渲染注册失效。

- 只识别 `mermaid` 代码块；需要额外外部布局引擎的 Mermaid 扩展图不保证可用，失败时保留源码。
- 单张图源码上限：100,000 字符；单篇文档源码上限：2,000,000 字符。
- 使用 Mermaid 内置渲染器；图表内部点击动作和外部链接不执行，请使用 Markdown 正文中的链接。
- 图内文字采用 14px，可通过缩放调整，与 DSH 正文字号设置独立。
- Mermaid 生成的 SVG 经过 DOMPurify 处理；SVG 样式经过 CSS 解析和 URL 白名单处理，禁止脚本、外部资源、危险链接和可执行事件。Markdown 正文和本地图片使用 DSH 官方实现与文件权限。
- 为避免 Mermaid 临时 DOM 加载资源，源码中的 `@import`、非片段 `url(...)`、`img:`、HTML `src/href` 以及 `image()` / `src()` / `image-set()` 资源函数会被拒绝。普通 `https://...` 文本标签和 `url(#本地ID)` 可以使用。
- 图表存在本地内存缓存（最多 48 个结果），插件停用会清空。缓存不会写入会话日志。
- PNG 导出在本机浏览器 Canvas 中完成，默认以 2 倍尺寸导出，并限制最长边 8192px、总像素 16,000,000；超大图会按上限缩小，也可优先使用 SVG。
- Mermaid 图内指令不能修改安全等级、HTML 标签、主题 CSS、字体或净化配置。Markdown 图片不发送 Referer，本地图片使用带刷新标记的文件 URL。

## 开发与检查

```powershell
cd dsh-mermaid-renderer
npm install
npm run build
npm run check
npm run check:private
```

- `src/`：Mermaid 渲染、图表控件、官方 Markdown 接入和 DSH 注册代码。
- `client.js`：可直接安装的内置客户端产物。
- `test/`：Mermaid 渲染、安全边界、渲染队列、构建清单及真实 Mermaid 解析器测试。
- `locale/`：中文和英文界面文案。

自动测试不会冒充浏览器视觉验证。真实页面中的 SVG 绘制、主题外观和点击交互需要在安装后的 DSH 页面确认。

## English

Install this directory through DSH **Plugins → Add plugin**, then enable **Mermaid diagram tool**. Send a `mermaid` fence in a conversation, or open a `.md` / `.markdown` file in the right Sidebar. Only `mermaid` fences are rendered as diagrams.

Markdown documents reuse the official DSH Markdown component. The plugin replaces only Mermaid fences through the official `renderCode` interface; other text, code, math, footnotes, images and links retain the official implementation.

Expand the right Sidebar and select **Mermaid tool** in its guide page for source editing, samples, live preview, local draft storage, copying as Markdown, `.mmd` source download, SVG/PNG export and feature self-tests. Diagram links are not executed. Rendering is local, without a model or CDN.
