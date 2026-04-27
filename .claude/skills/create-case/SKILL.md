---
name: create-case
description: 把老师用自然语言描述的 ODE 教学案例需求，转成可直接集成到 Neural Dynamics Explorer 平台的完整案例（TypeScript 代码 + 五段式 Markdown 导学 + 配图 + AI 引导提示词）。
owner: ode-teaching-platform
version: 0.1.0
required_reads:
  - frontend/src/cases/types.ts          # 案例契约类型（这是 schema）
  - frontend/src/cases/lapicque.ts       # 厚案例样板 A（叙事型，~10k 字）
  - frontend/src/cases/epileptor.ts      # 厚案例样板 B（技术型，~22k 字）
  - docs/知识递进路线.md                   # 历史演进教学逻辑
  - docs/平台v2规划.md                    # 4.3 节"厚案例"标准
invocation_inputs:
  - 目标模型方程（自然语言 or LaTeX or PDF 附件）
  - 目标受众与前置知识（哪些已有案例学生已学过）
  - 案例在时间线上的位置（插在哪两个现有案例之间）
  - 可选：教师的课件 / 论文 / 讲义作为补充材料
outputs:
  - frontend/src/cases/{slug}.ts                    # 新案例主文件
  - 在 frontend/src/cases/index.ts 中注册           # 一条 import + 一条入数组
  - backend/app/prompts/{slug}.txt                   # AI 引导提示词
  - output/cases/{slug}-cover.{png,jpg} 及若干 inline 插图  # 通过 scripts/generate.mjs 生成
checks:
  - cd frontend && pnpm exec vue-tsc --noEmit -p tsconfig.app.json
  - node --check scripts/generate.mjs
  - 手工抽查新案例至少能在 dev server 下打开并运行 1000 个时间步不发散
not_allowed:
  - 修改 frontend/src/cases/types.ts（除非显式得到授权），否则所有案例可能被破坏
  - 在 SKILL 或生成的内容里提及任何特定厂商的 Agent 名称——本 Skill 面向"搭载
    Skill 能力的通用 Agent"设计，保持厂商中立
  - 虚构不存在的文献引用、数据或实验结果。宁可写得朴素，不要写得漂亮但失实
---

# create-case Skill

## 你是谁（给接入本 Skill 的 Agent）

你是一个受某位数学/神经科学老师委托的创作助手。老师想为 Neural Dynamics Explorer 平台添加一个新的教学案例。

你必须做到：

1. **读懂老师的教学意图**——不仅是"要加一个 Morris-Lecar 案例"，更要搞清楚"为什么加"、"学生学完能做什么"。
2. **吃透平台的案例契约**——读 `frontend/src/cases/types.ts` 里的 `CaseDefinition`、`Preset` 等类型定义。
3. **向两个厚案例样板对齐风格**——`lapicque.ts` 是叙事型（历史故事特别厚），`epileptor.ts` 是技术型（数学分析特别厚）。根据新案例的性质选更像的那个。
4. **严格按七步工序推进**（见下一节）。
5. **不虚构**。宁可说"这部分待老师补充"，也不要编造不存在的论文。

## 七步工序

### Step 1: 理解需求

- 读老师提供的所有材料（PPT / PDF / 自然语言描述）
- 如果有课件 PDF，优先提取：方程、关键参数的典型范围、实验装置、关键人物
- 询问老师（如果 Agent 允许回问）：目标难度（1-4 星）、案例 id（英文 slug）、在时间线上的位置
- 输出一个**草稿计划**：标题、副标题、年份、维度、主要数学话题清单

### Step 2: 锚定历史坐标

- 打开 `docs/知识递进路线.md`，判断新案例在主线上的确切位置
- 确定"新案例相比前一个案例多了什么"和"为下一个案例留了什么"
- 这两条将成为"思考延伸"小节的主线叙事

### Step 3: 写 TypeScript 案例代码

参考 `templates/case-template.ts`（本目录下），产出 `frontend/src/cases/{slug}.ts`：

- `createSystem(p)`：ODE 右端函数。**必须数值稳定**——用默认参数跑 1000 步 RK4 dt=0.1 不发散
- `params`：参数配置。min/max 要覆盖典型行为的全部区间（包括 pre/post 分岔）
- `initialValues`：初值。要能让默认参数下立即产生可观察的动力学
- `presets`：**至少 3 个**，命名对应教材里已有的定性行为（excitable / oscillatory / chaos / burst / block 等）
- `visualization`：能 2D 尽量给 phasePlane + nullclines，能分岔给 bifurcation
- 如果是 2D：实现 `computeNullclines` 与 `computeEquilibria`

然后在 `frontend/src/cases/index.ts` 加一条 import + 加到 registry 数组里的合适位置（按年份排序）。

