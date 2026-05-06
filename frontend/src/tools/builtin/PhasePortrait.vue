<script setup lang="ts">
import { ref, computed, watch, shallowRef } from 'vue'
import { solve } from '../../solver/rk4'
import type { OdeFunc } from '../../solver/rk4'

const presets = [
  {
    id: 'linear-stable', label: '稳定结点',
    a: -1, b: 0, c: 0, d: -2,
    x0: 2, y0: 1,
  },
  {
    id: 'saddle', label: '鞍点',
    a: 1, b: 0, c: 0, d: -1,
    x0: 0.5, y0: 0.5,
  },
  {
    id: 'stable-spiral', label: '稳定焦点',
    a: -0.1, b: 1, c: -1, d: -0.1,
    x0: 2, y0: 0,
  },
  {
    id: 'center', label: '中心',
    a: 0, b: 1, c: -1, d: 0,
    x0: 1, y0: 0,
  },
  {
    id: 'unstable-spiral', label: '不稳定焦点',
    a: 0.1, b: 1, c: -1, d: 0.1,
    x0: 0.1, y0: 0,
  },
  {
    id: 'unstable-node', label: '不稳定结点',
    a: 1, b: 0, c: 0, d: 2,
    x0: 0.1, y0: 0.1,
  },
]

const a = ref(-0.1)
const b = ref(1)
const c = ref(-1)
const d = ref(-0.1)
const x0 = ref(2)
const y0 = ref(0)
const tEnd = ref(30)

function applyPreset(p: typeof presets[0]) {
  a.value = p.a; b.value = p.b; c.value = p.c; d.value = p.d
  x0.value = p.x0; y0.value = p.y0
}

const tr = computed(() => a.value + d.value)
const det = computed(() => a.value * d.value - b.value * c.value)
const disc = computed(() => tr.value * tr.value - 4 * det.value)

const eigenvalues = computed(() => {
  if (disc.value >= 0) {
    const l1 = (tr.value + Math.sqrt(disc.value)) / 2
    const l2 = (tr.value - Math.sqrt(disc.value)) / 2
    return { real: [l1, l2], imag: null }
  }
  const re = tr.value / 2
  const im = Math.sqrt(-disc.value) / 2
  return { real: [re, re], imag: [im, -im] }
})

const classification = computed(() => {
  const d = det.value
  const t = tr.value
  if (d < 0) return '鞍点'
  if (d === 0) return '退化（非孤立平衡点）'
  if (disc.value < 0) {
    if (t < 0) return '稳定焦点'
    if (t > 0) return '不稳定焦点'
    return '中心'
  }
  if (t < 0) return '稳定结点'
  if (t > 0) return '不稳定结点'
  return '临界情况'
})

const result = shallowRef<{ t: number[], x: number[], y: number[] } | null>(null)

watch([a, b, c, d, x0, y0, tEnd], () => {
  const A = a.value, B = b.value, C = c.value, D = d.value
  const system: OdeFunc = (_t, s) => [A * s[0] + B * s[1], C * s[0] + D * s[1]]
  const sol = solve(system, [x0.value, y0.value], 0, tEnd.value, 0.02)
  result.value = { t: sol.t, x: sol.y[0], y: sol.y[1] }
}, { immediate: true })

const canvasRef = ref<HTMLCanvasElement | null>(null)

watch([result, canvasRef], () => {
  const canvas = canvasRef.value
  const data = result.value
  if (!canvas || !data) return

  const ctx = canvas.getContext('2d')!
  const w = canvas.width = canvas.offsetWidth * 2
  const h = canvas.height = canvas.offsetHeight * 2
  ctx.scale(2, 2)

  const cw = w / 2
  const ch = h / 2

  let xMin = -3, xMax = 3, yMin = -3, yMax = 3
  for (let i = 0; i < data.x.length; i++) {
    const xi = data.x[i], yi = data.y[i]
    if (isFinite(xi) && isFinite(yi)) {
      if (Math.abs(xi) < 100) { xMin = Math.min(xMin, xi); xMax = Math.max(xMax, xi) }
      if (Math.abs(yi) < 100) { yMin = Math.min(yMin, yi); yMax = Math.max(yMax, yi) }
    }
  }
  const pad = 0.15
  const xRange = (xMax - xMin) * (1 + pad)
  const yRange = (yMax - yMin) * (1 + pad)
  const xC = (xMin + xMax) / 2
  const yC = (yMin + yMax) / 2
  const scale = Math.min(cw / xRange, ch / yRange)

  function toScreen(px: number, py: number): [number, number] {
    return [cw / 2 + (px - xC) * scale, ch / 2 - (py - yC) * scale]
  }

  ctx.fillStyle = '#FFFFFF'
  ctx.fillRect(0, 0, cw, ch)

  // axes
  ctx.strokeStyle = '#E5E5E5'
  ctx.lineWidth = 1
  const [ox1, oy1] = toScreen(0, yC - yRange)
  const [ox2, oy2] = toScreen(0, yC + yRange)
  ctx.beginPath(); ctx.moveTo(ox1, oy1); ctx.lineTo(ox2, oy2); ctx.stroke()
  const [ax1, ay1] = toScreen(xC - xRange, 0)
  const [ax2, ay2] = toScreen(xC + xRange, 0)
  ctx.beginPath(); ctx.moveTo(ax1, ay1); ctx.lineTo(ax2, ay2); ctx.stroke()

  // trajectory
  ctx.strokeStyle = '#111111'
  ctx.lineWidth = 1.5
  ctx.beginPath()
  let started = false
  for (let i = 0; i < data.x.length; i++) {
    const xi = data.x[i], yi = data.y[i]
    if (!isFinite(xi) || !isFinite(yi) || Math.abs(xi) > 100 || Math.abs(yi) > 100) break
    const [sx, sy] = toScreen(xi, yi)
    if (!started) { ctx.moveTo(sx, sy); started = true } else { ctx.lineTo(sx, sy) }
  }
  ctx.stroke()

  // start point
  if (data.x.length > 0) {
    const [sx, sy] = toScreen(data.x[0], data.y[0])
    ctx.fillStyle = '#111111'
    ctx.beginPath(); ctx.arc(sx, sy, 4, 0, Math.PI * 2); ctx.fill()
  }

  // equilibrium
  const [ex, ey] = toScreen(0, 0)
  ctx.strokeStyle = '#8B0000'
  ctx.lineWidth = 2
  ctx.beginPath(); ctx.arc(ex, ey, 5, 0, Math.PI * 2); ctx.stroke()

  // labels
  ctx.fillStyle = '#666666'
  ctx.font = '11px SFMono-Regular, Consolas, monospace'
  ctx.fillText('x', cw / 2 - 12, ch / 2 + 15)
  ctx.fillText('y', 5, ch / 2 - 5)
}, { flush: 'post' })
</script>

