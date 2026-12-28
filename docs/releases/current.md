# 当前正式版：1.1.0

本版本是 1.1.0 正式版，汇总官方 Markdown 复用、DSH 0.4 兼容、新包名和外框更新。

## 主要变化

- Markdown 文档直接复用 DSH 官方 Markdown 组件。
- 通过官方 `renderCode` 接口把 Mermaid 代码块替换为图表；非 Mermaid 代码优先保留已有渲染器，否则使用官方组件。
- 普通代码、数学公式、图片、链接等继续使用官方实现。
- 保留对话渲染、工具面板、导出、缩放和右键拖动等功能。
- 补充 Harness Client primitives 的升级兼容风险说明，并修正全部文档。
- 包名迁移为 `@stealthyi/dsh-mermaid-renderer`，兼容 DSH `0.4.0-alpha.2`。
- 旧 `@local` 草稿可作为回退读取，新草稿写入 `@stealthyi` 键。
- 图表外框改为白底、浅灰细边框和中性灰文字/图标；顶部为源码/复制/SVG/PNG，底部为缩放/适应/全屏。
- 图表内部 SVG、节点和连线配色不变。
- Mermaid 图表外框新增 PNG 导出按钮。
- 新增 `AGENT.md` 和私人信息检查，发布说明统一归档。

历史 beta 说明按版本号保存在本目录。
