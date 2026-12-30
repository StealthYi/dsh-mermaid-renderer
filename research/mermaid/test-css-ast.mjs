import { parse, generate, walk } from '../../node_modules/css-tree/dist/csstree.esm.js'

for (const css of ['#abc .messageLine0{stroke:#555}', '#dependencyEnd{marker-end:url(#dependencyEnd)}']) {
  const ast = parse(css)
  console.log('CSS', css)
  console.log(JSON.stringify(ast, null, 2))
  walk(ast, node => {
    if (node.type === 'Id' || node.type === 'Url') console.log(node.type, JSON.stringify(node, null, 2))
  })
}
