# DeepResearch 计划确认与执行看板需求文档

## 📋 文档说明

本文档描述 **DeepResearch 在“计划确认 → 执行看板”阶段的交互流程与状态输出**，不涉及具体代码实现。

- 目标读者：产品、设计、前端、后端
- 版本：v1.0
- 状态：需求定义
- 更新时间：2026-01-17

---

## 1. 背景与目标

### 1.1 背景

深度研究在生成研究计划后，必须允许用户进行确认或修改，避免直接执行导致方向偏差和成本浪费。确认完成后进入执行看板并持续到研究完成。

### 1.2 目标

- 计划生成后 **强制进入等待确认状态**。
- 用户确认后 **进入执行看板**，开始章节研究与工具调用。
- 用户反馈修改后 **重写计划并回到确认**。
- 确认前 **不得进入工具调用和章节执行**。

---

## 2. 用户流程（主流程）

1. 用户提交研究主题。
2. 系统完成问题分析与研究计划生成。
3. 状态进入 `waiting_approval`，展示计划确认 UI。
4. 用户选择：
   - **确认计划** → 进入执行看板（`executing`）。
   - **反馈修改** → 重写计划 → 回到 `waiting_approval`。
5. 执行阶段完成所有章节后进入结果生成与结束状态。

---

## 3. 状态机与进度规则

| 状态               | 含义     | 进度区间 | UI 表现                  |
| ------------------ | -------- | -------- | ------------------------ |
| `analyzing`        | 需求分析 | 0–20     | 显示分析中提示           |
| `planning`         | 生成计划 | 20–30    | 显示计划生成中           |
| `waiting_approval` | 等待确认 | 固定 30  | 显示确认入口（图一布局） |
| `executing`        | 章节执行 | 30–85    | 执行看板（图二布局）     |
| `generating`       | 汇总生成 | 85–100   | 执行看板 + 汇总提示      |
| `completed`        | 完成     | 100      | 展示最终结果             |
| `error`            | 失败     | -        | 错误提示 + 重试          |

---

## 4. UI 交互设计（基于截图布局）

![alt text](../images/image-33.png)

![alt text](../images/image-32.png)

### 4.1 计划确认视图（图一）

**页面布局**

- 顶部：
  - 左侧状态：`DEEPRESEARCH 正在规划`
  - 右侧进度提示：`30% 计划生成中`
- 主卡片：研究计划概览（Plan Card）
  - 标题区：研究标题与描述
  - 章节区：章节列表（卡片式分块，显示标题/描述/序号）
  - 元信息：预计耗时 / 难度等级
  - 角标：`PLANNING v1.2`（版本标识）
- 右下角主按钮：**确认计划并开始研究**

**交互规则**

- 仅当 `status = waiting_approval` 时按钮可用。
- 点击按钮后立即切换至执行看板（图二），并开始章节执行。
- 计划卡片为只读，不允许直接编辑章节。

### 4.2 执行看板（图二）

**页面布局**

- 顶部：
  - 总进度条 + 当前任务状态
  - `AI AGENT ACTIVE` 标识
- 左侧：执行流程树
  - 1. 需求分析（已完成）
  - 2. 研究计划生成（已完成）
  - 3. 章节深入研究（当前执行）
    - 子章节列表（当前正在执行章节高亮）
- 中央：
  - 当前章节标题与正文
  - 流式内容实时追加
- 右侧：研究上下文
  - 关键词标签
  - 当前研究方向
  - 活动来源（引用列表）
- 底部控制区：暂停 / 停止 / 导出

**交互规则**

- 执行阶段不显示“确认计划”按钮。
- 章节执行过程必须能展示实时生成内容。
- 右侧“研究上下文”区域随着章节推进动态更新。

---

## 5. 交互逻辑细节

### 5.1 计划确认

- 确认按钮必须在 `waiting_approval` 后出现。
- 触发确认后立即进入 `executing`。

### 5.2 计划修改

- 计划确认区内提供“修改计划”入口（折叠输入区）。
- 用户输入自然语言反馈后提交。
- 系统重写计划并重新进入 `waiting_approval`。
- 重写完成后必须再次确认才能执行。

### 5.3 工具调用保护

- `waiting_approval` 状态 **不得出现工具调用记录**。
- 只有 `executing` 后才允许工具调用与结果展示。

---

## 6. 节点输出内容（按流程顺序）

### 6.1 analyze_question

**输出内容**

- `analysis`
  - `coreTheme`
  - `keywords[]`
  - `complexity`
  - `estimatedTime`
  - `researchDirections[]`
  - `sourceTypes[]`
- `status = planning`
- `progress = 20`

### 6.2 generate_plan

**输出内容**

