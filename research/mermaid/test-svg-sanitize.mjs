import { sanitizeCss, rewriteCssIds, sanitizeMermaidSvg } from '../../src/security.js'

for (const value of ['none', 'rgb(1,2,3)', '#555', 'currentColor', 'url(#arrowhead)']) {
  console.log(value, JSON.stringify(sanitizeCss(value, 'value')))
}
console.log('stylesheet', sanitizeCss('#abc .messageLine0{stroke:#555;stroke-width:1.5;stroke-dasharray:none}'))
console.log('rewrite', rewriteCssIds('#abc .messageLine0{stroke:#555}', 'stylesheet', new Map([['abc', 'view-abc']])))
console.log('dom', JSON.stringify(sanitizeMermaidSvg('<svg xmlns="http://www.w3.org/2000/svg"><style>#abc .messageLine0{stroke:#555}</style><line id="abc" class="messageLine0" stroke="none" marker-end="url(#arrowhead)"/></svg>', {})))
