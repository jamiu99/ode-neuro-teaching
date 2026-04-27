<script setup lang="ts">
import { ref, watch, onMounted } from 'vue'
import Plotly from 'plotly.js-dist-min'
import type { SolveResult } from '../../solver'

const props = defineProps<{
  data: SolveResult | null
  labels?: [string, string, string]
}>()

const chartRef = ref<HTMLDivElement>()

function render() {
  if (!chartRef.value || !props.data || props.data.y.length < 3) return

  const { y } = props.data
  const labels = props.labels || ['x', 'y', 'z']
  const n = y[0].length

  // Depth fading: points further back in time are lighter
  const colors = y[0].map((_, i) => {
    const ratio = i / n
    const gray = Math.round(200 - ratio * 200)
    return `rgb(${gray},${gray},${gray})`
  })

  const trace = {
    x: y[0],
    y: y[1],
    z: y[2],
    type: 'scatter3d' as const,
    mode: 'lines' as const,
    line: {
      color: colors,
      width: 1.5,
    },
    name: 'Trajectory',
  }

  // Current point marker
  const lastIdx = n - 1
  const marker = {
    x: [y[0][lastIdx]],
    y: [y[1][lastIdx]],
    z: [y[2][lastIdx]],
    type: 'scatter3d' as const,
    mode: 'markers' as const,
    marker: {
      color: '#000000',
      size: 4,
    },
    name: 'Current',
    showlegend: false,
  }

  const layout = {
    margin: { t: 0, r: 0, b: 0, l: 0 },
    scene: {
      xaxis: {
        title: labels[0],
        gridcolor: '#EEEEEE',
        titlefont: { size: 11, color: '#666666' },
        tickfont: { size: 10, color: '#666666', family: 'SFMono-Regular, Consolas, monospace' },
      },
      yaxis: {
        title: labels[1],
        gridcolor: '#EEEEEE',
        titlefont: { size: 11, color: '#666666' },
        tickfont: { size: 10, color: '#666666', family: 'SFMono-Regular, Consolas, monospace' },
      },
      zaxis: {
        title: labels[2],
        gridcolor: '#EEEEEE',
        titlefont: { size: 11, color: '#666666' },
        tickfont: { size: 10, color: '#666666', family: 'SFMono-Regular, Consolas, monospace' },
      },
      bgcolor: '#FFFFFF',
    },
    paper_bgcolor: '#FFFFFF',
    showlegend: false,
  }

  Plotly.react(chartRef.value, [trace, marker], layout, {
    responsive: true,
    displayModeBar: true,
    modeBarButtonsToRemove: [
      'sendDataToCloud', 'toImage', 'hoverClosest3d',
    ],
    displaylogo: false,
  })
}

onMounted(render)
watch(() => props.data, render, { deep: true })
</script>

<template>
  <div ref="chartRef" data-plotly-chart class="w-full h-full min-h-[300px]"></div>
</template>
