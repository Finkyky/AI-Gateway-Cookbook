import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vitepress'

const base = process.env.VITEPRESS_BASE || '/'
const SITE_ORIGIN = 'https://finkyky.github.io'
const SITE_BASE = '/AI-Gateway-Cookbook/'
const SITE_URL = `${SITE_ORIGIN}${SITE_BASE}`
const DOCS_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const HREFLANG_LOCALES = [
  { code: 'zh-CN', dir: '', ogLocale: 'zh_CN' },
  { code: 'en', dir: 'en', ogLocale: 'en_US' },
  { code: 'zh-TW', dir: 'zh-TW', ogLocale: 'zh_TW' },
  { code: 'ja', dir: 'ja', ogLocale: 'ja_JP' },
  { code: 'ko', dir: 'ko', ogLocale: 'ko_KR' },
  { code: 'es', dir: 'es', ogLocale: 'es_ES' },
  { code: 'pt-BR', dir: 'pt-BR', ogLocale: 'pt_BR' },
]
const SITE_DESCRIPTION = 'AI Gateway Cookbook：27 章开源 AI 网关 / LLM Gateway 实战书籍，覆盖协议转换、认证鉴权、限流、路由与号池（Key Pool）、缓存、计费对账、可观测性、安全合规、源码导读与实战案例；支持 7 种语言、25 个互动演示和 PDF 下载。'

function pagePathFor(relPath: string) {
  const clean = relPath.replace(/\\/g, '/')
  if (clean === 'index.md') return ''
  if (clean.endsWith('/index.md')) return clean.slice(0, -'index.md'.length)
  return clean.replace(/\.md$/, '')
}

