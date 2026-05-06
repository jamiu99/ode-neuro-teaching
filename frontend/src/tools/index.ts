import type { ToolDefinition } from './types'
import MatrixAnalyzer from './builtin/MatrixAnalyzer.vue'
import QuadraticSolver from './builtin/QuadraticSolver.vue'
import UnitConverter from './builtin/UnitConverter.vue'
import SciCalculator from './builtin/SciCalculator.vue'
import FormulaSheet from './builtin/FormulaSheet.vue'
import PhasePortrait from './builtin/PhasePortrait.vue'
import StepSizeExplorer from './builtin/StepSizeExplorer.vue'
import OdePlayground from './builtin/OdePlayground.vue'
import StabilityDiagram from './builtin/StabilityDiagram.vue'
import EigenIterator from './builtin/EigenIterator.vue'
import HandCalcStepper from './builtin/HandCalcStepper.vue'

const registry: ToolDefinition[] = [
  // ODE 专属工具
  {
    id: 'phase-portrait',
    name: '相平面绘制器',
    description: '2D 线性系统 dx/dt=Ax 的相轨迹、特征值与平衡点分类',
    icon: '◎',
    category: 'ode',
    component: PhasePortrait,
  },
  {
    id: 'stability-diagram',
    name: '稳定性分类图',
    description: '在 (tr, det) 平面上可视化平衡点类型区域',
    icon: '◈',
    category: 'ode',
    component: StabilityDiagram,
  },
  {
    id: 'ode-playground',
    name: 'ODE 沙盒',
    description: '经典 ODE 模型（Lotka-Volterra、Van der Pol、SIR 等）实时调参',
    icon: '▶',
    category: 'ode',
    component: OdePlayground,
  },
  {
    id: 'step-size-explorer',
    name: '步长误差对比',
    description: '对比不同 dt 下 Euler/RK4 的误差，观察收敛阶',
    icon: 'Δ',
    category: 'ode',
    component: StepSizeExplorer,
  },
  {
    id: 'hand-calc-stepper',
    name: '手算验证器',
    description: '逐步展示 Euler/Heun/RK4 的计算过程，适合验算作业',
    icon: '✎',
    category: 'ode',
    component: HandCalcStepper,
  },
  {
    id: 'eigen-iterator',
    name: '特征值迭代演示',
    description: '可视化幂迭代和 QR 迭代的逐步收敛过程',
    icon: '⟲',
    category: 'ode',
    component: EigenIterator,
  },
  // 通用数学工具
  {
    id: 'matrix-analyzer',
    name: '矩阵分析器',
    description: '计算行列式、迹、特征值，判断平衡点类型',
    icon: '▦',
    category: 'math',
    component: MatrixAnalyzer,
  },
  {
    id: 'quadratic-solver',
    name: '特征方程求解',
    description: '求解 ax²+bx+c=0，用于分析 ODE 特征方程',
    icon: 'λ',
    category: 'math',
    component: QuadraticSolver,
  },
  {
    id: 'sci-calculator',
    name: '科学计算器',
    description: '支持三角函数、指数、对数等科学运算',
    icon: 'Σ',
    category: 'math',
    component: SciCalculator,
  },
  {
    id: 'unit-converter',
    name: '单位换算',
    description: '神经科学常用单位（mV, μA, ms, Hz 等）互转',
    icon: '⇌',
    category: 'converter',
    component: UnitConverter,
  },
  {
    id: 'formula-sheet',
    name: '公式速查',
    description: 'ODE 基础、稳定性分析、神经动力学常用公式',
    icon: '∫',
    category: 'reference',
    component: FormulaSheet,
  },
]

export function getAllTools(): ToolDefinition[] {
  return registry
}

export function getToolById(id: string): ToolDefinition | undefined {
  return registry.find(t => t.id === id)
}

export function getToolsByCategory(category: ToolDefinition['category']): ToolDefinition[] {
  return registry.filter(t => t.category === category)
}
