/**
 * 案例注册中心
 *
 * 添加新案例只需：
 * 1. 在 src/cases/ 下新建 xxx.ts 文件，导出 CaseDefinition
 * 2. 在下方 import 并加入 registry 数组
 * 3. 在 backend/app/prompts/ 下新建 xxx.txt（AI 引导策略）
 *
 * 不需要改动任何其他文件。
 */

import type { CaseDefinition } from './types'

// --- 在此导入案例（每个案例一行）---
import physicsBackground from './physics-background'
import lapicque from './lapicque'
import hodgkinHuxley from './hodgkin-huxley'
import fitzHughNagumo from './fitzhugh-nagumo'
import hindmarshRose from './hindmarsh-rose'
import izhikevich from './izhikevich'
import couplingSync from './coupling-sync'
import epileptor from './epileptor'

// --- 注册表：按时间线顺序排列 ---
const registry: CaseDefinition[] = [
  physicsBackground,
  lapicque,
  hodgkinHuxley,
  fitzHughNagumo,
  hindmarshRose,
  izhikevich,
  couplingSync,
  epileptor,
]

/**
 * 在注册表加载完成后，自动为每个案例计算 prev / next（基于顺序）。
 * 这样案例文件里就只需要写 seeAlso（跨越主线的松散联想）。
 */
for (let i = 0; i < registry.length; i++) {
  const c = registry[i]
  if (!c.relatedCases) c.relatedCases = {}
  if (c.relatedCases.prev === undefined && i > 0) {
    c.relatedCases.prev = registry[i - 1].id
  }
  if (c.relatedCases.next === undefined && i < registry.length - 1) {
    c.relatedCases.next = registry[i + 1].id
  }
}

/** 获取全部案例列表 */
export function getAllCases(): CaseDefinition[] {
  return registry
}

/** 根据 id 获取单个案例 */
export function getCaseById(id: string): CaseDefinition | undefined {
  return registry.find((c) => c.id === id)
}

export type {
  CaseDefinition,
  ParamConfig,
  InitialConfig,
  VisualizationConfig,
  GuideStep,
  Preset,
  RelatedCases,
} from './types'