function transformSeoHead({ pageData }: { pageData: any }) {
  const relPath = String(pageData.relativePath || 'index.md').replace(/\\/g, '/')
  const localeMatch = relPath.match(/^(en|zh-TW|ja|ko|es|pt-BR)\//)
  const localeDir = localeMatch ? localeMatch[1] : ''
  const cleanRel = localeDir ? relPath.slice(localeDir.length + 1) : relPath
  const current = HREFLANG_LOCALES.find((item) => item.dir === localeDir) || HREFLANG_LOCALES[0]
  const url = SITE_URL + pagePathFor(relPath)
  const title = pageData.title || 'AI Gateway Cookbook'
  const description = pageData.frontmatter?.description || pageData.description || SITE_DESCRIPTION
  const tags: [string, Record<string, string>][] = [
    ['link', { rel: 'canonical', href: url }],
    ['meta', { property: 'og:url', content: url }],
    ['meta', { property: 'og:title', content: title }],
    ['meta', { property: 'og:description', content: description }],
    ['meta', { property: 'og:locale', content: current.ogLocale }],
    ['meta', { name: 'twitter:title', content: title }],
    ['meta', { name: 'twitter:description', content: description }],
  ]
  let defaultHref = ''
  for (const locale of HREFLANG_LOCALES) {
    const candidate = (locale.dir ? `${locale.dir}/` : '') + cleanRel
    if (!fs.existsSync(path.join(DOCS_ROOT, candidate))) continue
    const href = SITE_URL + pagePathFor(candidate)
    tags.push(['link', { rel: 'alternate', hreflang: locale.code, href }])
    if (!locale.dir) defaultHref = href
  }
  if (defaultHref) tags.push(['link', { rel: 'alternate', hreflang: 'x-default', href: defaultHref }])
  return tags
}

const CHAPTER_PARTS = [
  { from: 1, to: 4 },
  { from: 5, to: 15 },
  { from: 16, to: 20 },
  { from: 21, to: 27 },
]

function readChapterTitle(localeDir, number) {
  const file = path.join(DOCS_ROOT, localeDir, 'chapters', `chapter-${String(number).padStart(2, '0')}.md`)
  try {
    const text = fs.readFileSync(file, 'utf8')
    const match = text.match(/^title:\s*(.+)$/m)
    if (match) return match[1].trim().replace(/^["']|["']$/g, '')
  } catch {
    // fallback below
  }
  return `Chapter ${number}`
}

function buildSidebar(localeDir, urlPrefix, partLabels, appendixLabel) {
  const groups = CHAPTER_PARTS.map((part, index) => ({
    text: partLabels[index],
    items: Array.from({ length: part.to - part.from + 1 }, (_, offset) => {
      const number = part.from + offset
      return {
        text: readChapterTitle(localeDir, number),
        link: `${urlPrefix}/chapters/chapter-${String(number).padStart(2, '0')}`,
      }
    }),
  }))
  groups.push({
    text: appendixLabel,
    items: [{ text: appendixLabel, link: `${urlPrefix}/appendix/` }],
  })
  return groups
}

export default defineConfig({
  base,
  cleanUrls: true,
  lastUpdated: true,
  ignoreDeadLinks: true,
  sitemap: {
    hostname: SITE_URL,
  },
  transformHead: transformSeoHead,
  head: [
    ['link', { rel: 'icon', type: 'image/svg+xml', href: `${base}logo.svg` }],
    ['meta', { name: 'theme-color', content: '#2f5bd8' }],
    ['meta', { name: 'keywords', content: 'AI 网关, LLM 网关, AI Gateway, LLM Gateway, Key Pool, 号池, 多模型路由, API 网关, OpenAI 兼容, Anthropic, Gemini, New API, Sub2API, LiteLLM, AI Gateway Cookbook' }],
    ['meta', { name: 'author', content: 'Finkyky' }],
    ['meta', { name: 'robots', content: 'index,follow' }],
    ['meta', { property: 'og:type', content: 'website' }],
    ['meta', { property: 'og:site_name', content: 'AI Gateway Cookbook' }],
    ['meta', { property: 'og:image', content: `${SITE_URL}og.png` }],
    ['meta', { property: 'og:image:width', content: '1200' }],
    ['meta', { property: 'og:image:height', content: '630' }],
    ['meta', { property: 'og:image:alt', content: 'AI Gateway Cookbook' }],
    ['meta', { name: 'twitter:card', content: 'summary_large_image' }],
    ['meta', { name: 'twitter:image', content: `${SITE_URL}og.png` }],
  ],
  themeConfig: {
    logo: '/logo.svg',
    search: {
      provider: 'local',
    },
  },
  locales: {
    root: {
      label: '简体中文',
      lang: 'zh-CN',
      title: 'AI 网关 Cookbook',
      description: '从统一接口到号池调度，一本写给工程师的 AI 网关实战 Cookbook',
      themeConfig: {
        nav: [
          { text: '首页', link: '/' },
          { text: '新手指引', link: '/guide' },
          { text: '章节', link: '/chapters/chapter-01' },
          { text: '互动演示', link: '/demos' },
          { text: 'PDF 下载', link: '/download' },
          { text: '大纲', link: '/ai-gateway-textbook-outline' },
        ],
        sidebar: buildSidebar(
          '',
          '',
          ['第 1 篇 入门与全局观', '第 2 篇 核心模块逐个讲透', '第 3 篇 动手：从零到生产', '第 4 篇 场景、运营与展望'],
          '附录',
        ),
        docFooter: { prev: '上一页', next: '下一页' },
        outline: { label: '本页目录', level: [2, 3] },
        returnToTopLabel: '回到顶部',
        sidebarMenuLabel: '菜单',
        darkModeSwitchLabel: '外观',
        lightModeSwitchTitle: '切换到浅色模式',
        darkModeSwitchTitle: '切换到深色模式',
        langMenuLabel: '切换语言',
        notFound: {
          title: '页面找不到',
          quote: '你要找的页面走丢了。',
          linkLabel: '回到首页',
          linkText: '回到首页',
        },
      },
    },
    en: {
      label: 'English',
      lang: 'en-US',
      title: 'AI Gateway Cookbook',
      description: 'From unified APIs to key pools—a practical AI gateway cookbook for engineers',
      themeConfig: {
        nav: [
          { text: 'Home', link: '/en/' },
          { text: 'Guide', link: '/en/guide' },
          { text: 'Chapters', link: '/en/chapters/chapter-01' },
          { text: 'Demos', link: '/en/demos' },
          { text: 'PDF', link: '/en/download' },
        ],
        sidebar: buildSidebar(
          'en',
          '/en',
          ['Part 1 · Foundations', 'Part 2 · Core Modules', 'Part 3 · Build to Production', 'Part 4 · Scenarios & Outlook'],
          'Appendices',
        ),
      },
    },
    'zh-TW': {
      label: '繁體中文',
      lang: 'zh-TW',
      title: 'AI 閘道器 Cookbook',
      description: '從統一介面到號池排程，一本寫給工程師的 AI 閘道器實戰 Cookbook',
      themeConfig: {
        nav: [
          { text: '首頁', link: '/zh-TW/' },
          { text: '新手指引', link: '/zh-TW/guide' },
          { text: '章節', link: '/zh-TW/chapters/chapter-01' },
          { text: '互動示範', link: '/zh-TW/demos' },
          { text: 'PDF 下載', link: '/zh-TW/download' },
        ],
        sidebar: buildSidebar(
          'zh-TW',
          '/zh-TW',
          ['第 1 篇 入門與全域觀', '第 2 篇 核心模組逐個講透', '第 3 篇 動手：從零到生產', '第 4 篇 場景、營運與展望'],
          '附錄',
        ),
        docFooter: { prev: '上一頁', next: '下一頁' },
        outline: { label: '本頁目錄', level: [2, 3] },
        returnToTopLabel: '回到頂部',
        sidebarMenuLabel: '選單',
        darkModeSwitchLabel: '外觀',
        langMenuLabel: '切換語言',
      },
    },
    ja: {
      label: '日本語',
      lang: 'ja',
      title: 'AI ゲートウェイ Cookbook',
      description: '統一アクセスからキープールまで、エンジニアのための AI ゲートウェイ実践 Cookbook',
      themeConfig: {
        nav: [
          { text: 'ホーム', link: '/ja/' },
          { text: 'はじめての方へ', link: '/ja/guide' },
          { text: '章節', link: '/ja/chapters/chapter-01' },
          { text: 'デモ', link: '/ja/demos' },
          { text: 'PDF', link: '/ja/download' },
        ],
        sidebar: buildSidebar(
          'ja',
          '/ja',
          ['第 1 部 入門と全体像', '第 2 部 コアモジュール', '第 3 部 手を動かす', '第 4 部 シーンと展望'],
          '付録',
        ),
        docFooter: { prev: '前へ', next: '次へ' },
        outline: { label: '目次', level: [2, 3] },
        returnToTopLabel: 'トップへ戻る',
        sidebarMenuLabel: 'メニュー',
        darkModeSwitchLabel: '外観',
        langMenuLabel: '言語切替',
      },
    },
    ko: {
      label: '한국어',
      lang: 'ko',
      title: 'AI 게이트웨이 Cookbook',
      description: '통합 액세스부터 키 풀까지, 엔지니어를 위한 AI 게이트웨이 실전 Cookbook',
      themeConfig: {
        nav: [
          { text: '홈', link: '/ko/' },
          { text: '시작 가이드', link: '/ko/guide' },
          { text: '챕터', link: '/ko/chapters/chapter-01' },
          { text: '데모', link: '/ko/demos' },
          { text: 'PDF', link: '/ko/download' },
        ],
        sidebar: buildSidebar(
          'ko',
          '/ko',
          ['제1편 입문과 전체상', '제2편 핵심 모듈', '제3편 직접 만들기', '제4편 시나리오와 전망'],
          '부록',
        ),
        docFooter: { prev: '이전', next: '다음' },
        outline: { label: '이 페이지 목차', level: [2, 3] },
        returnToTopLabel: '맨 위로',
        sidebarMenuLabel: '메뉴',
        darkModeSwitchLabel: '테마',
        langMenuLabel: '언어 전환',
      },
    },
    es: {
      label: 'Español',
      lang: 'es',
      title: 'AI Gateway Cookbook',
      description: 'De las API unificadas a los pools de claves: un cookbook práctico de gateways de IA',
      themeConfig: {
        nav: [
          { text: 'Inicio', link: '/es/' },
          { text: 'Primeros pasos', link: '/es/guide' },
          { text: 'Capítulos', link: '/es/chapters/chapter-01' },
          { text: 'Demos', link: '/es/demos' },
          { text: 'PDF', link: '/es/download' },
        ],
        sidebar: buildSidebar(
          'es',
          '/es',
          ['Parte 1 · Fundamentos', 'Parte 2 · Módulos clave', 'Parte 3 · De cero a producción', 'Parte 4 · Escenarios y futuro'],
          'Apéndices',
        ),
        docFooter: { prev: 'Anterior', next: 'Siguiente' },
        outline: { label: 'En esta página', level: [2, 3] },
        returnToTopLabel: 'Volver arriba',
        sidebarMenuLabel: 'Menú',
        darkModeSwitchLabel: 'Apariencia',
        langMenuLabel: 'Cambiar idioma',
      },
    },
    'pt-BR': {
      label: 'Português (Brasil)',
      lang: 'pt-BR',
      title: 'AI Gateway Cookbook',
      description: 'De APIs unificadas aos pools de chaves: um cookbook prático de gateways de IA',
      themeConfig: {
        nav: [
          { text: 'Início', link: '/pt-BR/' },
          { text: 'Primeiros passos', link: '/pt-BR/guide' },
          { text: 'Capítulos', link: '/pt-BR/chapters/chapter-01' },
          { text: 'Demos', link: '/pt-BR/demos' },
          { text: 'PDF', link: '/pt-BR/download' },
        ],
        sidebar: buildSidebar(
          'pt-BR',
          '/pt-BR',
          ['Parte 1 · Fundamentos', 'Parte 2 · Módulos centrais', 'Parte 3 · Do zero à produção', 'Parte 4 · Cenários e futuro'],
          'Apêndices',
        ),
        docFooter: { prev: 'Anterior', next: 'Próximo' },
        outline: { label: 'Nesta página', level: [2, 3] },
        returnToTopLabel: 'Voltar ao topo',
        sidebarMenuLabel: 'Menu',
        darkModeSwitchLabel: 'Aparência',
        langMenuLabel: 'Trocar idioma',
      },
    },
  },
})
