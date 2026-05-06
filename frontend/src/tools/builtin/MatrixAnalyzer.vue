<script setup lang="ts">
import { ref, computed } from 'vue'

const size = ref(2)
const matrix = ref<number[][]>([[0, 0], [0, 0]])

function updateSize(n: number) {
  size.value = n
  matrix.value = Array.from({ length: n }, () => Array(n).fill(0))
}

const det = computed(() => {
  const m = matrix.value
  if (size.value === 2) return m[0][0] * m[1][1] - m[0][1] * m[1][0]
  if (size.value === 3) {
    return (
      m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) -
      m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) +
      m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0])
    )
  }
  return NaN
})

const trace = computed(() => {
  let s = 0
  for (let i = 0; i < size.value; i++) s += matrix.value[i][i]
  return s
})

const eigenvalues = computed(() => {
  if (size.value === 2) {
    const tr = trace.value
    const d = det.value
    const disc = tr * tr - 4 * d
    if (disc >= 0) {
      return [
        (tr + Math.sqrt(disc)) / 2,
        (tr - Math.sqrt(disc)) / 2,
      ].map(v => v.toFixed(4))
    }
    const re = (tr / 2).toFixed(4)
    const im = (Math.sqrt(-disc) / 2).toFixed(4)
    return [`${re} + ${im}i`, `${re} - ${im}i`]
  }
  return null
})

const stabilityType = computed(() => {
  if (size.value !== 2 || !eigenvalues.value) return null
  const tr = trace.value
  const d = det.value
  const disc = tr * tr - 4 * d

  if (d < 0) return '鞍点（不稳定）'
  if (d === 0) return '退化'
  if (disc < 0) {
    if (tr < 0) return '稳定焦点（螺旋吸引子）'
    if (tr > 0) return '不稳定焦点（螺旋排斥子）'
    return '中心（保守系统）'
  }
  if (tr < 0) return '稳定结点'
  if (tr > 0) return '不稳定结点'
  return '临界情况'
})
</script>

<template>
  <div>
    <div class="flex items-center gap-2 mb-4">
      <span class="text-[11px] font-mono text-text-muted uppercase tracking-wider">矩阵维数</span>
      <button
        v-for="n in [2, 3]" :key="n"
        @click="updateSize(n)"
        :class="[
          'px-2 py-0.5 text-[11px] font-mono border',
          size === n
            ? 'bg-text-main text-white border-text-main'
            : 'text-text-muted border-border-light hover:border-border-dark'
        ]"
      >{{ n }}×{{ n }}</button>
    </div>

    <div class="mb-4">
      <div v-for="(row, i) in matrix" :key="i" class="flex gap-1 mb-1">
        <input
          v-for="(_, j) in row" :key="j"
          v-model.number="matrix[i][j]"
          type="number" step="0.1"
          class="w-16 border border-border-light px-2 py-1 text-[12px] font-mono
                 text-text-main bg-base outline-none focus:border-border-dark text-center"
        />
      </div>
    </div>

    <div class="border-t border-border-light pt-3 space-y-2 text-[13px]">
      <div class="flex gap-4">
        <span class="text-text-muted">行列式:</span>
        <span class="font-mono text-text-main">{{ isNaN(det) ? '—' : det.toFixed(4) }}</span>
      </div>
      <div class="flex gap-4">
        <span class="text-text-muted">迹:</span>
        <span class="font-mono text-text-main">{{ trace.toFixed(4) }}</span>
      </div>
      <div v-if="eigenvalues" class="flex gap-4">
        <span class="text-text-muted">特征值:</span>
        <span class="font-mono text-text-main">{{ eigenvalues.join(', ') }}</span>
      </div>
      <div v-if="stabilityType" class="flex gap-4">
        <span class="text-text-muted">平衡点类型:</span>
        <span class="font-mono text-text-main font-semibold">{{ stabilityType }}</span>
      </div>
    </div>
  </div>
</template>
