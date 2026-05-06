<script setup lang="ts">
import { ref, computed } from 'vue'

const expression = ref('sin(pi/4)')
const history = ref<Array<{ expr: string; result: string }>>([])

const constants: Record<string, number> = {
  pi: Math.PI,
  e: Math.E,
  phi: (1 + Math.sqrt(5)) / 2,
}

function evaluate(expr: string): string {
  try {
    let processed = expr
    for (const [name, val] of Object.entries(constants)) {
      processed = processed.replace(new RegExp(`\\b${name}\\b`, 'g'), String(val))
    }

    const fns = ['sin', 'cos', 'tan', 'asin', 'acos', 'atan', 'sqrt', 'abs', 'log', 'exp', 'ceil', 'floor', 'round', 'sinh', 'cosh', 'tanh']
    for (const fn of fns) {
      processed = processed.replace(new RegExp(`\\b${fn}\\(`, 'g'), `Math.${fn}(`)
    }
    processed = processed.replace(/\bpow\(/g, 'Math.pow(')
    processed = processed.replace(/\bln\(/g, 'Math.log(')

    if (/[^0-9+\-*/().eE ,Math.a-z]/.test(processed.replace(/Math\.\w+/g, ''))) {
      return '表达式无效'
    }

    const result = new Function(`return (${processed})`)()
    return typeof result === 'number' ? result.toPrecision(10) : String(result)
  } catch {
    return '计算错误'
  }
}

const result = computed(() => evaluate(expression.value))

function addToHistory() {
  history.value.unshift({ expr: expression.value, result: result.value })
  if (history.value.length > 10) history.value.pop()
}

function onKeydown(e: KeyboardEvent) {
  if (e.key === 'Enter') addToHistory()
}
</script>

<template>
  <div>
    <div class="flex gap-1 mb-3">
      <input v-model="expression" @keydown="onKeydown"
        placeholder="sin(pi/4), exp(-0.5), sqrt(2)..."
        class="flex-1 border border-border-light px-2 py-1 text-[12px] font-mono
               text-text-main bg-base outline-none focus:border-border-dark" />
      <button @click="addToHistory"
        class="text-[11px] border border-border-light px-2 py-0.5 text-text-muted hover:text-text-main hover:border-border-dark">
        =
      </button>
    </div>

    <div class="border border-border-light px-3 py-2 bg-panel mb-3">
      <span class="font-mono text-[13px] text-text-main">{{ result }}</span>
    </div>

    <div class="flex flex-wrap gap-1 mb-3">
      <button v-for="c in ['pi', 'e', 'sin(', 'cos(', 'exp(', 'ln(', 'sqrt(', 'pow(']" :key="c"
        @click="expression += c"
        class="px-1.5 py-0.5 text-[10px] font-mono border border-border-light text-text-muted hover:text-text-main hover:border-border-dark">
        {{ c }}
      </button>
    </div>

    <div v-if="history.length > 0" class="border-t border-border-light pt-2">
      <div class="text-[10px] font-mono text-text-muted uppercase tracking-wider mb-1">历史</div>
      <div v-for="(h, i) in history" :key="i" class="flex justify-between text-[11px] font-mono py-0.5">
        <span class="text-text-muted truncate mr-2">{{ h.expr }}</span>
        <span class="text-text-main shrink-0">{{ h.result }}</span>
      </div>
    </div>
  </div>
</template>
