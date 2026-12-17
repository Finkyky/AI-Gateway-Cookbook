import fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { execFileSync } from 'node:child_process'
import { findBrowser } from './browser.mjs'

const browser = findBrowser()
if (!browser) throw new Error('Set CHROME_PATH to Chrome or Edge')
const editions = {
  zh: '27 章 · 25 个互动工具 · 6 个代码实验',
  en: '27 chapters · 25 tools · 6 code labs',
  'zh-TW': '27 章 · 25 個互動工具 · 6 個程式實驗',
  ja: '全27章 · 25のツール · 6つの実習',
  ko: '27개 장 · 실습 도구 25개 · 코드 실습 6개',
  es: '27 capítulos · 25 herramientas · 6 prácticas',
  'pt-BR': '27 capítulos · 25 ferramentas · 6 práticas',
}
const directory = path.resolve('docs/public/brand')
const mascot = await fs.readFile(path.join(directory, 'mascot.svg'), 'utf8')
const temp = await fs.mkdtemp(path.join(os.tmpdir(), 'cookbook-cards-'))
try {
  for (const [code, summary] of Object.entries(editions)) {
    const home = await fs.readFile(path.join('docs', code === 'zh' ? '' : code, 'index.md'), 'utf8')
    const title = JSON.parse(home.match(/^title: (.+)$/m)[1]).replaceAll('&', '&amp;').replaceAll('<', '&lt;')
    const file = path.join(temp, `${code}.html`)
    await fs.writeFile(file, `<!doctype html><html lang="${code}"><meta charset="utf-8"><style>
      body{margin:0;background:#f7f4ec;color:#142033;font:600 30px Arial,sans-serif;border-top:18px solid #2449b5}
      main{display:flex;flex-direction:column;justify-content:space-between;position:absolute;inset:88px 448px 85px 78px}
      header{color:#2449b5;font-weight:800;letter-spacing:1px}h1{font-size:66px;line-height:1.2;word-break:keep-all;text-wrap:balance;margin:0}
      h1:lang(ja){font-size:48px}footer{font-size:28px;color:#4c5b70}svg{position:absolute;top:96px;right:36px;width:405px}
    </style><main><header>AI Gateway Cookbook</header><h1>${title}</h1><footer>${summary}</footer></main>${mascot}</html>`)
    const image = path.join(directory, `share-${code}.png`)
    execFileSync(browser, ['--headless=new', '--no-first-run', '--disable-gpu', '--force-device-scale-factor=1',
      '--window-size=1200,630', `--user-data-dir=${temp}/profile`, `--screenshot=${image}`, pathToFileURL(file).href],
    { windowsHide: true, timeout: 60000 })
    const bytes = await fs.readFile(image)
    if (bytes.readUInt32BE(16) !== 1200 || bytes.readUInt32BE(20) !== 630) throw new Error(`Bad dimensions: ${code}`)
    console.log(`Rendered ${image}`)
  }
} finally {
  await fs.rm(temp, { recursive: true, force: true, maxRetries: 3 })
}
