import fs from 'node:fs'

const siteUrl = 'https://finkyky.github.io/AI-Gateway-Cookbook/'
const key = fs.readFileSync('docs/public/indexnow-key.txt', 'utf8').trim()
const keyLocation = `${siteUrl}indexnow-key.txt`
const sitemapUrl = `${siteUrl}sitemap.xml`

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

async function fetchWithRetry(url) {
  let lastError
  for (let attempt = 1; attempt <= 6; attempt++) {
    try {
      const response = await fetch(url)
      if (response.ok) return response
      lastError = new Error(`${url} returned ${response.status}`)
    } catch (error) {
      lastError = error
    }
    if (attempt < 6) await sleep(5000)
  }
  throw lastError
}

const keyResponse = await fetchWithRetry(keyLocation)
const hostedKey = (await keyResponse.text()).trim()
if (hostedKey !== key) throw new Error('Hosted IndexNow key does not match docs/public/indexnow-key.txt')

const sitemapResponse = await fetchWithRetry(sitemapUrl)
const sitemap = await sitemapResponse.text()
const urlList = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1])
if (urlList.length === 0) throw new Error('No URLs found in sitemap')

const response = await fetch('https://api.indexnow.org/indexnow', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json; charset=utf-8' },
  body: JSON.stringify({
    host: 'finkyky.github.io',
    key,
    keyLocation,
    urlList,
  }),
})

if (!response.ok) {
  const body = await response.text().catch(() => '')
  throw new Error(`IndexNow returned ${response.status}: ${body}`)
}

console.log(`IndexNow submitted ${urlList.length} URLs (HTTP ${response.status}).`)
