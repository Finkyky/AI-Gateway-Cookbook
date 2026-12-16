<script setup lang="ts">
import { computed } from 'vue'
import { useData, withBase } from 'vitepress'

const props = withDefaults(defineProps<{
  src: string
  title?: string
  height?: string
  caption?: string
}>(), {
  title: 'Interactive demo',
  height: '620px',
})

const { lang } = useData()
const frameSrc = computed(() => {
  const base = withBase(props.src)
  const sep = base.includes('?') ? '&' : '?'
  return `${base}${sep}lang=${encodeURIComponent(lang.value)}`
})
const heightStyle = computed(() => ({ height: props.height }))
const openLabels: Record<string, string> = {
  zh: '新窗口打开演示 ↗',
  'zh-TW': '在新視窗開啟示範 ↗',
  ja: 'デモを新しいタブで開く ↗',
  ko: '새 탭에서 데모 열기 ↗',
  es: 'Abrir demo en una pestaña nueva ↗',
  pt: 'Abrir demo em nova aba ↗',
}
const openLabel = computed(() => {
  const key = lang.value === 'zh-CN' ? 'zh' : lang.value.startsWith('pt') ? 'pt' : lang.value
  return openLabels[key] ?? 'Open demo in new tab ↗'
})
</script>

<template>
  <figure class="demo-frame">
    <div class="demo-frame__bar">
      <span class="demo-frame__dots" aria-hidden="true">
        <span class="demo-frame__dot" />
        <span class="demo-frame__dot" />
        <span class="demo-frame__dot" />
      </span>
      <span class="demo-frame__title">{{ title }}</span>
      <a class="demo-frame__open" :href="frameSrc" target="_blank" rel="noopener">
        {{ openLabel }}
      </a>
    </div>
    <iframe
      :src="frameSrc"
      :title="title"
      :style="heightStyle"
      loading="lazy"
    />
    <figcaption v-if="caption || $slots.default" class="demo-frame__caption">
      <slot>{{ caption }}</slot>
    </figcaption>
  </figure>
</template>
