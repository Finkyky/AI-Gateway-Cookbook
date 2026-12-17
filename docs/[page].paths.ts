import { linksFor, topics, demos, type Edition } from './.vitepress/discovery/links'
import zh from './.vitepress/discovery/zh'
import en from './.vitepress/discovery/en'
import traditional from './.vitepress/discovery/zh-TW'
import ja from './.vitepress/discovery/ja'
import ko from './.vitepress/discovery/ko'
import es from './.vitepress/discovery/es'
import portuguese from './.vitepress/discovery/pt-BR'

const editions = { zh, en, 'zh-TW': traditional, ja, ko, es, 'pt-BR': portuguese }
const labs: Record<string, string> = {
  'protocol-adapter': 'protocol-adapter', 'rate-limit': 'rate-limit', routing: 'model-routing',
  'key-pool': 'key-pool', billing: 'billing', 'minimal-gateway': 'minimal-gateway',
}
const terms: [string, number][] = [
  ['AI Gateway', 1], ['Model alias', 8], ['RPM', 7], ['TPM', 7], ['TTFT', 15],
  ['P99', 12], ['Semantic cache', 10], ['Idempotency', 11], ['MCP', 14],
]

function makePages(code: Edition) {
  const { prefix, chapter, tool, name, ui, navigation, link } = linksFor(code)
  const lab = (slug: string) => `[${ui.labs} · ${labs[slug]}](https://github.com/Finkyky/AI-Gateway-Cookbook/tree/main/labs/${labs[slug]})`
  const list = (values: string[]) => values.map(value => `- ${value}`).join('\n')
  function page(slug: string, title: string, description: string, blocks: string[]) {
    const content = [
      `---\ntitle: ${JSON.stringify(title)}\ndescription: ${JSON.stringify(description)}\nlastUpdated: false\n---`,
      `# ${title}`, ...blocks, navigation(slug),
    ].join('\n\n')
    return { params: { page: `${prefix}/${slug}`.slice(1) }, content }
  }
  const tools = Object.entries(editions[code]).map(([slug, [action, explanation]]) => {
    const chapters = demos.flatMap((demo, index) => demo === slug ? [chapter(index + 1)] : [])
    if (!chapters.length || !name(slug)) throw new Error(`Missing tool mapping: ${code}/${slug}`)
    const title = name(slug)
    return page(`tools/${slug}`, title, `${title} — ${action}`, [
      action,
      `<DemoFrame src="/demos/${slug}.html" title="${title.replaceAll('&', '&amp;').replaceAll('"', '&quot;')}" />`,
      `## ${ui.result}`, explanation, `## ${ui.next}`,
      list([...chapters, ...(labs[slug] ? [lab(slug)] : []), link('demos', ui.demos)]),
    ])
  })
  return [
    ...tools,
    page('topics', ui.topics, ui.paths.slice(0, 4).join(' '), [
      `${link('glossary', ui.glossary)} · ${link('choose', ui.choose)} · ${link('demos', ui.demos)}`,
      ...topics.flatMap((numbers, index) => [`## ${ui.paths[index]}`, list(numbers.map(chapter))]),
      `## ${ui.labs}`, list(Object.keys(labs).map(slug => `${tool(slug)} · ${lab(slug)}`)),
    ]),
    page('glossary', ui.glossary, `${ui.glossary}: ${terms.map(([term]) => term).join(', ')}`, [
      ...terms.flatMap(([term, number], index) => [`## ${term}`, ui.terms[index], chapter(number)]),
    ]),
    page('choose', ui.choose, `${ui.choose}: ${ui.options.join(' / ')}. ${ui.paths[5]}`, [
      ...ui.options.flatMap((option, index) => [`## ${option}`, ui.advice[index], chapter([16, 24, 20][index])]),
      `## ${ui.demos}`, editions[code]['selection-scorecard'][0], tool('selection-scorecard'),
      `## ${ui.next}`, list([21, 22, 17].map(chapter)),
    ]),
  ]
}

export default { paths: () => (Object.keys(editions) as Edition[]).flatMap(makePages) }
