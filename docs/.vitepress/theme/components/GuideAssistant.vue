<script setup lang="ts">
import { computed, ref } from 'vue'
import { useData, withBase } from 'vitepress'
import { CHAPTER_TITLES, DEMO_TITLES } from '../guide-data'

const props = withDefaults(defineProps<{ compact?: boolean }>(), { compact: false })
const { lang } = useData()

function langCode(raw: string) {
  if (raw === 'zh-CN' || raw.startsWith('zh-CN')) return 'zh'
  if (raw.startsWith('zh')) return 'zh-TW'
  if (raw.startsWith('en')) return 'en'
  if (raw.startsWith('ja')) return 'ja'
  if (raw.startsWith('ko')) return 'ko'
  if (raw.startsWith('es')) return 'es'
  if (raw.startsWith('pt')) return 'pt-BR'
  return 'zh'
}

const localePrefix: Record<string, string> = {
  zh: '',
  en: '/en',
  'zh-TW': '/zh-TW',
  ja: '/ja',
  ko: '/ko',
  es: '/es',
  'pt-BR': '/pt-BR',
}

const UI: Record<string, any> = {
  zh: {
    heading: '小关助教',
    greeting: '第一次来？选一个目标，或者直接输入关键词，我带你走最短路线。',
    inputLabel: '输入你想了解的关键词',
    placeholder: '例如：号池、计费、流式、MCP',
    ask: '带路',
    tryLabel: '选择你的起点',
    stepsLabel: '推荐阅读顺序',
    demosLabel: '配套互动演示',
    empty: '还没选起点。点上面的目标，或者输入一个关键词试试。',
    notFoundTitle: '这个词小关还没学会',
    notFound: '换个更具体的词试试：号池、限流、计费、流式、安全、源码。',
    keywordHints: '可以试试：号池 · 限流 · 计费 · 流式 · MCP · 源码',
    fullGuide: '打开完整新手指引',
    mascotAlt: '小关，AI Gateway Cookbook 的机器人助教',
    paths: {
      beginner: { title: '我是小白，想先看懂 AI 网关', desc: '从直觉和一次请求的旅程开始，先建立全局地图。' },
      build: { title: '我想搭一个最小可用的网关', desc: '用一百行代码跑通鉴权与流式转发，再补协议、部署和测试。' },
      pool: { title: '我在做号池、路由和限流', desc: '把优先级、加权、粘性会话、Key 状态机和限流配齐。' },
      billing: { title: '我想把计费、成本和可观测做好', desc: '从缓存、预扣结算到对账和成本优化，把账算清楚。' },
      security: { title: '我关心安全、合规、源码和选型', desc: '看 SSRF、日志脱敏、MCP 工具权限、合规红线与真实项目调用链。' },
    },
  },
  en: {
    heading: 'Meet Xiao Guan',
    greeting: 'First time here? Pick a goal or type a keyword and I’ll point you to the shortest path.',
    inputLabel: 'Type a keyword',
    placeholder: 'e.g. key pool, billing, streaming, MCP',
    ask: 'Guide me',
    tryLabel: 'Choose your starting point',
    stepsLabel: 'Suggested reading order',
    demosLabel: 'Matching interactive demos',
    empty: 'No starting point selected yet. Pick a goal above or try a keyword.',
    notFoundTitle: 'I have not learned that word yet',
    notFound: 'Try something more specific: key pool, rate limit, billing, streaming, security, source code.',
    keywordHints: 'Try: key pool · rate limit · billing · streaming · MCP · source code',
    fullGuide: 'Open the full guide',
    mascotAlt: 'Xiao Guan, the robot guide for AI Gateway Cookbook',
    paths: {
      beginner: { title: 'I’m new: explain AI gateways first', desc: 'Start with intuition and one request’s journey to build the big-picture map.' },
      build: { title: 'I want to build a minimal gateway', desc: 'Get auth and streaming running in a hundred lines, then add protocols, deployment, and tests.' },
      pool: { title: 'I’m working on key pools, routing, and limits', desc: 'Cover priorities, weighting, sticky sessions, key state machines, and rate limits.' },
      billing: { title: 'I want billing, cost, and observability done right', desc: 'From caching and pre-consume/settle to reconciliation and cost optimization.' },
      security: { title: 'I care about security, compliance, source, and selection', desc: 'SSRF, log redaction, MCP tool permissions, compliance red lines, and real call chains.' },
    },
  },
  'zh-TW': {
    heading: '小關助教',
    greeting: '第一次來？選一個目標，或直接輸入關鍵詞，我帶你走最短路線。',
    inputLabel: '輸入你想了解的關鍵詞',
    placeholder: '例如：號池、計費、串流、MCP',
    ask: '帶路',
    tryLabel: '選擇你的起點',
    stepsLabel: '推薦閱讀順序',
    demosLabel: '配套互動示範',
    empty: '還沒選起點。點上面的目標，或輸入一個關鍵詞試試。',
    notFoundTitle: '這個詞小關還沒學會',
    notFound: '換個更具體的詞試試：號池、限流、計費、串流、安全、原始碼。',
    keywordHints: '可以試試：號池 · 限流 · 計費 · 串流 · MCP · 原始碼',
    fullGuide: '開啟完整新手指引',
    mascotAlt: '小關，AI Gateway Cookbook 的機器人助教',
    paths: {
      beginner: { title: '我是新手，想先看懂 AI 閘道器', desc: '從直覺和一次請求的旅程開始，先建立全局地圖。' },
      build: { title: '我想搭一個最小可用的閘道器', desc: '用一百行程式碼跑通驗證與串流轉發，再補協定、部署和測試。' },
      pool: { title: '我在做號池、路由和限流', desc: '把優先級、加權、黏性工作階段、Key 狀態機和限流配齊。' },
      billing: { title: '我想把計費、成本和可觀測做好', desc: '從快取、預扣結算到對帳和成本最佳化，把帳算清楚。' },
      security: { title: '我關心安全、合規、原始碼和選型', desc: '看 SSRF、日誌脫敏、MCP 工具權限、合規紅線與真實專案呼叫鏈。' },
    },
  },
  ja: {
    heading: 'シャオグアン助教',
    greeting: '初めてですか？目標を選ぶか、キーワードを入力してください。最短ルートを案内します。',
    inputLabel: '知りたいキーワード',
    placeholder: '例：キープール、課金、ストリーミング、MCP',
    ask: '案内する',
    tryLabel: '出発点を選ぶ',
    stepsLabel: 'おすすめの読む順番',
    demosLabel: '対応するデモ',
    empty: 'まだ出発点が選ばれていません。上の目標を選ぶか、キーワードを試してください。',
    notFoundTitle: 'この言葉はまだ覚えていません',
    notFound: 'もっと具体的な言葉で試してください：キープール、レート制限、課金、ストリーミング、セキュリティ、ソース。',
    keywordHints: '例：キープール · レート制限 · 課金 · ストリーミング · MCP · ソース',
    fullGuide: '詳しいガイドを開く',
    mascotAlt: 'AI Gateway Cookbook のロボットガイド、シャオグアン',
    paths: {
      beginner: { title: '初心者です。まず AI ゲートウェイを理解したい', desc: '直感と 1 リクエストの旅から始めて、全体像をつかみます。' },
      build: { title: '最小構成のゲートウェイを作りたい', desc: '100 行で認証とストリーミング転送を動かし、プロトコル・デプロイ・テストへ。' },
      pool: { title: 'キープール・ルーティング・レート制限を作っている', desc: '優先度、重み、スティッキーセッション、Key の状態遷移、制限を揃える。' },
      billing: { title: '課金・コスト・可観測性をきちんとしたい', desc: 'キャッシュ、事前確保と精算から、照合とコスト最適化まで。' },
      security: { title: 'セキュリティ・コンプライアンス・ソース・選定が気になる', desc: 'SSRF、ログマスキング、MCP 権限、コンプライアンスの線引き、実プロジェクトの呼び出し連鎖。' },
    },
  },
  ko: {
    heading: '샤오관 길잡이',
    greeting: '처음 오셨나요? 목표를 고르거나 키워드를 입력하면 가장 짧은 길을 안내해 드립니다.',
    inputLabel: '알고 싶은 키워드',
    placeholder: '예: 키 풀, 과금, 스트리밍, MCP',
    ask: '안내받기',
    tryLabel: '출발점 선택',
    stepsLabel: '추천 읽기 순서',
    demosLabel: '함께 보는 데모',
    empty: '아직 출발점을 고르지 않았습니다. 위의 목표를 고르거나 키워드를 입력해 보세요.',
    notFoundTitle: '아직 배우지 않은 단어입니다',
    notFound: '더 구체적으로 입력해 보세요: 키 풀, 속도 제한, 과금, 스트리밍, 보안, 소스 코드.',
    keywordHints: '예: 키 풀 · 속도 제한 · 과금 · 스트리밍 · MCP · 소스 코드',
    fullGuide: '전체 가이드 열기',
    mascotAlt: 'AI Gateway Cookbook의 로봇 길잡이 샤오관',
    paths: {
      beginner: { title: '처음입니다. AI 게이트웨이부터 이해하고 싶어요', desc: '직관과 요청 하나의 여정부터 시작해 전체 지도를 만듭니다.' },
      build: { title: '최소한의 게이트웨이를 만들고 싶어요', desc: '100줄로 인증과 스트리밍 전달을 돌린 뒤 프로토콜, 배포, 테스트를 더합니다.' },
      pool: { title: '키 풀·라우팅·속도 제한을 만들고 있어요', desc: '우선순위, 가중치, 고정 세션, Key 상태 머신, 속도 제한을 갖춥니다.' },
      billing: { title: '과금·비용·관측성을 제대로 하고 싶어요', desc: '캐시, 선차감·정산부터 대사와 비용 최적화까지.' },
      security: { title: '보안·컴플라이언스·소스·선정이 궁금해요', desc: 'SSRF, 로그 마스킹, MCP 권한, 컴플라이언스 레드라인, 실제 프로젝트 호출 체인.' },
    },
  },
  es: {
    heading: 'Conoce a Xiao Guan',
    greeting: '¿Primera vez por aquí? Elige un objetivo o escribe una palabra clave y te llevo por la ruta más corta.',
    inputLabel: 'Escribe una palabra clave',
    placeholder: 'ej.: pool de claves, cobro, streaming, MCP',
    ask: 'Guíame',
    tryLabel: 'Elige tu punto de partida',
    stepsLabel: 'Orden de lectura recomendado',
    demosLabel: 'Demos interactivas relacionadas',
    empty: 'Aún no has elegido un punto de partida. Elige un objetivo arriba o prueba con una palabra.',
    notFoundTitle: 'Todavía no conozco esa palabra',
    notFound: 'Prueba algo más concreto: pool de claves, límites, cobro, streaming, seguridad, código fuente.',
    keywordHints: 'Prueba: pool de claves · límites · cobro · streaming · MCP · código fuente',
    fullGuide: 'Abrir la guía completa',
    mascotAlt: 'Xiao Guan, el robot guía de AI Gateway Cookbook',
    paths: {
      beginner: { title: 'Soy nuevo y quiero entender un gateway de IA', desc: 'Empieza por la intuición y el viaje de una petición para construir el mapa general.' },
      build: { title: 'Quiero montar un gateway mínimo', desc: 'Haz funcionar auth y streaming en cien líneas y añade protocolos, despliegue y pruebas.' },
      pool: { title: 'Estoy trabajando en pools de claves, routing y límites', desc: 'Cubre prioridades, pesos, sesiones pegajosas, estados de claves y límites.' },
      billing: { title: 'Quiero hacer bien el cobro, el coste y la observabilidad', desc: 'De caché y pre-consumo/liquidación a conciliación y optimización de costes.' },
      security: { title: 'Me importan seguridad, cumplimiento, código y selección', desc: 'SSRF, redacción de logs, permisos MCP, líneas rojas legales y cadenas de llamada reales.' },
    },
  },
  'pt-BR': {
    heading: 'Conheça o Xiao Guan',
    greeting: 'Primeira vez aqui? Escolha um objetivo ou digite uma palavra-chave e eu mostro o caminho mais curto.',
    inputLabel: 'Digite uma palavra-chave',
    placeholder: 'ex.: pool de chaves, cobrança, streaming, MCP',
    ask: 'Guiar',
    tryLabel: 'Escolha seu ponto de partida',
    stepsLabel: 'Ordem de leitura sugerida',
    demosLabel: 'Demos interativas relacionadas',
    empty: 'Nenhum ponto de partida escolhido. Escolha um objetivo acima ou tente uma palavra-chave.',
    notFoundTitle: 'Ainda não aprendi essa palavra',
    notFound: 'Tente algo mais específico: pool de chaves, limites, cobrança, streaming, segurança, código-fonte.',
    keywordHints: 'Tente: pool de chaves · limites · cobrança · streaming · MCP · código-fonte',
    fullGuide: 'Abrir o guia completo',
    mascotAlt: 'Xiao Guan, o robô-guia do AI Gateway Cookbook',
    paths: {
      beginner: { title: 'Sou novo e quero entender um gateway de IA', desc: 'Comece pela intuição e pela jornada de uma requisição para montar o mapa geral.' },
      build: { title: 'Quero construir um gateway mínimo', desc: 'Faça auth e streaming rodarem em cem linhas e acrescente protocolos, deploy e testes.' },
      pool: { title: 'Estou trabalhando com pools de chaves, roteamento e limites', desc: 'Cubra prioridades, pesos, sessões pegajosas, estados de chave e limites de taxa.' },
      billing: { title: 'Quero acertar cobrança, custo e observabilidade', desc: 'De cache e pré-cobrança/liquidação à conciliação e otimização de custos.' },
      security: { title: 'Me importam segurança, conformidade, código e seleção', desc: 'SSRF, redação de logs, permissões MCP, linhas vermelhas legais e cadeias de chamada reais.' },
    },
  },
}

