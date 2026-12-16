import fs from 'node:fs/promises'
import path from 'node:path'
import * as OpenCC from 'opencc-js'

const ROOT = path.resolve(import.meta.dirname, '..')
const DOCS = path.join(ROOT, 'docs')
const OUT = path.join(DOCS, 'zh-TW')
const convert = OpenCC.Converter({ from: 'cn', to: 'twp' })

async function convertFile(src, dest, transform = (text) => text) {
  const text = await fs.readFile(src, 'utf8')
  const converted = transform(convert(text))
  await fs.mkdir(path.dirname(dest), { recursive: true })
  await fs.writeFile(dest, converted, 'utf8')
}

async function main() {
  await fs.mkdir(path.join(OUT, 'chapters'), { recursive: true })
  await fs.mkdir(path.join(OUT, 'appendix'), { recursive: true })

  const chapterDir = path.join(DOCS, 'chapters')
  const files = (await fs.readdir(chapterDir)).filter((name) => /^chapter-\d+\.md$/.test(name)).sort()
  for (const file of files) {
    await convertFile(path.join(chapterDir, file), path.join(OUT, 'chapters', file))
  }

  await convertFile(path.join(DOCS, 'appendix', 'index.md'), path.join(OUT, 'appendix', 'index.md'))

  await convertFile(path.join(DOCS, 'demos.md'), path.join(OUT, 'demos.md'))
  await convertFile(path.join(DOCS, 'download.md'), path.join(OUT, 'download.md'))
  await convertFile(path.join(DOCS, 'index.md'), path.join(OUT, 'index.md'), (text) =>
    text
      .replaceAll('link: /chapters/chapter-01', 'link: /zh-TW/chapters/chapter-01')
      .replaceAll('link: /demos', 'link: /zh-TW/demos')
      .replaceAll('link: /download', 'link: /zh-TW/download'),
  )

  console.log(`zh-TW generated: ${files.length} chapters + appendix + site pages`)
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
