# DSH Mermaid 图表工具

一个可安装、可启用的 DSH Web/Desktop 插件，在对话和右侧 Markdown 文件预览中将 Mermaid 代码块渲染为 SVG。

## 功能

- 对话中的 ```` ```mermaid ```` 和 ```` ```mmd ```` 代码块自动渲染。流式回复期间保留原生代码块，消息完成后显示图表。
- 在右侧 Sidebar 打开 `.md` / `.markdown` 文件后，**Markdown 视图本身会在原代码位置内联渲染 Mermaid 图**，不需要选择额外视图。
- 支持 Mermaid 内置图表，例如流程图、时序图、类图、状态图、ER 图、甘特图、饼图和思维导图。
- 右侧 **Mermaid 工具** 面板可编辑源码、选择 8 种示例、实时预览、复制为对话 Markdown，并下载源码、SVG 和 PNG。
- 明暗主题跟随 DSH；支持缩放、适应宽度、全屏查看、源码/图表切换、复制源码和下载 SVG。
- 语法错误、空源码、过大源码或渲染异常时保留源码并给出错误提示，不让对话或文档崩溃。
- 含 Mermaid 的文档预览支持 GFM 标题、列表、表格、任务列表、引用、YAML 文档信息、图片、文档内锚点以及相对源文件目录的文件链接。
- 不调用模型、不需要 CDN，不修改 Markdown 文件或对话记录。停用插件后恢复 DSH 内置正文。

## 安装与启用

在 DSH 的 **插件（Plugins）→ 添加插件（Add plugin）** 中选择本插件目录即可安装并启用。它也会出现在插件列表中，名称为 **Mermaid 图表渲染**。

构建产物 `client.js` 已包含运行依赖，不需要用户额外运行 `npm install` 或启动其他服务。安装后若当前页面尚未显示插件，刷新一次即可。

对话中可直接发送：

````markdown
```mermaid
flowchart LR
    A[需求] --> B[DSH] --> C[Mermaid SVG]
```
````

文档演示：在右侧打开本目录的 `examples/demo.md`，Mermaid 图会直接出现在 Markdown 正文中；语法错误演示为 `examples/error-demo.md`。

### 打开 Mermaid 工具面板

展开右侧 Sidebar，在指南页选择 **Mermaid 工具**。如果当前显示的是其他标签，可使用标签栏的添加按钮打开指南页，再选择该工具；若指南中未显示，可在 **更多工具** 中查找。

面板中可以直接粘贴 Mermaid 源码，或选择流程图、时序图、类图、状态图、ER 图、饼图、甘特图、思维导图示例。输入暂停后自动预览，`Ctrl/⌘ + Enter` 可立即刷新。**复制 Markdown** 会生成可直接粘贴到 DSH 对话或 Markdown 文档中的代码块。

源码草稿仅保存在本机浏览器，并按 Session 与侧栏面板区分，不写入对话日志，也不会上传。可以手动清空或下载为 `.mmd` 文件。

点击 **功能自检** 会使用真实浏览器 DOM 和当前 Mermaid 引擎依次检查 8 类图，并显示每项的尺寸、耗时或错误；它不会覆盖编辑草稿。完整功能矩阵和人工验收步骤见 `ACCEPTANCE.md`。

## 使用与交互

每张图右上角的 **源码** 按钮可切换源码和图表；旁边的按钮用于复制源码、下载 SVG、放大、缩小、适应宽度和全屏查看。将鼠标放在图表上时，`Ctrl + 滚轮` 可直接缩放当前图，鼠标滚轮每格增加或减少 10 个百分点，触控板双指捏合保持平滑缩放；缩放以鼠标位置为锚点，不触发浏览器整页缩放。宽度较大的图默认适应可用宽度，缩放后可在图内滚动查看。全屏查看支持 Escape 退出并恢复焦点。按钮支持键盘焦点，窄侧栏中可换行并保留无障碍名称。

图表放大到超出显示区域后，可以**按住右键拖动**来平移查看。拖动过程中不会弹出右键菜单；普通右键点击仍保留系统菜单。

图表源码在空闲后渲染；文档尚未读取完成时不解析不完整的图。主题切换会重新生成对应配色的 SVG。

序列图的消息连线、虚线和箭头 marker 使用独立 SVG 命名空间；CSS 的 `#id` 选择器与 `url(#...)` 引用会一起更新，避免多图缓存或全屏查看后丢失连线样式。

序列图连线还会直接写入可见的 `stroke` 和虚线属性，不单独依赖 CSS 覆盖 `stroke="none"`。CSS 中某条声明不安全或解析失败时，只移除该声明，不清空整张图的其他有效样式。

整体视觉采用蓝白组件、深蓝黑色线条：白色与浅蓝底、深蓝黑边框和文字、蓝色交互强调；Mermaid 图的节点以蓝白为主，连线使用深蓝黑色。

代码已移除未使用的导入、常量、辅助函数、refs 和重复的资源地址解析，并保留现有渲染与交互行为。

文档预览菜单保持原样。选择 Markdown 后直接进入内联渲染，代码块语言决定是否显示图表。若渲染失败，会显示具体错误并保留原生正文，而不是静默失效。

