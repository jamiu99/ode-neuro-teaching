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

export function renderMarkdown(src: string): string {
  // Process display math first, then inline
  let processed = displayMathReplace(src)
  processed = inlineMathReplace(processed)
  return md.render(processed)
}
