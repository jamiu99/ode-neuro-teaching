<script setup lang="ts">
import { ref, watch, onMounted, onUnmounted } from 'vue'
import * as d3 from 'd3'
import type { SolveResult } from '../../solver'

const props = defineProps<{
  data: SolveResult | null
  nullclines?: {
    v: Array<[number, number]>
    w: Array<[number, number]>
  }
  equilibria?: Array<[number, number]>
  vectorField?: (v: number, w: number) => [number, number]
  xRange?: [number, number]
  yRange?: [number, number]
  xLabel?: string
  yLabel?: string
}>()

const svgRef = ref<SVGSVGElement>()
const containerRef = ref<HTMLDivElement>()
let resizeObserver: ResizeObserver | null = null

function render() {
  if (!svgRef.value || !containerRef.value) return

  const svg = d3.select(svgRef.value)
  svg.selectAll('*').remove()

  const rect = containerRef.value.getBoundingClientRect()
  const width = rect.width || 400
  const height = rect.height || 400
  const margin = { top: 8, right: 16, bottom: 40, left: 50 }
  const w = width - margin.left - margin.right
  const h = height - margin.top - margin.bottom

  svg.attr('width', width).attr('height', height)

  const g = svg.append('g').attr('transform', `translate(${margin.left},${margin.top})`)

  const xRange = props.xRange || [-3, 3]
  const yRange = props.yRange || [-2, 4]

  const xScale = d3.scaleLinear().domain(xRange).range([0, w])
  const yScale = d3.scaleLinear().domain(yRange).range([h, 0])

  // Background grid
  g.append('g')
    .attr('transform', `translate(0,${h})`)
    .call(d3.axisBottom(xScale).ticks(8))
    .call((g) => {
      g.select('.domain').attr('stroke', '#000000')
      g.selectAll('.tick line').attr('stroke', '#EEEEEE').attr('y1', -h)
      g.selectAll('.tick text')
        .attr('fill', '#666666')
        .style('font-family', '"SFMono-Regular", Consolas, monospace')
        .style('font-size', '11px')
    })

  g.append('g')
    .call(d3.axisLeft(yScale).ticks(8))
    .call((g) => {
      g.select('.domain').attr('stroke', '#000000')
      g.selectAll('.tick line').attr('stroke', '#EEEEEE').attr('x1', w)
      g.selectAll('.tick text')
        .attr('fill', '#666666')
        .style('font-family', '"SFMono-Regular", Consolas, monospace')
        .style('font-size', '11px')
    })

  // Axis labels
  g.append('text')
    .attr('x', w / 2).attr('y', h + 35)
    .attr('text-anchor', 'middle')
    .attr('fill', '#666666').attr('font-size', '12px')
    .text(props.xLabel || 'v')

  g.append('text')
    .attr('transform', 'rotate(-90)')
    .attr('x', -h / 2).attr('y', -38)
    .attr('text-anchor', 'middle')
    .attr('fill', '#666666').attr('font-size', '12px')
    .text(props.yLabel || 'w')

  // Vector field
  if (props.vectorField) {
    const gridN = 20
    const dx = (xRange[1] - xRange[0]) / gridN
    const dy = (yRange[1] - yRange[0]) / gridN
    const arrows = g.append('g')

    for (let i = 0; i <= gridN; i++) {
      for (let j = 0; j <= gridN; j++) {
        const vv = xRange[0] + i * dx
        const ww = yRange[0] + j * dy
        const [dvdt, dwdt] = props.vectorField(vv, ww)
        const mag = Math.sqrt(dvdt * dvdt + dwdt * dwdt)
        if (mag < 1e-10) continue
        const scale = Math.min(dx * 0.4, 1.5 / Math.sqrt(mag + 0.1))
        const x1 = xScale(vv)
        const y1 = yScale(ww)
        const x2 = xScale(vv + dvdt * scale)
        const y2 = yScale(ww + dwdt * scale)

        arrows.append('line')
          .attr('x1', x1).attr('y1', y1)
          .attr('x2', x2).attr('y2', y2)
          .attr('stroke', '#DDDDDD')
          .attr('stroke-width', 0.8)
          .attr('marker-end', 'url(#arrowhead)')
      }
    }

    // Arrow marker definition
    svg.append('defs').append('marker')
      .attr('id', 'arrowhead')
      .attr('viewBox', '0 0 10 10')
      .attr('refX', 9).attr('refY', 5)
      .attr('markerWidth', 4).attr('markerHeight', 4)
      .attr('orient', 'auto')
      .append('path')
      .attr('d', 'M 0 0 L 10 5 L 0 10 z')
      .attr('fill', '#CCCCCC')
  }

  // v-nullcline
  if (props.nullclines?.v) {
    const line = d3.line<[number, number]>()
      .x((d) => xScale(d[0]))
      .y((d) => yScale(d[1]))
      .defined((d) => yScale(d[1]) >= 0 && yScale(d[1]) <= h)

    g.append('path')
      .datum(props.nullclines.v)
      .attr('d', line)
      .attr('fill', 'none')
      .attr('stroke', '#888888')
      .attr('stroke-width', 1.5)
      .attr('stroke-dasharray', '6,3')
  }

  // w-nullcline
  if (props.nullclines?.w) {
    const line = d3.line<[number, number]>()
      .x((d) => xScale(d[0]))
      .y((d) => yScale(d[1]))
      .defined((d) => yScale(d[1]) >= 0 && yScale(d[1]) <= h)

    g.append('path')
      .datum(props.nullclines.w)
      .attr('d', line)
      .attr('fill', 'none')
      .attr('stroke', '#BBBBBB')
      .attr('stroke-width', 2)
      .attr('stroke-dasharray', '2,3')
  }

  // Trajectory
  if (props.data && props.data.y.length >= 2) {
    const traj = props.data.y[0].map((_, i) => [props.data!.y[0][i], props.data!.y[1][i]] as [number, number])

    const line = d3.line<[number, number]>()
      .x((d) => xScale(d[0]))
      .y((d) => yScale(d[1]))

    g.append('path')
      .datum(traj)
      .attr('d', line)
      .attr('fill', 'none')
      .attr('stroke', '#000000')
      .attr('stroke-width', 1.5)

    // Current point (last point)
    const last = traj[traj.length - 1]
    g.append('circle')
      .attr('cx', xScale(last[0]))
      .attr('cy', yScale(last[1]))
      .attr('r', 4)
      .attr('fill', '#000000')

    // Start point
    const first = traj[0]
    g.append('circle')
      .attr('cx', xScale(first[0]))
      .attr('cy', yScale(first[1]))
      .attr('r', 3)
      .attr('fill', 'none')
      .attr('stroke', '#000000')
      .attr('stroke-width', 1.5)
  }

  // Equilibria
  if (props.equilibria) {
    props.equilibria.forEach(([v, ww]) => {
      g.append('circle')
        .attr('cx', xScale(v))
        .attr('cy', yScale(ww))
        .attr('r', 5)
        .attr('fill', 'none')
        .attr('stroke', '#000000')
        .attr('stroke-width', 2)

      g.append('circle')
        .attr('cx', xScale(v))
        .attr('cy', yScale(ww))
        .attr('r', 2)
        .attr('fill', '#000000')
    })
  }
}

onMounted(() => {
  render()
  if (containerRef.value) {
    resizeObserver = new ResizeObserver(render)
    resizeObserver.observe(containerRef.value)
  }
})

onUnmounted(() => {
  resizeObserver?.disconnect()
})

watch(
  () => [props.data, props.nullclines, props.equilibria],
  render,
  { deep: true }
)
</script>

<template>
  <div ref="containerRef" data-d3-chart class="w-full h-full min-h-[300px]">
    <svg ref="svgRef"></svg>
  </div>
</template>
