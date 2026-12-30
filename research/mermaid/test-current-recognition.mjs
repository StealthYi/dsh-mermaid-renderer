import { isMermaidCodeBlock } from '../../src/utils.js'

function containsMermaidFence(source) {
  return source.split(/\r?\n/u).some(line => {
    const match = /^(`{3,}|~{3,})[ \t]*([^ \t]*)([^\n]*)$/u.exec(line)
    return Boolean(match && isMermaidCodeBlock(match[2]))
  })
}

const source = '```mermaid\nsequenceDiagram\n    participant M as 主 Agent\n    participant A as SkillEvolutionActor\n    A->>M: test\n```'
console.log(JSON.stringify(source))
console.log('result', containsMermaidFence(source))
