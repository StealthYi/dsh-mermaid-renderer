export const DIAGRAM_SAMPLES = {
  flowchart: {
    source: `flowchart LR
    A[提出需求] --> B[DSH 生成 Markdown]
    B --> C[Mermaid 图表]
    C --> D[预览与导出]`,
  },
  sequence: {
    source: `sequenceDiagram
    participant U as 用户
    participant D as DSH
    participant M as Mermaid
    U->>D: 输入图表需求
    D-->>U: Markdown 与源码
    U->>M: 粘贴并预览
    M-->>U: SVG 与 PNG`,
  },
  class: {
    source: `classDiagram
    class MermaidRenderer {
      +render(source)
      +exportSVG()
      +exportPNG()
    }
    class MarkdownDocument {
      +source
      +preview()
    }
    MarkdownDocument --> MermaidRenderer`,
  },
  state: {
    source: `stateDiagram-v2
    [*] --> 输入源码
    输入源码 --> 预览中: 内容变化
    预览中 --> 图表就绪: 语法正确
    预览中 --> 保留源码: 语法错误
    图表就绪 --> 导出SVG
    图表就绪 --> 导出PNG`,
  },
  er: {
    source: `erDiagram
    SESSION ||--o{ MESSAGE : contains
    SESSION ||--o{ DOCUMENT : previews
    DOCUMENT ||--o{ DIAGRAM : includes
    MESSAGE ||--o{ DIAGRAM : includes`,
  },
  pie: {
    source: `pie title DSH 中的 Mermaid
    "对话" : 1
    "Markdown 文档" : 1
    "工具面板" : 1`,
  },
  gantt: {
    source: `gantt
    title Mermaid 渲染流程
    dateFormat YYYY-MM-DD
    section 渲染
    解析源码 :a1, 2026-01-01, 1d
    生成SVG :a2, after a1, 1d
    预览导出 :a3, after a2, 1d`,
  },
  mindmap: {
    source: `mindmap
  root((DSH Mermaid))
    对话渲染
    文档预览
    源码编辑
    图表导出`,
  },
}

export const DEFAULT_MERMAID_SOURCE = DIAGRAM_SAMPLES.flowchart.source
