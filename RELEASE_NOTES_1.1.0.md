# 1.1.0

## 主要变化

- Markdown 文档直接复用 DSH 官方 Markdown 组件。
- 通过官方 `renderCode` 接口把 `mermaid` 代码块替换为图表；非 Mermaid 代码优先保留已有渲染器，否则使用官方代码/数学组件。
- 只识别 `mermaid` 代码块；`mmd`、普通代码和正文关键字不触发渲染。
- 移除旧的兼容 Markdown 渲染器及其冗余代码。
- 保留对话内联渲染、工具面板、SVG/PNG 导出、缩放、右键拖动和错误回退。

本说明用于后续 1.1.0 正式版。因官方 Markdown 接入存在 Harness Client primitives 升级兼容风险，当前先发布 `1.1.0-beta.3` 预发布验证。
