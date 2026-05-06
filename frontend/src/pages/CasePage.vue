<script setup lang="ts">
import { ref, computed, watch, reactive, onMounted, onUnmounted, nextTick } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { getCaseById } from '../cases'
import { solve } from '../solver/rk4'
import type { SolveResult, SolverMethod } from '../solver/rk4'
import { renderMarkdown } from '../utils/markdown'
import TimeSeries from '../components/visualization/TimeSeries.vue'
import PhasePlane from '../components/visualization/PhasePlane.vue'
import ThreeDPhase from '../components/visualization/ThreeDPhase.vue'
import BifurcationDiagram from '../components/visualization/BifurcationDiagram.vue'
import ParamSlider from '../components/visualization/ParamSlider.vue'
import ChartBlock from '../components/visualization/ChartBlock.vue'
import ChatPanel from '../components/ai/ChatPanel.vue'
import type { ChatMessage } from '../components/ai/ChatPanel.vue'
import { useHashSync } from '../composables/useHashSync'
import {
  solveResultToCSV, downloadText, nowTag, slugify,
  sessionToMarkdown, computeSolutionStats, estimateSpikeCount,
  type SessionSnapshot,
} from '../utils/exporters'

const route = useRoute()
const router = useRouter()

const caseId = computed(() => route.params.id as string)
const caseDef = computed(() => getCaseById(caseId.value))

const caseReady = ref(false)

watch(caseId, () => {
  caseReady.value = false
  solveResult.value = null
  nextTick(() => {
    requestAnimationFrame(() => {
      requestAnimationFrame(() => { caseReady.value = true })
    })
  })
}, { immediate: true })

// AI 对话
const chatMessages = ref<ChatMessage[]>([])
const chatLoading = ref(false)

// 通用参数状态
const params = reactive<Record<string, number>>({})
const initials = reactive<Record<string, number>>({})

watch(caseDef, (def) => {
  if (!def) return
  Object.keys(params).forEach((k) => delete params[k])
  Object.keys(initials).forEach((k) => delete initials[k])
  def.params.forEach((p) => { params[p.key] = p.default })
  def.initialValues.forEach((iv) => { initials[iv.key] = iv.default })
  chatMessages.value = []
}, { immediate: true })

// 求解
const solveResult = ref<SolveResult | null>(null)
const solverMethod = ref<SolverMethod>('rk4')
/** dt 相对于案例默认值的缩放倍数，范围 [0.1, 10]，1 = 默认 */
const dtScale = ref(1)

function runSolver() {
  const def = caseDef.value
  if (!def || !caseReady.value) return
  const system = def.createSystem(params)
  const y0 = def.initialValues.map((iv) => initials[iv.key])
  const dt = def.solveConfig.dt * dtScale.value
  solveResult.value = solve(system, y0, 0, def.solveConfig.tEnd, dt, solverMethod.value)
}

// 求解器切换或 dt 变化都触发重跑
watch([solverMethod, dtScale], runSolver)

const nullclines = computed(() => {
  const def = caseDef.value
  if (!def?.computeNullclines || !def.visualization.phasePlane) return undefined
  return def.computeNullclines(params, def.visualization.phasePlane.xRange, 200)
})

const equilibria = computed(() => {
  const def = caseDef.value
  if (!def?.computeEquilibria) return undefined
  return def.computeEquilibria(params)
})

const vectorField = computed(() => {
  const def = caseDef.value
  if (!def?.visualization.phasePlane?.vectorField) return undefined
  const system = def.createSystem(params)
  return (v: number, w: number) => system(0, [v, w]) as [number, number]
})

/**
 * 分岔扫描用的单参数 createSystem 工厂。
 * 锁定其它参数为当前值，只让 bifurcation.paramKey 随扫描变化。
 */
const bifurcationSystemFactory = computed(() => {
  const def = caseDef.value
  const cfg = def?.visualization.bifurcation
  if (!def || !cfg) return null
  const fixed = { ...params }
  return (value: number) => {
    const p = { ...fixed, [cfg.paramKey]: value }
    return def.createSystem(p)
  }
})

const bifurcationY0 = computed(() => {
  const def = caseDef.value
  if (!def) return []
  return def.initialValues.map((iv) => initials[iv.key])
})

