import * as fs from 'node:fs/promises'
import { existsSync } from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { pathToFileURL } from 'node:url'
import MarkdownIt from 'markdown-it'

const execFileAsync = promisify(execFile)
const ROOT = path.resolve(import.meta.dirname, '..')
const DOCS = path.join(ROOT, 'docs')
const OUT_DIR = path.join(DOCS, 'public', 'downloads')
const SITE_URL = (process.env.SITE_URL || 'https://finkyky.github.io/AI-Gateway-Cookbook').replace(/\/$/, '')

const LANGS = [
  {
    code: 'zh',
    langAttr: 'zh-CN',
    title: 'AI 网关 Cookbook',
    subtitle: '从统一接口到号池调度',
    coverText: '一份写给工程师的 AI 网关实战手册：从统一接口、协议转换、限流路由，到号池调度、计费对账与合规边界。',
    coverMeta: '在线版',
    tocTitle: '目录',
    demoLabel: '在线互动演示',
    chaptersDir: 'chapters',
    appendix: 'appendix/index.md',
    appendixLabel: '附录 A–I',
    outFile: 'ai-gateway-cookbook-zh.pdf',
    extraCss: '',
  },
  {
    code: 'en',
    langAttr: 'en',
    title: 'AI Gateway Cookbook',
    subtitle: 'From Unified APIs to Key Pools',
    coverText: 'A practical handbook for engineers building AI gateways: unified APIs, protocol translation, rate limits, routing, key pools, billing, reconciliation, and compliance.',
    coverMeta: 'Online edition',
    tocTitle: 'Contents',
    demoLabel: 'Online interactive demo',
    chaptersDir: 'en/chapters',
    appendix: 'en/appendix/index.md',
    appendixLabel: 'Appendices A–I',
    outFile: 'ai-gateway-cookbook-en.pdf',
    extraCss: '.cover h1 { font-family: Georgia, "Times New Roman", serif; }',
  },
  {
    code: 'zh-TW',
    langAttr: 'zh-TW',
    title: 'AI 閘道器 Cookbook',
    subtitle: '從統一介面到號池排程',
    coverText: '一份寫給工程師的 AI 閘道器實戰手冊：從統一介面、協定轉換、限流路由，到號池排程、計費對帳與合規邊界。',
    coverMeta: '線上版',
    tocTitle: '目錄',
    demoLabel: '線上互動示範',
    chaptersDir: 'zh-TW/chapters',
    appendix: 'zh-TW/appendix/index.md',
    appendixLabel: '附錄 A–I',
    outFile: 'ai-gateway-cookbook-zh-TW.pdf',
    extraCss: '',
  },
  {
    code: 'ja',
    langAttr: 'ja',
    title: 'AI ゲートウェイ Cookbook',
    subtitle: '統一アクセスからキープールまで',
    coverText: 'エンジニアのための AI ゲートウェイ実践ハンドブック：統一アクセス、プロトコル変換、レート制限、ルーティング、キープール、課金、照合、コンプライアンスまで。',
    coverMeta: 'オンライン版',
    tocTitle: '目次',
    demoLabel: 'オンラインインタラクティブデモ',
    chaptersDir: 'ja/chapters',
    appendix: 'ja/appendix/index.md',
    appendixLabel: '付録 A–I',
    outFile: 'ai-gateway-cookbook-ja.pdf',
    extraCss: '',
  },
  {
    code: 'ko',
    langAttr: 'ko',
    title: 'AI 게이트웨이 Cookbook',
    subtitle: '통합 액세스부터 키 풀까지',
    coverText: '엔지니어를 위한 AI 게이트웨이 실전 핸드북: 통합 액세스, 프로토콜 변환, 속도 제한, 라우팅, 키 풀, 과금, 대사, 컴플라이언스까지.',
    coverMeta: '온라인판',
    tocTitle: '목차',
    demoLabel: '온라인 인터랙티브 데모',
    chaptersDir: 'ko/chapters',
    appendix: 'ko/appendix/index.md',
    appendixLabel: '부록 A–I',
    outFile: 'ai-gateway-cookbook-ko.pdf',
    extraCss: '',
  },
  {
    code: 'es',
    langAttr: 'es',
    title: 'AI Gateway Cookbook',
    subtitle: 'De las API unificadas a los pools de claves',
    coverText: 'Un manual práctico de gateways de IA para ingenieros: API unificada, traducción de protocolos, límites, routing, pools de claves, cobro, conciliación y cumplimiento.',
    coverMeta: 'Edición online',
    tocTitle: 'Contenido',
    demoLabel: 'Demo interactiva online',
    chaptersDir: 'es/chapters',
    appendix: 'es/appendix/index.md',
    appendixLabel: 'Apéndices A–I',
    outFile: 'ai-gateway-cookbook-es.pdf',
    extraCss: '',
  },
  {
    code: 'pt-BR',
    langAttr: 'pt-BR',
    title: 'AI Gateway Cookbook',
    subtitle: 'De APIs unificadas aos pools de chaves',
    coverText: 'Um manual prático de gateways de IA para engenheiros: API unificada, tradução de protocolos, limites, roteamento, pools de chaves, cobrança, conciliação e conformidade.',
    coverMeta: 'Edição online',
    tocTitle: 'Conteúdo',
    demoLabel: 'Demo interativa online',
    chaptersDir: 'pt-BR/chapters',
    appendix: 'pt-BR/appendix/index.md',
    appendixLabel: 'Apêndices A–I',
    outFile: 'ai-gateway-cookbook-pt-BR.pdf',
    extraCss: '',
  },
]

