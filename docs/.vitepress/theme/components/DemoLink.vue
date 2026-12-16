<script setup lang="ts">
import { computed } from 'vue'
import { useData, withBase } from 'vitepress'

const props = defineProps<{
  src: string
  label: string
}>()

const { lang } = useData()
const href = computed(() => {
  const base = withBase(props.src)
  const sep = base.includes('?') ? '&' : '?'
  return `${base}${sep}lang=${encodeURIComponent(lang.value)}`
})
</script>

<template>
  <a :href="href" target="_blank" rel="noopener">{{ label }}</a>
</template>
