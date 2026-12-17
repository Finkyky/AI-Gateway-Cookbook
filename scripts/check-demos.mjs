import { execFile } from 'node:child_process'
import { mkdtemp, readFile, readdir, rm } from 'node:fs/promises'
import { createServer } from 'node:http'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { promisify } from 'node:util'
import { findBrowser } from './browser.mjs'

const browser = findBrowser()
if (!browser) throw new Error('Set CHROME_PATH to Chrome or Edge to check the demos.')
const root = path.resolve(import.meta.dirname, '../docs/public/demos')
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' }
const assets = new Map()
const pages = []
for (const name of await readdir(root)) {
  const ext = path.extname(name)
  if (!types[ext]) continue
  assets.set('/' + name, { type: types[ext], data: await readFile(path.join(root, name)) })
  if (ext === '.html') pages.push(name)
}

const labDirs = await readdir(path.resolve(import.meta.dirname, '../labs'), { withFileTypes: true })
const labs = labDirs.filter(entry => entry.isDirectory()).map(entry => entry.name)

async function run(pages, labs) {
  const frame = document.querySelector('iframe')
  const remaining = new Set(labs)
  const check = (ok, message) => {
    if (!ok) throw new Error(`${frame.src}: ${message}`)
  }
  for (const page of pages) {
    await new Promise(resolve => {
      frame.onload = resolve
      frame.src = page + '?lang=en-US'
    })
    const doc = frame.contentDocument
    const get = selector => doc.querySelector(selector)
    const text = selector => get(selector).textContent.trim()
    const click = selector => get(selector).click()
    const set = (selector, value) => {
      get(selector).value = value
      get(selector).dispatchEvent(new Event('input', { bubbles: true }))
    }
    check(doc.documentElement.dataset.lang === 'en', 'initial locale')
    const labLink = get('.demo-exercise a')
    if (labLink) {
      const lab = page === 'routing.html' ? 'model-routing' : page.replace(/\.html$/, '')
      check(labLink.href.endsWith(`/tree/main/labs/${lab}`) && remaining.delete(lab), 'lab link')
    }
    const prompts = new Set()
    for (const lang of ['zh', 'zh-TW', 'ja', 'ko', 'es', 'pt-BR', 'en']) {
      click(`[data-setlang="${lang}"]`)
      check(doc.documentElement.dataset.lang === lang, `switch to ${lang}`)
      const exercise = text('.demo-exercise span')
      check(exercise && !prompts.has(exercise), `exercise in ${lang}`)
      check(doc.documentElement.scrollWidth <= doc.documentElement.clientWidth, `mobile overflow in ${lang}`)
      prompts.add(exercise)
    }
    if (page === 'billing.html') {
      click('#runBtn')
      check(text('#reserved') === '$0.018000' && text('#refunded') === '$0.009600', 'reservation')
      click('#replayBtn')
      click('#replayBtn')
      check(text('#balance') === '$0.991600' && text('#log').includes('×2'), 'idempotency')
      set('#maxOutput', '100')
      check(!get('#request').checkValidity(), 'output limit')
      for (const scenario of ['fail', 'cancel']) {
        set('#scenario', scenario)
        click('#runBtn')
        check(text('#balance') === '$0.991600' && text('#refunded') === '$0.002800', scenario)
      }
      set('#inputTokens', '500000')
      click('#runBtn')
      check(text('#balance') === '$0.991600' && text('#log').includes('rejected'), 'overdraft')
    } else if (page === 'routing.html') {
      click('#failPrimary')
      click('#sendOne')
      check(text('#last').includes('chC') && text('#log').includes('priority'), 'first failover')
      click('#groupsBtn')
      for (const [preset, expected] of [['boundary', 'Regular'], ['protect', 'Primary'], ['release', 'Regular']]) {
        click('#' + preset)
        check(text('#decision').startsWith(expected), preset)
      }
      click('#unknown')
      check(text('#decision').startsWith('Primary'), 'unknown relevance')
      click('#boundary')
      set('#simple', '0.799')
      check(text('#decision').startsWith('Primary'), 'complex task')
    } else if (page === 'cache.html') {
      click('[data-mode="semantic"]')
      for (const threshold of ['0.94', '0.95']) {
        click('#resetBtn')
        set('#threshold', threshold)
        click('#askSame')
        click('#askSimilar')
        check(text('#hits') === (threshold === '0.94' ? '1' : '0'), `threshold ${threshold}`)
      }
    } else if (page === 'cost-calculator.html') {
      check(text('#monthly') === '$575.00' && text('#saved') === '$45.00', 'default estimate')
    } else if (page === 'observability.html') {
      click('[data-scenario="slow"]')
      click('#resetBtn')
      await new Promise(resolve => setTimeout(resolve, 350))
      check(text('#requests') === '0', 'reset must stop pending updates')
    }
  }
  check(!remaining.size, `missing lab links: ${[...remaining].join(', ')}`)
}

const harness = `<body><iframe width="320" height="620"></iframe><script>
  (${run})(${JSON.stringify(pages)}, ${JSON.stringify(labs)}).then(() => document.body.textContent = 'PASS',
    error => document.body.textContent = error.stack)
</script>`
assets.set('/', { type: 'text/html', data: harness })
const server = createServer((request, response) => {
  const asset = assets.get(request.url.split('?')[0])
  if (!asset) return response.writeHead(404).end()
  response.writeHead(200, { 'Content-Type': `${asset.type}; charset=utf-8` }).end(asset.data)
})
const profile = await mkdtemp(path.join(tmpdir(), 'cookbook-demos-'))
try {
  await promisify(server.listen.bind(server))(0, '127.0.0.1')
  const { stdout } = await promisify(execFile)(browser, [
    '--headless=new', '--disable-gpu', '--no-first-run', `--user-data-dir=${profile}`,
    '--virtual-time-budget=30000', '--dump-dom', `http://127.0.0.1:${server.address().port}/`,
  ], { windowsHide: true, timeout: 60000 })
  if (!stdout.includes('<body>PASS</body>')) throw new Error(stdout.slice(0, 700))
  console.log(`Verified ${pages.length} demos in 7 languages, mobile width, routing, cache, billing, metrics and cost scenarios.`)
} finally {
  server.close()
  await rm(profile, { recursive: true, force: true, maxRetries: 3 })
}