const PATHS = [
  {
    id: 'beginner',
    chapters: [1, 2, 3],
    demos: ['gateway-journey.html', 'protocol-adapter.html'],
    keywords: ['小白', '入门', '新手', '怎么开始', '是什么', 'beginner', 'new', 'start', 'intro', 'basics', '入門', '初心者', 'はじめ', '입문', '초보', 'principiante', 'iniciante', 'começar', 'concepto'],
  },
  {
    id: 'build',
    chapters: [16, 17, 5, 18, 19],
    demos: ['minimal-gateway.html', 'streaming-lab.html'],
    keywords: ['最小', '搭建', '部署', '上线', 'docker', 'nginx', 'node', 'minimal', 'build', 'deploy', 'production', 'mínimo', 'construir', 'desplegar', 'implantar', '構築', '배포', '구축', '作りたい', '만들'],
  },
  {
    id: 'pool',
    chapters: [8, 9, 7, 15],
    demos: ['routing.html', 'key-pool.html', 'rate-limit.html'],
    keywords: ['号池', '密钥', 'key', 'pool', '路由', 'routing', '限流', '429', 'rate', 'limit', '并发', '优先级', 'sticky', '粘性', '冷却', 'cooldown', '號池', 'ルーティング', '키 풀', '라우팅', 'enrutamiento', 'roteamento'],
  },
  {
    id: 'billing',
    chapters: [10, 11, 12, 24],
    demos: ['cache.html', 'billing.html', 'cost-calculator.html'],
    keywords: ['计费', '账', '成本', 'cost', 'billing', 'budget', 'quota', '退款', '缓存', 'cache', '对账', 'price', '計費', '課金', '비용', '과금', 'cobrança', 'cobro', 'precio', 'preço', 'coste', 'custo'],
  },
  {
    id: 'security',
    chapters: [13, 14, 20, 26],
    demos: ['security-ssrf.html', 'mcp-tools.html', 'compliance-check.html'],
    keywords: ['安全', '合规', 'security', 'compliance', 'ssrf', 'mcp', '权限', '审计', '隐私', '源码', 'source', 'license', 'tos', '选型', 'セキュリティ', '보안', 'seguridad', 'conformidade', 'privacidade', 'privacidad', 'ソース', '소스', 'código'],
  },
]

