# Neural Dynamics Explorer

> 一个按"历史演进 + 交互可视化 + AI 引导"重构常微分方程（ODE）教学的在线平台。
>
> 以**癫痫神经动力学**为载体，带学生从 Lapicque (1907) 走到 Epileptor (2014)，
> 看一整条"问题推动工具、工具解锁问题"的数学链条。

本项目是本科毕业论文《整合癫痫神经动力学前沿研究的常微分方程理论教学范式重构》的配套实现。作者张晓鹏，指导教师刘苏雨，杭州电子科技大学理学院。

---

## 特点一览

| 维度 | 现状 |
| --- | --- |
| 案例数 | 8（Lapicque / HH / FN / HR / Izhikevich / Coupling / Epileptor + 物理背景） |
| 厚度 | Lapicque ~10k 字、Epileptor ~22k 字为样板；其它 6k–12k 字，持续增厚中 |
| 可视化 | 时序（Plotly） / 相平面（D3，含零斜线 + 向量场 + 平衡点） / 3D 相空间 / 分岔图 |
| 数值求解器 | 浏览器端 RK4（默认）+ 显式 Euler（教学对比用）+ dt 缩放滑块 |
| 教学工具 | 参数预设（8 案例 ×3–5 个）、参数滑块、URL hash 分享、数据导出（CSV + PNG + SVG）、会话导出 Markdown、反思笔记 |
| AI 助教 | FastAPI 后端 + Moonshot/Kimi，按案例定制的苏格拉底式提示词 |

---

## 技术栈

**前端** — Vue 3.5 + Vite 8 + TypeScript + Tailwind CSS v3（不要升级到 v4）

- `frontend/src/solver/rk4.ts` —— 浏览器端 ODE 求解器（RK4 + Euler）
- `frontend/src/cases/` —— 8 个案例，每个是一个严格按 `CaseDefinition` 契约的 TypeScript 模块
- `frontend/src/components/visualization/` —— Plotly 时序/3D、D3 相平面、分岔图
- `frontend/src/composables/useHashSync.ts` —— URL 分享
- `frontend/src/utils/exporters.ts` —— CSV / PNG / SVG / Markdown 会话导出

**后端** — FastAPI + OpenAI SDK（Moonshot 兼容协议）

- `backend/app/routers/ai.py` —— `/api/ai/chat`
- `backend/app/prompts/*.txt` —— 每案例一份苏格拉底提示词

**图像生成脚本** — Node + `gpt-image-2`（via apimart.ai，异步任务模式）

- `scripts/generate.mjs` —— submit / poll / 下载，支持 `--from-asset-list`
- `scripts/ode-assets.json`, `scripts/ode-inline-assets.json` —— 素材 prompt 清单

---

## 本地开发

### 0. 准备环境变量

```bash
cp .env.example scripts/.env              # 生图用 APIMART_API_KEY
cp backend/.env.example backend/.env      # AI 助教用 MOONSHOT_API_KEY
```

然后编辑两份 `.env` 填入你的 key（严禁把真实 key 入库）。

### 1. 启动前后端

```bash
./start.sh
```

默认端口：

- 前端 [http://localhost:5180](http://localhost:5180)
- 后端 [http://localhost:8010](http://localhost:8010)（Swagger at `/docs`）

脚本会同时拉起前后端，Ctrl+C 优雅关闭。

### 2. 单独操作

```bash
# 前端
cd frontend && pnpm install && pnpm dev

# 后端（uv 管理 Python 环境）
cd backend && uv run uvicorn app.main:app --reload --port 8010

# 类型检查（不启 dev server）
cd frontend && pnpm exec vue-tsc --noEmit -p tsconfig.app.json

# 生成插图
cd scripts && node generate.mjs --from-asset-list ode-assets.json
```

---

## 项目结构

```
ode/
├── docs/                          # 文档（论文素材与规划）
│   ├── 平台v2规划.md
│   ├── 项目进展与上下文.md          # 失忆救援文档
│   ├── 毕业论文进度与差距分析.md
│   └── ... 若干长文档
├── frontend/                      # Vue 3 应用
├── backend/                       # FastAPI 应用
├── scripts/                       # 图像生成流水线
├── output/                        # 生成的教学插图与质检报告
├── 开题报告_张晓鹏.doc
└── start.sh
```

详见 [docs/项目进展与上下文.md](docs/项目进展与上下文.md) 里的"目录结构（权威版）"小节。

---

## 设计哲学

### 历史演进式教学

不按"概念 → 例子"排版，而按"时间线 → 问题 → 工具"排版。每个案例回答上一个案例留下的困惑，又留下自己的困惑让下一个案例来解决。Lapicque 不能自发振荡 → FN 用 2D 给出极限环；FN 没法簇放电 → HR 加了第三维；HR 是单神经元 → Coupling + Epileptor 走向网络与临床。

### AI Native 创作基础设施（开发中）

案例库是 Git 仓库里的 TypeScript 文件。我们正在做一个开放的 Skill 规范（`.claude/skills/create-case/`，D1 任务），把"从课件创作一个新案例"的完整工序封装给任何搭载 Skill 能力的通用 Agent。

目标：老师不用懂前端工程，对着自己的 Agent 用自然语言描述教学目标 + 给份 PPT，Agent 就能生成案例代码、五段式导学、插图、AI 提示词，并完成集成与自检。案例库通过 Git 分发，天然支持分布式协作与版本管理。

这是本毕设的核心创新点，写在 `docs/平台v2规划.md` 第三章。

### "接口给 Agent，不是给人"

相关的具体原则：

- **类型代替表单**：`CaseDefinition` 的 TypeScript 类型就是给 Agent 的 schema
- **Git 代替数据库**：案例库是文件，不是表
- **约定代替校验**：提供 `pnpm type-check` 与 `ode-check.mjs` 脚本，Agent 自检
- **不绑定厂商**：任何能读 Skill 规范的 Agent 都可以接入

---

## 贡献

目前处于毕设主干开发期。如果你是老师 / 同行研究者想贡献案例，可以 fork 本仓库、按 `frontend/src/cases/HOW_TO_ADD_CASE.md` 的模板新增一个 `.ts` 文件，然后发 PR。Skill 自动创作路径（v2）正在建设中。

---

## 协议

- 代码：MIT（待定稿）
- 案例库文字 / 插图：CC BY 4.0

---

## 参考

- Hodgkin & Huxley 1952, *J Physiol* 117:500–544
- FitzHugh 1961, *Biophys J* 1:445–466
- Hindmarsh & Rose 1984, *Proc R Soc B* 221:87–102
- Izhikevich 2003, *IEEE Trans Neural Netw* 14:1569–1572
- Jirsa et al. 2014, *Brain* 137:2210–2230
- Saggio et al. 2020, *eLife* 9:e55632
- Proix et al. 2017, *Brain* 140:641–654
- Kuznetsov, *Elements of Applied Bifurcation Theory*, Springer, 3rd ed
- Strogatz, *Nonlinear Dynamics and Chaos*, CRC Press, 2nd ed
- Izhikevich, *Dynamical Systems in Neuroscience*, MIT Press
