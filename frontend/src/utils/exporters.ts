import type { SolveResult } from '../solver/rk4'

/**
 * 把 SolveResult 编码成 CSV 字符串。
 * 表头：t, <label0>, <label1>, ...
 */
export function solveResultToCSV(result: SolveResult, labels: string[]): string {
  const n = result.t.length
  const dims = result.y.length
  const header = ['t', ...labels.slice(0, dims)].join(',')
  const rows: string[] = [header]
  for (let i = 0; i < n; i++) {
    const row: string[] = [String(result.t[i].toPrecision(8))]
    for (let d = 0; d < dims; d++) {
      row.push(String(result.y[d][i].toPrecision(8)))
    }
    rows.push(row.join(','))
  }
  return rows.join('\n')
}

/** 触发浏览器下载一个文本文件 */
export function downloadText(content: string, filename: string, mime = 'text/plain;charset=utf-8') {
  const blob = new Blob([content], { type: mime })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}

/** 格式化时间戳为 20260428-193045 用于文件名 */
export function nowTag(): string {
  const d = new Date()
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}`
}

/** 清理字符串作为文件名的一部分 */
export function slugify(s: string): string {
  return s.replace(/[^a-zA-Z0-9-_]+/g, '-').replace(/^-|-$/g, '') || 'case'
}

/** 会话快照的结构（用于导出 markdown） */
export interface SessionSnapshot {
  caseId: string
  caseTitle: string
  caseYear: number
  caseDimension: string
  solverMethod: string
  solverDt: number
  params: Record<string, number>
  initials: Record<string, number>
  activePreset?: string | null
  activePresetLabel?: string
  /** 轨迹统计摘要：每个变量的 min/max/mean/last */
  solutionStats?: Array<{
    label: string
    min: number
    max: number
    mean: number
    last: number
  }>
  /** 估计的放电次数（若可统计） */
  spikeCount?: number
  chat: Array<{ role: string; content: string }>
  /** 学生自填的反思笔记 */
  notes?: string
  /** 当前可分享链接 */
  shareUrl?: string
}

/** 组装会话为 markdown 文本 */
export function sessionToMarkdown(snapshot: SessionSnapshot): string {
  const lines: string[] = []
  lines.push(`# ${snapshot.caseTitle} · 学习会话记录`)
  lines.push('')
  lines.push(`- 案例：${snapshot.caseTitle}（${snapshot.caseYear}，${snapshot.caseDimension}）`)
  lines.push(`- 记录时间：${new Date().toLocaleString('zh-CN')}`)
  lines.push(`- 求解器：${snapshot.solverMethod.toUpperCase()}，dt = ${snapshot.solverDt.toFixed(4)}`)
  if (snapshot.activePreset) {
    lines.push(`- 当前预设：${snapshot.activePresetLabel ?? snapshot.activePreset}`)
  }
  if (snapshot.shareUrl) {
    lines.push(`- 分享链接：${snapshot.shareUrl}`)
  }
  lines.push('')

  lines.push('## 参数')
  lines.push('')
  lines.push('| 参数 | 值 |')
  lines.push('| --- | ---: |')
  for (const [k, v] of Object.entries(snapshot.params)) {
    lines.push(`| ${k} | ${Number(v.toPrecision(6))} |`)
  }
  lines.push('')

  lines.push('## 初值')
  lines.push('')
  lines.push('| 变量 | 初值 |')
  lines.push('| --- | ---: |')
  for (const [k, v] of Object.entries(snapshot.initials)) {
    lines.push(`| ${k} | ${Number(v.toPrecision(6))} |`)
  }
  lines.push('')

  if (snapshot.solutionStats && snapshot.solutionStats.length > 0) {
    lines.push('## 轨迹摘要')
    lines.push('')
    lines.push('| 变量 | min | max | mean | 末值 |')
    lines.push('| --- | ---: | ---: | ---: | ---: |')
    for (const s of snapshot.solutionStats) {
      lines.push(`| ${s.label} | ${Number(s.min.toPrecision(5))} | ${Number(s.max.toPrecision(5))} | ${Number(s.mean.toPrecision(5))} | ${Number(s.last.toPrecision(5))} |`)
    }
    lines.push('')
    if (typeof snapshot.spikeCount === 'number') {
      lines.push(`- 估计放电 / 过阈次数：**${snapshot.spikeCount}**`)
      lines.push('')
    }
  }

  if (snapshot.chat.length > 0) {
    lines.push('## AI 助教对话')
    lines.push('')
    for (const m of snapshot.chat) {
      const who = m.role === 'user' ? '**我**' : '**AI 助教**'
      lines.push(`${who}: ${m.content}`)
      lines.push('')
    }
  }

  if (snapshot.notes && snapshot.notes.trim()) {
    lines.push('## 我的反思笔记')
    lines.push('')
    lines.push(snapshot.notes.trim())
    lines.push('')
  }

  return lines.join('\n')
}

/** 从 SolveResult 计算每个变量的统计量 */
export function computeSolutionStats<T extends { t: number[]; y: number[][] }>(
  result: T,
  labels: string[],
): Array<{ label: string; min: number; max: number; mean: number; last: number }> {
  return result.y.map((series, idx) => {
    let min = Infinity, max = -Infinity, sum = 0
    for (const v of series) {
      if (v < min) min = v
      if (v > max) max = v
      sum += v
    }
    return {
      label: labels[idx] ?? `var${idx}`,
      min, max,
      mean: sum / series.length,
      last: series[series.length - 1],
    }
  })
}

/** 粗略估计"过阈"次数（用第一个变量从下往上穿越其 mean 的次数） */
export function estimateSpikeCount(result: { y: number[][] }): number {
  const v = result.y[0]
  if (!v || v.length < 2) return 0
  let sum = 0
  for (const x of v) sum += x
  const mean = sum / v.length
  let count = 0
  for (let i = 1; i < v.length; i++) {
    if (v[i - 1] < mean && v[i] >= mean) count++
  }
  return count
}
