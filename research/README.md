# 开发研究工具

此目录保存 Mermaid 的调试、识别、导出和 SVG 检查脚本，仅供开发使用，不进入正式安装包。

## 目录

- `mermaid/`：Mermaid 解析、围栏识别、SVG/CSS 净化、导出和安装检查工具。

`inspect-mermaid-v13-config.mjs` 和 `test-all-diagrams.mjs` 是 Mermaid 13 兼容性研究的历史探针，需要对应版本的 Mermaid 依赖；它们不属于当前 Mermaid 11.17.2 构建或测试。

## 运行

在 `dsh-mermaid-renderer` 目录中运行：

```powershell
node research/mermaid/test-all-diagrams.mjs
node research/mermaid/check-imports.mjs
node research/mermaid/check-unused-symbols.mjs
```

部分工具需要额外参数、真实浏览器 DOM 或已安装的 DSH 环境，详见各脚本开头。不要在本目录保存个人路径、账号信息或运行日志。
