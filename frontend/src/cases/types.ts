import type { OdeFunc } from '../solver/rk4'

/** 单个参数的滑块配置 */
export interface ParamConfig {
  key: string       // 参数名，如 'I_ext'
  label: string     // 显示标签
  min: number
  max: number
  step: number
  default: number
}

/** 初值配置 */
export interface InitialConfig {
  key: string       // 如 'v0'
  label: string
  default: number
}

/** 可视化配置 */
export interface VisualizationConfig {
  /** 时序图的变量标签 */
  timeSeriesLabels: string[]
  /** 是否显示相平面（2D） */
  phasePlane?: {
    xVar: number      // y 数组中的索引
    yVar: number
    xLabel: string
    yLabel: string
    xRange: [number, number]
    yRange: [number, number]
    /** 是否计算并显示零斜线 */
    nullclines?: boolean
    /** 是否显示矢量场 */
    vectorField?: boolean
  }
  /** 是否显示三维相空间 */
  threeDPhase?: {
    xVar: number
    yVar: number
    zVar: number
    labels: [string, string, string]
  }
  /**
   * 分岔图配置。用于"扫一个参数 → 对每个参数值求解 → 提取稳态极值"。
   * 不是所有案例都需要；只有能展示清晰分岔结构的建议开启。
   */
  bifurcation?: {
    /** 要扫描的参数名（必须在 params 列表里） */
    paramKey: string
    /** 扫描范围 */
    paramRange: [number, number]
    /** 扫描步数，默认 200 */
    paramSteps?: number
    /** 看哪个变量的极值，默认 0（第一个状态变量） */
    varIndex?: number
    /** 纵轴标签，默认 "Local extrema" */
    varLabel?: string
    /** 每次仿真的时间长度，默认 500 */
    tEnd?: number
    /** 每次仿真的步长，默认 0.05 */
    dt?: number
  }
}

/** 导学步骤 */
export interface GuideStep {
  title: string
  content: string   // Markdown + LaTeX
}

/**
 * 参数预设：一组命名的"典型行为"配置。
 *
 * 例如 FitzHugh-Nagumo 可能有：
 *   - 'excitable'     可兴奋态（稳定平衡点）
 *   - 'oscillatory'   极限环放电
 *   - 'depolarization-block' 去极化阻滞
 *
 * 学生点一下即可切到那组参数 + 初值，不用自己摸索。
 */
export interface Preset {
  /** 唯一标识，用于 URL hash 与日志 */
  id: string
  /** 显示用名字，比如"可兴奋" */
  label: string
  /** 一句话描述该预设要展示的现象 */
  description: string
  /** 该预设下的参数值（只需指定与默认不同的项，未列出的保持默认） */
  params: Record<string, number>
  /** 该预设下的初值（同样只需指定差异） */
  initials?: Record<string, number>
}

/**
 * 相关案例引用，用于头部导航条与文中回顾链接。
 * 每项都是一个已注册的 case id。
 */
export interface RelatedCases {
  /** 本案例的直接前置（回顾用） */
  prev?: string
  /** 本案例的直接后继（预告用） */
  next?: string
  /**
   * 其它"学过会更好理解"的案例（松散关系）。
   * 例如 Epileptor 虽然直接前置是 coupling-sync，但它强依赖
   * Hindmarsh-Rose 的快-慢分解思想，可以把 'hindmarsh-rose' 写进来。
   */
  seeAlso?: string[]
}

/** 完整的案例定义 —— 每个案例文件导出一个这个类型的对象 */
export interface CaseDefinition {
  /** 唯一标识符，用于路由和 prompt 文件名 */
  id: string
  title: string
  subtitle: string
  year: number
  dimension: string
  difficulty: number
  description: string
  mathTopics: string[]

  /**
   * 相关案例——用于显示顶部"前置 / 后继 / 相关"导航条。
   * 可选，但建议每个案例都填，学生独立进入时能快速找到上下文。
   */
  relatedCases?: RelatedCases

  /** 封面图路径（相对于 public/） */
  coverImage?: string

  /** 参数配置（决定滑块面板的内容） */
  params: ParamConfig[]

  /** 初值配置 */
  initialValues: InitialConfig[]

  /**
   * 参数预设：一组"典型行为"配置，学生可一键切换。
   * 每个案例建议 ≥ 3 个预设。
   */
  presets?: Preset[]

  /** 可视化配置 */
  visualization: VisualizationConfig

  /** 五段式导学内容 */
  steps: GuideStep[]

  /** 创建 ODE 系统函数：传入当前参数值，返回可求解的函数 */
  createSystem: (params: Record<string, number>) => OdeFunc

  /** 求解配置 */
  solveConfig: {
    tEnd: number
    dt: number
  }

  /**
   * 可选：零斜线计算函数
   * 返回 { v: 点数组, w: 点数组 }
   */
  computeNullclines?: (
    params: Record<string, number>,
    range: [number, number],
    steps: number
  ) => { v: Array<[number, number]>; w: Array<[number, number]> }

  /**
   * 可选：平衡点计算函数
   */
  computeEquilibria?: (params: Record<string, number>) => Array<[number, number]>
}
