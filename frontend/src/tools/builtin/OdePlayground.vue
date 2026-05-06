<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import { solve } from '../../solver/rk4'
import type { OdeFunc } from '../../solver/rk4'

const equations = [
  {
    id: 'logistic', label: '逻辑斯蒂方程',
    desc: 'dy/dt = ry(1 - y/K)',
    params: [
      { key: 'r', label: 'r（增长率）', default: 1, min: 0.1, max: 5, step: 0.1 },
      { key: 'K', label: 'K（承载量）', default: 10, min: 1, max: 50, step: 1 },
    ],
    y0: [0.1],
    labels: ['y'],
    tEnd: 10,
    system: (p: Record<string, number>): OdeFunc => (_t, y) => [p.r * y[0] * (1 - y[0] / p.K)],
  },
  {
    id: 'lotka-volterra', label: 'Lotka-Volterra',
    desc: 'dx/dt = αx - βxy, dy/dt = δxy - γy',
    params: [
      { key: 'alpha', label: 'α（猎物增长）', default: 1.1, min: 0.1, max: 3, step: 0.1 },
      { key: 'beta', label: 'β（捕食率）', default: 0.4, min: 0.05, max: 2, step: 0.05 },
      { key: 'delta', label: 'δ（捕食者增长）', default: 0.1, min: 0.01, max: 1, step: 0.01 },
      { key: 'gamma', label: 'γ（捕食者死亡）', default: 0.4, min: 0.1, max: 2, step: 0.1 },
    ],
    y0: [10, 5],
    labels: ['猎物 x', '捕食者 y'],
    tEnd: 50,
    system: (p: Record<string, number>): OdeFunc => (_t, y) => [
      p.alpha * y[0] - p.beta * y[0] * y[1],
      p.delta * y[0] * y[1] - p.gamma * y[1],
    ],
  },
  {
    id: 'van-der-pol', label: 'Van der Pol',
    desc: 'x\'\' - μ(1 - x²)x\' + x = 0',
    params: [
      { key: 'mu', label: 'μ（非线性阻尼）', default: 1, min: 0, max: 10, step: 0.1 },
    ],
    y0: [2, 0],
    labels: ['x', 'dx/dt'],
    tEnd: 30,
    system: (p: Record<string, number>): OdeFunc => (_t, y) => [
      y[1],
      p.mu * (1 - y[0] * y[0]) * y[1] - y[0],
    ],
  },
  {
    id: 'sir', label: 'SIR 传染病模型',
    desc: 'dS/dt = -βSI, dI/dt = βSI - γI, dR/dt = γI',
    params: [
      { key: 'beta', label: 'β（感染率）', default: 0.3, min: 0.01, max: 1, step: 0.01 },
      { key: 'gamma', label: 'γ（恢复率）', default: 0.1, min: 0.01, max: 1, step: 0.01 },
    ],
    y0: [0.99, 0.01, 0],
    labels: ['S（易感）', 'I（感染）', 'R（恢复）'],
    tEnd: 100,
    system: (p: Record<string, number>): OdeFunc => (_t, y) => [
      -p.beta * y[0] * y[1],
      p.beta * y[0] * y[1] - p.gamma * y[1],
      p.gamma * y[1],
    ],
  },
  {
    id: 'damped-oscillator', label: '阻尼振荡器',
    desc: 'x\'\' + 2ζω₀x\' + ω₀²x = 0',
    params: [
      { key: 'omega', label: 'ω₀（固有频率）', default: 2, min: 0.1, max: 10, step: 0.1 },
      { key: 'zeta', label: 'ζ（阻尼比）', default: 0.2, min: 0, max: 2, step: 0.05 },
    ],
    y0: [1, 0],
    labels: ['x', 'dx/dt'],
    tEnd: 20,
    system: (p: Record<string, number>): OdeFunc => (_t, y) => [
      y[1],
      -2 * p.zeta * p.omega * y[1] - p.omega * p.omega * y[0],
    ],
  },
]

const selected = ref(equations[0])
const params = ref<Record<string, number>>({})
const y0 = ref<number[]>([])

function selectEq(eq: typeof equations[0]) {
  selected.value = eq
  params.value = Object.fromEntries(eq.params.map(p => [p.key, p.default]))
  y0.value = [...eq.y0]
}

selectEq(equations[0])

const solResult = computed(() => {
  const eq = selected.value
  const system = eq.system(params.value)
  return solve(system, y0.value, 0, eq.tEnd, 0.01)
})

const canvasRef = ref<HTMLCanvasElement | null>(null)

