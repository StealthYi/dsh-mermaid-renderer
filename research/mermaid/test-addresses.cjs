const path = require('node:path')
const anchor = process.env.DSH_INSTALL_DIR
const dir = path.dirname(require.resolve('@deepseek-ai/dsh-util-workspace-path/package.json', { paths: [anchor] }))
console.log(dir)
const library = require(dir)
console.log(library.parseFileAddress.toString())
for (const address of ['dsh-resource://file/absolute//server/share/x', 'dsh-resource://file/absolute//etc/hosts', 'dsh-resource://file/absolute/etc/hosts', 'dsh-resource://file/absolute/C:/x/y.txt']) {
  console.log(address, JSON.stringify(library.parseFileAddress(address)))
}
