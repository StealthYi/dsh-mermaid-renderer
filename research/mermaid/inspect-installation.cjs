const fs = require('node:fs')
const path = require('node:path')

const anchor = process.env.DSH_INSTALL_DIR
const mode = process.argv[2] || 'resolve'
const names = [
  '@deepseek-ai/dsh',
  '@deepseek-ai/dsh-client-ui-conversation',
  '@deepseek-ai/dsh-client-ui-chat',
  '@deepseek-ai/dsh-client-ui-sidebar-documentpreview',
  '@deepseek-ai/dsh-client-ui-sidebar-right',
  '@deepseek-ai/dsh-client-ui-theme',
  '@deepseek-ai/dsh-client-locale',
  '@deepseek-ai/dsh-client-modules',
  '@deepseek-ai/dsh-client-ui-slots',
  '@deepseek-ai/dsh-tool-cordis',
]

console.log(JSON.stringify({ version: process.version, electron: process.versions.electron, install: anchor }, null, 2))
for (const name of names) {
  try {
    const dir = path.dirname(require.resolve(name + '/package.json', { paths: [anchor] }))
    const manifest = JSON.parse(fs.readFileSync(path.join(dir, 'package.json'), 'utf8'))
    console.log(name + ' => ' + dir)
    if (mode === 'resolve') {
      console.log(JSON.stringify({ main: manifest.main, dsh: manifest.dsh }, null, 2))
    } else if (mode === 'list' && process.argv[3] === name) {
      console.log(fs.readdirSync(dir).slice(0, 200).join('\n'))
    } else if (mode === 'search' && process.argv[3] === name) {
      const needle = process.argv[4]
      let matches = 0
      function scan(current) {
        for (const entry of fs.readdirSync(current, { withFileTypes: true }).slice(0, 200)) {
          const file = path.join(current, entry.name)
          if (entry.isDirectory()) scan(file)
          else if (entry.isFile() && /\.(js|ts|tsx|md)$/.test(entry.name) && fs.statSync(file).size <= 1024 * 1024) {
            const lines = fs.readFileSync(file, 'utf8').split(/\r?\n/)
            for (let i = 0; i < lines.length && matches < 20; i++) {
              if (lines[i].includes(needle)) {
                console.log(file + ':' + (i + 1) + ': ' + lines[i].slice(0, 220))
                matches++
              }
            }
          }
        }
      }
      scan(dir)
      console.log('matches (bounded to 20): ' + matches)
    }
  } catch (error) {
    console.log(name + ' ERROR ' + error.message)
  }
}
