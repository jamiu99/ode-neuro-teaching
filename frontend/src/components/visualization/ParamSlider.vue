<script setup lang="ts">
const props = defineProps<{
  label: string
  modelValue: number
  min: number
  max: number
  step: number
}>()

const emit = defineEmits<{
  'update:modelValue': [value: number]
}>()

function onInput(e: Event) {
  const val = parseFloat((e.target as HTMLInputElement).value)
  emit('update:modelValue', val)
}
</script>

<template>
  <div class="flex items-center gap-3 py-1">
    <label class="text-text-muted text-[13px] w-12 shrink-0 text-right">{{ label }}</label>
    <input
      type="range"
      :min="min"
      :max="max"
      :step="step"
      :value="modelValue"
      @input="onInput"
      class="flex-1 h-[2px] appearance-none bg-border-light outline-none cursor-pointer
             [&::-webkit-slider-thumb]:appearance-none
             [&::-webkit-slider-thumb]:w-4
             [&::-webkit-slider-thumb]:h-4
             [&::-webkit-slider-thumb]:rounded-full
             [&::-webkit-slider-thumb]:bg-text-main
             [&::-webkit-slider-thumb]:cursor-pointer"
    />
    <span class="font-mono text-[13px] text-text-main w-14 text-right tabular-nums">
      {{ modelValue.toFixed(2) }}
    </span>
  </div>
</template>
