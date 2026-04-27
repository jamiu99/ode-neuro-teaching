<script setup lang="ts">
import { ref, watch, onMounted } from 'vue'
import Plotly from 'plotly.js-dist-min'
import type { OdeFunc } from '../../solver'
import { solve } from '../../solver'

const props = defineProps<{
  createSystem: (paramValue: number) => OdeFunc
  y0: number[]
  paramRange: [number, number]
  paramSteps?: number
  varIndex?: number
  currentParam?: number
  paramLabel?: string
  tEnd?: number
  dt?: number
}>()

const chartRef = ref<HTMLDivElement>()

function computeBifurcation() {
  const steps = props.paramSteps || 200
  const varIdx = props.varIndex || 0
  const tEnd = props.tEnd || 500
  const dt = props.dt || 0.05
  const [pMin, pMax] = props.paramRange
  const dp = (pMax - pMin) / steps

  const paramVals: number[] = []
  const extrema: number[] = []

  for (let i = 0; i <= steps; i++) {
    const p = pMin + i * dp
    const system = props.createSystem(p)
    const result = solve(system, props.y0, 0, tEnd, dt)
    const series = result.y[varIdx]

    // Discard transient (first 80%)
    const startIdx = Math.floor(series.length * 0.8)
    const steady = series.slice(startIdx)

    // Find local extrema
    for (let j = 1; j < steady.length - 1; j++) {
      if (
        (steady[j] > steady[j - 1] && steady[j] > steady[j + 1]) ||
        (steady[j] < steady[j - 1] && steady[j] < steady[j + 1])
      ) {
        paramVals.push(p)
        extrema.push(steady[j])
      }
    }
  }

  return { paramVals, extrema }
}

function render() {
  if (!chartRef.value) return

  const { paramVals, extrema } = computeBifurcation()
  const label = props.paramLabel || 'param'

  const traces: any[] = [
    {
      x: paramVals,
      y: extrema,
      type: 'scatter',
      mode: 'markers',
      marker: {
        color: '#000000',
        size: 0.8,
        opacity: 0.5,
      },
      name: 'Local extrema',
    },
  ]

  // Current parameter indicator line
  if (props.currentParam !== undefined) {
    traces.push({
      x: [props.currentParam, props.currentParam],
      y: [Math.min(...extrema), Math.max(...extrema)],
      type: 'scatter',
      mode: 'lines',
      line: { color: '#888888', width: 1, dash: 'dash' },
      name: `${label} = ${props.currentParam.toFixed(2)}`,
    })
  }

  const layout = {
    margin: { t: 8, r: 16, b: 40, l: 50 },
    xaxis: {
      title: { text: label, font: { size: 12, color: '#666666' } },
      gridcolor: '#EEEEEE',
      linecolor: '#000000',
      linewidth: 1,
      tickfont: { size: 11, color: '#666666', family: 'SFMono-Regular, Consolas, monospace' },
    },
    yaxis: {
      title: { text: 'Local extrema', font: { size: 12, color: '#666666' } },
      gridcolor: '#EEEEEE',
      linecolor: '#000000',
      linewidth: 1,
      tickfont: { size: 11, color: '#666666', family: 'SFMono-Regular, Consolas, monospace' },
    },
    plot_bgcolor: '#FFFFFF',
    paper_bgcolor: '#FFFFFF',
    showlegend: false,
  }

  Plotly.react(chartRef.value, traces, layout, {
    responsive: true,
    displayModeBar: false,
  })
}

onMounted(render)
watch(
  () => [props.paramRange, props.currentParam],
  render,
  { deep: true }
)
</script>

<template>
  <div ref="chartRef" data-plotly-chart class="w-full h-full min-h-[200px]"></div>
</template>