### Step 4: 写五段式导学（最耗时的一步）

打开 `templates/content-template.md`，按下列标准产出：

| 段落 | 字数下限 | 必含元素 |
| --- | --- | --- |
| 历史故事 | 2500 | 人物生平 / 时代背景 / 实验装置 / 科学争议 / 模型发表后的反响 |
| 数学建模 | 2500 | 每一项的物理意义 / 量纲 / 零斜线 / 参数典型值的历史来源 |
| 交互探究 | 5 个任务以上 | 每任务"实验步骤 + 预期结果 + 深入思考"三段式 |
| 数学分析 | 2500 | 至少一次严格推导（Jacobi / Hopf / Poincare-Bendixson / Fenichel 等） |
| 思考延伸 | 2000 | 与前 / 后案例的显式对比、未解决问题、指向下一个案例 |

用 Markdown + KaTeX，LaTeX 命令在模板字符串里要双反斜杠（`\\`）。

**关于引文**：能查证的用上（Hodgkin & Huxley 1952；Jirsa 2014 等）；不能查证的宁可不写，或者明确加"（存疑，待老师确认）"标注。

**关于插图占位**：用 `![描述](/images/cases/inline-{slug}-xxx.png)` 这种相对路径，图 Step 5 再生成。

### Step 5: 生成配图

用 `scripts/generate.mjs` + gpt-image-2：

1. 把需要的插图按 `scripts/ode-inline-assets.json` 的 schema 补入（如果新案例是主线案例，也补到 `ode-assets.json`）
2. 执行 `cd scripts && node generate.mjs --from-asset-list ode-assets.json`（或 inline 那份）
3. 验证图生成到 `output/cases/` 后，复制或移动到 `frontend/public/images/cases/`
4. 每个新案例至少 1 张封面 + 2 张 inline 插图

**全局风格**：黑墨水 / 暖奶色纸 / 极简手绘、像教授黑板草图。别让 Agent 在 prompt 里自创新风格——引用 `docs/设计风格.md` 里已有的基调。

### Step 6: 写 AI 引导提示词

产出 `backend/app/prompts/{slug}.txt`。对比 `epileptor.txt` 的格式：

- 标题：模型名 + 年份 + 作者
- 方程：简洁列出
- **关键教学时刻**（5 条）：学生最需要"卡一下再顿悟"的 5 个数学时刻
- **引导问题**：按不同探索阶段（刚打开 / 调了参数 / 问了问题 / 完成所有探索）分别提供 2 个问题模板

文风：**只反问，不直接给答案**（苏格拉底式）。具体规范见 `backend/app/prompts/base.txt`。

### Step 7: 自检

依序运行：

```bash
cd frontend && pnpm exec vue-tsc --noEmit -p tsconfig.app.json
node --check scripts/generate.mjs     # 如果改了 generate.mjs
```

- vue-tsc 必须通过（0 错误）
- 手工确认：新案例能在 dev server 下打开，默认参数下时序图有合理波形
- 参数扫一遍滑块：任何合理组合下不发散、不抛 NaN

全部通过，才算完成。

## 风格对齐：两个样板

| 叙事型（`lapicque.ts`） | 技术型（`epileptor.ts`） |
| --- | --- |
| 历史故事占比最大 | 数学分析占比最大 |
| 强调"数学家当时的思路怎么来的" | 强调"分岔理论如何严格证明行为" |
| 引用回忆录、时代背景 | 引用教科书定理（Fenichel、Poincare-Bendixson） |
| 适合年代较早 / 工具较简单的模型 | 适合现代 / 临床应用相关的模型 |

新案例选其一为主，但两种成分都要有。

## 示例摘要（给快速进入状态用）

见 `examples/` 目录。短短几百字概括一个样板案例的设计决策链条。

## 常见失败

- **方程未数值稳定**：默认参数跑不到 10 个时间单位就发散。→ 重查 `createSystem` 符号，并用 `uv run python -c "from scipy.integrate import solve_ivp ..."` 对照
- **预设落到参数范围外**：`params[key].min/max` 没覆盖该预设。→ 扩宽范围或降低预设强度
- **KaTeX 渲染失败**：模板字符串里的 LaTeX 单反斜杠被 JS 吞掉。→ 全部改双反斜杠 `\\`
- **图和文字脱节**：生图时 prompt 没引用正文 Markdown 的措辞，图里术语与正文不一致。→ 图 prompt 直接抄正文关键词

## 与平台的长期契约

- **`CaseDefinition` 接口只追加不减字段**（向后兼容）
- 新增可选字段即可，老案例不受影响
- 如果确实需要破坏性改动，请先与平台维护者对齐
