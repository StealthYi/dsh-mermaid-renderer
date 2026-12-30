import { isMermaidLanguage } from '../../src/constants.js'
import { isMermaidCodeBlock } from '../../src/utils.js'

function containsMermaidFence(source) {
  return source.split(/\r?\n/u).some(line => {
    const match = /^(`{3,}|~{3,})[ \t]*([^ \t]*)([^\n]*)$/u.exec(line)
    return Boolean(match && isMermaidCodeBlock(match[2]))
  })
}

console.log('lang', isMermaidLanguage('mermaid'))
const line = '```mermaid'
const match = /^(`{3,}|~{3,})[ \t]*([^ \t]*)([^\n]*)$/u.exec(line)
console.log(match)
console.log('match2', match?.[2], isMermaidLanguage(match?.[2]))
const source = '```mermaid\nsequenceDiagram\n    participant M as 主 Agent\n    A->>M: test\n```'
console.log('source', JSON.stringify(source))
console.log('contains', containsMermaidFence(source))
