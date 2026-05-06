<script setup lang="ts">
import { ref, computed } from 'vue'

const a = ref(-1)
const b = ref(0)
const c = ref(0)
const d = ref(-2)

const tr = computed(() => a.value + d.value)
const det = computed(() => a.value * d.value - b.value * c.value)
const disc = computed(() => tr.value * tr.value - 4 * det.value)

const canvasRef = ref<HTMLCanvasElement | null>(null)

const regions = [
  { name: '稳定结点', color: '#e8f5e9' },
  { name: '稳定焦点', color: '#e3f2fd' },
  { name: '中心', color: '#fff3e0' },
  { name: '不稳定焦点', color: '#fce4ec' },
  { name: '不稳定结点', color: '#ffebee' },
  { name: '鞍点', color: '#f3e5f5' },
]

import { watch } from 'vue'

watch([a, b, c, d, canvasRef], () => {
  const canvas = canvasRef.value
  if (!canvas) return

  const ctx = canvas.getContext('2d')!
  const dpr = 2
  const w = canvas.offsetWidth
  const h = canvas.offsetHeight
  canvas.width = w * dpr
  canvas.height = h * dpr
  ctx.scale(dpr, dpr)

  const pad = 30
  const pw = w - 2 * pad
  const ph = h - 2 * pad

  const trRange = 8
  const detRange = 8

  function toX(trVal: number) { return pad + ((trVal + trRange) / (2 * trRange)) * pw }
  function toY(detVal: number) { return pad + ((detRange - detVal) / (2 * detRange)) * ph }

  // Fill regions
  for (let px = 0; px < pw; px++) {
    for (let py = 0; py < ph; py++) {
      const trVal = ((px / pw) * 2 - 1) * trRange
      const detVal = ((1 - py / ph) * 2 - 1) * detRange
      const discVal = trVal * trVal - 4 * detVal

      if (detVal < 0) {
        ctx.fillStyle = '#f3e5f5'
      } else if (discVal < 0) {
        if (trVal < 0) ctx.fillStyle = '#e3f2fd'
        else if (trVal > 0) ctx.fillStyle = '#fce4ec'
        else ctx.fillStyle = '#fff3e0'
      } else {
        if (trVal < 0) ctx.fillStyle = '#e8f5e9'
        else if (trVal > 0) ctx.fillStyle = '#ffebee'
        else ctx.fillStyle = '#fff3e0'
      }
      ctx.fillRect(pad + px, pad + py, 1, 1)
    }
  }

  // Parabola: det = tr^2/4
  ctx.strokeStyle = '#111111'
  ctx.lineWidth = 1.5
  ctx.beginPath()
  for (let trVal = -trRange; trVal <= trRange; trVal += 0.05) {
    const detVal = trVal * trVal / 4
    if (detVal > detRange) continue
    const sx = toX(trVal)
    const sy = toY(detVal)
    if (trVal === -trRange) ctx.moveTo(sx, sy)
    else ctx.lineTo(sx, sy)
  }
  ctx.stroke()

  // det=0 line
  ctx.strokeStyle = '#111111'
  ctx.lineWidth = 1
  const y0Line = toY(0)
  ctx.beginPath(); ctx.moveTo(pad, y0Line); ctx.lineTo(pad + pw, y0Line); ctx.stroke()

  // tr=0 line
  ctx.setLineDash([4, 4])
  const x0Line = toX(0)
  ctx.beginPath(); ctx.moveTo(x0Line, pad); ctx.lineTo(x0Line, pad + ph); ctx.stroke()
  ctx.setLineDash([])

  // Axes
  ctx.strokeStyle = '#666666'
  ctx.lineWidth = 0.5
  ctx.beginPath()
  ctx.moveTo(pad, pad + ph); ctx.lineTo(pad + pw, pad + ph)
  ctx.moveTo(pad, pad); ctx.lineTo(pad, pad + ph)
  ctx.stroke()

  // Labels
  ctx.fillStyle = '#666666'
  ctx.font = '11px SFMono-Regular, Consolas, monospace'
  ctx.textAlign = 'center'
  ctx.fillText('tr(A)', pad + pw / 2, h - 5)
  ctx.save()
  ctx.translate(10, pad + ph / 2)
  ctx.rotate(-Math.PI / 2)
  ctx.fillText('det(A)', 0, 0)
  ctx.restore()

  // Region labels
  ctx.font = '10px -apple-system, sans-serif'
  ctx.fillStyle = '#333333'
  ctx.textAlign = 'center'
  ctx.fillText('稳定结点', toX(-trRange * 0.6), toY(detRange * 0.3))
  ctx.fillText('稳定焦点', toX(-trRange * 0.3), toY(detRange * 0.7))
  ctx.fillText('中心', toX(0), toY(detRange * 0.8))
  ctx.fillText('不稳定焦点', toX(trRange * 0.3), toY(detRange * 0.7))
  ctx.fillText('不稳定结点', toX(trRange * 0.6), toY(detRange * 0.3))
  ctx.fillText('鞍点', toX(0), toY(-detRange * 0.5))

  // Current point
  const cx = toX(tr.value)
  const cy = toY(det.value)
  if (cx >= pad && cx <= pad + pw && cy >= pad && cy <= pad + ph) {
    ctx.fillStyle = '#111111'
    ctx.beginPath(); ctx.arc(cx, cy, 6, 0, Math.PI * 2); ctx.fill()
    ctx.fillStyle = '#FFFFFF'
    ctx.beginPath(); ctx.arc(cx, cy, 3, 0, Math.PI * 2); ctx.fill()
  }
}, { flush: 'post', immediate: true })

