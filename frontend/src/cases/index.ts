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

/** 获取全部案例列表 */
export function getAllCases(): CaseDefinition[] {
  return registry
}

/** 根据 id 获取单个案例 */
export function getCaseById(id: string): CaseDefinition | undefined {
  return registry.find((c) => c.id === id)
}

export type { CaseDefinition, ParamConfig, InitialConfig, VisualizationConfig, GuideStep, Preset } from './types'
