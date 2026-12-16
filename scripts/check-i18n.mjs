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

async function main() {
  const errors = []

  const zhChapters = await sortedFiles(path.join(DOCS, 'chapters'), (name) => /^chapter-\d+\.md$/.test(name))
  const enChapters = await sortedFiles(path.join(DOCS, 'en', 'chapters'), (name) => /^chapter-\d+\.md$/.test(name))

  if (zhChapters.length !== 27) errors.push(`Chinese chapter count is ${zhChapters.length}, expected 27`)
  if (enChapters.length !== 27) errors.push(`English chapter count is ${enChapters.length}, expected 27`)
  const missingInEn = diff(zhChapters, enChapters)
  const missingInZh = diff(enChapters, zhChapters)
  if (missingInEn.length) errors.push(`Missing English chapters: ${missingInEn.join(', ')}`)
  if (missingInZh.length) errors.push(`Missing Chinese chapters: ${missingInZh.join(', ')}`)

  for (const file of ['docs/appendix/index.md', 'docs/en/appendix/index.md', 'docs/public/downloads/ai-gateway-cookbook-zh.pdf', 'docs/public/downloads/ai-gateway-cookbook-en.pdf']) {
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

  console.log(`i18n check passed: ${zhChapters.length} Chinese chapters, ${enChapters.length} English chapters, both appendices, PDFs, and 3 demos found.`)
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