- `plan`
  - `title`
  - `description`
  - `objectives[]`
  - `methodology[]`
  - `expectedOutcome`
  - `sections[]`（`title` / `description` / `priority`）
- `status = waiting_approval`
- `progress = 30`
- `approvalStatus = pending`

### 6.3 human_approval

**输出内容**

- `approvalStatus = approved | rejected`
- `userFeedback`（仅拒绝时存在）
- 状态流向：
  - approved → `executing`
  - rejected → `revise_plan`

### 6.4 revise_plan

**输出内容**

- `plan`（根据用户反馈更新后的完整计划）
- `status = waiting_approval`
- `progress = 30`
- `userFeedback = undefined`（清空已处理反馈）

### 6.5 research_section

**输出内容**

- `generatedContent[]` 追加当前章节
  - `sectionIndex`
  - `title`
  - `content`（Markdown）
  - `timestamp`
- `progress`（随章节完成递增）
- `status = executing`

### 6.6 generate_canvas

**输出内容**

- `finalArtifact`（Canvas 组件内容）
- `status = completed`
- `progress = 100`

### 6.7 error

**输出内容**

- `status = error`
- `error`（错误信息）

### 6.8 节点展示逻辑（按输出驱动）

> 说明：以下展示逻辑必须严格由节点输出字段驱动，不依赖前端“猜测状态”。

#### analyze_question

- **输出字段**：`analysis`、`status=planning`、`progress=20`
- **展示逻辑**：
  - 顶部状态显示“正在分析问题”。
  - 进度条更新至 0–20 区间。
  - 计划卡显示占位 skeleton（不显示具体章节）。
  - 实时输出区清空，工具调用区隐藏或置空。
  - 允许展示 `analysis.keywords` 为灰色标签（可选）。

#### generate_plan

- **输出字段**：`plan`、`status=waiting_approval`、`progress=30`、`approvalStatus=pending`
- **展示逻辑**：
  - 显示完整计划卡片（标题/描述/章节列表/优先级）。
  - 显示元信息：`analysis.estimatedTime` 与 `analysis.complexity`（若存在）。
  - 显示主按钮“确认计划并开始研究”，可点击。
  - 右侧工具调用区域保持空状态。

#### human_approval

- **输出字段**：`approvalStatus=approved|rejected`、`userFeedback`（拒绝时）
- **展示逻辑**：
  - `approved`：按钮进入 loading/禁用态，页面切换至执行看板。
  - `rejected`：显示“正在调整计划…”提示，隐藏执行看板内容。
  - `userFeedback` 作为只读回显（可选），便于用户确认已提交。

#### revise_plan

- **输出字段**：更新后的 `plan`、`status=waiting_approval`、`progress=30`
- **展示逻辑**：
  - 重新渲染计划卡片（替换旧章节内容）。
  - 主按钮恢复可点击状态。
  - 若存在版本角标（如 `PLANNING v1.x`），更新为最新版本。

#### research_section

- **输出字段**：`generatedContent[]` 追加、`status=executing`、`progress` 递增
- **展示逻辑**：
  - 切换到执行看板（图二布局）。
  - 左侧流程树：已完成章节标记完成点，当前章节高亮。
  - 中央区域显示最新章节标题与 Markdown 正文。
  - 进度条随章节完成递增（30–85）。
  - 工具调用区开始展示调用与结果流。

#### generate_canvas

- **输出字段**：`finalArtifact`、`status=completed`、`progress=100`
- **展示逻辑**：
  - 执行看板保持可见，顶部状态更新为“研究完成”。
  - 将 `finalArtifact` 注入结果区或右侧 Canvas 面板入口。
  - 允许用户导出/保存研究结果。

#### error

- **输出字段**：`status=error`、`error`
- **展示逻辑**：
  - 当前视图停止流式更新。
  - 显示错误卡片与“重试/重新开始”入口。
  - 禁用确认与执行相关按钮。

---

## 7. 数据快照要求（前端渲染必需）

前端需要获取以下字段以恢复状态：

- `status`、`progress`
- `plan`、`generatedContent`
- `analysis`（可选展示）
- `finalArtifact`
- `error`
- `approvalStatus`、`userFeedback`

---

## 8. 失败与恢复规则

- 刷新页面后：
  - `waiting_approval` → 继续显示计划确认 UI。
  - `executing` → 进入执行看板并恢复流式内容。
- 若计划生成失败：显示错误卡片与重试入口。
- 若反馈为空：禁止提交并提示“请输入修改建议”。

---

## 9. 验收标准

- 计划生成后 **不会自动执行**，必须用户确认。
- 反馈修改后 **必须重新确认** 才能执行。
- 计划确认视图与执行看板视图 **明显区分且可切换**。
- 确认前不出现工具调用与章节执行日志。
- 刷新页面后状态可正确恢复到对应视图。
