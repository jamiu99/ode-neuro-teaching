<script setup lang="ts">
import { ref, computed } from 'vue'

const input = ref('0')
const fromUnit = ref('rad')
const toUnit = ref('deg')

const units = [
  { id: 'rad', label: '弧度 (rad)', factor: 1 },
  { id: 'deg', label: '角度 (°)', factor: Math.PI / 180 },
  { id: 'ms', label: '毫秒 (ms)', factor: 0.001 },
  { id: 's', label: '秒 (s)', factor: 1 },
  { id: 'min', label: '分钟 (min)', factor: 60 },
  { id: 'mV', label: '毫伏 (mV)', factor: 0.001 },
  { id: 'V', label: '伏特 (V)', factor: 1 },
  { id: 'uA', label: '微安 (μA)', factor: 1e-6 },
  { id: 'nA', label: '纳安 (nA)', factor: 1e-9 },
  { id: 'mA', label: '毫安 (mA)', factor: 0.001 },
  { id: 'Hz', label: '赫兹 (Hz)', factor: 1 },
  { id: 'kHz', label: '千赫 (kHz)', factor: 1000 },
  { id: 'uS', label: '微西门子 (μS)', factor: 1e-6 },
  { id: 'mS', label: '毫西门子 (mS)', factor: 0.001 },
]

const result = computed(() => {
  const val = parseFloat(input.value)
  if (isNaN(val)) return '—'
  const from = units.find(u => u.id === fromUnit.value)
  const to = units.find(u => u.id === toUnit.value)
  if (!from || !to) return '—'
  const base = val * from.factor
  return (base / to.factor).toFixed(6)
})

function swap() {
  const tmp = fromUnit.value
  fromUnit.value = toUnit.value
  toUnit.value = tmp
}
</script>

<template>
  <div>
    <p class="text-[12px] text-text-muted mb-4">
      神经科学常用单位换算
    </p>

    <div class="space-y-3">
      <div class="flex items-center gap-2">
        <input v-model="input" type="number" step="any"
          class="w-28 border border-border-light px-2 py-1 text-[12px] font-mono
                 text-text-main bg-base outline-none focus:border-border-dark" />
        <select v-model="fromUnit"
          class="border border-border-light px-2 py-1 text-[12px] text-text-main bg-base outline-none">
          <option v-for="u in units" :key="u.id" :value="u.id">{{ u.label }}</option>
        </select>
      </div>

      <div class="flex items-center gap-2">
        <button @click="swap"
          class="text-[11px] border border-border-light px-2 py-0.5 text-text-muted hover:text-text-main hover:border-border-dark">
          ↕ 交换
        </button>
      </div>

      <div class="flex items-center gap-2">
        <div class="w-28 border border-border-light px-2 py-1 text-[12px] font-mono text-text-main bg-panel">
          {{ result }}
        </div>
        <select v-model="toUnit"
          class="border border-border-light px-2 py-1 text-[12px] text-text-main bg-base outline-none">
          <option v-for="u in units" :key="u.id" :value="u.id">{{ u.label }}</option>
        </select>
      </div>
    </div>
  </div>
</template>