const md = new MarkdownIt({ html: true, linkify: true, breaks: false })

function escapeHtml(value) {
  return String(value).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]))
}

function slugify(text) {
  return String(text)
    .toLowerCase()
    .normalize('NFKC')
    .replace(/<[^>]*>/g, '')
    .replace(/[^\p{L}\p{N}]+/gu, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80)
}

md.renderer.rules.heading_open = (tokens, idx, options, env) => {
  const token = tokens[idx]
  const inline = tokens[idx + 1]
  const raw = inline ? inline.content : ''
  const slug = slugify(raw) || `section-${idx}`
  return `<${token.tag} id="${escapeHtml(`${env.prefix || 'sec'}-${slug}`)}">`
}

function parseDocument(source) {
  let text = source.replace(/^\uFEFF/, '')
  let description = ''
  let title = ''
  const match = text.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?/)
  if (match) {
    const front = match[1]
    const titleLine = front.match(/^title:\s*(.+)$/m)
    const descLine = front.match(/^description:\s*(.+)$/m)
    if (titleLine) title = titleLine[1].trim().replace(/^["']|["']$/g, '')
    if (descLine) description = descLine[1].trim().replace(/^["']|["']$/g, '')
    text = text.slice(match[0].length)
  }
  return { body: text, title, description }
}

function preprocess(body, lang, prefix) {
  let text = body

  text = text.replace(/<DemoFrame\b([^>]*)\/?>/g, (whole, attrs) => {
    const map = {}
    for (const m of attrs.matchAll(/([\w-]+)\s*=\s*"([^"]*)"/g)) map[m[1]] = m[2]
    const title = map.title || 'Interactive demo'
    const url = `${SITE_URL}${map.src || '/'}`
    return `\n<div class="demo-callout">\n<div class="demo-callout-label">${escapeHtml(lang.demoLabel)}</div>\n<div class="demo-callout-title">${escapeHtml(title)}</div>\n<div class="demo-callout-url">${escapeHtml(url)}</div>\n</div>\n`
  })

  const lines = text.split(/\r?\n/)
  const out = []
  let inDetail = false
  for (const line of lines) {
    const trimmed = line.trim()
    if (!inDetail && trimmed.startsWith(':::') && trimmed !== ':::') {
      const label = trimmed.replace(/^:::\s*(?:\w+\s*)?/, '').trim() || 'Note'
      out.push('', `<div class="detail-box">`, `<div class="detail-title">${escapeHtml(label)}</div>`, '')
      inDetail = true
      continue
    }
    if (inDetail && trimmed === ':::') {
      out.push('', '</div>', '')
      inDetail = false
      continue
    }
    out.push(line)
  }
  if (inDetail) out.push('', '</div>', '')
  return out.join('\n')
}

function renderChapter(body, lang, prefix) {
  const processed = preprocess(body, lang, prefix)
  return md.render(processed, { prefix })
}

async function readChapter(relPath) {
  const fullPath = path.join(DOCS, relPath)
  const source = await fs.readFile(fullPath, 'utf8')
  return parseDocument(source)
}

async function buildHtml(lang) {
  const entries = []
  const sections = []

  for (let i = 1; i <= 27; i++) {
    const rel = `${lang.chaptersDir}/chapter-${String(i).padStart(2, '0')}.md`
    const doc = await readChapter(rel)
    const heading = doc.body.match(/^#\s+(.+)$/m)
    const title = heading ? heading[1].trim() : doc.title || `Chapter ${i}`
    const id = `chapter-${i}`
    entries.push({ id, title, desc: doc.description })
    sections.push(`<section class="chapter" id="${id}">\n${renderChapter(doc.body, lang, `ch${i}`)}\n</section>`)
  }

  const appendixDoc = await readChapter(lang.appendix)
  const appendixHeading = appendixDoc.body.match(/^#\s+(.+)$/m)
  const appendixTitle = appendixHeading ? appendixHeading[1].trim() : 'Appendix'
  entries.push({ id: 'appendix-page', title: `${appendixTitle} · ${lang.appendixLabel}`, desc: appendixDoc.description })
  sections.push(`<section class="chapter" id="appendix-page">\n${renderChapter(appendixDoc.body, lang, 'appendix')}\n</section>`)

  const tocItems = entries.map((entry, index) => {
    const num = index === entries.length - 1 ? '★' : String(index + 1)
    return `<div class="toc-item">
  <a class="toc-link" href="#${entry.id}"><span class="toc-num">${num}</span><span class="toc-title">${escapeHtml(entry.title)}</span></a>
  ${entry.desc ? `<div class="toc-desc">${escapeHtml(entry.desc)}</div>` : ''}
</div>`
  }).join('\n')

  const year = new Date().getFullYear()

  return `<!doctype html>
<html lang="${lang.langAttr}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(lang.title)}</title>
<style>
@page { size: A4; margin: 17mm 16mm 18mm; }
* { box-sizing: border-box; }
html { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
body {
  margin: 0;
  color: #1f2937;
  font-family: "Segoe UI", "Microsoft YaHei", "PingFang TC", "Microsoft JhengHei", "Yu Gothic", "Meiryo", "Malgun Gothic", "Apple SD Gothic Neo", "Noto Sans CJK SC", "Noto Sans CJK JP", "Noto Sans CJK KR", Arial, sans-serif;
  font-size: 10.5pt;
  line-height: 1.6;
}
html[lang="en"] body { font-family: "Segoe UI", Calibri, "Times New Roman", Arial, sans-serif; }
.cover {
  height: 258mm;
  display: flex;
  flex-direction: column;
  justify-content: center;
  padding: 8mm 10mm;
  background: linear-gradient(160deg, #f5f8ff 0%, #ffffff 55%, #eef4ff 100%);
  page-break-after: always;
  border: 1px solid #dbe4ff;
}
.cover .kicker { color: #3c6ef0; font-size: 10pt; font-weight: 700; letter-spacing: .18em; text-transform: uppercase; margin-bottom: 18px; }
.cover h1 { margin: 0; font-size: 36pt; line-height: 1.15; color: #111827; letter-spacing: -0.02em; }
.cover .subtitle { margin-top: 14px; font-size: 17pt; color: #1e3a8a; font-weight: 600; }
.cover .cover-text { margin-top: 26px; max-width: 135mm; font-size: 10.5pt; color: #475569; line-height: 1.8; }
.cover .cover-meta { margin-top: 42px; padding-top: 14px; border-top: 1px solid #cbd5e1; color: #64748b; font-size: 9pt; }
.cover .cover-meta div { margin: 4px 0; }
.cover .cover-meta strong { color: #334155; }
.toc { page-break-after: always; }
.toc h1 { font-size: 22pt; margin: 0 0 14px; color: #111827; border-bottom: 2px solid #dbe4ff; padding-bottom: 8px; }
.toc-item { margin: 0 0 9px; page-break-inside: avoid; }
.toc-link { display: flex; align-items: baseline; gap: 8px; color: #111827; text-decoration: none; font-weight: 600; font-size: 10.5pt; }
.toc-num { display: inline-block; width: 22px; flex: none; color: #3c6ef0; text-align: right; }
.toc-desc { margin-left: 30px; color: #64748b; font-size: 8.8pt; line-height: 1.45; margin-top: 1px; }
.chapter { page-break-before: always; }
.chapter > h1:first-child { margin: 0 0 12px; padding-bottom: 8px; border-bottom: 2px solid #dbe4ff; color: #111827; font-size: 22pt; line-height: 1.25; }
h2 { margin: 20px 0 8px; padding-left: 8px; border-left: 4px solid #3c6ef0; color: #1e3a8a; font-size: 14pt; line-height: 1.35; page-break-after: avoid; }
h3 { margin: 14px 0 6px; color: #334155; font-size: 11.5pt; page-break-after: avoid; }
p { margin: 6px 0; text-align: justify; overflow-wrap: anywhere; }
ul, ol { margin: 6px 0 9px 20px; padding: 0; }
li { margin: 3px 0; }
strong { color: #111827; }
a { color: #2563eb; text-decoration: none; overflow-wrap: anywhere; }
blockquote { margin: 9px 0; padding: 6px 12px; border-left: 3px solid #94a3b8; background: #f8fafc; color: #475569; }
hr { border: 0; border-top: 1px solid #e2e8f0; margin: 16px 0; }
code { padding: 1px 4px; border-radius: 3px; background: #f1f5f9; font-family: "Cascadia Code", Consolas, "SFMono-Regular", Menlo, monospace; font-size: .9em; }
pre { margin: 8px 0; padding: 10px 12px; border: 1px solid #dbe2ea; border-radius: 6px; background: #f6f8fa; font-size: 8.6pt; line-height: 1.45; white-space: pre-wrap; overflow-wrap: anywhere; page-break-inside: avoid; }
pre code { padding: 0; background: transparent; font-size: inherit; }
table { width: 100%; margin: 8px 0 12px; border-collapse: collapse; table-layout: fixed; font-size: 8.7pt; line-height: 1.45; }
th, td { padding: 5px 6px; border: 1px solid #cbd5e1; text-align: left; vertical-align: top; overflow-wrap: anywhere; }
th { background: #eef3ff; color: #1e3a8a; font-weight: 700; }
tr { page-break-inside: avoid; }
.demo-callout { margin: 12px 0; padding: 10px 12px; border: 1px solid #c7d7fe; border-radius: 8px; background: #f5f8ff; page-break-inside: avoid; }
.demo-callout-label { color: #3c6ef0; font-size: 8.4pt; font-weight: 700; letter-spacing: .04em; margin-bottom: 2px; }
.demo-callout-title { color: #1e3a8a; font-weight: 600; }
.demo-callout-url { margin-top: 3px; color: #475569; font-family: Consolas, Menlo, monospace; font-size: 8.3pt; word-break: break-all; }
.detail-box { margin: 12px 0; padding: 8px 12px; border-left: 3px solid #94a3b8; background: #f8fafc; font-size: 9.6pt; }
.detail-title { margin: 4px 0 6px; color: #334155; font-weight: 700; }
.detail-box h2 { margin: 10px 0 6px; padding: 0; border: 0; font-size: 11pt; }
.detail-box pre { font-size: 8.4pt; }
${lang.extraCss}
</style>
</head>
<body>
<section class="cover">
  <div class="kicker">AI Gateway</div>
  <h1>${escapeHtml(lang.title)}</h1>
  <div class="subtitle">${escapeHtml(lang.subtitle)}</div>
  <p class="cover-text">${escapeHtml(lang.coverText)}</p>
  <div class="cover-meta">
    <div><strong>${escapeHtml(lang.coverMeta)}:</strong> ${escapeHtml(SITE_URL)}/</div>
    <div>${year} · ${escapeHtml(lang.title)}</div>
  </div>
</section>

<section class="toc">
  <h1>${escapeHtml(lang.tocTitle)}</h1>
  ${tocItems}
</section>

${sections.join('\n')}
</body>
</html>`
}

function findBrowser() {
  const candidates = []
  if (process.env.CHROME_PATH) candidates.push(process.env.CHROME_PATH)
  if (process.platform === 'win32') {
    candidates.push(
      'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
      'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
      'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
      'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
    )
  } else if (process.platform === 'darwin') {
    candidates.push(
      '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
      '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
      '/Applications/Chromium.app/Contents/MacOS/Chromium',
    )
  } else {
    candidates.push(
      '/usr/bin/google-chrome',
      '/usr/bin/google-chrome-stable',
      '/opt/google/chrome/chrome',
      '/usr/bin/chromium',
      '/usr/bin/chromium-browser',
      '/usr/bin/microsoft-edge',
    )
  }
  return candidates.find((candidate) => existsSync(candidate))
}

async function printToPdf(browserPath, htmlPath, pdfPath) {
  const profileDir = await fs.mkdtemp(path.join(os.tmpdir(), 'ai-gateway-pdf-profile-'))
  const args = [
    '--headless=new',
    '--disable-gpu',
    '--no-sandbox',
    '--no-first-run',
    '--no-pdf-header-footer',
    '--print-to-pdf-no-header',
    `--user-data-dir=${profileDir}`,
    `--print-to-pdf=${pdfPath}`,
    pathToFileURL(htmlPath).href,
  ]
  try {
    await execFileAsync(browserPath, args, { timeout: 180000, maxBuffer: 16 * 1024 * 1024 })
  } finally {
    await fs.rm(profileDir, { recursive: true, force: true }).catch(() => {})
  }
}

async function main() {
  await fs.mkdir(OUT_DIR, { recursive: true })
  const browser = findBrowser()
  if (!browser) {
    throw new Error('No Chrome/Edge browser found. Set CHROME_PATH to your browser executable.')
  }
  console.log(`Using browser: ${browser}`)

  const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'ai-gateway-pdf-'))
  try {
    for (const lang of LANGS) {
      const html = await buildHtml(lang)
      const htmlPath = path.join(tempDir, `${lang.code}.html`)
      const pdfPath = path.join(OUT_DIR, lang.outFile)
      await fs.writeFile(htmlPath, html, 'utf8')
      console.log(`Rendering ${lang.code} → ${path.relative(ROOT, pdfPath)} ...`)
      await printToPdf(browser, htmlPath, pdfPath)
      const stat = await fs.stat(pdfPath)
      console.log(`  ${lang.outFile}: ${(stat.size / 1024 / 1024).toFixed(2)} MB`)
    }
  } finally {
    await fs.rm(tempDir, { recursive: true, force: true }).catch(() => {})
  }
  console.log('PDF build complete.')
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