const bifurcationCurrentParam = computed(() => {
  const def = caseDef.value
  const cfg = def?.visualization.bifurcation
  if (!cfg) return undefined
  return params[cfg.paramKey]
})

watch([params, initials, caseReady], () => { runSolver() }, { deep: true, immediate: true })

// 渲染导学 Markdown
function renderStep(content: string): string {
  return renderMarkdown(content)
}

// 重置为默认参数
function reset() {
  const def = caseDef.value
  if (!def) return
  def.params.forEach((p) => { params[p.key] = p.default })
  def.initialValues.forEach((iv) => { initials[iv.key] = iv.default })
  activePresetId.value = null
}

// 当前激活的预设（用于 UI 高亮）
const activePresetId = ref<string | null>(null)

// 仅应用参数，不更新 activePresetId（供 hash 初始化使用）
function applyPresetSilently(presetId: string) {
  const def = caseDef.value
  if (!def?.presets) return
  const preset = def.presets.find((p) => p.id === presetId)
  if (!preset) return
  def.params.forEach((p) => { params[p.key] = preset.params[p.key] ?? p.default })
  def.initialValues.forEach((iv) => {
    initials[iv.key] = preset.initials?.[iv.key] ?? iv.default
  })
}

// 套用预设：在默认参数基础上应用预设指定的差异（用户点击徽章）
function applyPreset(presetId: string) {
  applyPresetSilently(presetId)
  activePresetId.value = presetId
}

// URL hash 双向同步
const hashSync = useHashSync({
  params,
  initials,
  getParamDefaults: () => {
    const out: Record<string, number> = {}
    caseDef.value?.params.forEach((p) => { out[p.key] = p.default })
    return out
  },
  getInitialDefaults: () => {
    const out: Record<string, number> = {}
    caseDef.value?.initialValues.forEach((iv) => { out[iv.key] = iv.default })
    return out
  },
  activePresetId,
  applyPresetSilently,
})

// 分享按钮状态
const shareCopied = ref(false)
async function onShare() {
  const ok = await hashSync.copyShareLink()
  if (ok) {
    shareCopied.value = true
    setTimeout(() => { shareCopied.value = false }, 1500)
  }
}

// 导出当前轨迹为 CSV
function onExportCSV() {
  if (!solveResult.value || !caseDef.value) return
  const csv = solveResultToCSV(solveResult.value, caseDef.value.visualization.timeSeriesLabels)
  const fname = `${slugify(caseDef.value.id)}-${nowTag()}.csv`
  downloadText(csv, fname, 'text/csv;charset=utf-8')
}

// 学生反思笔记
const notes = ref('')
watch(caseId, () => { notes.value = '' })

// 导出完整会话为 markdown
function onExportSession() {
  if (!caseDef.value || !solveResult.value) return
  const labels = caseDef.value.visualization.timeSeriesLabels
  const stats = computeSolutionStats(solveResult.value, labels)
  const spikeCount = estimateSpikeCount(solveResult.value)
  const activePreset = activePresetId.value
  const presetDef = activePreset
    ? caseDef.value.presets?.find((p) => p.id === activePreset)
    : undefined

  const snapshot: SessionSnapshot = {
    caseId: caseDef.value.id,
    caseTitle: caseDef.value.title,
    caseYear: caseDef.value.year,
    caseDimension: caseDef.value.dimension,
    solverMethod: solverMethod.value,
    solverDt: caseDef.value.solveConfig.dt * dtScale.value,
    params: { ...params },
    initials: { ...initials },
    activePreset,
    activePresetLabel: presetDef?.label,
    solutionStats: stats,
    spikeCount,
    chat: chatMessages.value.map((m) => ({ role: m.role, content: m.content })),
    notes: notes.value,
    shareUrl: location.href,
  }

  const md = sessionToMarkdown(snapshot)
  const fname = `${slugify(caseDef.value.id)}-session-${nowTag()}.md`
  downloadText(md, fname, 'text/markdown;charset=utf-8')
}

