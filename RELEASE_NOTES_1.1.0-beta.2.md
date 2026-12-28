# 1.1.0-beta.2 历史测试版本说明

本版本是 1.0.0 之后的预发布测试版，已由 `1.1.0-beta.3` 替代。

## 历史功能

- Markdown 文档直接复用 DSH 官方 Markdown 组件，并通过 `renderCode` 接入 Mermaid。
- 支持对话内联渲染、工具面板、导出、缩放和右键拖动。

## 使用限制

- 包名为 `@local/dsh-mermaid-renderer`，`engines.dsh` 为 `^0.3.0-rc.2`。
- 仅适用于 DSH 0.3 版本线，不兼容 DSH `0.4.0-alpha.2`。
- 官方 Markdown 接入使用未承诺稳定的 Harness Client primitives，DSH 升级可能需要适配。
- DSH 0.4 用户应移除旧 `@local` 安装项，改用 `@stealthyi/dsh-mermaid-renderer@1.1.0-beta.3`。
- 只渲染 `mermaid` 代码块；`mmd`、普通代码和正文关键字不触发渲染。
- 页面视觉与点击交互需要在真实 DSH 页面人工验收。