watch([solResult, canvasRef], () => {
  const canvas = canvasRef.value
  const sol = solResult.value
  if (!canvas || !sol) return

  const ctx = canvas.getContext('2d')!
  const dpr = 2
  const w = canvas.offsetWidth
  const h = canvas.offsetHeight
  canvas.width = w * dpr
  canvas.height = h * dpr
  ctx.scale(dpr, dpr)

  ctx.fillStyle = '#FFFFFF'
  ctx.fillRect(0, 0, w, h)

  const pad = { top: 10, right: 10, bottom: 20, left: 40 }
  const pw = w - pad.left - pad.right
  const ph = h - pad.top - pad.bottom

  const tMax = sol.t[sol.t.length - 1]
  let yMin = Infinity, yMax = -Infinity
  for (let d = 0; d < sol.y.length; d++) {
    for (let i = 0; i < sol.y[d].length; i++) {
      const v = sol.y[d][i]
      if (isFinite(v)) { yMin = Math.min(yMin, v); yMax = Math.max(yMax, v) }
    }
  }
  const yPad = (yMax - yMin) * 0.1 || 1
  yMin -= yPad; yMax += yPad

  function toX(t: number) { return pad.left + (t / tMax) * pw }
  function toY(v: number) { return pad.top + (1 - (v - yMin) / (yMax - yMin)) * ph }

  // grid
  ctx.strokeStyle = '#E5E5E5'
  ctx.lineWidth = 0.5
  for (let i = 0; i <= 4; i++) {
    const gx = pad.left + (i / 4) * pw
    ctx.beginPath(); ctx.moveTo(gx, pad.top); ctx.lineTo(gx, pad.top + ph); ctx.stroke()
    const gy = pad.top + (i / 4) * ph
    ctx.beginPath(); ctx.moveTo(pad.left, gy); ctx.lineTo(pad.left + pw, gy); ctx.stroke()
  }

  const colors = ['#111111', '#8B0000', '#004488', '#228B22']
  for (let d = 0; d < sol.y.length; d++) {
    ctx.strokeStyle = colors[d % colors.length]
    ctx.lineWidth = 1.5
    ctx.beginPath()
    let started = false
    for (let i = 0; i < sol.t.length; i += 2) {
      const v = sol.y[d][i]
      if (!isFinite(v)) break
      const sx = toX(sol.t[i])
      const sy = toY(v)
      if (!started) { ctx.moveTo(sx, sy); started = true } else { ctx.lineTo(sx, sy) }
    }
    ctx.stroke()
  }

  // legend
  const labels = selected.value.labels
  ctx.font = '10px SFMono-Regular, Consolas, monospace'
  for (let d = 0; d < labels.length; d++) {
    ctx.fillStyle = colors[d % colors.length]
    ctx.fillRect(pad.left + 5 + d * 80, pad.top + 3, 12, 2)
    ctx.fillText(labels[d], pad.left + 20 + d * 80, pad.top + 8)
  }

  // axis labels
  ctx.fillStyle = '#666666'
  ctx.font = '10px SFMono-Regular, Consolas, monospace'
  ctx.fillText('t=0', pad.left, h - 3)
  ctx.fillText(`t=${tMax}`, w - pad.right - 30, h - 3)
  ctx.fillText(yMax.toFixed(1), 2, pad.top + 10)
  ctx.fillText(yMin.toFixed(1), 2, h - pad.bottom - 2)
}, { flush: 'post' })
</script>

<template>
  <div>
    <p class="text-[12px] text-text-muted mb-3">
      探索经典 ODE 模型，调参观察行为变化
    </p>

    <!-- Equation tabs -->
    <div class="flex flex-wrap gap-1 mb-3">
      <button v-for="eq in equations" :key="eq.id" @click="selectEq(eq)"
        :class="['text-[11px] px-2 py-0.5 border', selected.id === eq.id ? 'bg-text-main text-white border-text-main' : 'text-text-muted border-border-light hover:border-border-dark']">
        {{ eq.label }}
      </button>
    </div>

    <p class="text-[12px] font-mono text-text-muted mb-3">{{ selected.desc }}</p>

    <!-- Parameters -->
    <div class="space-y-2 mb-4">
      <div v-for="p in selected.params" :key="p.key" class="flex items-center gap-2">
        <label class="text-[11px] text-text-muted w-32 shrink-0">{{ p.label }}</label>
        <input type="range" :min="p.min" :max="p.max" :step="p.step" v-model.number="params[p.key]"
          class="flex-1 accent-text-main" />
        <span class="text-[11px] font-mono text-text-main w-12 text-right">{{ (params[p.key] ?? 0).toFixed(2) }}</span>
      </div>
    </div>

    <!-- Initial conditions -->
    <div class="flex flex-wrap gap-3 mb-4">
      <div v-for="(label, i) in selected.labels" :key="i" class="flex items-center gap-1">
        <span class="text-[11px] font-mono text-text-muted">{{ label }}(0)=</span>
        <input v-model.number="y0[i]" type="number" step="0.1"
          class="w-16 border border-border-light px-2 py-1 text-[12px] font-mono text-text-main bg-base outline-none focus:border-border-dark text-center" />
      </div>
    </div>

    <!-- Chart -->
    <div class="border border-border-light">
      <canvas ref="canvasRef" class="w-full" style="height: 220px;"></canvas>
    </div>
  </div>
</template>
