import { readFile } from 'node:fs/promises'

const file = process.argv[2]
const source = await readFile(file, 'utf8')
console.log('length', source.length)
console.log('root', source.match(/<svg\b[^>]*>/u)?.[0])
for (const style of source.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/giu)) {
  console.log('STYLE\n' + style[1])
}
for (const element of source.matchAll(/<(?:line|path)\b[^>]*class="[^"]*messageLine[^"]*"[^>]*\/?>(?:<\/[^>]+>)?/giu)) {
  console.log('MESSAGE', element[0])
}
for (const marker of source.matchAll(/<marker\b[^>]*>[\s\S]*?<\/marker>/giu)) {
  console.log('MARKER', marker[0])
}
const ids = [...source.matchAll(/\bid="([^"]+)"/gu)].map(match => match[1])
console.log('IDS', JSON.stringify(ids))
const urls = [...source.matchAll(/url\(#([^)]*)\)/gu)].map(match => match[1])
console.log('URLS', JSON.stringify([...new Set(urls)]))