const copy = computed(() => UI[langCode(lang.value)] || UI.en)
const code = computed(() => langCode(lang.value))
const activeId = ref('')
const query = ref('')

function t(key: string) {
  return copy.value[key] ?? UI.en[key] ?? key
}

function pathCopy(id: string) {
  return copy.value.paths?.[id] || UI.en.paths[id]
}

function padding(n: number) {
  return String(n).padStart(2, '0')
}

function chapterTitle(n: number) {
  return CHAPTER_TITLES[code.value]?.[n] ?? CHAPTER_TITLES.en?.[n] ?? `Chapter ${n}`
}

function demosTitle(slug: string) {
  return DEMO_TITLES[code.value]?.[slug] ?? DEMO_TITLES.en?.[slug] ?? slug
}

function linkFor(path: string) {
  return withBase(`${localePrefix[code.value] ?? ''}${path}`)
}

function chapterLink(n: number) {
  return linkFor(`/chapters/chapter-${padding(n)}`)
}

function demoLink(slug: string) {
  return `${withBase(`/demos/${slug}`)}?lang=${encodeURIComponent(lang.value)}`
}

function guideLink() {
  return linkFor('/guide')
}

const activePath = computed(() => PATHS.find((item) => item.id === activeId.value) || null)
const notFound = computed(() => activeId.value === '__none__')

