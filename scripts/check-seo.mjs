import fs from 'node:fs'
import path from 'node:path'
import { siteUrl, defaultSite } from './site.mjs'

const distRoot = path.resolve('docs/.vitepress/dist')
const publicRoot = path.resolve('docs/public')
const localeDirs = new Set(['en', 'zh-TW', 'ja', 'ko', 'es', 'pt-BR'])
const languages = { '': 'zh-CN', en: 'en-US', 'zh-TW': 'zh-TW', ja: 'ja', ko: 'ko', es: 'es', 'pt-BR': 'pt-BR' }

if (!fs.existsSync(distRoot)) {
  console.error('SEO check failed: docs/.vitepress/dist not found. Run npm run build first.')
  process.exit(1)
}

function walk(dir, base = '') {
  const out = []
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === 'assets') continue
    const rel = base ? `${base}/${entry.name}` : entry.name
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) out.push(...walk(full, rel))
    else if (entry.name.endsWith('.html')) out.push(rel)
  }
  return out
}

function parseAttrs(tag) {
  const attrs = {}
  for (const match of tag.matchAll(/([\w:-]+)\s*=\s*"([^"]*)"/g)) attrs[match[1]] = match[2]
  return attrs
}

function urlFor(rel) {
  let clean = rel.replace(/\.html$/, '')
  if (clean === 'index') clean = ''
  else if (clean.endsWith('/index')) clean = clean.slice(0, -'index'.length)
  return siteUrl + clean
}

function expectedOgType(rel) {
  return /^(?:(?:en|zh-TW|ja|ko|es|pt-BR)\/)?chapters\/chapter-\d{2}\.html$/.test(rel) ? 'article' : 'website'
}

function isHome(rel) {
  return rel === 'index.html' || [...localeDirs].some((locale) => rel === `${locale}/index.html`)
}

function parseHead(html) {
  const headEnd = html.indexOf('</head>')
  const head = html.slice(0, headEnd === -1 ? html.length : headEnd)
  const metas = [...head.matchAll(/<meta\b[^>]*>/g)].map((m) => parseAttrs(m[0]))
  const links = [...head.matchAll(/<link\b[^>]*>/g)].map((m) => parseAttrs(m[0]))
  const ldScripts = [...head.matchAll(/<script\b[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)]
  return {
    head,
    metaByName: (name) => metas.find((m) => m.name === name)?.content,
    metaByProperty: (property) => metas.find((m) => m.property === property)?.content,
    links,
    ldScripts,
  }
}

const htmlFiles = walk(distRoot).sort()
const errors = []
const indexable = new Set()
const titles = new Map()
const descriptions = new Map()
const expectedAlternates = new Map()
const builtBase = fs.readFileSync(path.join(distRoot, 'index.html'), 'utf8').match(/<link rel="icon"[^>]*href="([^"]*)logo\.svg"/)?.[1]
if (!builtBase || (process.env.VITEPRESS_BASE && builtBase !== new URL(siteUrl).pathname)) errors.push('Unexpected site base')
let vitepressPages = 0
let demoPages = 0
let tools = 0

