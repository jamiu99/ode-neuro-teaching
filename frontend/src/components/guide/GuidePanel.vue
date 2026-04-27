<script setup lang="ts">
import { computed } from 'vue'
import { renderMarkdown } from '../../utils/markdown'

export interface GuideStep {
  title: string
  content: string
}

const props = defineProps<{
  steps: GuideStep[]
  currentStep: number
  caseTitle: string
  caseYear: string
}>()

const emit = defineEmits<{
  'update:currentStep': [step: number]
}>()

const step = computed(() => props.steps[props.currentStep])
const renderedContent = computed(() => renderMarkdown(step.value?.content || ''))
const canPrev = computed(() => props.currentStep > 0)
const canNext = computed(() => props.currentStep < props.steps.length - 1)
</script>

<template>
  <div class="flex flex-col h-full">
    <!-- Case header -->
    <div class="border-b border-border-light px-4 py-2">
      <div class="text-[13px] font-semibold tracking-wider uppercase text-text-main">
        {{ caseTitle }}
      </div>
      <div class="font-mono text-[11px] text-text-muted">{{ caseYear }}</div>
    </div>

    <!-- Step indicator -->
    <div class="border-b border-border-light px-4 py-2 flex items-center gap-2">
      <div
        v-for="(_s, i) in steps"
        :key="i"
        :class="[
          'w-6 h-6 flex items-center justify-center text-[11px] font-mono cursor-pointer',
          i === currentStep
            ? 'bg-text-main text-white'
            : 'border border-border-light text-text-muted hover:border-border-dark'
        ]"
        @click="emit('update:currentStep', i)"
      >
        {{ i + 1 }}
      </div>
      <span class="text-[12px] text-text-muted ml-2">{{ step?.title }}</span>
    </div>

    <!-- Content -->
    <div
      class="flex-1 overflow-y-auto px-4 py-3 text-[14px] text-text-muted leading-relaxed
             [&_h3]:text-text-main [&_h3]:font-semibold [&_h3]:text-[14px] [&_h3]:mt-4 [&_h3]:mb-2
             [&_p]:mb-3 [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:mb-3 [&_ol]:list-decimal [&_ol]:pl-5 [&_ol]:mb-3
             [&_strong]:text-text-main [&_code]:font-mono [&_code]:text-[12px] [&_code]:bg-panel [&_code]:px-1"
      v-html="renderedContent"
    ></div>

    <!-- Navigation -->
    <div class="border-t border-border-light px-4 py-2 flex justify-between">
      <button
        :disabled="!canPrev"
        @click="emit('update:currentStep', currentStep - 1)"
        class="text-[12px] uppercase tracking-wider text-text-muted
               hover:text-text-main disabled:opacity-30 disabled:cursor-not-allowed"
      >
        &larr; 上一步
      </button>
      <span class="font-mono text-[11px] text-text-muted">
        {{ currentStep + 1 }} / {{ steps.length }}
      </span>
      <button
        :disabled="!canNext"
        @click="emit('update:currentStep', currentStep + 1)"
        class="text-[12px] uppercase tracking-wider text-text-muted
               hover:text-text-main disabled:opacity-30 disabled:cursor-not-allowed"
      >
        下一步 &rarr;
      </button>
    </div>
  </div>
</template>
