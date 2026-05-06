<script setup lang="ts">
const formulas = [
  {
    category: 'ODE 基础',
    items: [
      { name: '一阶线性 ODE', formula: "dy/dt = ay + b", solution: 'y(t) = Ce^(at) - b/a' },
      { name: '特征方程（二阶）', formula: 'ar² + br + c = 0', solution: 'r = (-b ± √(b²-4ac)) / 2a' },
      { name: '欧拉方法', formula: 'y_{n+1} = y_n + h·f(t_n, y_n)', solution: '局部误差 O(h²)' },
      { name: 'RK4 方法', formula: 'y_{n+1} = y_n + (h/6)(k₁+2k₂+2k₃+k₄)', solution: '局部误差 O(h⁵)' },
    ]
  },
  {
    category: '稳定性分析',
    items: [
      { name: '雅可比矩阵', formula: 'J = [∂f/∂x  ∂f/∂y; ∂g/∂x  ∂g/∂y]', solution: '在平衡点处评估' },
      { name: '稳定结点', formula: 'λ₁, λ₂ < 0（实数）', solution: 'tr(J) < 0, det(J) > 0, Δ ≥ 0' },
      { name: '稳定焦点', formula: 'Re(λ) < 0（复数）', solution: 'tr(J) < 0, det(J) > 0, Δ < 0' },
      { name: '鞍点', formula: 'λ₁ > 0 > λ₂', solution: 'det(J) < 0' },
      { name: 'Hopf 分岔', formula: 'Re(λ) = 0, Im(λ) ≠ 0', solution: 'tr(J) = 0, det(J) > 0' },
    ]
  },
  {
    category: '神经动力学',
    items: [
      { name: 'Nernst 方程', formula: 'E = (RT/zF)·ln([ion]_out/[ion]_in)', solution: '约 25mV/z · ln(比值)' },
      { name: '膜时间常数', formula: 'τ = RC', solution: '典型值: 10-100 ms' },
      { name: '阈值条件', formula: 'dV/dt > 0 且 V > V_th', solution: '触发动作电位' },
      { name: '兴奋性/抑制性', formula: 'E_syn > V_rest（兴奋）', solution: 'E_syn < V_rest（抑制）' },
    ]
  },
]
</script>

<template>
  <div>
    <div v-for="group in formulas" :key="group.category" class="mb-4">
      <div class="text-[11px] font-mono text-text-muted uppercase tracking-wider mb-2 border-b border-border-light pb-1">
        {{ group.category }}
      </div>
      <div v-for="item in group.items" :key="item.name" class="mb-2 pl-2">
        <div class="text-[12px] font-semibold text-text-main">{{ item.name }}</div>
        <div class="text-[11px] font-mono text-text-muted">{{ item.formula }}</div>
        <div class="text-[11px] text-text-muted italic">{{ item.solution }}</div>
      </div>
    </div>
  </div>
</template>
