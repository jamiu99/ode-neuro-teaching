<script setup lang="ts">
import { ref, watch, onMounted } from 'vue'
import Plotly from 'plotly.js-dist-min'
import type { SolveResult } from '../../solver'

const props = defineProps<{
  data: SolveResult | null
  labels?: string[]
}>()

const chartRef = ref<HTMLDivElement>()

const lineStyles = [
  { color: '#000000', dash: 'solid' },
  { color: '#888888', dash: 'dash' },
  { color: '#BBBBBB', dash: 'dot' },
  { color: '#555555', dash: 'dashdot' },
]

function render() {
  if (!chartRef.value || !props.data) return

  const { t, y } = props.data
  const labels = props.labels || y.map((_, i) => `var ${i}`)

  const traces = y.map((series, i) => ({
    x: t,
    y: series,
    type: 'scatter' as const,
    mode: 'lines' as const,
    name: labels[i],
    line: {
      color: lineStyles[i % lineStyles.length].color,
      dash: lineStyles[i % lineStyles.length].dash,
      width: i === 0 ? 2 : 1.5,
    },
  }))

  const layout = {
    margin: { t: 8, r: 16, b: 40, l: 50 },
    xaxis: {
      title: { text: 't', font: { size: 12, color: '#666666' } },
      gridcolor: '#EEEEEE',
      linecolor: '#000000',
      linewidth: 1,
      tickfont: { size: 11, color: '#666666', family: 'SFMono-Regular, Consolas, monospace' },
    },
    yaxis: {
      gridcolor: '#EEEEEE',
      linecolor: '#000000',
      linewidth: 1,
      tickfont: { size: 11, color: '#666666', family: 'SFMono-Regular, Consolas, monospace' },
    },
    plot_bgcolor: '#FFFFFF',
    paper_bgcolor: '#FFFFFF',
    showlegend: labels.length > 1,
    legend: {
      font: { size: 11, color: '#666666' },
      bgcolor: 'transparent',
    },
    font: { family: '-apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif' },
  }

  Plotly.react(chartRef.value, traces, layout, {
    responsive: true,
    displayModeBar: true,
    modeBarButtonsToRemove: [
      'sendDataToCloud', 'lasso2d', 'select2d',
      'hoverCompareCartesian', 'hoverClosestCartesian', 'toImage',
    ],
    modeBarButtonsToAdd: [],
    displaylogo: false,
  })
}

onMounted(render)
watch(() => props.data, render, { deep: true })
</script>

<template>
  <div ref="chartRef" data-plotly-chart class="w-full h-full min-h-[200px]"></div>
</template>
