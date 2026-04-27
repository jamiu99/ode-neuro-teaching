/**
 * ===================================================================
 * 案例代码模板
 * ===================================================================
 *
 * 用法：复制整个文件为 frontend/src/cases/{your-slug}.ts，然后
 *  - 把 __SLUG__ / __Title__ / __subtitle__ 等占位符替换掉
 *  - 完成 createSystem(p) 里的 ODE 右端函数
 *  - 填 params / initialValues / presets
 *  - 在最后写五段式 steps[]（文本内容见 content-template.md）
 *
 * 提醒：
 *  - 所有 LaTeX 在模板字符串里必须用双反斜杠 \\\\
 *  - id 必须与文件名一致、与 backend/app/prompts/{id}.txt 一致
 *  - 在 frontend/src/cases/index.ts 注册（按年份插进 registry 数组）
 */

import type { CaseDefinition } from './types'
import type { OdeFunc } from '../solver/rk4'

// --- 模型方程 ---
function createSystem(p: Record<string, number>): OdeFunc {
  return (_t: number, y: number[]) => {
    // TODO: 从 y 解构状态变量；依据 p 计算各导数；返回同等长度数组
    const [v, w] = y
    const dv = v - v ** 3 / 3 - w + p.I_ext   // 示例（FN 风格）
    const dw = (v + p.a - p.b * w) / p.tau
    return [dv, dw]
  }
}

// --- 案例定义 ---
const __SLUG__: CaseDefinition = {
  id: '__slug__',
  title: '__Title__',
  subtitle: '__一句话副标题__',
  year: 0,                          // 模型发表年份
  dimension: '2D',                  // 显示标签
  difficulty: 2,                    // 1-4 星
  description: '案例卡片上的一句话介绍',
  mathTopics: ['相平面分析', '极限环'],   // 关键字标签
  coverImage: '/images/cases/__slug__-cover.png',

  // 参数（min/max 必须覆盖典型行为的全部区间）
  params: [
    { key: 'I_ext', label: 'I_ext', min: 0, max: 2,    step: 0.01, default: 0.5 },
    { key: 'a',     label: 'a',     min: 0, max: 1.5,  step: 0.01, default: 0.7 },
    { key: 'b',     label: 'b',     min: 0, max: 2,    step: 0.01, default: 0.8 },
    { key: 'tau',   label: 'τ',     min: 1, max: 30,   step: 0.5,  default: 12.5 },
  ],

  initialValues: [
    { key: 'v0', label: 'v0', default: 0 },
    { key: 'w0', label: 'w0', default: 0 },
  ],

  // 预设：3-5 个，每个都要能还原一个"教材上有名字的"定性行为
  presets: [
    {
      id: 'excitable',
      label: '可兴奋',
      description: '平衡点稳定，单次扰动产生脉冲',
      params: { I_ext: 0.2, a: 0.7, b: 0.8, tau: 12.5 },
    },
    {
      id: 'oscillatory',
      label: '极限环',
      description: '跨过 Hopf 分岔，稳定周期振荡',
      params: { I_ext: 0.5, a: 0.7, b: 0.8, tau: 12.5 },
    },
    // TODO: 至少再补 1-3 个
  ],

  visualization: {
    timeSeriesLabels: ['v(t)', 'w(t)'],
    phasePlane: {
      xVar: 0, yVar: 1,
      xLabel: 'v', yLabel: 'w',
      xRange: [-3, 3], yRange: [-2, 4],
      nullclines: true,
      vectorField: true,
    },
    bifurcation: {
      paramKey: 'I_ext',
      paramRange: [0, 2],
      paramSteps: 150,
      varIndex: 0,
      varLabel: 'v 局部极值',
      tEnd: 200,
      dt: 0.1,
    },
  },

  solveConfig: { tEnd: 100, dt: 0.05 },
  createSystem,

  // 2D 建议实现零斜线与平衡点计算
  // computeNullclines(params, range, steps) { /* TODO */ },
  // computeEquilibria(params) { /* TODO */ },

  steps: [
    {
      title: '历史故事',
      content: `### TODO：写历史故事

人物 / 实验 / 时代背景 / 争议 / 发表后反响。
字数 ≥ 2500。`,
    },
    {
      title: '数学建模',
      content: `### TODO：写数学建模

每一项物理意义 / 量纲 / 零斜线 / 典型参数值来源。
字数 ≥ 2500。LaTeX 用 \\\\ 转义。`,
    },
    {
      title: '交互探究',
      content: `### TODO：写交互探究

至少 5 个任务，每任务"实验步骤 + 预期结果 + 深入思考"。`,
    },
    {
      title: '数学分析',
      content: `### TODO：写数学分析

严格推导（Jacobi / Hopf / Poincare-Bendixson / Fenichel）。
字数 ≥ 2500。`,
    },
    {
      title: '思考延伸',
      content: `### TODO：写思考延伸

与前 / 后案例的显式对比 + 未解决问题 + 指向下一个案例。
字数 ≥ 2000。`,
    },
  ],
}

export default __SLUG__
