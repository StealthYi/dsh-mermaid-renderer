import mermaid from '../../node_modules/mermaid/dist/mermaid.esm.mjs'

const fixtures = {
  flowchart: 'flowchart LR\nA --> B',
  sequence: 'sequenceDiagram\nA->>B: hi',
  er: 'erDiagram\nA ||--o{ B : has',
  class: 'classDiagram\nA <|-- B',
  state: 'stateDiagram-v2\n[*] --> A',
  pie: 'pie title T\n"A" : 1',
  quadrant: 'quadrantChart\nx-axis L --> H\ny-axis L --> H\nA: [0.5, 0.5]',
  journey: 'journey\nsection S\nTask: 5: Me',
  timeline: 'timeline\n2024 : Event',
  gantt: 'gantt\n title T\n dateFormat YYYY-MM-DD\n section S\n Task :a1, 2026-01-01, 1d',
  gitGraph: 'gitGraph\n commit id: "a"',
  mindmap: 'mindmap\n root((Root))\n  Child',
  kanban: 'kanban\n  Todo\n    [Task]',
  packet: 'packet\n0-7: "Data"',
  radar: 'radar-beta\n axis a["A"]\n curve x["X"]{1}\n max 5\n min 0',
  sankey: 'sankey-beta\nA,B,1',
  treemap: 'treemap-beta\n"Root"\n  "A": 1',
  venn: 'venn-beta\n set A\n set B\n union A,B["AB"]',
  wardley: 'wardley-beta\ntitle T\nsize [600, 400]\nanchor A [0.9, 0.6]\ncomponent B [0.6, 0.5]\nA -> B',
  xychart: 'xychart-beta\n x-axis [a, b]\n y-axis "Y" 0 --> 2\n bar [1, 2]',
  cynefin: 'cynefin-beta\n clear\n  "Task"',
  info: 'info',
  architecture: 'architecture-beta\n service db(database)[DB]',
  block: 'block-beta\n A\n B',
  c4context: 'C4Context\n Person(a, "A")\n System(b, "B")\n Rel(a, b, "Uses")',
  c4container: 'C4Container\n Person(a, "A")\n Container(b, "B", "Tech", "Desc")\n Rel(a, b, "Uses")',
  c4component: 'C4Component\n Container(a, "A", "Tech", "Desc")\n Component(b, "B", "Tech", "Desc")\n Rel(a, b, "Uses")',
  c4dynamic: 'C4Dynamic\n Person(a, "A")\n System(b, "B")\n Rel(a, b, "Uses")',
  requirement: 'requirementDiagram\n requirement r {\n id: 1\n text: T\n risk: low\n verifymethod: test\n }',
  agentflow: 'agentflow LR\nA --> B',
  eventmodeling: 'eventmodeling\n tf 01 ui UI',
  ishikawa: 'ishikawa-beta\n Problem\n  Cause\n    Detail',
  railroad: 'railroad-beta\n r = terminal("x") ;',
  railroadEbnf: 'railroad-ebnf-beta\n r = "x" ;',
  railroadAbnf: 'railroad-abnf-beta\n r = "x" ;',
  railroadPeg: 'railroad-peg-beta\n r <- "x" ;',
  swimlane: 'swimlane\nA --> B',
  treeView: 'treeView-beta\n root/\n  child.txt',
  usecase: 'usecase-beta\n actor User("User")\n Login("Login")\n User --> Login',
  json: 'json\n{"a": 1}',
  yaml: 'yaml\na: 1',
  zenuml: 'zenuml\nA->B: hi',
}

for (const [name, source] of Object.entries(fixtures)) {
  try {
    const type = await mermaid.detectType(source)
    let parse = 'ok'
    try { await mermaid.parse(source) } catch (error) { parse = 'parse-fail: ' + error.message.slice(0, 120) }
    console.log(name + ': detect=' + type + '; ' + parse)
  } catch (error) {
    console.log(name + ': detect-fail: ' + error.message.slice(0, 160))
  }
}