// 导出所有图表为 PNG（用 Plotly 原生能力，非 Plotly 图表要手工实现）
async function onExportPNG() {
  if (!caseDef.value) return
  // 动态 import plotly 避免循环依赖
  const Plotly = (await import('plotly.js-dist-min')).default
  const slug = slugify(caseDef.value.id)
  const tag = nowTag()

  // 找到页面上所有 Plotly 容器（TimeSeries 与 ThreeDPhase）
  const nodes = document.querySelectorAll<HTMLDivElement>('[data-plotly-chart]')
  let idx = 0
  for (const node of nodes) {
    try {
      await Plotly.downloadImage(node, {
        format: 'png',
        filename: `${slug}-chart-${++idx}-${tag}`,
        height: 600,
        width: 1000,
      })
    } catch {
      // 容器可能还没初始化，跳过
    }
  }

  // D3 相平面：直接导 SVG
  const svgs = document.querySelectorAll<SVGSVGElement>('[data-d3-chart] svg')
  for (const svg of svgs) {
    const source = new XMLSerializer().serializeToString(svg)
    const blob = new Blob([source], { type: 'image/svg+xml;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${slug}-phase-${++idx}-${tag}.svg`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  }
}

// 当用户手动拖滑块后，清掉 active preset（因为参数已经不再等于那个预设）
watch(params, () => {
  if (!activePresetId.value) return
  const def = caseDef.value
  const preset = def?.presets?.find((p) => p.id === activePresetId.value)
  if (!preset) return
  const matches = def!.params.every((p) => {
    const expected = preset.params[p.key] ?? p.default
    return Math.abs((params[p.key] ?? 0) - expected) < 1e-9
  })
  if (!matches) activePresetId.value = null
}, { deep: true })

// AI 对话
async function onChatSend(message: string) {
  chatMessages.value.push({ role: 'user', content: message })
  chatLoading.value = true
  try {
    const res = await fetch('/api/ai/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        messages: chatMessages.value,
        context: {
          case_id: caseId.value,
          current_step: 0,
          parameters: { ...params },
        },
      }),
    })
    if (!res.ok) throw new Error()
    const data = await res.json()
    chatMessages.value.push({ role: 'assistant', content: data.reply })
  } catch {
    chatMessages.value.push({
      role: 'assistant',
      content: 'AI 服务暂时不可用，请检查后端是否已启动。',
    })
  } finally {
    chatLoading.value = false
  }
}

/**
 * 文本区域的点击代理——处理 Markdown 渲染里嵌入的两类自定义元素：
 *   <a class="case-ref" data-case-ref="xxx">   跨章跳转
 *   <button class="ask-btn" data-ask-query="…"> 问 AI
 * 用事件代理避免给每个嵌入元素都挂监听器。
 */
function onContentClick(evt: MouseEvent) {
  const target = evt.target as HTMLElement
  if (!target) return

  // 问 AI 按钮
  const askBtn = target.closest<HTMLElement>('button.ask-btn')
  if (askBtn) {
    evt.preventDefault()
    const query = askBtn.dataset.askQuery || ''
    if (query) {
      // 直接把问题发给 AI，而不是塞进输入框——学生点了就等回复
      onChatSend(query)
    }
    return
  }

  // 跨章跳转
  const refA = target.closest<HTMLElement>('a.case-ref')
  if (refA) {
    evt.preventDefault()
    const refId = refA.dataset.caseRef
    if (refId) {
      router.push(`/case/${refId}`)
    }
  }
}

/** 前置 / 后继 / 相关 案例信息，用于顶部导航条 */
const prevCase = computed(() => {
  const id = caseDef.value?.relatedCases?.prev
  return id ? getCaseById(id) : undefined
})
const nextCase = computed(() => {
  const id = caseDef.value?.relatedCases?.next
  return id ? getCaseById(id) : undefined
})
const seeAlsoCases = computed(() => {
  const ids = caseDef.value?.relatedCases?.seeAlso ?? []
  return ids.map((id) => getCaseById(id)).filter((c): c is NonNullable<typeof c> => !!c)
})

// 参数面板展开
const showExtraParams = ref(false)
const mainParams = computed(() => caseDef.value?.params.slice(0, 4) ?? [])
const extraParams = computed(() => caseDef.value?.params.slice(4) ?? [])

// 弹窗状态
const expandedChart = ref<string | null>(null)

