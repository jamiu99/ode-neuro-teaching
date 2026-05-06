<script setup lang="ts">
import { ref, computed } from 'vue'

const a = ref(1)
const b = ref(0)
const c = ref(0)
const d = ref(1)

const method = ref<'power' | 'qr'>('power')
const iterations = ref(20)

const steps = computed(() => {
  if (method.value === 'power') return powerIteration()
  return qrIteration()
})

function powerIteration() {
  const A = [[a.value, b.value], [c.value, d.value]]
  let v = [1, 0]
  const result: Array<{ iter: number; vector: number[]; eigenvalue: number; residual: number }> = []

  for (let k = 0; k < iterations.value; k++) {
    const Av = [A[0][0] * v[0] + A[0][1] * v[1], A[1][0] * v[0] + A[1][1] * v[1]]
    const norm = Math.sqrt(Av[0] * Av[0] + Av[1] * Av[1])
    if (norm < 1e-15) break
    const vNew = [Av[0] / norm, Av[1] / norm]
    const lambda = Av[0] * v[0] + Av[1] * v[1]

    const Avl = [A[0][0] * vNew[0] + A[0][1] * vNew[1] - lambda * vNew[0],
                 A[1][0] * vNew[0] + A[1][1] * vNew[1] - lambda * vNew[1]]
    const residual = Math.sqrt(Avl[0] * Avl[0] + Avl[1] * Avl[1])

    result.push({ iter: k + 1, vector: [...vNew], eigenvalue: lambda, residual })
    v = vNew
  }
  return result
}

function qrIteration() {
  let A = [[a.value, b.value], [c.value, d.value]]
  const result: Array<{ iter: number; diag: number[]; offDiag: number }> = []

  for (let k = 0; k < iterations.value; k++) {
    const [Q, R] = qrDecompose(A)
    A = matMul(R, Q)
    const offDiag = Math.abs(A[1][0])
    result.push({ iter: k + 1, diag: [A[0][0], A[1][1]], offDiag })
    if (offDiag < 1e-12) break
  }
  return result
}

function qrDecompose(M: number[][]): [number[][], number[][]] {
  const a1 = [M[0][0], M[1][0]]
  const norm1 = Math.sqrt(a1[0] * a1[0] + a1[1] * a1[1])
  if (norm1 < 1e-15) return [[[1, 0], [0, 1]], M]

  const q1 = [a1[0] / norm1, a1[1] / norm1]
  const a2 = [M[0][1], M[1][1]]
  const proj = q1[0] * a2[0] + q1[1] * a2[1]
  const u2 = [a2[0] - proj * q1[0], a2[1] - proj * q1[1]]
  const norm2 = Math.sqrt(u2[0] * u2[0] + u2[1] * u2[1])

  let q2: number[]
  if (norm2 < 1e-15) q2 = [-q1[1], q1[0]]
  else q2 = [u2[0] / norm2, u2[1] / norm2]

  const Q = [[q1[0], q2[0]], [q1[1], q2[1]]]
  const R = [
    [q1[0] * M[0][0] + q1[1] * M[1][0], q1[0] * M[0][1] + q1[1] * M[1][1]],
    [q2[0] * M[0][0] + q2[1] * M[1][0], q2[0] * M[0][1] + q2[1] * M[1][1]],
  ]
  return [Q, R]
}

function matMul(A: number[][], B: number[][]): number[][] {
  return [
    [A[0][0] * B[0][0] + A[0][1] * B[1][0], A[0][0] * B[0][1] + A[0][1] * B[1][1]],
    [A[1][0] * B[0][0] + A[1][1] * B[1][0], A[1][0] * B[0][1] + A[1][1] * B[1][1]],
  ]
}

const trueEigenvalues = computed(() => {
  const tr = a.value + d.value
  const det = a.value * d.value - b.value * c.value
  const disc = tr * tr - 4 * det
  if (disc >= 0) {
    return { real: [(tr + Math.sqrt(disc)) / 2, (tr - Math.sqrt(disc)) / 2], complex: false }
  }
  return { real: [tr / 2, tr / 2], imag: Math.sqrt(-disc) / 2, complex: true }
})
</script>

