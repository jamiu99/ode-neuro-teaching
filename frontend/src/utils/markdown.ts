import MarkdownIt from 'markdown-it'
import katex from 'katex'

const md = new MarkdownIt({
  html: true,
  linkify: true,
})

// Inline math: $...$
function inlineMathReplace(str: string): string {
  return str.replace(/\$([^$\n]+?)\$/g, (_match, tex) => {
    try {
      return katex.renderToString(tex, { throwOnError: false })
    } catch {
      return tex
    }
  })
}

// Display math: $$...$$
function displayMathReplace(str: string): string {
  return str.replace(/\$\$([\s\S]+?)\$\$/g, (_match, tex) => {
    try {
      return katex.renderToString(tex, { throwOnError: false, displayMode: true })
    } catch {
      return tex
    }
  })
}

/**
 * 跨章链接 [[ref:case-id]] 或 [[ref:case-id|显示文字]]
 * 渲染成一个带 data-ref 的 <a>，Vue 侧捕获点击并用 router 跳转。
 */
function crossRefReplace(str: string): string {
  return str.replace(
    /\[\[ref:([a-z0-9-]+)(?:\|([^\]]+))?\]\]/g,
    (_m, caseId: string, label?: string) => {
      const text = label ?? caseId
      return `<a href="#/case/${caseId}" class="case-ref" data-case-ref="${caseId}" title="跳到案例：${caseId}">${text} ↗</a>`
    }
  )
}

/**
 * 问 AI 按钮 [[ask:问题]] 或 [[ask:简短 key|按钮显示文字]]
 * 渲染成 <button data-ask="问题内容" class="ask-btn">...</button>
 * 点击由 Vue 侧监听，把问题文本塞入 AI 对话框。
 */
function askAiReplace(str: string): string {
  return str.replace(
    /\[\[ask:([^|\]]+)(?:\|([^\]]+))?\]\]/g,
    (_m, query: string, label?: string) => {
      const q = query.trim()
      const display = (label ?? '问 AI').trim()
      const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      return `<button type="button" class="ask-btn" data-ask-query="${esc(q)}" title="问 AI 助教：${esc(q)}">${esc(display)} ?</button>`
    }
  )
}

export function renderMarkdown(src: string): string {
  // 处理顺序：数学 → 跨链 → 问 AI → Markdown 渲染
  // 把自定义语法先于 Markdown 处理，避免 [[ ]] 被当作链接语法误解析
  let processed = displayMathReplace(src)
  processed = inlineMathReplace(processed)
  processed = crossRefReplace(processed)
  processed = askAiReplace(processed)
  return md.render(processed)
}
