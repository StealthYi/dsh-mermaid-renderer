# 1.1.0-beta.3

本版本是 1.0.0 正式版之后的预发布版本，用于验证官方 Markdown 组件接入、DSH 0.4 兼容和新包名迁移。

## 主要变化

- Markdown 文档直接复用 DSH 官方 Markdown 组件。
- 通过官方 `renderCode` 接口把 Mermaid 代码块替换为图表；非 Mermaid 代码优先保留已有渲染器，否则使用官方组件。
- 普通代码、数学公式、图片、链接等继续使用官方实现。
- 保留对话渲染、工具面板、导出、缩放和右键拖动等功能。
- 补充 Harness Client primitives 的升级兼容风险说明，并修正全部文档。
- 包名迁移为 `@stealthyi/dsh-mermaid-renderer`，兼容 DSH `0.4.0-alpha.2`。
- 旧 `@local` 草稿可作为回退读取，新草稿写入 `@stealthyi` 键。

1.1.0-beta.2 已由本版本替代。beta 验证通过后再发布为 1.1.0 正式版。
