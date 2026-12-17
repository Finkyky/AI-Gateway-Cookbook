import { CHAPTER_TITLES, DEMO_TITLES } from '../theme/guide-data'
import { labels } from './labels'

export type Edition = keyof typeof labels
export const topics = [[1, 3, 4, 16], [2, 5, 14, 20], [8, 9, 7], [24, 10, 11, 23], [25, 12, 15, 18, 19], [21, 22, 17, 27], [6, 13, 26]]
export const demos = [
  'gateway-journey', 'protocol-adapter', 'architecture-map', 'ecosystem-map', 'protocol-adapter',
  'auth-rbac', 'rate-limit', 'routing', 'key-pool', 'cache', 'billing', 'observability',
  'security-ssrf', 'mcp-tools', 'streaming-lab', 'minimal-gateway', 'production-checklist',
  'streaming-lab', 'test-matrix', 'source-map', 'selection-scorecard', 'case-studies',
  'ops-console', 'cost-calculator', 'troubleshooter', 'compliance-check', 'trend-radar',
]

export function linksFor(code: Edition) {
  const prefix = code === 'zh' ? '' : `/${code}`
  const ui = labels[code]
  const link = (slug: string, text: string) => `[${text}](${prefix}/${slug})`
  const chapter = (number: number) => link(`chapters/chapter-${String(number).padStart(2, '0')}`, CHAPTER_TITLES[code][number])
  const name = (slug: string) => DEMO_TITLES[code][`${slug}.html`]
  const tool = (slug: string) => link(`tools/${slug}`, name(slug))
  const browse = ['topics', 'glossary', 'choose'] as const
  const navigation = (current = '') => browse.filter(slug => slug !== current).map(slug => link(slug, ui[slug])).join(' · ')
  return { chapter, tool, name, ui, navigation, link, prefix }
}

export function addDiscoveryLinks(source: string, relativePath: string) {
  const match = relativePath.match(/^(?:(en|zh-TW|ja|ko|es|pt-BR)\/)?(?:chapters\/chapter-(\d\d)|index|demos|guide)\.md$/)
  if (!match) return source
  const { chapter, tool, ui, navigation } = linksFor((match[1] || 'zh') as Edition)
  const number = Number(match[2])
  if (!number) {
    if (relativePath.endsWith('demos.md')) return source.replace(/^(# .+)$/m, `$1\n\n${navigation()}`)
    return source.replace('<GuideAssistant', `${navigation()}\n\n<GuideAssistant`)
  }
  const group = topics.find(numbers => numbers.includes(number))!
  const related = group.filter(other => other !== number).map(chapter)
  return `${source}\n\n## ${ui.next}\n\n- ${ui.demos}: ${tool(demos[number - 1])}\n- ${related.join('\n- ')}\n\n${navigation()}\n`
}
