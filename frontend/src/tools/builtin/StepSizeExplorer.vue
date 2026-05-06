<script setup lang="ts">
import { ref, computed } from 'vue'
import { solve } from '../../solver/rk4'
import type { OdeFunc } from '../../solver/rk4'

const method = ref<'euler' | 'rk4'>('euler')
const dtValues = ref([0.5, 0.2, 0.1, 0.05, 0.01])
const newDt = ref(0.005)

const equations = [
  { id: 'decay', label: 'y\' = -y', system: () => ((_t: number, y: number[]) => [-y[0]]) as OdeFunc, exact: (t: number) => Math.exp(-t), y0: 1, tEnd: 5 },
  { id: 'growth', label: 'y\' = y', system: () => ((_t: number, y: number[]) => [y[0]]) as OdeFunc, exact: (t: number) => Math.exp(t), y0: 1, tEnd: 3 },
  { id: 'oscillator', label: 'y\'\' = -y', system: () => ((_t: number, y: number[]) => [y[1], -y[0]]) as OdeFunc, exact: (t: number) => Math.cos(t), y0Multi: [1, 0], tEnd: 10 },
]

const selectedEq = ref(equations[0])

function addDt() {
  const v = newDt.value
  if (v > 0 && !dtValues.value.includes(v)) {
    dtValues.value.push(v)
    dtValues.value.sort((a, b) => b - a)
  }
}

function removeDt(dt: number) {
  dtValues.value = dtValues.value.filter(v => v !== dt)
}

const results = computed(() => {
  const eq = selectedEq.value
  const systemFn = eq.system()
  const y0 = 'y0Multi' in eq ? eq.y0Multi as number[] : [eq.y0 as number]

  return dtValues.value.map(dt => {
    const sol = solve(systemFn, y0, 0, eq.tEnd, dt, method.value)
    const exactVals = sol.t.map(t => eq.exact(t))
    const numVals = sol.y[0]

    let maxErr = 0
    let sumSqErr = 0
    let count = 0
    for (let i = 0; i < sol.t.length; i++) {
      const err = Math.abs(numVals[i] - exactVals[i])
      maxErr = Math.max(maxErr, err)
      sumSqErr += err * err
      count++
    }
    const rmsErr = Math.sqrt(sumSqErr / count)
    const endErr = Math.abs(numVals[numVals.length - 1] - exactVals[exactVals.length - 1])

    return { dt, maxErr, rmsErr, endErr, steps: sol.t.length - 1 }
  })
})

const convergenceOrder = computed(() => {
  const r = results.value
  if (r.length < 2) return []
  const orders: Array<{ dt1: number; dt2: number; order: number }> = []
  for (let i = 0; i < r.length - 1; i++) {
    if (r[i].maxErr > 0 && r[i + 1].maxErr > 0) {
      const order = Math.log(r[i].maxErr / r[i + 1].maxErr) / Math.log(r[i].dt / r[i + 1].dt)
      orders.push({ dt1: r[i].dt, dt2: r[i + 1].dt, order })
    }
  }
  return orders
})
</script>

<template>
  <div>
    <p class="text-[12px] text-text-muted mb-3">
      对比不同步长下数值解的误差，观察收敛阶数
    </p>

    <!-- Equation selection -->
    <div class="flex flex-wrap gap-1 mb-3">
      <button v-for="eq in equations" :key="eq.id" @click="selectedEq = eq"
        :class="['text-[11px] px-2 py-0.5 border font-mono', selectedEq.id === eq.id ? 'bg-text-main text-white border-text-main' : 'text-text-muted border-border-light hover:border-border-dark']">
        {{ eq.label }}
      </button>
    </div>

    <!-- Method -->
    <div class="flex items-center gap-2 mb-3">
      <span class="text-[11px] font-mono text-text-muted">方法:</span>
      <button @click="method = 'euler'"
        :class="['text-[11px] px-2 py-0.5 border font-mono', method === 'euler' ? 'bg-text-main text-white border-text-main' : 'text-text-muted border-border-light hover:border-border-dark']">
        Euler
      </button>
      <button @click="method = 'rk4'"
        :class="['text-[11px] px-2 py-0.5 border font-mono', method === 'rk4' ? 'bg-text-main text-white border-text-main' : 'text-text-muted border-border-light hover:border-border-dark']">
        RK4
      </button>
      <span class="text-[10px] text-text-muted ml-2">理论阶: {{ method === 'euler' ? '1' : '4' }}</span>
    </div>

    <!-- dt管理 -->
    <div class="flex items-center gap-1 mb-4">
      <input v-model.number="newDt" type="number" step="0.001" min="0.001"
        class="w-20 border border-border-light px-2 py-1 text-[12px] font-mono text-text-main bg-base outline-none focus:border-border-dark" />
      <button @click="addDt"
        class="text-[10px] border border-border-light px-1.5 py-0.5 text-text-muted hover:text-text-main hover:border-border-dark">
        + 添加 dt
      </button>
    </div>

    <!-- Results table -->
    <div class="border border-border-light overflow-x-auto mb-4">
      <table class="w-full text-[11px] font-mono">
        <thead class="bg-panel">
          <tr class="border-b border-border-light">
            <th class="text-left px-2 py-1.5 text-text-muted font-normal">dt</th>
            <th class="text-left px-2 py-1.5 text-text-muted font-normal">步数</th>
            <th class="text-left px-2 py-1.5 text-text-muted font-normal">最大误差</th>
            <th class="text-left px-2 py-1.5 text-text-muted font-normal">RMS 误差</th>
            <th class="text-left px-2 py-1.5 text-text-muted font-normal">终点误差</th>
            <th class="text-left px-2 py-1.5 text-text-muted font-normal w-6"></th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="r in results" :key="r.dt" class="border-b border-border-light hover:bg-panel">
            <td class="px-2 py-1 text-text-main">{{ r.dt }}</td>
            <td class="px-2 py-1 text-text-muted">{{ r.steps }}</td>
            <td class="px-2 py-1 text-text-main">{{ r.maxErr.toExponential(3) }}</td>
            <td class="px-2 py-1 text-text-main">{{ r.rmsErr.toExponential(3) }}</td>
            <td class="px-2 py-1 text-text-main">{{ r.endErr.toExponential(3) }}</td>
            <td class="px-2 py-1">
              <button @click="removeDt(r.dt)" class="text-text-muted hover:text-error text-[10px]">×</button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- Convergence order -->
    <div v-if="convergenceOrder.length > 0" class="border-t border-border-light pt-3">
      <div class="text-[11px] font-mono text-text-muted uppercase tracking-wider mb-2">收敛阶估计</div>
      <div v-for="(o, i) in convergenceOrder" :key="i" class="text-[12px] font-mono mb-1">
        <span class="text-text-muted">dt {{ o.dt1 }} → {{ o.dt2 }}:</span>
        <span :class="['ml-2 font-semibold', Math.abs(o.order - (method === 'euler' ? 1 : 4)) < 0.5 ? 'text-text-main' : 'text-error']">
          p ≈ {{ o.order.toFixed(2) }}
        </span>
      </div>
    </div>
  </div>
</template>
