import fs from 'node:fs/promises'
import path from 'node:path'

const ROOT = path.resolve(import.meta.dirname, '..')
const DOCS = path.join(ROOT, 'docs')

function sortedFiles(dir, filter) {
  return fs.readdir(dir, { withFileTypes: true }).then((entries) =>
    entries
      .filter((entry) => entry.isFile() && filter(entry.name))
      .map((entry) => entry.name)
      .sort(),
  )
}

function diff(a, b) {
  const setB = new Set(b)
  return a.filter((item) => !setB.has(item))
}

const LOCALES = [
  { dir: 'en', label: 'English' },
  { dir: 'zh-TW', label: '繁體中文' },
  { dir: 'ja', label: '日本語' },
  { dir: 'ko', label: '한국어' },
  { dir: 'es', label: 'Español' },
  { dir: 'pt-BR', label: 'Português (Brasil)' },
]

async function main() {
  const errors = []

  const zhChapters = await sortedFiles(path.join(DOCS, 'chapters'), (name) => /^chapter-\d+\.md$/.test(name))
  if (zhChapters.length !== 27) errors.push(`Simplified Chinese chapter count is ${zhChapters.length}, expected 27`)

  for (const locale of LOCALES) {
    const chapters = await sortedFiles(path.join(DOCS, locale.dir, 'chapters'), (name) => /^chapter-\d+\.md$/.test(name))
    if (chapters.length !== 27) errors.push(`${locale.label} chapter count is ${chapters.length}, expected 27`)
    const missing = diff(zhChapters, chapters)
    const extra = diff(chapters, zhChapters)
    if (missing.length) errors.push(`${locale.label} missing chapters: ${missing.join(', ')}`)
    if (extra.length) errors.push(`${locale.label} extra chapters: ${extra.join(', ')}`)
    try {
      await fs.access(path.join(DOCS, locale.dir, 'appendix', 'index.md'))
    } catch {
      errors.push(`Missing ${locale.label} appendix: docs/${locale.dir}/appendix/index.md`)
    }
    const pdf = `docs/public/downloads/ai-gateway-cookbook-${locale.dir}.pdf`
    try {
      await fs.access(path.join(ROOT, pdf))
    } catch {
      errors.push(`Missing PDF: ${pdf}`)
    }
  }

  for (const file of ['docs/appendix/index.md', 'docs/public/downloads/ai-gateway-cookbook-zh.pdf']) {
    try {
      await fs.access(path.join(ROOT, file))
    } catch {
      errors.push(`Missing required file: ${file}`)
    }
  }

  for (const demo of ['gateway-journey.html', 'protocol-adapter.html', 'key-pool.html']) {
    try {
      await fs.access(path.join(DOCS, 'public', 'demos', demo))
    } catch {
      errors.push(`Missing demo: docs/public/demos/${demo}`)
    }
  }

  if (errors.length) {
    console.error('i18n check failed:')
    for (const error of errors) console.error(`- ${error}`)
    process.exit(1)
  }

  console.log(`i18n check passed: ${zhChapters.length} Simplified Chinese chapters and ${LOCALES.length} translated editions (${LOCALES.map((l) => l.label).join(', ')}), appendices, PDFs, and 3 demos found.`)
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
