---
title: DSH Mermaid 渲染示例
用途: 对话与 Markdown 文档预览
---

# DSH Mermaid 渲染示例

在右侧打开本 Markdown 文档，下面的图表会自动渲染。每张图都可以切换源码、缩放、复制源码和下载 SVG。点击 [返回标题](#dsh-mermaid-渲染示例) 可以检查文档内跳转。

## 工作流程图

```mermaid
flowchart LR
    A[提出需求] --> B[DSH 生成 Markdown]
    B --> C[Mermaid 源码]
    C --> D[本机渲染]
    D --> E[SVG 图表]
    E --> F[查看与下载]
```

## 时序图

```mermaid
sequenceDiagram
    participant U as 用户
    participant D as DSH
    participant M as Mermaid 渲染器
    U->>D: 请求带图表的说明
    D-->>U: Markdown 与 Mermaid 代码块
    U->>M: 在对话或右侧文档中查看
    M-->>U: 安全的 SVG 图表
```

## 数据关系图

```mermaid
erDiagram
    SESSION ||--o{ MESSAGE : contains
    SESSION ||--o{ DOCUMENT : previews
    DOCUMENT ||--o{ DIAGRAM : includes
    MESSAGE ||--o{ DIAGRAM : includes
```

## 统计图

```mermaid
pie title 图表出现的位置
    "对话" : 1
    "Markdown 文档" : 1
```

## 状态图

```mermaid
stateDiagram-v2
    [*] --> 等待内容
    等待内容 --> 正在渲染: 内容完成
    正在渲染 --> 图表就绪: 语法正确
    正在渲染 --> 保留源码: 语法错误
    图表就绪 --> 正在渲染: 主题变化
```

## Markdown 兼容性

| 功能 | 支持 |
| --- | --- |
| 标题、段落、引用 | 是 |
| 列表、表格、任务列表 | 是 |
| 本地图片与文件链接 | 是 |
| Mermaid 代码块 | 是 |

- [x] 对话中的图表
- [x] 文档中的图表
- [ ] 检查明暗主题

> 渲染完全在本机完成，不需要 CDN，也不会把图表源码发送给模型服务。
