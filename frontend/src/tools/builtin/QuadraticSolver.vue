<script setup lang="ts">
import { ref, computed } from 'vue'

const a = ref(1)
const b = ref(0)
const c = ref(0)

const discriminant = computed(() => b.value * b.value - 4 * a.value * c.value)

const roots = computed(() => {
  const d = discriminant.value
  const aa = a.value
  if (aa === 0) {
    if (b.value === 0) return c.value === 0 ? '无穷多解' : '无解'
    return `x = ${(-c.value / b.value).toFixed(4)}`
  }
  if (d > 0) {
    const x1 = (-b.value + Math.sqrt(d)) / (2 * aa)
    const x2 = (-b.value - Math.sqrt(d)) / (2 * aa)
    return `x₁ = ${x1.toFixed(4)}, x₂ = ${x2.toFixed(4)}`
  }
  if (d === 0) {
    return `x = ${(-b.value / (2 * aa)).toFixed(4)}（重根）`
  }
  const re = (-b.value / (2 * aa)).toFixed(4)
  const im = (Math.sqrt(-d) / (2 * aa)).toFixed(4)
  return `x₁ = ${re} + ${im}i, x₂ = ${re} - ${im}i`
})

const rootType = computed(() => {
  if (a.value === 0) return null
  const d = discriminant.value
  if (d > 0) return '两个不等实根'
  if (d === 0) return '一个二重实根'
  return '一对共轭复根'
})
</script>

<template>
  <div>
    <p class="text-[12px] text-text-muted mb-4">
      求解 ax² + bx + c = 0，用于分析 ODE 特征方程
    </p>

    <div class="flex items-center gap-2 mb-4 flex-wrap">
      <div class="flex items-center gap-1">
        <input v-model.number="a" type="number" step="0.1"
          class="w-16 border border-border-light px-2 py-1 text-[12px] font-mono
                 text-text-main bg-base outline-none focus:border-border-dark text-center" />
        <span class="font-mono text-[13px] text-text-muted">x² +</span>
      </div>
      <div class="flex items-center gap-1">
        <input v-model.number="b" type="number" step="0.1"
          class="w-16 border border-border-light px-2 py-1 text-[12px] font-mono
                 text-text-main bg-base outline-none focus:border-border-dark text-center" />
        <span class="font-mono text-[13px] text-text-muted">x +</span>
      </div>
      <div class="flex items-center gap-1">
        <input v-model.number="c" type="number" step="0.1"
          class="w-16 border border-border-light px-2 py-1 text-[12px] font-mono
                 text-text-main bg-base outline-none focus:border-border-dark text-center" />
        <span class="font-mono text-[13px] text-text-muted">= 0</span>
      </div>
    </div>

    <div class="border-t border-border-light pt-3 space-y-2 text-[13px]">
      <div class="flex gap-4">
        <span class="text-text-muted">判别式 Δ:</span>
        <span class="font-mono text-text-main">{{ discriminant.toFixed(4) }}</span>
      </div>
      <div class="flex gap-4">
        <span class="text-text-muted">根:</span>
        <span class="font-mono text-text-main">{{ roots }}</span>
      </div>
      <div v-if="rootType" class="flex gap-4">
        <span class="text-text-muted">类型:</span>
        <span class="font-mono text-text-main">{{ rootType }}</span>
      </div>
    </div>
  </div>
</template>