for (const rel of htmlFiles) {
  const html = fs.readFileSync(path.join(distRoot, rel), 'utf8')
  const parsed = parseHead(html)
  const { metaByName, metaByProperty, links, ldScripts } = parsed
  const isRawDemo = fs.existsSync(path.join(publicRoot, rel))
  const expectedUrl = isRawDemo ? siteUrl + rel : urlFor(rel)

  if (isRawDemo) {
    demoPages++
    const label = rel
    const titleMatch = parsed.head.match(/<title>([^<]+)<\/title>/)
    if (!titleMatch?.[1]?.trim()) errors.push(`${label}: missing title`)
    const description = metaByName('description') || ''
    if (description.trim().length < 20) errors.push(`${label}: missing or too-short meta description`)
    const canonical = links.find((l) => l.rel === 'canonical')?.href
    if (canonical !== expectedUrl) errors.push(`${label}: canonical ${canonical} !== ${expectedUrl}`)
    const robots = metaByName('robots') || ''
    if (robots !== 'noindex,follow') errors.push(`${label}: embedded demo should not compete with its tool page`)
    if (ldScripts.length === 0) errors.push(`${label}: missing JSON-LD structured data`)
    for (const match of ldScripts) {
      try {
        const data = JSON.parse(match[1])
        const graph = Array.isArray(data['@graph']) ? data['@graph'] : []
        const types = new Set(graph.map((node) => node['@type']))
        for (const required of ['WebPage', 'LearningResource', 'BreadcrumbList']) {
          if (!types.has(required)) errors.push(`${label}: JSON-LD missing ${required}`)
        }
      } catch (error) {
        errors.push(`${label}: invalid JSON-LD (${error.message})`)
      }
    }
    continue
  }

  vitepressPages++
  const relLabel = rel
  if (rel === '404.html') {
    if (!String(metaByName('robots') || '').includes('noindex')) errors.push(`${relLabel}: 404 page should be noindex`)
    continue
  }

  const titleMatch = parsed.head.match(/<title>([^<]+)<\/title>/)
  if (!titleMatch?.[1]?.trim()) errors.push(`${relLabel}: missing title`)
  const description = metaByName('description') || ''
  indexable.add(expectedUrl)
  for (const [values, key, field] of [[titles, titleMatch?.[1], 'title'], [descriptions, description, 'description']]) {
    if (values.has(key)) errors.push(`${rel}: duplicate ${field} with ${values.get(key)}`)
    values.set(key, rel)
  }
  const first = rel.split('/')[0]
  const locale = localeDirs.has(first) ? first : ''
  const prefix = locale ? `${locale}/` : ''
  const local = rel.slice(prefix.length)
  const imageName = `brand/share-${locale || 'zh'}.png`
  const imagePath = path.join(distRoot, imageName)
  if (metaByProperty('og:image') !== siteUrl + imageName || metaByName('twitter:image') !== siteUrl + imageName || !fs.existsSync(imagePath)) {
    errors.push(`${rel}: missing local share card`)
  }
  if (isHome(rel)) {
    const bytes = fs.readFileSync(imagePath)
    if (bytes.readUInt32BE(16) !== 1200 || bytes.readUInt32BE(20) !== 630) errors.push(`${imageName}: wrong image dimensions`)
  }
  const content = html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/)?.[1] || html
  const hasLink = slug => content.includes(`href="${builtBase}${prefix}${slug}"`)
  const isTool = local.startsWith('tools/')
  if (isTool) {
    tools++
    const embed = local.replace('tools/', 'demos/')
    if (!html.includes(`src="${builtBase}${embed}?lang=${languages[locale]}"`) || !fs.existsSync(path.join(distRoot, embed))) errors.push(`${rel}: wrong embedded demo or language`)
    if (!content.includes(`href="${builtBase}${prefix}chapters/chapter-`)) errors.push(`${rel}: missing chapter link`)
  }
  if (/^chapters\//.test(local)) {
    const source = fs.readFileSync(path.join('docs', rel.replace(/\.html$/, '.md')), 'utf8')
    const slug = source.match(/<DemoFrame src="\/demos\/([\w-]+)\.html/)?.[1]
    if (!source.includes('seoTitle:') || !hasLink(`tools/${slug}`)) errors.push(`${rel}: missing chapter metadata or tool link`)
  }
  if (local === 'demos.html') {
    for (const file of fs.readdirSync(path.join(publicRoot, 'demos')).filter(name => name.endsWith('.html'))) {
      if (!hasLink(`tools/${file.slice(0, -5)}`)) errors.push(`${rel}: missing ${file} tool link`)
    }
  }
  if (isHome(rel) || isTool || local.startsWith('chapters/')) {
    for (const slug of ['topics', 'glossary', 'choose']) if (!hasLink(slug)) errors.push(`${rel}: missing ${slug} link`)
  }
  if (description.trim().length < 20) errors.push(`${relLabel}: missing or too-short meta description`)
  const canonical = links.find((l) => l.rel === 'canonical')?.href
  if (canonical !== expectedUrl) errors.push(`${relLabel}: canonical ${canonical} !== ${expectedUrl}`)
  const robots = metaByName('robots') || ''
  if (!robots.split(',').includes('index') || !robots.includes('max-image-preview:large')) {
    errors.push(`${relLabel}: robots meta should allow indexing and large image previews`)
  }
  const ogType = metaByProperty('og:type')
  const wantOgType = expectedOgType(rel)
  if (ogType !== wantOgType) errors.push(`${relLabel}: og:type ${ogType} !== ${wantOgType}`)

  const alternates = links.filter((l) => l.rel === 'alternate' && l.hreflang)
  const expected = new Map([['x-default', urlFor(local)]])
  for (const [dir, language] of Object.entries(languages)) {
    const target = dir ? `${dir}/${local}` : local
    if (!dir || local !== 'ai-gateway-textbook-outline.html') expected.set(language, urlFor(target))
  }
  if (alternates.length !== expected.size || alternates.some(link => expected.get(link.hreflang) !== link.href) || new Set(alternates.map(link => link.hreflang)).size !== expected.size) errors.push(`${rel}: incorrect alternate set`)
  expectedAlternates.set(expectedUrl, expected)
  if (alternates.length === 0) errors.push(`${relLabel}: missing hreflang alternates`)
  if (!alternates.some((l) => l.hreflang === 'x-default')) errors.push(`${relLabel}: missing x-default hreflang`)
  if (!alternates.some((l) => l.href === canonical && l.hreflang !== 'x-default')) {
    errors.push(`${relLabel}: missing self-referencing hreflang`)
  }
  if (!links.some((l) => l.rel === 'sitemap')) errors.push(`${relLabel}: missing sitemap link`)

  if (ldScripts.length === 0) {
    errors.push(`${relLabel}: missing JSON-LD structured data`)
  } else {
    for (const match of ldScripts) {
      try {
        const data = JSON.parse(match[1])
        const graph = Array.isArray(data['@graph']) ? data['@graph'] : []
        const types = new Set(graph.map((node) => node['@type']))
        for (const required of ['WebSite', 'WebPage', 'Book']) {
          if (!types.has(required)) errors.push(`${relLabel}: JSON-LD missing ${required}`)
        }
        const isChapter = expectedOgType(rel) === 'article'
        if (isTool && !types.has('LearningResource')) errors.push(`${rel}: missing LearningResource`)
        if (isChapter && !types.has('TechArticle')) errors.push(`${relLabel}: chapter JSON-LD missing TechArticle`)
        if (isChapter && !types.has('BreadcrumbList')) errors.push(`${relLabel}: chapter JSON-LD missing BreadcrumbList`)
        if (!isHome(rel) && !types.has('BreadcrumbList')) errors.push(`${relLabel}: non-home JSON-LD missing BreadcrumbList`)
        if (isHome(rel) && types.has('BreadcrumbList')) errors.push(`${relLabel}: home JSON-LD should not include BreadcrumbList`)
      } catch (error) {
        errors.push(`${relLabel}: invalid JSON-LD (${error.message})`)
      }
    }
  }
}