const currentClassification = computed(() => {
  const d = det.value
  const t = tr.value
  if (d < 0) return '鞍点'
  if (d === 0) return '退化'
  if (disc.value < 0) {
    if (t < 0) return '稳定焦点'
    if (t > 0) return '不稳定焦点'
    return '中心'
  }
  if (t < 0) return '稳定结点'
  if (t > 0) return '不稳定结点'
  return '临界'
})
</script>

<template>
  <div>
    <p class="text-[12px] text-text-muted mb-3">
      调整 2×2 矩阵，观察 (tr, det) 平面上平衡点分类的位置
    </p>

    <!-- Matrix -->
    <div class="flex items-start gap-6 mb-4">
      <div>
        <div class="text-[10px] font-mono text-text-muted uppercase mb-1">系数矩阵</div>
        <div class="flex gap-1 mb-1">
          <input v-model.number="a" type="number" step="0.1"
            class="w-14 border border-border-light px-1 py-1 text-[12px] font-mono text-text-main bg-base outline-none focus:border-border-dark text-center" />
          <input v-model.number="b" type="number" step="0.1"
            class="w-14 border border-border-light px-1 py-1 text-[12px] font-mono text-text-main bg-base outline-none focus:border-border-dark text-center" />
        </div>
        <div class="flex gap-1">
          <input v-model.number="c" type="number" step="0.1"
            class="w-14 border border-border-light px-1 py-1 text-[12px] font-mono text-text-main bg-base outline-none focus:border-border-dark text-center" />
          <input v-model.number="d" type="number" step="0.1"
            class="w-14 border border-border-light px-1 py-1 text-[12px] font-mono text-text-main bg-base outline-none focus:border-border-dark text-center" />
        </div>
      </div>
      <div class="text-[12px] space-y-1">
        <div><span class="text-text-muted">tr =</span> <span class="font-mono text-text-main">{{ tr.toFixed(2) }}</span></div>
        <div><span class="text-text-muted">det =</span> <span class="font-mono text-text-main">{{ det.toFixed(2) }}</span></div>
        <div><span class="text-text-muted">类型:</span> <span class="font-mono text-text-main font-semibold">{{ currentClassification }}</span></div>
      </div>
    </div>

    <!-- Classification diagram -->
    <div class="border border-border-light">
      <canvas ref="canvasRef" class="w-full" style="height: 280px;"></canvas>
    </div>

    <!-- Legend -->
    <div class="flex flex-wrap gap-2 mt-3">
      <div v-for="r in regions" :key="r.name" class="flex items-center gap-1">
        <div class="w-3 h-3 border border-border-light" :style="{ background: r.color }"></div>
        <span class="text-[10px] text-text-muted">{{ r.name }}</span>
      </div>
    </div>
  </div>
</template>