Mermaid 围栏会先从 Markdown 原文直接识别，不依赖浏览器中的 token 解析结果；若兼容渲染入口被跳过，文档顶部会显示诊断信息。

只有以 ```` ```mermaid ```` 开头的代码块才会确认需要渲染并内联显示。不再根据 `sequenceDiagram`、`flowchart` 等内容猜测，也不再渲染 ```` ```mmd ````。普通代码和正文中的关键字不会触发渲染。

代码块识别只检查语言是否为 `mermaid`。Markdown + Mermaid 视图直接进入内联渲染，不再额外执行文档级围栏检测。

单张图的语法或渲染错误直接显示在该图的位置并保留源码，其他图继续渲染；文档级异常才在顶部显示诊断。

即使代码块的 language 标记在浏览器中丢失，只要内容以 `sequenceDiagram`、`flowchart`、`classDiagram` 等标准 Mermaid 图类型开头，也会尝试内联渲染。

## 实现与限制

插件使用 DSH 原生的 `conversation.chat.markdown.fence`、`sidebar.right.tab.document` 和右侧标签/指南扩展点，不扫描其他插件的 DOM，不额外扫描会话日志。

DSH 当前不允许业务插件直接导入 Harness Client primitives，因此含 Mermaid 的 Markdown 文档使用本插件的兼容只读渲染器。未含 Mermaid 的文档仍直接显示原生 Markdown 正文。兼容预览支持 GFM 和常见文档内容，但脚注、KaTeX 数学公式、图片灯箱/拖拽及文件链接悬浮预览不保证与原生一致；Mermaid 之外的代码块显示纯文本源码，不附加语法高亮。YAML 集合值可能重新序列化。文档预览不是编辑器。

如果文档兼容渲染器发生异常，错误边界会回退到 DSH 原生 Markdown，而不会使插件的文档渲染注册失效。

- 单张图源码上限：100,000 字符；单篇兼容预览文档上限：2,000,000 字符。
- 使用 Mermaid 内置渲染器；需要额外外部布局引擎的图或 Mermaid 扩展包不保证可用，失败时保留源码。
- 原始 HTML 与 SVG 经过 DOMPurify 处理；SVG 样式经过 CSS 解析和 URL 白名单处理，禁止脚本、外部资源、危险链接和可执行事件。本地图片沿用 DSH 已认证的文件路由和文件权限。
- 图表内部的点击动作和外部链接不执行，也不保留为可点击链接；请使用 Markdown 正文中的链接。图内文字采用 14px，可通过缩放调整，与 DSH 正文字号设置独立。
- 图表存在本地内存缓存（最多 48 个结果），插件停用会清空。缓存不会写入会话日志。
- PNG 导出在本机浏览器 Canvas 中完成，默认以 2 倍尺寸导出，并限制最长边 8192px、总像素 16,000,000；超大图会按上限缩小，也可优先使用 SVG。
- Mermaid 图内指令不能修改安全等级、HTML 标签、主题 CSS、字体或净化配置。Markdown 图片不发送 Referer，本地图片使用带刷新标记的文件 URL，并沿用 DSH 的文件权限。
- 为避免 Mermaid 临时 DOM 加载资源，源码中的 `@import`、非片段 `url(...)`、`img:`、HTML `src/href` 以及 `image()` / `src()` 资源函数会被拒绝。这是保守规则，即使这些字样出现在标签文本中也可能被拦截；普通 `https://...` 文本标签和 `url(#本地ID)` 可以使用。

## 开发与检查

```powershell
cd dsh-mermaid-renderer
npm install
npm run build
npm run check
```

- `src/`：Mermaid 渲染、图表控件、Markdown 兼容预览和 DSH 注册代码。
- `client.js`：可直接安装的内置客户端产物。
- `test/`：路径、YAML、安全边界、渲染队列、构建清单及真实 Mermaid 解析器测试。
- `locale/`：中文和英文界面文案。

自动测试不会冒充浏览器视觉验证。没有连接到 DSH 的浏览器控制能力时，真实页面中的 SVG 绘制、主题外观和点击交互需要在安装后的 DSH 页面手动确认。

## English

Install this directory through DSH **Plugins → Add plugin**, then enable **Mermaid diagram tool**. Send a `mermaid` or `mmd` fence in a conversation, or open a `.md` / `.markdown` file in the right Sidebar. Documents without Mermaid retain the native renderer.

Expand the right Sidebar and select **Mermaid tool** in its guide page. The tool provides a source editor, eight sample types, live preview, local browser draft storage, copying as Markdown, `.mmd` source download, SVG/PNG export, and fullscreen viewing with Escape and focus restoration. `Ctrl/⌘ + Enter` refreshes the preview.

Rendering is local, without a model or CDN. Invalid diagrams preserve their source and show an error. Diagram links are not executed. Diagram text is 14px and independently zoomable. PNG export is capped at 8192px per side and 16 million pixels.

Documents containing Mermaid use a compatible GFM renderer; footnotes, KaTeX, image lightboxes and hover previews may differ from native DSH. Browser visual and interaction acceptance still needs to be performed in the installed GUI.
