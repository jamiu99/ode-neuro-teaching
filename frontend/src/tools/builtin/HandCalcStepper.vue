<script setup lang="ts">
import { ref, computed } from 'vue'

type Method = 'euler' | 'improved-euler' | 'rk4'

const methods: Array<{ id: Method; label: string; description: string }> = [
  { id: 'euler', label: '前向欧拉', description: 'yₙ₊₁ = yₙ + hf(tₙ, yₙ)' },
  { id: 'improved-euler', label: '改进欧拉（Heun）', description: 'yₙ₊₁ = yₙ + h/2 [f(tₙ,yₙ) + f(tₙ₊₁, ŷₙ₊₁)]' },
  { id: 'rk4', label: 'RK4', description: 'yₙ₊₁ = yₙ + h/6 (k₁+2k₂+2k₃+k₄)' },
]

const selected = ref<Method>('euler')
const h = ref(0.5)
const stepsCount = ref(4)
const y0 = ref(1)

const f = (_t: number, y: number) => -y

function format(v: number) {
  return v.toFixed(6)
}

const computation = computed(() => {
  const result: Array<{
    n: number
    t: number
    y: number
    exact: number
    error: number
    details: string[]
  }> = []

  let y = y0.value
  result.push({
    n: 0, t: 0, y, exact: Math.exp(0) * y0.value, error: 0,
    details: [`y₀ = ${format(y)}`],
  })

  for (let n = 0; n < stepsCount.value; n++) {
    const t = n * h.value
    const details: string[] = []

    if (selected.value === 'euler') {
      const fVal = f(t, y)
      details.push(`f(${format(t)}, ${format(y)}) = ${format(fVal)}`)
      const yNew = y + h.value * fVal
      details.push(`y${n + 1} = ${format(y)} + ${format(h.value)} × ${format(fVal)} = ${format(yNew)}`)
      y = yNew
    } else if (selected.value === 'improved-euler') {
      const f1 = f(t, y)
      details.push(`f(tₙ, yₙ) = f(${format(t)}, ${format(y)}) = ${format(f1)}`)
      const yPredict = y + h.value * f1
      details.push(`ŷₙ₊₁ = ${format(y)} + ${format(h.value)} × ${format(f1)} = ${format(yPredict)}`)
      const f2 = f(t + h.value, yPredict)
      details.push(`f(tₙ₊₁, ŷₙ₊₁) = f(${format(t + h.value)}, ${format(yPredict)}) = ${format(f2)}`)
      const yNew = y + (h.value / 2) * (f1 + f2)
      details.push(`yₙ₊₁ = ${format(y)} + ${format(h.value / 2)} × (${format(f1)} + ${format(f2)}) = ${format(yNew)}`)
      y = yNew
    } else {
      const k1 = f(t, y)
      details.push(`k₁ = f(${format(t)}, ${format(y)}) = ${format(k1)}`)
      const k2 = f(t + h.value / 2, y + (h.value / 2) * k1)
      details.push(`k₂ = f(${format(t + h.value / 2)}, ${format(y + (h.value / 2) * k1)}) = ${format(k2)}`)
      const k3 = f(t + h.value / 2, y + (h.value / 2) * k2)
      details.push(`k₃ = f(${format(t + h.value / 2)}, ${format(y + (h.value / 2) * k2)}) = ${format(k3)}`)
      const k4 = f(t + h.value, y + h.value * k3)
      details.push(`k₄ = f(${format(t + h.value)}, ${format(y + h.value * k3)}) = ${format(k4)}`)
      const yNew = y + (h.value / 6) * (k1 + 2 * k2 + 2 * k3 + k4)
      details.push(`yₙ₊₁ = ${format(y)} + ${format(h.value / 6)} × (${format(k1)} + 2×${format(k2)} + 2×${format(k3)} + ${format(k4)}) = ${format(yNew)}`)
      y = yNew
    }

    const tNew = (n + 1) * h.value
    const exact = Math.exp(-tNew) * y0.value
    result.push({
      n: n + 1, t: tNew, y, exact, error: Math.abs(y - exact), details,
    })
  }
  return result
})
</script>

<template>
  <div>
    <p class="text-[12px] text-text-muted mb-3">
      展示 y' = -y 的逐步手算过程（适合交作业前验算）
    </p>

    <!-- Method -->
    <div class="flex flex-wrap gap-1 mb-3">
      <button v-for="m in methods" :key="m.id" @click="selected = m.id"
        :class="['text-[11px] px-2 py-0.5 border', selected === m.id ? 'bg-text-main text-white border-text-main' : 'text-text-muted border-border-light hover:border-border-dark']">
        {{ m.label }}
      </button>
    </div>
    <p class="text-[11px] font-mono text-text-muted mb-3">{{ methods.find(m => m.id === selected)?.description }}</p>

    <!-- Params -->
    <div class="flex gap-4 mb-4 flex-wrap">
      <div class="flex items-center gap-1">
        <span class="text-[11px] text-text-muted">h =</span>
        <input v-model.number="h" type="number" step="0.1" min="0.01"
          class="w-16 border border-border-light px-2 py-1 text-[12px] font-mono text-text-main bg-base outline-none focus:border-border-dark text-center" />
      </div>
      <div class="flex items-center gap-1">
        <span class="text-[11px] text-text-muted">步数 =</span>
        <input v-model.number="stepsCount" type="number" min="1" max="20"
          class="w-14 border border-border-light px-2 py-1 text-[12px] font-mono text-text-main bg-base outline-none focus:border-border-dark text-center" />
      </div>
      <div class="flex items-center gap-1">
        <span class="text-[11px] text-text-muted">y₀ =</span>
        <input v-model.number="y0" type="number" step="0.1"
          class="w-16 border border-border-light px-2 py-1 text-[12px] font-mono text-text-main bg-base outline-none focus:border-border-dark text-center" />
      </div>
    </div>

    <!-- Step-by-step -->
    <div class="space-y-3">
      <div v-for="step in computation" :key="step.n" class="border border-border-light">
        <div class="flex items-center gap-3 px-3 py-1.5 bg-panel border-b border-border-light">
          <span class="text-[11px] font-mono font-semibold text-text-main">n = {{ step.n }}</span>
          <span class="text-[11px] font-mono text-text-muted">t = {{ format(step.t) }}</span>
          <span class="text-[11px] font-mono text-text-main">y = {{ format(step.y) }}</span>
          <span class="text-[11px] font-mono text-text-muted ml-auto">精确值 {{ format(step.exact) }}</span>
          <span v-if="step.error > 0" class="text-[11px] font-mono" :class="step.error < 0.01 ? 'text-text-muted' : 'text-error'">
            误差 {{ step.error.toExponential(2) }}
          </span>
        </div>
        <div v-if="step.details.length > 1" class="px-3 py-2">
          <div v-for="(line, i) in step.details" :key="i" class="text-[11px] font-mono text-text-muted leading-relaxed">
            {{ line }}
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
