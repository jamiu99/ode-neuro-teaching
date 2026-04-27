import { watch, onMounted, onUnmounted } from 'vue'

/**
 * URL hash 与案例状态的双向同步。
 *
 * 格式示例：
 *   #p=I_ext:0.5,a:0.7,tau:12.5&iv=v0:0,w0:0&preset=oscillatory
 *
 * 用途：
 *   - 老师把带 hash 的链接发给学生，学生一打开就处于同一参数状态
 *   - 学生导出当前会话笔记时把 hash 一并附上，便于回溯
 *
 * 设计约束：
 *   - 只存差异于默认值的项，保持 URL 短
 *   - 用 replaceState 而不是 pushState，避免污染浏览器历史
 *   - hash 写入与读取都防抖，避免 hashchange 与 watch 的互相触发
 */

export interface HashSyncTarget {
  params: Record<string, number>
  initials: Record<string, number>
  /** 用函数而不是对象，支持响应式的默认值（当案例切换时自动更新） */
  getParamDefaults: () => Record<string, number>
  getInitialDefaults: () => Record<string, number>
  activePresetId: { value: string | null }
  /** 由外部提供的"应用预设 id"回调（只做参数填充，不回写 hash） */
  applyPresetSilently?: (presetId: string) => void
}

function encode(obj: Record<string, number>, defaults: Record<string, number>): string {
  const diff: string[] = []
  for (const [k, v] of Object.entries(obj)) {
    if (defaults[k] !== undefined && Math.abs(v - defaults[k]) < 1e-9) continue
    // 保留 6 位有效数字，足够精确且链接不会太长
    diff.push(`${k}:${Number(v.toPrecision(6))}`)
  }
  return diff.join(',')
}

function decode(s: string): Record<string, number> {
  const out: Record<string, number> = {}
  if (!s) return out
  for (const pair of s.split(',')) {
    const [k, v] = pair.split(':')
    const n = Number(v)
    if (k && Number.isFinite(n)) out[k] = n
  }
  return out
}

export function useHashSync(target: HashSyncTarget) {
  let suppressNext = false

  function writeHash() {
    if (suppressNext) return
    const p = encode(target.params, target.getParamDefaults())
    const iv = encode(target.initials, target.getInitialDefaults())
    const preset = target.activePresetId.value
    const parts: string[] = []
    if (p) parts.push(`p=${p}`)
    if (iv) parts.push(`iv=${iv}`)
    if (preset) parts.push(`preset=${preset}`)
    const hash = parts.length > 0 ? '#' + parts.join('&') : ''
    // 只替换 hash 部分，保留当前路径与查询
    history.replaceState(null, '', location.pathname + location.search + hash)
  }

  function readHash() {
    const raw = location.hash.replace(/^#/, '')
    if (!raw) return
    const seg: Record<string, string> = {}
    for (const kv of raw.split('&')) {
      const eq = kv.indexOf('=')
      if (eq > 0) seg[kv.slice(0, eq)] = kv.slice(eq + 1)
    }

    // preset 优先：若指定了 preset 则先套预设，再让 p/iv 做覆盖
    if (seg.preset && target.applyPresetSilently) {
      target.applyPresetSilently(seg.preset)
      target.activePresetId.value = seg.preset
    }

    const pDiff = decode(seg.p ?? '')
    for (const [k, v] of Object.entries(pDiff)) {
      if (k in target.params) target.params[k] = v
    }
    const ivDiff = decode(seg.iv ?? '')
    for (const [k, v] of Object.entries(ivDiff)) {
      if (k in target.initials) target.initials[k] = v
    }
  }

  function onHashChange() {
    suppressNext = true
    readHash()
    // 下一个 tick 再允许回写
    setTimeout(() => { suppressNext = false }, 0)
  }

  let writeTimer: number | undefined
  function debounceWrite() {
    if (writeTimer) window.clearTimeout(writeTimer)
    writeTimer = window.setTimeout(writeHash, 200)
  }

  onMounted(() => {
    // 初次挂载：如果 URL 已经带 hash，先读进来；否则什么都不做（保持默认）
    readHash()
    window.addEventListener('hashchange', onHashChange)
  })

  onUnmounted(() => {
    window.removeEventListener('hashchange', onHashChange)
    if (writeTimer) window.clearTimeout(writeTimer)
  })

  // 任一变化都触发延迟回写
  watch(
    () => ({
      p: { ...target.params },
      iv: { ...target.initials },
      preset: target.activePresetId.value,
    }),
    () => debounceWrite(),
    { deep: true },
  )

  return {
    /** 把当前状态的分享链接复制到剪贴板，用于 UI 的"分享"按钮 */
    async copyShareLink(): Promise<boolean> {
      try {
        writeHash()
        await navigator.clipboard.writeText(location.href)
        return true
      } catch {
        return false
      }
    },
  }
}