function choose(id: string) {
  activeId.value = id
}

function matchKeyword(raw: string) {
  const q = raw.trim().toLowerCase()
  if (!q) return null
  let best = null as { id: string; score: number } | null
  for (const path of PATHS) {
    let score = 0
    for (const word of path.keywords) {
      const k = word.toLowerCase()
      if (q.includes(k)) score += k.length * 2
      else if (k.length >= 4 && k.includes(q)) score += q.length
    }
    if (score > 0 && (!best || score > best.score)) best = { id: path.id, score }
  }
  return best?.id ?? null
}

function submit() {
  const q = query.value.trim()
  if (!q) {
    activeId.value = '__none__'
    return
  }
  const matched = matchKeyword(q)
  activeId.value = matched || '__none__'
}
</script>

<template>
  <section class="guide-assistant" :class="{ 'guide-assistant--compact': props.compact }" aria-labelledby="guide-assistant-title">
    <div class="guide-mascot">
      <div class="guide-mascot__speech">
        <h2 id="guide-assistant-title" class="guide-mascot__name">{{ t('heading') }}</h2>
        <p class="guide-mascot__greeting">{{ t('greeting') }}</p>
      </div>
      <img
        class="guide-mascot__img"
        :src="withBase('/brand/mascot.svg')"
        :alt="t('mascotAlt')"
        width="220"
        height="252"
        loading="lazy"
      />
    </div>

    <div class="guide-panel">
      <form class="guide-search" role="search" @submit.prevent="submit">
        <label class="guide-search__label" for="guide-query">{{ t('inputLabel') }}</label>
        <div class="guide-search__row">
          <input
            id="guide-query"
            v-model="query"
            class="guide-search__input"
            type="search"
            autocomplete="off"
            :placeholder="t('placeholder')"
          />
          <button class="guide-btn guide-btn--primary" type="submit">{{ t('ask') }}</button>
        </div>
      </form>

      <div class="guide-paths" role="group" :aria-label="t('tryLabel')">
        <button
          v-for="path in PATHS"
          :key="path.id"
          type="button"
          class="guide-path"
          :class="{ 'guide-path--active': activeId === path.id }"
          :aria-pressed="activeId === path.id"
          @click="choose(path.id)"
        >
          {{ pathCopy(path.id).title }}
        </button>
      </div>

      <div
        class="guide-result"
        aria-live="polite"
      >
        <template v-if="activePath">
          <h3 class="guide-result__title">{{ pathCopy(activePath.id).title }}</h3>
          <p class="guide-result__desc">{{ pathCopy(activePath.id).desc }}</p>

          <p class="guide-result__label">{{ t('stepsLabel') }}</p>
          <ol class="guide-steps">
            <li v-for="n in activePath.chapters" :key="n">
              <a class="guide-step" :href="chapterLink(n)">
                <span class="guide-step__num">{{ padding(n) }}</span>
                <span class="guide-step__title">{{ chapterTitle(n) }}</span>
                <span class="guide-step__arrow" aria-hidden="true">→</span>
              </a>
            </li>
          </ol>

          <p class="guide-result__label">{{ t('demosLabel') }}</p>
          <div class="guide-demos">
            <a
              v-for="slug in activePath.demos"
              :key="slug"
              class="guide-demo"
              :href="demoLink(slug)"
              target="_blank"
              rel="noopener"
            >
              <span>{{ demosTitle(slug) }}</span>
              <span class="guide-demo__arrow" aria-hidden="true">↗</span>
            </a>
          </div>
        </template>

        <div v-else-if="notFound" class="guide-empty guide-empty--error">
          <p class="guide-empty__title">{{ t('notFoundTitle') }}</p>
          <p class="guide-empty__text">{{ t('notFound') }}</p>
        </div>

        <div v-else class="guide-empty">
          <p class="guide-empty__text">{{ t('empty') }}</p>
          <p class="guide-empty__hints">{{ t('keywordHints') }}</p>
        </div>
      </div>

      <p v-if="props.compact" class="guide-more">
        <a :href="guideLink()">{{ t('fullGuide') }} →</a>
      </p>
    </div>
  </section>
