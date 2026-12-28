# DSH 0.4 兼容升级与包名迁移

## 适用范围

- 当前验证版本：DSH `0.4.0-alpha.2`。
- 兼容声明：`^0.3.0-rc.2 || ^0.4.0-alpha.2`。
- 新包名：`@stealthyi/dsh-mermaid-renderer`。

## 包名迁移

旧包 `@local/dsh-mermaid-renderer` 与新包 `@stealthyi/dsh-mermaid-renderer` 具有不同的插件身份。升级时应先停用或移除旧安装项，再安装并启用新包名版本。

新版本会读取旧 `@local` 草稿作为回退，之后保存的草稿写入新的 `@stealthyi` 键，因此升级后原有草稿可以继续使用。

## 兼容变化

- `engines.dsh` 扩展到 DSH 0.3 与 0.4 两个版本线。
- Markdown 文档继续复用官方 Markdown 组件和 `renderCode` 接口。
- 对话、文档、工具面板的 Slot 注册和文件权限保持原有行为。
- 除 DSH 宿主提供的官方 Markdown primitives 外，运行依赖仍内置在 `client.js`。

## 安装后验证

1. 插件列表显示 `@stealthyi/dsh-mermaid-renderer`，不再出现版本不兼容提示。
2. 对话中的 `mermaid` 代码块正常渲染。
3. Markdown 文档在正文原位置显示图表，其他内容由官方 Markdown 渲染。
4. Mermaid 工具面板、缩放、右键拖动和导出正常。

当前 DSH `0.4.0-alpha.2` 已完成安装验证：插件无兼容警告，对话 `mermaid`、Markdown 内联渲染层和 Mermaid 工具三个 Slot 均为激活状态。页面视觉与点击交互仍需人工确认。

1.1.0 正式版沿用上述兼容范围，包名保持 `@stealthyi/dsh-mermaid-renderer`。
