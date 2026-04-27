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