</template>

<style scoped>
.guide-assistant {
  display: grid;
  grid-template-columns: minmax(180px, 230px) minmax(0, 1fr);
  gap: 28px;
  align-items: center;
  margin: 28px 0 36px;
  padding: 26px 28px;
  border: 1px solid var(--agc-line);
  border-radius: var(--agc-radius-card);
  background: var(--agc-paper);
  color: var(--agc-ink);
}

.guide-assistant--compact {
  margin: 8px auto 40px;
  max-width: 1152px;
}

.guide-mascot {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.guide-mascot__speech {
  align-self: stretch;
  padding: 12px 14px;
  border: 1px solid var(--agc-line-strong);
  border-radius: var(--agc-radius-control);
  background: var(--agc-paper-2);
}

.guide-mascot__name {
  margin: 0 0 4px;
  color: var(--agc-blue-strong);
  font-weight: 700;
  font-size: 14px;
  line-height: 1.4;
  letter-spacing: 0.02em;
}

.guide-mascot__greeting {
  margin: 0;
  color: var(--agc-ink-soft);
  font-size: 13px;
  line-height: 1.6;
}

.guide-mascot__img {
  width: min(200px, 100%);
  height: auto;
  display: block;
}

.guide-panel {
  min-width: 0;
}

.guide-search__label {
  display: block;
  margin-bottom: 6px;
  color: var(--agc-ink-soft);
  font-size: 12px;
  font-weight: 700;
}

.guide-search__row {
  display: flex;
  gap: 8px;
}

.guide-search__input {
  flex: 1;
  min-width: 0;
  height: 44px;
  padding: 0 13px;
  border: 1px solid var(--agc-line-strong);
  border-radius: var(--agc-radius-control);
  background: var(--agc-paper-2);
  color: var(--agc-ink);
  font: inherit;
  font-size: 15px;
}

.guide-search__input::placeholder {
  color: var(--agc-ink-soft);
  opacity: 0.82;
}

.guide-search__input:focus-visible,
.guide-btn:focus-visible,
.guide-path:focus-visible,
.guide-step:focus-visible,
.guide-demo:focus-visible,
.guide-more a:focus-visible {
  outline: 2px dashed var(--agc-focus);
  outline-offset: 3px;
}

.guide-btn {
  height: 44px;
  padding: 0 18px;
  border: 1px solid var(--agc-line-strong);
  border-radius: var(--agc-radius-control);
  background: var(--agc-paper-2);
  color: var(--agc-ink);
  font: inherit;
  font-weight: 700;
  font-size: 14px;
  cursor: pointer;
}

.guide-btn--primary {
  border-color: var(--agc-blue);
  background: var(--agc-blue);
  color: var(--agc-on-blue);
}

.guide-btn--primary:hover {
  background: var(--agc-blue-strong);
  border-color: var(--agc-blue-strong);
}

.guide-paths {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin: 16px 0 18px;
}

.guide-path {
  padding: 8px 12px;
  border: 1px solid var(--agc-line-strong);
  border-radius: var(--agc-radius-row);
  background: transparent;
  color: var(--agc-ink);
  font: inherit;
  font-size: 13px;
  line-height: 1.4;
  text-align: left;
  cursor: pointer;
  transition: background-color 0.18s ease-out, border-color 0.18s ease-out, color 0.18s ease-out;
}

.guide-path:hover {
  border-color: var(--agc-blue);
  background: var(--agc-blue-soft);
}

.guide-path--active {
  border-color: var(--agc-blue);
  background: var(--agc-blue-soft);
  color: var(--agc-blue-strong);
  font-weight: 700;
}

.guide-result {
  padding: 18px 20px;
  border: 1px solid var(--agc-line);
  border-radius: var(--agc-radius-control);
  background: var(--agc-paper-2);
}

.guide-result__title {
  margin: 0 0 6px;
  color: var(--agc-ink);
  font-size: 19px;
  line-height: 1.35;
}

.guide-result__desc {
  margin: 0 0 16px;
  color: var(--agc-ink-soft);
  font-size: 14px;
  line-height: 1.65;
}

.guide-result__label {
  margin: 16px 0 8px;
  color: var(--agc-ink-soft);
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.02em;
}

.guide-steps {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.guide-step {
  display: flex;
  align-items: baseline;
  gap: 12px;
  padding: 8px 10px;
  border-radius: var(--agc-radius-row);
  color: var(--agc-ink);
  text-decoration: none;
  transition: background-color 0.18s ease-out;
}

.guide-step:hover {
  background: var(--agc-blue-soft);
  color: var(--agc-blue-strong);
}

.guide-step__num {
  flex: none;
  color: var(--agc-amber);
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 12px;
  font-weight: 700;
}

.guide-step__title {
  flex: 1;
  min-width: 0;
  font-size: 14px;
  font-weight: 600;
  line-height: 1.5;
}

.guide-step__arrow {
  flex: none;
  color: var(--agc-ink-soft);
  font-size: 13px;
}

.guide-demos {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.guide-demo {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 7px 10px;
  border: 1px solid var(--agc-line-strong);
  border-radius: var(--agc-radius-row);
  background: var(--agc-paper);
  color: var(--agc-ink);
  font-size: 13px;
  font-weight: 600;
  line-height: 1.4;
  text-decoration: none;
  transition: border-color 0.18s ease-out, background-color 0.18s ease-out;
}

.guide-demo:hover {
  border-color: var(--agc-amber);
  background: var(--agc-amber-soft);
}

.guide-demo__arrow {
  color: var(--agc-amber);
  font-size: 12px;
}

.guide-empty {
  padding: 6px 0;
}

.guide-empty__title {
  margin: 0 0 6px;
  color: var(--agc-ink);
  font-weight: 700;
  font-size: 15px;
}

.guide-empty--error .guide-empty__title {
  color: var(--agc-amber);
}

.guide-empty__text {
  margin: 0 0 8px;
  color: var(--agc-ink-soft);
  font-size: 14px;
  line-height: 1.65;
}

.guide-empty__hints {
  margin: 0;
  color: var(--agc-ink-soft);
  font-size: 13px;
  line-height: 1.6;
}

.guide-more {
  margin: 14px 0 0;
  text-align: right;
  font-size: 13px;
}

.guide-more a {
  color: var(--agc-blue-strong);
  font-weight: 700;
  text-decoration: none;
}

.guide-more a:hover {
  text-decoration: underline;
}

@media (max-width: 760px) {
  .guide-assistant {
    grid-template-columns: 1fr;
    gap: 18px;
    padding: 20px;
  }

  .guide-mascot {
    flex-direction: row;
    align-items: flex-end;
  }

  .guide-mascot__speech {
    flex: 1;
  }

  .guide-mascot__img {
    width: 112px;
    flex: none;
  }

  .guide-search__row {
    flex-direction: column;
  }

  .guide-btn {
    width: 100%;
  }
}

@media (prefers-reduced-motion: reduce) {
  .guide-path,
  .guide-step,
  .guide-demo {
    transition: none;
  }
}
</style>
