<script setup lang="ts">
import { computed } from 'vue'
import { useData, withBase } from 'vitepress'

const props = defineProps<{
  src: string
  label: string
}>()

const { localeIndex } = useData()
const href = computed(() => withBase((localeIndex.value === 'root' ? '' : `/${localeIndex.value}`) +
  props.src.replace(/^\/demos\/(.+)\.html$/, '/tools/$1')))
</script>

<template>
  <a :href="href" target="_blank" rel="noopener">{{ label }}</a>
</template>
