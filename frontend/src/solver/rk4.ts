/**
 * 常微分方程数值求解器
 *
 * 实现两种方法：
 * - rk4 (四阶 Runge-Kutta)：默认用这个。局部误差 O(dt^5)，全局 O(dt^4)，
 *   对多数平滑系统稳定且精确。
 * - euler (显式欧拉)：一阶方法。故意保留以便教学演示——学生对比同样
 *   dt 下两种方法的误差积累，直观理解"阶数"与"稳定性"的概念。
 *
 * 统一入口 solve()：通过 method 参数选择。
 */

export type OdeFunc = (t: number, y: number[]) => number[]

export type SolverMethod = 'rk4' | 'euler'

export interface SolveResult {
  t: number[]
  y: number[][] // y[varIndex][timeIndex]
  method: SolverMethod
  dt: number
}

export function rk4Step(
  f: OdeFunc,
  t: number,
  y: number[],
  dt: number
): number[] {
  const k1 = f(t, y)
  const k2 = f(
    t + dt / 2,
    y.map((v, i) => v + (dt / 2) * k1[i])
  )
  const k3 = f(
    t + dt / 2,
    y.map((v, i) => v + (dt / 2) * k2[i])
  )
  const k4 = f(
    t + dt,
    y.map((v, i) => v + dt * k3[i])
  )
  return y.map((v, i) => v + (dt / 6) * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]))
}

export function eulerStep(
  f: OdeFunc,
  t: number,
  y: number[],
  dt: number
): number[] {
  const k = f(t, y)
  return y.map((v, i) => v + dt * k[i])
}

export function solve(
  f: OdeFunc,
  y0: number[],
  tStart: number,
  tEnd: number,
  dt: number,
  method: SolverMethod = 'rk4',
): SolveResult {
  const step = method === 'euler' ? eulerStep : rk4Step
  const steps = Math.ceil((tEnd - tStart) / dt)
  const dim = y0.length
  const t: number[] = new Array(steps + 1)
  const y: number[][] = Array.from({ length: dim }, () => new Array(steps + 1))

  let current = [...y0]
  t[0] = tStart
  for (let d = 0; d < dim; d++) {
    y[d][0] = current[d]
  }

  for (let i = 1; i <= steps; i++) {
    const tc = tStart + (i - 1) * dt
    current = step(f, tc, current, dt)
    t[i] = tc + dt
    for (let d = 0; d < dim; d++) {
      y[d][i] = current[d]
    }
  }

  return { t, y, method, dt }
}