const sitemapPath = path.join(distRoot, 'sitemap.xml')
const sitemap = fs.existsSync(sitemapPath) ? fs.readFileSync(sitemapPath, 'utf8') : ''
const sitemapUrls = new Set([...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]))
if (tools !== 175 || demoPages !== 25) errors.push(`Expected 175 tools and 25 embedded demos, got ${tools} and ${demoPages}`)
if (sitemapUrls.size !== indexable.size || sitemapUrls.size !== (sitemap.match(/<loc>/g) || []).length) errors.push('sitemap: incorrect URL count or duplicates')
for (const url of indexable) if (!sitemapUrls.has(url)) errors.push(`sitemap: missing ${url}`)
for (const [, entry] of sitemap.matchAll(/<url>(.*?)<\/url>/gs)) {
  const url = entry.match(/<loc>([^<]+)<\/loc>/)?.[1]
  const expected = expectedAlternates.get(url)
  if (!expected) { errors.push(`sitemap: unexpected ${url}`); continue }
  if (expected.size === 2) continue
  const alternates = [...entry.matchAll(/<xhtml:link [^>]+>/g)].map(match => parseAttrs(match[0]))
  if (alternates.length !== expected.size || new Set(alternates.map(link => link.hreflang)).size !== expected.size || alternates.some(link => expected.get(link.hreflang) !== link.href || !indexable.has(link.href))) errors.push(`sitemap: incorrect alternates for ${url}`)
}
if (!sitemap.includes('hreflang="x-default"')) errors.push('sitemap: missing x-default alternate links')
if (!sitemap.includes('hreflang="en-US"')) errors.push('sitemap: missing en-US alternate links')
for (const requiredUrl of [`${siteUrl}chapters/chapter-08`, `${siteUrl}tools/routing`]) {
  if (!sitemapUrls.has(requiredUrl)) errors.push(`sitemap: missing ${requiredUrl}`)
}

const robotsPath = path.join(distRoot, 'robots.txt')
if (siteUrl !== defaultSite && fs.readFileSync(path.join(distRoot, 'CNAME'), 'utf8').trim() !== new URL(siteUrl).hostname) errors.push('Incorrect custom domain')
const robotsTxt = fs.existsSync(robotsPath) ? fs.readFileSync(robotsPath, 'utf8') : ''
if (!robotsTxt.includes(`${siteUrl}sitemap.xml`)) errors.push('robots.txt: missing Sitemap directive')

const indexNowPath = path.join(distRoot, 'indexnow-key.txt')
if (!fs.existsSync(indexNowPath) || !fs.readFileSync(indexNowPath, 'utf8').trim()) {
  errors.push('indexnow-key.txt: missing or empty IndexNow key file')
}

if (errors.length) {
  console.error(`SEO check failed with ${errors.length} issue(s):`)
  for (const error of errors.slice(0, 50)) console.error(`- ${error}`)
  process.exit(1)
}

console.log(
  `SEO check passed: ${vitepressPages} VitePress pages (${tools} tools), ${demoPages} embeds, ${sitemapUrls.size} sitemap URLs; titles, descriptions, links, canonical, hreflang, cards, JSON-LD and robots verified.`,
)
