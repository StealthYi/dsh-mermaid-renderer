# 1.1.0-beta.3

## 主要变化

- 包名从 `@local/dsh-mermaid-renderer` 迁移为 `@stealthyi/dsh-mermaid-renderer`。
- 兼容 DSH `0.4.0-alpha.2`，同时保留 DSH 0.3 版本线支持。
- 同步修改模块 ID、Cordis 注册、Slot 标识、样式标识和草稿存储键。
- 旧 `@local` 草稿可作为回退读取，新草稿写入 `@stealthyi` 键。
- 更新安装、兼容、验收、版本和升级说明。
- 修正 DSH 0.4 官方 Markdown fence 的图表间距，避免与官方外边距叠加。