<template>
  <div>
    <p class="text-[12px] text-text-muted mb-3">
      dx/dt = ax + by &nbsp;&nbsp; dy/dt = cx + dy
    </p>

    <!-- Presets -->
    <div class="flex flex-wrap gap-1 mb-4">
      <button v-for="p in presets" :key="p.id" @click="applyPreset(p)"
        class="text-[11px] px-2 py-0.5 border border-border-light text-text-muted hover:text-text-main hover:border-border-dark">
        {{ p.label }}
      </button>
    </div>

    <!-- Matrix input -->
    <div class="flex items-start gap-6 mb-4">
      <div>
        <div class="text-[10px] font-mono text-text-muted uppercase tracking-wider mb-1">系数矩阵 A</div>
        <div class="flex gap-1 mb-1">
          <input v-model.number="a" type="number" step="0.1"
            class="w-16 border border-border-light px-2 py-1 text-[12px] font-mono text-text-main bg-base outline-none focus:border-border-dark text-center" />
          <input v-model.number="b" type="number" step="0.1"
            class="w-16 border border-border-light px-2 py-1 text-[12px] font-mono text-text-main bg-base outline-none focus:border-border-dark text-center" />
        </div>
        <div class="flex gap-1">
          <input v-model.number="c" type="number" step="0.1"
            class="w-16 border border-border-light px-2 py-1 text-[12px] font-mono text-text-main bg-base outline-none focus:border-border-dark text-center" />
          <input v-model.number="d" type="number" step="0.1"
            class="w-16 border border-border-light px-2 py-1 text-[12px] font-mono text-text-main bg-base outline-none focus:border-border-dark text-center" />
        </div>
      </div>
      <div>
        <div class="text-[10px] font-mono text-text-muted uppercase tracking-wider mb-1">初始条件</div>
        <div class="flex items-center gap-1 mb-1">
          <span class="text-[11px] font-mono text-text-muted w-6">x₀</span>
          <input v-model.number="x0" type="number" step="0.1"
            class="w-16 border border-border-light px-2 py-1 text-[12px] font-mono text-text-main bg-base outline-none focus:border-border-dark text-center" />
        </div>
        <div class="flex items-center gap-1">
          <span class="text-[11px] font-mono text-text-muted w-6">y₀</span>
          <input v-model.number="y0" type="number" step="0.1"
            class="w-16 border border-border-light px-2 py-1 text-[12px] font-mono text-text-main bg-base outline-none focus:border-border-dark text-center" />
        </div>
      </div>
    </div>

    <!-- Phase portrait canvas -->
    <div class="border border-border-light mb-4">
      <canvas ref="canvasRef" class="w-full" style="height: 260px;"></canvas>
    </div>

    <!-- Analysis -->
    <div class="border-t border-border-light pt-3 space-y-1.5 text-[13px]">
      <div class="flex gap-4">
        <span class="text-text-muted w-20 shrink-0">迹 tr(A):</span>
        <span class="font-mono text-text-main">{{ tr.toFixed(4) }}</span>
      </div>
      <div class="flex gap-4">
        <span class="text-text-muted w-20 shrink-0">行列式 det(A):</span>
        <span class="font-mono text-text-main">{{ det.toFixed(4) }}</span>
      </div>
      <div class="flex gap-4">
        <span class="text-text-muted w-20 shrink-0">判别式 Δ:</span>
        <span class="font-mono text-text-main">{{ disc.toFixed(4) }}</span>
      </div>
      <div class="flex gap-4">
        <span class="text-text-muted w-20 shrink-0">特征值:</span>
        <span class="font-mono text-text-main">
          <template v-if="eigenvalues.imag">
            {{ eigenvalues.real[0].toFixed(3) }} ± {{ Math.abs(eigenvalues.imag[0]).toFixed(3) }}i
          </template>
          <template v-else>
            {{ eigenvalues.real[0].toFixed(4) }}, {{ eigenvalues.real[1].toFixed(4) }}
          </template>
        </span>
      </div>
      <div class="flex gap-4">
        <span class="text-text-muted w-20 shrink-0">分类:</span>
        <span class="font-mono text-text-main font-semibold">{{ classification }}</span>
      </div>
    </div>
  </div>
</template>
