# 自检清单

## 静态检查

```bash
# 类型检查（必须通过）
cd frontend && pnpm exec vue-tsc --noEmit -p tsconfig.app.json

# 构建检查（可选，但能抓住运行期才暴露的问题）
cd frontend && pnpm build

# 脚本语法
node --check scripts/generate.mjs
```

## 数值稳定性

本 Skill 目前没配套自动化 ode-check 脚本。接入 Agent 应当用以下方式替代：

1. 在 dev server 下打开 /case/{slug}
2. 尝试预设的每一个选项（≥3 个），确认时序图与相平面都出现合理波形
3. 扫 `params` 每个滑块的 min / mid / max，确认：
   - 不抛 NaN（时序图不空）
   - 不发散（数值没跑到 $\\pm 10^{10}$ 级）
   - 与"历史故事"里描述的现象一致

## 文字质量检查

| 项 | 硬性下限 | 如何验证 |
| --- | --- | --- |
| 历史故事 | 2500 字 | `wc -c` 截对应 content 字段 |
| 数学建模 | 2500 字 | 同上 |
| 交互探究任务数 | ≥ 5 | 数 `#### 任务` 个数 |
| 数学分析 | 2500 字 | `wc -c` |
| 思考延伸 | 2000 字 | `wc -c` |
| 预设数量 | ≥ 3 | `grep "id:" frontend/src/cases/{slug}.ts` |
| 插图数量 | 封面 1 + inline ≥ 2 | `ls frontend/public/images/cases/*{slug}*` |

## 交叉一致性

- 案例 `id` = 文件名 = `backend/app/prompts/{id}.txt`
- `params[].key` 与 `createSystem` 里读取的 `p.xxx` 一致
- `initialValues[]` 数量 = `createSystem` 返回数组长度
- `presets[].params` 只用 params 里定义过的 key
- 插图路径 `/images/cases/xxx` 对应文件存在于 `frontend/public/images/cases/`

## 失败则回到哪一步

| 症状 | 回到工序 |
| --- | --- |
| vue-tsc 报类型错 | Step 3 |
| 数值发散 / NaN | Step 3（`createSystem`）或 Step 2（参数范围） |
| 字数不足 | Step 4 |
| 插图与文字脱节 | Step 5 |
| AI 助教不走苏格拉底路线 | Step 6（提示词） |
| 案例在历史线上"接不上" | Step 2（历史坐标） |