// ESC 关闭弹窗
function onKeydown(e: KeyboardEvent) {
  if (e.key === 'Escape') expandedChart.value = null
}
onMounted(() => window.addEventListener('keydown', onKeydown))
onUnmounted(() => window.removeEventListener('keydown', onKeydown))
</script>

<template>
  <div class="h-full flex flex-col" v-if="caseDef">
    <!-- Loading -->
    <div v-if="!caseReady" class="flex-1 flex items-center justify-center">
      <div class="text-center">
        <div class="inline-block w-5 h-5 border-2 border-border-light border-t-text-main animate-spin mb-3"></div>
        <p class="text-[12px] text-text-muted font-mono">正在加载 {{ caseDef.title }} ...</p>
      </div>
    </div>

    <template v-else>
    <!-- 顶栏 -->
    <header class="border-b border-border-dark px-4 py-2 flex items-center gap-4 shrink-0">
      <button
        @click="router.push('/')"
        class="text-[12px] text-text-muted hover:text-text-main uppercase tracking-wider"
      >
        &larr; 返回
      </button>
      <div class="h-4 w-[1px] bg-border-light"></div>
      <span class="text-[14px] font-semibold text-text-main tracking-[0.5px]">
        {{ caseDef.title }}
      </span>
      <span class="font-mono text-[11px] text-text-muted">{{ caseDef.year }}</span>
      <span class="bg-text-main text-white px-1.5 py-0.5 text-[10px] font-mono tracking-wider">
        {{ caseDef.dimension }}
      </span>
    </header>

    <!-- 两栏布局：左文档 + 右AI -->
    <div class="flex flex-1 overflow-hidden">

      <!-- ====== 左栏：交互式文档 ====== -->
      <div class="flex-1 overflow-y-auto">
        <div class="max-w-3xl mx-auto px-8 py-6">

          <!-- 封面图 -->
          <div v-if="caseDef.coverImage" class="mb-6 overflow-hidden" style="max-height: 300px">
            <img
              :src="caseDef.coverImage"
              :alt="caseDef.title"
              class="w-full object-cover object-center"
              loading="lazy"
            />
          </div>

          <!-- 跨章导航条：给学生一个 \"在时间线上的位置感\" -->
          <div
            v-if="prevCase || nextCase || seeAlsoCases.length > 0"
            class="mb-6 border border-border-light bg-panel"
          >
            <div class="flex items-stretch divide-x divide-border-light text-[12px]">
              <!-- 前置 -->
              <button
                v-if="prevCase"
                @click="router.push(`/case/${prevCase.id}`)"
                class="flex-1 text-left px-3 py-2 hover:bg-base transition-colors"
                :title="'回顾前置案例：' + prevCase.title"
              >
                <div class="text-[10px] text-text-muted uppercase tracking-wider mb-0.5">
                  ← 前置案例（{{ prevCase.year }}）
                </div>
                <div class="text-text-main font-semibold truncate">{{ prevCase.title }}</div>
                <div class="text-text-muted text-[11px] truncate">{{ prevCase.subtitle }}</div>
              </button>
              <!-- 后继 -->
              <button
                v-if="nextCase"
                @click="router.push(`/case/${nextCase.id}`)"
                class="flex-1 text-right px-3 py-2 hover:bg-base transition-colors"
                :title="'进入下一章：' + nextCase.title"
              >
                <div class="text-[10px] text-text-muted uppercase tracking-wider mb-0.5">
                  下一章（{{ nextCase.year }}） →
                </div>
                <div class="text-text-main font-semibold truncate">{{ nextCase.title }}</div>
                <div class="text-text-muted text-[11px] truncate">{{ nextCase.subtitle }}</div>
              </button>
            </div>
            <!-- See also -->
            <div
              v-if="seeAlsoCases.length > 0"
              class="border-t border-border-light px-3 py-1.5 flex items-center gap-2 flex-wrap"
            >
              <span class="text-[10px] font-mono text-text-muted uppercase tracking-wider">相关</span>
              <button
                v-for="c in seeAlsoCases" :key="c.id"
                @click="router.push(`/case/${c.id}`)"
                class="text-[11px] px-2 py-0.5 border border-border-light text-text-muted
                       hover:text-text-main hover:border-border-dark"
                :title="c.subtitle"
              >
                {{ c.title }} ({{ c.year }})
              </button>
            </div>
          </div>

          <!-- 遍历五段式内容 -->
          <template v-for="(step, idx) in caseDef.steps" :key="idx">

            <!-- 步骤标题 -->
            <div class="flex items-center gap-3 mt-8 mb-4 first:mt-0">
              <div class="w-6 h-6 flex items-center justify-center text-[11px] font-mono bg-text-main text-white">
                {{ idx + 1 }}
              </div>
              <h2 class="text-[14px] font-semibold text-text-main uppercase tracking-wider">
                {{ step.title }}
              </h2>
              <div class="flex-1 h-[1px] bg-border-light"></div>
            </div>

            <!-- 步骤内容 (Markdown) -->
            <div
              class="case-content text-[14px] text-text-muted leading-relaxed
                     [&_h3]:text-text-main [&_h3]:font-semibold [&_h3]:text-[14px] [&_h3]:mt-5 [&_h3]:mb-2
                     [&_h4]:text-text-main [&_h4]:font-semibold [&_h4]:text-[13px] [&_h4]:mt-4 [&_h4]:mb-1
                     [&_p]:mb-3 [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:mb-3
                     [&_ol]:list-decimal [&_ol]:pl-5 [&_ol]:mb-3
                     [&_li]:mb-1
                     [&_strong]:text-text-main
                     [&_em]:italic
                     [&_code]:font-mono [&_code]:text-[12px] [&_code]:bg-panel [&_code]:px-1
                     [&_blockquote]:border-l-[3px] [&_blockquote]:border-l-border-dark
                     [&_blockquote]:pl-4 [&_blockquote]:italic [&_blockquote]:text-text-muted [&_blockquote]:my-3"
              @click="onContentClick"
              v-html="renderStep(step.content)"
            ></div>

            <!-- ====== 在"交互探究"步骤后插入图表和参数面板 ====== -->
            <template v-if="idx === 2">

              <!-- 参数控制面板 -->
              <div class="my-4 border border-border-light">
                <div class="flex items-center gap-4 px-3 py-1.5 border-b border-border-light bg-panel">
                  <span class="text-[11px] font-mono text-text-muted uppercase tracking-wider">参数控制</span>
                  <button
                    @click="reset"
                    class="text-[10px] uppercase tracking-wider border border-border-light px-1.5 py-0.5
                           text-text-muted hover:text-text-main hover:border-border-dark"
                  >
                    重置
                  </button>
                  <button
                    v-if="extraParams.length > 0"
                    @click="showExtraParams = !showExtraParams"
                    class="text-[10px] uppercase tracking-wider border border-border-light px-1.5 py-0.5
                           text-text-muted hover:text-text-main hover:border-border-dark"
                  >
                    {{ showExtraParams ? '收起' : '更多参数' }}
                  </button>
                  <button
                    @click="onExportCSV"
                    :title="'把当前轨迹导出为 CSV'"
                    class="ml-auto text-[10px] uppercase tracking-wider border border-border-light px-1.5 py-0.5
                           text-text-muted hover:text-text-main hover:border-border-dark"
                  >
                    导出 CSV
                  </button>
                  <button
                    @click="onExportPNG"
                    :title="'把所有图表导出为 PNG / SVG'"
                    class="text-[10px] uppercase tracking-wider border border-border-light px-1.5 py-0.5
                           text-text-muted hover:text-text-main hover:border-border-dark"
                  >
                    导出图
                  </button>
                  <button
                    @click="onShare"
                    :title="'复制包含当前参数的分享链接'"
                    class="text-[10px] uppercase tracking-wider border border-border-light px-1.5 py-0.5
                           text-text-muted hover:text-text-main hover:border-border-dark"
                  >
                    {{ shareCopied ? '已复制' : '分享链接' }}
                  </button>
                  <button
                    @click="onExportSession"
                    :title="'打包当前参数 / 轨迹摘要 / AI 对话 / 笔记为 Markdown'"
                    class="text-[10px] uppercase tracking-wider border border-border-light px-1.5 py-0.5
                           text-text-muted hover:text-text-main hover:border-border-dark"
                  >
                    导出会话
                  </button>
                </div>

                <!-- 参数预设徽章 -->
                <div
                  v-if="caseDef.presets && caseDef.presets.length > 0"
                  class="flex flex-wrap gap-1.5 px-3 py-2 border-b border-border-light"
                >
                  <span class="text-[10px] font-mono text-text-muted uppercase tracking-wider mr-1 self-center">
                    预设
                  </span>
                  <button
                    v-for="preset in caseDef.presets" :key="preset.id"
                    @click="applyPreset(preset.id)"
                    :title="preset.description"
                    :class="[
                      'text-[11px] px-2 py-0.5 border transition-colors',
                      activePresetId === preset.id
                        ? 'bg-text-main text-white border-text-main'
                        : 'text-text-muted border-border-light hover:text-text-main hover:border-border-dark',
                    ]"
                  >
                    {{ preset.label }}
                  </button>
                </div>

                <!-- 求解器配置：方法 + dt 缩放 -->
                <div class="flex items-center gap-3 px-3 py-2 border-b border-border-light text-[11px]">
                  <span class="font-mono text-text-muted uppercase tracking-wider">求解器</span>
                  <div class="flex">
                    <button
                      @click="solverMethod = 'rk4'"
                      :class="[
                        'px-2 py-0.5 border font-mono',
                        solverMethod === 'rk4'
                          ? 'bg-text-main text-white border-text-main'
                          : 'text-text-muted border-border-light hover:text-text-main hover:border-border-dark',
                      ]"
                      :title="'四阶 Runge-Kutta：精度高，默认推荐'"
                    >RK4</button>
                    <button
                      @click="solverMethod = 'euler'"
                      :class="[
                        'px-2 py-0.5 border font-mono border-l-0',
                        solverMethod === 'euler'
                          ? 'bg-text-main text-white border-text-main'
                          : 'text-text-muted border-border-light hover:text-text-main hover:border-border-dark',
                      ]"
                      :title="'显式欧拉：一阶方法，用于对比演示数值误差'"
                    >Euler</button>
                  </div>

                  <span class="font-mono text-text-muted ml-2">dt</span>
                  <input
                    v-model.number="dtScale"
                    type="range" min="0.1" max="10" step="0.1"
                    class="w-24 accent-text-main"
                    :title="'步长缩放倍数：拖大看数值不稳定，拖小看高精度'"
                  />
                  <span class="font-mono text-text-muted w-20">
                    × {{ dtScale.toFixed(1) }}
                    <template v-if="caseDef">({{ (caseDef.solveConfig.dt * dtScale).toFixed(3) }})</template>
                  </span>
                  <button
                    @click="dtScale = 1"
                    class="text-[10px] uppercase tracking-wider border border-border-light px-1.5 py-0.5
                           text-text-muted hover:text-text-main hover:border-border-dark"
                  >复位 dt</button>
                </div>

                <div class="px-4 py-3">
                  <div class="grid grid-cols-2 gap-x-8">
                    <ParamSlider
                      v-for="p in mainParams" :key="p.key"
                      v-model="params[p.key]" :label="p.label"
                      :min="p.min" :max="p.max" :step="p.step"
                    />
                  </div>
                  <div v-if="showExtraParams && extraParams.length > 0" class="grid grid-cols-2 gap-x-8 mt-1">
                    <ParamSlider
                      v-for="p in extraParams" :key="p.key"
                      v-model="params[p.key]" :label="p.label"
                      :min="p.min" :max="p.max" :step="p.step"
                    />
                  </div>
                  <div class="flex flex-wrap gap-4 mt-2">
                    <div v-for="iv in caseDef.initialValues" :key="iv.key" class="flex items-center gap-2">
                      <label class="text-[11px] text-text-muted font-mono">{{ iv.label }}</label>
                      <input
                        v-model.number="initials[iv.key]"
                        type="number" step="0.1"
                        class="w-16 border border-border-light px-2 py-1 text-[12px] font-mono
                               text-text-main bg-base outline-none focus:border-border-dark"
                      />
                    </div>
                  </div>
                </div>
              </div>

              <!-- 时序图 -->
              <ChartBlock title="时序图">
                <TimeSeries :data="solveResult" :labels="caseDef.visualization.timeSeriesLabels" />
                <template #expanded>
                  <TimeSeries :data="solveResult" :labels="caseDef.visualization.timeSeriesLabels" />
                </template>
              </ChartBlock>

              <!-- 相平面（如果有） -->
              <ChartBlock v-if="caseDef.visualization.phasePlane" title="相平面">
                <PhasePlane
                  :data="solveResult"
                  :nullclines="nullclines" :equilibria="equilibria" :vectorField="vectorField"
                  :xRange="caseDef.visualization.phasePlane.xRange"
                  :yRange="caseDef.visualization.phasePlane.yRange"
                  :xLabel="caseDef.visualization.phasePlane.xLabel"
                  :yLabel="caseDef.visualization.phasePlane.yLabel"
                />
                <template #expanded>
                  <PhasePlane
                    :data="solveResult"
                    :nullclines="nullclines" :equilibria="equilibria" :vectorField="vectorField"
                    :xRange="caseDef.visualization.phasePlane!.xRange"
                    :yRange="caseDef.visualization.phasePlane!.yRange"
                    :xLabel="caseDef.visualization.phasePlane!.xLabel"
                    :yLabel="caseDef.visualization.phasePlane!.yLabel"
                  />
                </template>
              </ChartBlock>

              <!-- 三维相空间（如果有） -->
              <ChartBlock v-if="caseDef.visualization.threeDPhase" title="三维相空间">
                <ThreeDPhase :data="solveResult" :labels="caseDef.visualization.threeDPhase.labels" />
                <template #expanded>
                  <ThreeDPhase :data="solveResult" :labels="caseDef.visualization.threeDPhase.labels" />
                </template>
              </ChartBlock>

              <!-- 分岔图（如果有）-->
              <ChartBlock
                v-if="caseDef.visualization.bifurcation && bifurcationSystemFactory"
                :title="`分岔图（扫描 ${caseDef.visualization.bifurcation.paramKey}）`"
              >
                <BifurcationDiagram
                  :createSystem="bifurcationSystemFactory"
                  :y0="bifurcationY0"
                  :paramRange="caseDef.visualization.bifurcation.paramRange"
                  :paramSteps="caseDef.visualization.bifurcation.paramSteps"
                  :varIndex="caseDef.visualization.bifurcation.varIndex"
                  :paramLabel="caseDef.visualization.bifurcation.paramKey"
                  :currentParam="bifurcationCurrentParam"
                  :tEnd="caseDef.visualization.bifurcation.tEnd"
                  :dt="caseDef.visualization.bifurcation.dt"
                />
                <template #expanded>
                  <BifurcationDiagram
                    :createSystem="bifurcationSystemFactory"
                    :y0="bifurcationY0"
                    :paramRange="caseDef.visualization.bifurcation.paramRange"
                    :paramSteps="caseDef.visualization.bifurcation.paramSteps"
                    :varIndex="caseDef.visualization.bifurcation.varIndex"
                    :paramLabel="caseDef.visualization.bifurcation.paramKey"
                    :currentParam="bifurcationCurrentParam"
                    :tEnd="caseDef.visualization.bifurcation.tEnd"
                    :dt="caseDef.visualization.bifurcation.dt"
                  />
                </template>
              </ChartBlock>

              <!-- 学生反思笔记 -->
              <div class="my-4 border border-border-light">
                <div class="flex items-center justify-between px-3 py-1.5 border-b border-border-light bg-panel">
                  <span class="text-[11px] font-mono text-text-muted uppercase tracking-wider">我的笔记</span>
                  <span class="text-[10px] text-text-muted">
                    会随"导出会话"一起打包成 Markdown
                  </span>
                </div>
                <textarea
                  v-model="notes"
                  rows="4"
                  placeholder="记录本次探索的发现、疑问、与前一个案例的对比……"
                  class="w-full p-3 text-[13px] text-text-main bg-base border-0 outline-none resize-y
                         placeholder:text-text-muted"
                ></textarea>
              </div>

            </template>
          </template>

          <!-- 底部留白 -->
          <div class="h-16"></div>
        </div>
      </div>

      <!-- ====== 右栏：AI 助教 ====== -->
      <div class="w-[340px] shrink-0 border-l border-border-light overflow-hidden flex flex-col">
        <ChatPanel
          :messages="chatMessages"
          :loading="chatLoading"
          @send="onChatSend"
        />
      </div>

    </div>
    </template>
  </div>
</template>
