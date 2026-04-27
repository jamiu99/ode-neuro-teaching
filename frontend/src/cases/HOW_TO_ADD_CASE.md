# 如何添加新案例

## 只需要改动 2 个文件

### 文件 1：前端案例定义
路径：`frontend/src/cases/<case-id>.ts`

复制下面的模板，替换内容：

```typescript
import type { CaseDefinition } from './types'
import type { OdeFunc } from '../solver/rk4'

// --- 模型方程 ---
function createSystem(p: Record<string, number>): OdeFunc {
  return (_t: number, y: number[]) => {
    // 在这里写 ODE 右端函数
    // p 是参数对象，y 是状态变量数组
    // 返回各变量的导数数组
    const [x, ...] = y
    return [dxdt, ...]
  }
}

const myCase: CaseDefinition = {
  id: 'my-case-id',          // 唯一标识，用于路由 /case/my-case-id
  title: '模型名称',
  subtitle: '一句话简介',
  year: 2000,
  dimension: '2D',            // 显示用维度标签
  difficulty: 2,              // 1-3 星难度
  description: '卡片上的描述文字',
  mathTopics: ['关键词1', '关键词2'],

  params: [
    // 每个参数一行，决定滑块面板
    { key: 'a', label: 'a', min: 0, max: 10, step: 0.1, default: 1.0 },
  ],

  initialValues: [
    // 每个状态变量的初值
    { key: 'x0', label: 'x0', default: 0 },
  ],

  visualization: {
    timeSeriesLabels: ['x(t)'],
    // 可选：2D 相平面
    phasePlane: {
      xVar: 0, yVar: 1,        // y 数组中的索引
      xLabel: 'x', yLabel: 'y',
      xRange: [-3, 3], yRange: [-3, 3],
      nullclines: true,         // 需要实现 computeNullclines
      vectorField: true,
    },
    // 可选：3D 相空间
    // threeDPhase: { xVar: 0, yVar: 1, zVar: 2, labels: ['x', 'y', 'z'] },
  },

  solveConfig: { tEnd: 100, dt: 0.05 },
  createSystem,

  // 可选：零斜线计算（仅2D需要）
  computeNullclines(params, range, steps) { ... },
  computeEquilibria(params) { ... },

  steps: [
    { title: '历史故事', content: `Markdown + LaTeX 内容` },
    { title: '数学建模', content: `...` },
    { title: '交互探究', content: `...` },
    { title: '数学分析', content: `...` },
    { title: '思考延伸', content: `...` },
  ],
}

export default myCase
```

然后在 `frontend/src/cases/index.ts` 中加两行：

```typescript
import myCase from './my-case-id'
// 加入 registry 数组
```

### 文件 2：后端 AI 引导 prompt
路径：`backend/app/prompts/<case-id>.txt`

纯文本文件，包含：
- 模型方程
- 关键教学时刻
- 常见学生困惑
- 按参数变化的引导问题

参考已有的 `fitzhugh-nagumo.txt` 格式。

## 注意事项
- `id` 必须和文件名以及 prompt 文件名一致
- `params` 中的 `key` 必须和 `createSystem` 中使用的 `p.xxx` 一致
- `initialValues` 的数量必须和 ODE 维度一致
- `steps` 建议保持五段式结构（故事/建模/探究/分析/延伸）
