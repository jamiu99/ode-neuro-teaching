<script setup lang="ts">
import { ref } from 'vue'
import ChartModal from './ChartModal.vue'

const props = defineProps<{
  title: string
}>()

const expanded = ref(false)
</script>

<template>
  <div class="my-4 border border-border-light">
    <!-- Block header -->
    <div class="flex items-center justify-between px-3 py-1.5 border-b border-border-light bg-panel">
      <span class="text-[11px] font-mono text-text-muted uppercase tracking-wider">{{ title }}</span>
      <button
        @click="expanded = true"
        class="text-[10px] text-text-muted hover:text-text-main uppercase tracking-wider
               border border-border-light px-1.5 py-0.5 hover:border-border-dark"
      >
        放大
      </button>
    </div>

    <!-- Inline chart (compact) -->
    <div class="h-[280px] p-2">
      <slot />
    </div>

    <!-- Modal (expanded) -->
    <ChartModal :visible="expanded" :title="title" @close="expanded = false">
      <slot name="expanded" />
    </ChartModal>
  </div>
</template>
