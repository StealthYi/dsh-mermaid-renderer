import mermaid from '../../node_modules/mermaid/dist/mermaid.esm.mjs'

mermaid.initialize({ securityLevel: 'strict', theme: 'base' })
const result = await mermaid.prepare('%%{init:{"securityLevel":"loose","htmlLabels":true,"themeCSS":"@import url(https://evil.invalid/a)"}}%%\nsequenceDiagram\nA->>B: hi')
console.log(JSON.stringify(result, null, 2).slice(0, 10000))
