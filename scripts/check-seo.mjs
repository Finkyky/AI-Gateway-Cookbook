import fs from 'node:fs'
import path from 'node:path'

const distRoot = path.resolve('docs/.vitepress/dist')
const publicRoot = path.resolve('docs/public')
const siteUrl = 'https://finkyky.github.io/AI-Gateway-Cookbook/'
const localeDirs = new Set(['en', 'zh-TW', 'ja', 'ko', 'es', 'pt-BR'])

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
let vitepressPages = 0
let demoPages = 0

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
    if (!robots.includes('index,follow') || !robots.includes('max-image-preview:large')) {
      errors.push(`${label}: robots meta should allow indexing and large image previews`)
    }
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
  if (description.trim().length < 20) errors.push(`${relLabel}: missing or too-short meta description`)
  const canonical = links.find((l) => l.rel === 'canonical')?.href
  if (canonical !== expectedUrl) errors.push(`${relLabel}: canonical ${canonical} !== ${expectedUrl}`)
  const robots = metaByName('robots') || ''
  if (!robots.includes('index,follow') || !robots.includes('max-image-preview:large')) {
    errors.push(`${relLabel}: robots meta should allow indexing and large image previews`)
  }
  const ogType = metaByProperty('og:type')
  const wantOgType = expectedOgType(rel)
  if (ogType !== wantOgType) errors.push(`${relLabel}: og:type ${ogType} !== ${wantOgType}`)

  const alternates = links.filter((l) => l.rel === 'alternate' && l.hreflang)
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
if (sitemapUrls.size < 240) errors.push(`sitemap: expected 240+ URLs, found ${sitemapUrls.size}`)
if (!sitemap.includes('hreflang="x-default"')) errors.push('sitemap: missing x-default alternate links')
if (!sitemap.includes('hreflang="en-US"')) errors.push('sitemap: missing en-US alternate links')
for (const requiredUrl of [`${siteUrl}chapters/chapter-08`, `${siteUrl}demos/routing.html`]) {
  if (!sitemapUrls.has(requiredUrl)) errors.push(`sitemap: missing ${requiredUrl}`)
}

const robotsPath = path.join(distRoot, 'robots.txt')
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
  `SEO check passed: ${vitepressPages} VitePress pages + ${demoPages} demo pages, ${sitemapUrls.size} sitemap URLs; canonical/hreflang/OG/JSON-LD/robots verified.`,
)
