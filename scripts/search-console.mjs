import { siteUrl } from './site.mjs'

const flags = new Set(process.argv.slice(2))
if ([...flags].some(flag => !['--submit', '--all'].includes(flag))) throw new Error('Usage: npm run seo:google -- [--submit] [--all]')
const property = process.env.GSC_PROPERTY || siteUrl
const token = process.env.GSC_ACCESS_TOKEN
const sitemap = `${siteUrl}sitemap.xml`
const api = 'https://searchconsole.googleapis.com/'
const site = `webmasters/v3/sites/${encodeURIComponent(property)}`

async function request(path, method = 'GET', body) {
  const response = await fetch(api + path, {
    method, redirect: 'error', signal: AbortSignal.timeout(30000),
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: body && JSON.stringify(body),
  })
  if (!response.ok) throw new Error(`Search Console ${method} ${path}: HTTP ${response.status}. Check the property and OAuth permissions.`)
  const text = await response.text()
  return text && JSON.parse(text)
}

async function report() {
  if (!token) throw new Error('Set GSC_ACCESS_TOKEN locally. Site verification tags do not grant API access.')
  const live = await fetch(sitemap, { redirect: 'error', signal: AbortSignal.timeout(30000) })
  if (!live.ok) throw new Error(`Sitemap HTTP ${live.status}`)
  const urls = [...(await live.text()).matchAll(/<loc>([^<]+)<\/loc>/g)].map(match => match[1])
  if (!urls.length || urls.some(url => !new URL(url).href.startsWith(siteUrl))) throw new Error('Invalid live sitemap')
  if (flags.has('--submit')) await request(`${site}/sitemaps/${encodeURIComponent(sitemap)}`, 'PUT')
  const maps = await request(`${site}/sitemaps`)
  const current = maps.sitemap?.find(entry => entry.path === sitemap)
  console.log('Sitemap:', current || `Not listed for ${property}`, 'Live URLs:', urls.length)

  const date = days => new Date(Date.now() - days * 86400000).toISOString().slice(0, 10)
  for (const dimension of ['query', 'page']) {
    const data = await request(`${site}/searchAnalytics/query`, 'POST', {
      startDate: date(30), endDate: date(3), dimensions: [dimension], rowLimit: 25,
      dimensionFilterGroups: [{ filters: [{ dimension: 'page', operator: 'includingRegex', expression: '^' + siteUrl.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') }] }],
    })
    console.table((data.rows || []).map(({ keys, impressions, clicks, ctr, position }) => ({
      [dimension]: keys[0], impressions, clicks, CTR: `${(100 * ctr).toFixed(2)}%`, position: position.toFixed(1),
    })))
  }

  const sample = urls.filter(url => url === siteUrl || url.endsWith('/chapters/chapter-08') || url.endsWith('/tools/routing'))
  const targets = flags.has('--all') ? urls : sample
  const verdicts = {}
  for (const inspectionUrl of targets) {
    const data = await request('v1/urlInspection/index:inspect', 'POST', { siteUrl: property, inspectionUrl })
    const result = data.inspectionResult?.indexStatusResult || {}
    const verdict = result.verdict || 'UNKNOWN'
    verdicts[verdict] = (verdicts[verdict] || 0) + 1
    console.log(inspectionUrl, verdict, result.coverageState, result.googleCanonical || '-', result.lastCrawlTime || '-')
    await new Promise(resolve => setTimeout(resolve, 250))
  }
  console.log(flags.has('--all') ? 'Live sitemap' : 'Sample only', targets.length, verdicts)
}

await report().catch(error => {
  console.error(error.message)
  process.exitCode = 1
})