<template>
  <div>
    <p class="text-[12px] text-text-muted mb-3">
      逐步演示特征值迭代算法的收敛过程
    </p>

    <!-- Matrix -->
    <div class="flex items-start gap-6 mb-4">
      <div>
        <div class="text-[10px] font-mono text-text-muted uppercase mb-1">矩阵 A</div>
        <div class="flex gap-1 mb-1">
          <input v-model.number="a" type="number" step="0.5"
            class="w-14 border border-border-light px-1 py-1 text-[12px] font-mono text-text-main bg-base outline-none focus:border-border-dark text-center" />
          <input v-model.number="b" type="number" step="0.5"
            class="w-14 border border-border-light px-1 py-1 text-[12px] font-mono text-text-main bg-base outline-none focus:border-border-dark text-center" />
        </div>
        <div class="flex gap-1">
          <input v-model.number="c" type="number" step="0.5"
            class="w-14 border border-border-light px-1 py-1 text-[12px] font-mono text-text-main bg-base outline-none focus:border-border-dark text-center" />
          <input v-model.number="d" type="number" step="0.5"
            class="w-14 border border-border-light px-1 py-1 text-[12px] font-mono text-text-main bg-base outline-none focus:border-border-dark text-center" />
        </div>
      </div>

      <div class="text-[12px]">
        <div class="text-[10px] font-mono text-text-muted uppercase mb-1">解析特征值</div>
        <div class="font-mono text-text-main">
          <template v-if="!trueEigenvalues.complex">
            λ₁ = {{ trueEigenvalues.real[0].toFixed(4) }}<br/>
            λ₂ = {{ trueEigenvalues.real[1].toFixed(4) }}
          </template>
          <template v-else>
            {{ trueEigenvalues.real[0].toFixed(4) }} ± {{ (trueEigenvalues as any).imag.toFixed(4) }}i
          </template>
        </div>
      </div>
    </div>

    <!-- Method + iterations -->
    <div class="flex items-center gap-3 mb-4">
      <button @click="method = 'power'"
        :class="['text-[11px] px-2 py-0.5 border font-mono', method === 'power' ? 'bg-text-main text-white border-text-main' : 'text-text-muted border-border-light hover:border-border-dark']">
        幂迭代
      </button>
      <button @click="method = 'qr'"
        :class="['text-[11px] px-2 py-0.5 border font-mono', method === 'qr' ? 'bg-text-main text-white border-text-main' : 'text-text-muted border-border-light hover:border-border-dark']">
        QR 迭代
      </button>
      <span class="text-[11px] text-text-muted">迭代次数:</span>
      <input v-model.number="iterations" type="number" min="1" max="100"
        class="w-14 border border-border-light px-1 py-1 text-[12px] font-mono text-text-main bg-base outline-none focus:border-border-dark text-center" />
    </div>

    <!-- Steps table -->
    <div class="border border-border-light overflow-x-auto">
      <table class="w-full text-[11px] font-mono">
        <thead class="bg-panel">
          <template v-if="method === 'power'">
            <tr class="border-b border-border-light">
              <th class="text-left px-2 py-1.5 text-text-muted font-normal">迭代</th>
              <th class="text-left px-2 py-1.5 text-text-muted font-normal">λ 估计</th>
              <th class="text-left px-2 py-1.5 text-text-muted font-normal">特征向量</th>
              <th class="text-left px-2 py-1.5 text-text-muted font-normal">残差</th>
            </tr>
          </template>
          <template v-else>
            <tr class="border-b border-border-light">
              <th class="text-left px-2 py-1.5 text-text-muted font-normal">迭代</th>
              <th class="text-left px-2 py-1.5 text-text-muted font-normal">对角元素</th>
              <th class="text-left px-2 py-1.5 text-text-muted font-normal">|A₂₁|</th>
            </tr>
          </template>
        </thead>
        <tbody>
          <template v-if="method === 'power'">
            <tr v-for="s in (steps as any[])" :key="s.iter" class="border-b border-border-light hover:bg-panel">
              <td class="px-2 py-1 text-text-muted">{{ s.iter }}</td>
              <td class="px-2 py-1 text-text-main">{{ s.eigenvalue.toFixed(6) }}</td>
              <td class="px-2 py-1 text-text-muted">[{{ s.vector[0].toFixed(4) }}, {{ s.vector[1].toFixed(4) }}]</td>
              <td class="px-2 py-1" :class="s.residual < 1e-6 ? 'text-text-main' : 'text-error'">{{ s.residual.toExponential(2) }}</td>
            </tr>
          </template>
          <template v-else>
            <tr v-for="s in (steps as any[])" :key="s.iter" class="border-b border-border-light hover:bg-panel">
              <td class="px-2 py-1 text-text-muted">{{ s.iter }}</td>
              <td class="px-2 py-1 text-text-main">{{ s.diag[0].toFixed(6) }}, {{ s.diag[1].toFixed(6) }}</td>
              <td class="px-2 py-1" :class="s.offDiag < 1e-6 ? 'text-text-main' : 'text-error'">{{ s.offDiag.toExponential(2) }}</td>
            </tr>
          </template>
        </tbody>
      </table>
    </div>
  </div>
</template>
