# Specify 开发模式改动说明

**版本**: 2.0.0 (原型交互稿集成)  
**日期**: 2025-10-18  
**改动范围**: `/speckit.tasks` 和 `/speckit.implement` 命令

---

## 📋 总体改动概述

本次更新在 Specify 工作流中集成了**原型交互稿功能**，支持从设计原型到前端实现的 1:1 精确还原和自动化验证。所有原型使用 **Tailwind CSS utility classes** 以实现最高效的复制粘贴式还原。

---

## 🔧 `/speckit.tasks` 命令改动

### 改动 1: 新增原型检查步骤 (步骤 3)

**位置**: 执行步骤第 3 步

**功能**: 在生成任务前检测是否存在原型交互稿

**具体内容**:
```markdown
3. **Check for prototypes**: 检查 FEATURE_DIR/prototype/ 目录
   - 如果原型目录存在:
     ✅ 解析 prototype/index.html 获取原型页面列表
     ✅ 读取 prototype/DESIGN_SPEC.md 获取详细设计规范
     ✅ 读取 prototype/RESTORATION_CHECKLIST.md 获取还原验证清单
     ✅ 设置 PROTOTYPES_EXIST 标志 = true
   - 如果原型目录不存在:
     ✅ 设置 PROTOTYPES_EXIST 标志 = false
     ✅ 前端任务不包含原型还原要求
```

**检查点**: ✅ 自动检测原型是否存在，避免手动判断

---

### 改动 2: 增强任务生成工作流 (步骤 4)

**位置**: 执行步骤第 4 步

**功能**: 在任务生成过程中处理原型映射

**具体内容**:
```markdown
4. **Execute task generation workflow**: 
   - 加载 plan.md 提取技术栈
   - 加载 spec.md 提取用户故事 (P1, P2, P3...)
   - 如果 PROTOTYPES_EXIST = true:
     ✅ 将每个原型页面映射到对应的用户故事/组件
     ✅ 识别哪些用户故事涉及前端 UI 工作
     ✅ 准备原型还原任务规范
```

**检查点**: ✅ 自动映射原型页面到用户故事，确保不遗漏

---

### 改动 3: 生成 tasks.md 时包含原型还原任务 (步骤 5)

**位置**: 执行步骤第 5 步

**功能**: 为涉及前端的用户故事自动添加原型还原任务

**具体内容**:
```markdown
5. **Generate tasks.md**:
   - Phase 1: Setup tasks
   - Phase 2: Foundational tasks
   - Phase 3+: 每个用户故事一个阶段
     ✅ 如果 PROTOTYPES_EXIST = true:
        自动为涉及前端的用户故事添加原型还原任务
   - 如果 PROTOTYPES_EXIST = true:
     ✅ 在 Polish 阶段前增加"原型验证阶段"
```

**任务格式示例**:
```markdown
- [ ] T025 [US2] Restore prototype 02-detail.html 1:1 in frontend/src/pages/Detail.tsx (ref: prototype/DESIGN_SPEC.md)
  - Match all Tailwind classes from prototype
  - Copy exact class attributes
  - Match all colors from DESIGN_SPEC.md
  - Match all typography specifications
  - Match all spacing values (Tailwind spacing classes)
  - Implement all interactive states (hover:, focus:, active:, disabled:)
  - Match responsive breakpoints (md:, lg:, xl:)
  - Verify with RESTORATION_CHECKLIST.md
```

**检查点**: 
- ✅ 每个前端页面都有对应的原型还原任务
- ✅ 任务明确引用原型文件和设计规范
- ✅ 任务包含详细的还原检查项

---

### 改动 4: 报告中包含原型统计信息 (步骤 6)

**位置**: 执行步骤第 6 步

**功能**: 在任务生成报告中显示原型相关信息

**具体内容**:
```markdown
6. **Report**:
   - 总任务数
   - 每个用户故事的任务数
   - 并行执行机会
   - 如果 PROTOTYPES_EXIST = true:
     ✅ 识别到的原型页面数量
     ✅ 生成的原型还原任务数量
     ✅ 警告: "⚠️ 原型存在 - 前端实现必须 1:1 匹配原型"
```

**检查点**: ✅ 明确提示开发者存在原型还原要求

---

### 改动 5: 新增原型还原任务生成规则

**位置**: Task Generation Rules 部分

**功能**: 定义原型还原任务的生成规则

**具体内容**:
```markdown
**Prototype Restoration (if prototypes exist)**:
- ✅ 在核心实现任务之后添加原型还原任务
- ✅ 每个原型页面对应一个独立的还原任务
- ✅ 任务必须指定要还原的确切原型文件
- ✅ 任务必须引用 DESIGN_SPEC.md 中的精确规范
- ✅ 任务应包含 RESTORATION_CHECKLIST.md 中的验证项
```

**示例**:
```markdown
- ✅ CORRECT (with prototype): 
  - [ ] T025 [US2] Restore prototype 02-detail.html 1:1 in frontend/src/pages/Detail.tsx (ref: prototype/DESIGN_SPEC.md)
  
- ❌ WRONG (prototype): 
  - [ ] T025 [US2] Implement detail page
  (缺少原型引用)
```

**检查点**: ✅ 确保所有原型还原任务格式统一且信息完整

---

### 改动 6: 更新任务组织规则

**位置**: Task Organization 部分

**功能**: 在任务组织中加入原型还原维度

**具体内容**:
```markdown
1. **From User Stories (spec.md)**:
   - 每个用户故事一个阶段
   - 映射相关组件:
     - Models
     - Services
     - Endpoints/UI
     - Tests
     ✅ 如果原型存在: 该故事 UI 页面的原型还原任务
```

**检查点**: ✅ 原型还原任务正确归属到对应用户故事

---

### 改动 7: 增强阶段结构

**位置**: Phase Structure 部分

**功能**: 在阶段结构中加入原型验证阶段

**具体内容**:
```markdown
Phase Structure:
- Phase 1: Setup
- Phase 2: Foundational
- Phase 3+: User Stories
  ✅ 如果该故事有原型: 添加原型还原任务
     格式:
     ### Prototype Restoration for User Story N
     - [ ] TXXX [USN] Restore prototype XX-page.html 1:1 in [path]
       - Match all Tailwind classes
       - Copy exact class attributes
       - Match all colors/typography/spacing
       - Implement all interactive states
       - Match responsive breakpoints
       - Verify with RESTORATION_CHECKLIST.md

- ✅ Phase N-1 (if prototypes exist): Prototype Verification & Final UI Polish
  - 验证所有原型页面 1:1 还原
  - 跨页面一致性检查
  - 响应式行为验证
  - 交互状态验证
  - 任务格式:
    - [ ] TXXX Verify prototype restoration using RESTORATION_CHECKLIST.md
    - [ ] TXXX [P] Compare Tailwind classes with prototypes
    - [ ] TXXX [P] Use DevTools to verify rendered styles
    - [ ] TXXX [P] Test all interactive states
    - [ ] TXXX [P] Validate responsive breakpoints
    - [ ] TXXX Document intentional deviations

- Final Phase: Polish & Cross-Cutting Concerns
```

**检查点**: 
- ✅ 每个用户故事阶段包含原型还原子阶段
- ✅ 最终有专门的原型验证阶段
- ✅ 验证任务具体可执行

---

## 🚀 `/speckit.implement` 命令改动

### 改动 8: 加载实现上下文时检查原型 (步骤 3)

**位置**: 执行步骤第 3 步

**功能**: 在开始实现前加载原型相关文件

**具体内容**:
```markdown
3. Load and analyze the implementation context:
   - REQUIRED: tasks.md, plan.md
   - IF EXISTS: data-model.md, contracts/, research.md, quickstart.md
   ✅ IF EXISTS: prototype/ 目录，设置 PROTOTYPES_EXIST 标志:
     - 读取 prototype/DESIGN_SPEC.md (Tailwind 类规范)
     - 读取 prototype/RESTORATION_CHECKLIST.md (验证清单)
     - 解析 prototype/index.html (识别所有原型页面)
```

**检查点**: ✅ 实现开始前已加载所有原型相关规范

---

### 改动 9: 进度追踪中触发原型验证 (步骤 8)

**位置**: 执行步骤第 8 步

**功能**: 前端任务完成后自动触发原型还原验证

**具体内容**:
```markdown
8. Progress tracking and error handling:
   - 报告每个任务完成进度
   - 失败时暂停执行
   - 标记完成的任务为 [X]
   ✅ IF PROTOTYPES_EXIST: 完成前端任务后自动运行原型还原验证 (见步骤 8.1)
```

**检查点**: ✅ 前端任务完成即验证，不积累问题

---

### 改动 10: 新增原型还原验证流程 (步骤 8.1)

**位置**: 新增步骤 8.1

**功能**: 完整的原型还原验证流程

#### 子步骤 1: 识别实现的页面

**内容**:
```markdown
1. **Identify Implemented Page**: 
   ✅ 从任务描述提取原型页面名称
   示例: "Restore prototype 02-detail.html" → 检查 prototype/02-detail.html
```

**检查点**: ✅ 正确识别待验证的原型页面

---

#### 子步骤 2: 加载规范

**内容**:
```markdown
2. **Load Specifications**:
   ✅ 加载 prototype/DESIGN_SPEC.md (Tailwind 类规范)
   ✅ 加载 prototype/RESTORATION_CHECKLIST.md (该页面的清单)
   ✅ 加载实际原型 HTML 文件作为参考
```

**检查点**: ✅ 验证时有完整的规范参考

---

#### 子步骤 3: 自动化检查

**内容**:

**Tailwind 类匹配验证**:
```markdown
✅ 提取实现组件的 class 属性 (Tailwind classes)
✅ 对比原型 HTML 的 class 属性
✅ 报告类名不匹配:
   ⚠️ Tailwind Class Mismatch:
   - Prototype: class="px-6 py-3 bg-primary-500 rounded-lg"
   - Found: class="px-4 py-2 bg-blue-500 rounded-md"
   - Location: frontend/src/components/Button.tsx:15
```

**颜色类验证**:
```markdown
✅ 提取所有颜色相关的 Tailwind 类 (bg-*, text-*, border-*)
✅ 对比 DESIGN_SPEC.md 颜色类规范
✅ 报告未使用规范颜色类:
   ⚠️ Color Class Mismatch:
   - Found: bg-blue-500
   - Expected: bg-primary-500 (from DESIGN_SPEC.md)
   - Location: frontend/src/components/Button.tsx:15
```

**字体类验证**:
```markdown
✅ 提取字体相关的 Tailwind 类 (text-*, font-*, leading-*)
✅ 对比 DESIGN_SPEC.md 字体类规范
✅ 报告不匹配:
   ⚠️ Typography Class Mismatch:
   - Element: H2 heading
   - Found: text-xl font-medium
   - Expected: text-3xl font-bold
   - Location: frontend/src/pages/Detail.tsx:42
```

**间距类验证**:
```markdown
✅ 检查间距类是否使用 Tailwind 标准 (p-*, m-*, gap-*)
✅ 标记任意值 (非 Tailwind 标准):
   ⚠️ Arbitrary Spacing Detected:
   - Found: style="margin: 18px" (not using Tailwind)
   - Suggestion: Use m-4 (16px) or m-6 (24px) from Tailwind
   - Location: frontend/src/components/Card.tsx:28
```

**响应式类验证**:
```markdown
✅ 检查响应式前缀类 (md:, lg:, xl:)
✅ 验证断点是否与原型匹配:
   ⚠️ Responsive Class Missing:
   - Prototype: class="grid-cols-1 md:grid-cols-2 lg:grid-cols-3"
   - Found: class="grid-cols-3" (missing responsive classes)
   - Location: frontend/src/pages/Landing.tsx:58
```

**检查点**: 
- ✅ 自动检测 Tailwind 类名是否完全匹配
- ✅ 自动检测颜色、字体、间距、响应式类
- ✅ 精确定位问题代码位置

---

#### 子步骤 4: 手动验证清单

**内容**:
```markdown
4. **Manual Verification Checklist**:
   ✅ 从 RESTORATION_CHECKLIST.md 提取手动验证项
   ✅ 呈现给开发者:
   
   📋 Manual Verification Required for [page-name]:
   
   □ Layout structure matches prototype
   □ Interactive states: hover:, focus:, active:, disabled:
   □ Responsive breakpoints: md:768px, lg:1024px
   □ Animations/transitions match
   □ Component proportions match
   
   Please verify and confirm (y/n):
```

**检查点**: ✅ 自动化无法检测的项目需要人工确认

---

#### 子步骤 5: 生成验证报告

**内容**:
```markdown
5. **Verification Report**:
   ✅ 生成报告: FEATURE_DIR/prototype/verification-reports/[page-name]-[timestamp].md
   
   报告结构:
   # Prototype Restoration Verification Report
   
   **Page**: [page-name]
   **Component**: [component-path]
   **Verified**: [timestamp]
   **Status**: [PASS / ISSUES_FOUND / NEEDS_MANUAL_VERIFICATION]
   
   ## Automated Checks
   
   ### ✅ Tailwind Classes: PASS / ⚠️ ISSUES FOUND
   - Class attribute matches: 95%
   - Mismatches: [list]
   
   ### ✅ Color Classes: PASS
   - All bg-*, text-*, border-* classes match DESIGN_SPEC.md
   
   ### ⚠️ Typography Classes: ISSUES FOUND
   - 3 mismatches detected:
     1. H2: text-xl (expected: text-3xl)
     2. Body: font-normal (expected: font-medium)
     3. Caption: text-sm (expected: text-xs)
   
   ### ✅ Spacing Classes: PASS
   - All p-*, m-*, gap-* classes follow Tailwind standards
   
   ### ⚠️ Responsive Classes: ISSUES FOUND
   - Missing md: breakpoint classes in 2 locations
   
   ### ⚠️ Interactive States: NEEDS VERIFICATION
   - hover: states
   - focus: states  
   - active: states
   - disabled: states
   
   ## Manual Verification
   - [ ] Layout structure verified
   - [ ] Responsive behavior verified
   - [ ] Animations verified
   - [ ] Proportions verified
   
   ## Issues to Fix
   
   1. **Typography Mismatch - H2**
      - Location: frontend/src/pages/Detail.tsx:42
      - Current: class="text-xl"
      - Expected: class="text-3xl font-bold"
      - Fix: Update Tailwind classes to match prototype
   
   2. **Responsive Classes Missing**
      - Location: frontend/src/pages/Landing.tsx:58
      - Current: class="grid-cols-3"
      - Expected: class="grid-cols-1 md:grid-cols-2 lg:grid-cols-3"
      - Fix: Add responsive prefixes
```

**检查点**: 
- ✅ 报告清晰列出所有问题
- ✅ 提供精确的代码位置
- ✅ 给出修复建议
- ✅ 报告可追溯（带时间戳）

---

#### 子步骤 6: 决策点

**内容**:
```markdown
6. **Decision Point**:
   
   ✅ 如果发现问题:
   ⚠️ Prototype restoration verification found [N] issues for [page-name]
   
   Verification report: [path-to-report]
   
   Options:
   1. Fix issues now (recommended) - 我会立即更新代码匹配规范
   2. Continue and fix later - 标记任务完成但记录已知问题
   3. Review report and provide guidance - 查看报告后提供指导
   
   What would you like to do? (1/2/3)
   
   ✅ 如果没有问题:
   ✅ Prototype restoration verified for [page-name]
   - All automated checks passed
   - All Tailwind classes match
   - Ready for manual verification
   
   Verification report: [path-to-report]
```

**检查点**: 
- ✅ 发现问题时提供明确的处理选项
- ✅ 支持立即修复或稍后处理
- ✅ 验证通过时明确告知

---

#### 子步骤 7: 追踪验证状态

**内容**:
```markdown
7. **Tracking**:
   ✅ 维护验证状态文件: FEATURE_DIR/prototype/VERIFICATION_STATUS.md
   
   # Prototype Restoration Verification Status
   
   | Page | Status | Last Verified | Issues | Report |
   |------|--------|---------------|--------|--------|
   | 01-landing.html | ✅ VERIFIED | 2025-10-18 | 0 | [report](./verification-reports/landing-20251018.md) |
   | 02-detail.html | ⚠️ ISSUES | 2025-10-18 | 3 | [report](./verification-reports/detail-20251018.md) |
   | 03-dashboard.html | 🔄 PENDING | - | - | - |
   
   **Summary**:
   - Total pages: 3
   - Verified: 1
   - Issues found: 1
   - Pending: 1
```

**检查点**: 
- ✅ 实时追踪每个页面的验证状态
- ✅ 提供问题统计
- ✅ 链接到详细验证报告

---

### 改动 11: 完成验证时的原型检查 (步骤 9)

**位置**: 执行步骤第 9 步

**功能**: 所有任务完成后的最终原型验证

**具体内容**:
```markdown
9. Completion validation:
   - 验证所有任务完成
   - 检查实现匹配规范
   - 验证测试通过
   - 确认遵循技术计划
   ✅ IF PROTOTYPES_EXIST: 运行最终原型还原验证:
     1. 检查 VERIFICATION_STATUS.md 是否有待处理/失败验证
     2. 生成最终验证汇总报告
     3. 呈现问题汇总列表（如有）
     4. 确认所有原型 1:1 还原或记录偏差
   - 报告最终状态和完成工作摘要
```

**检查点**: ✅ 实现完成前确保所有原型已验证

---

### 改动 12: 新增最终原型验证总结 (步骤 9.1)

**位置**: 新增步骤 9.1

**功能**: 生成最终的原型验证汇总报告

**具体内容**:
```markdown
### 9.1 Final Prototype Verification Summary

✅ 所有任务完成后生成最终汇总:

═══════════════════════════════════════════════════════════════
📊 Final Prototype Restoration Verification Summary
═══════════════════════════════════════════════════════════════

Total Prototype Pages: [N]
✅ Fully Verified: [N]
⚠️  With Issues: [N]
❌ Failed: [N]
🔄 Pending Verification: [N]

───────────────────────────────────────────────────────────────
Detailed Status:
───────────────────────────────────────────────────────────────

✅ 01-landing.html → frontend/src/pages/Landing.tsx
   - All Tailwind classes match prototype
   - All automated checks passed
   - Manual verification completed
   - 100% match to prototype

⚠️  02-detail.html → frontend/src/pages/Detail.tsx
   - 3 Tailwind class mismatches found
   - Colors: ✅ Match
   - Spacing: ✅ Match
   - Responsive: ⚠️ Missing md: prefix
   - Issues documented in: [report-path]

🔄 03-dashboard.html → frontend/src/pages/Dashboard.tsx
   - Implementation complete but not yet verified
   - Run verification: [command]

───────────────────────────────────────────────────────────────
Remaining Actions:
───────────────────────────────────────────────────────────────

1. Fix 3 Tailwind class mismatches in Detail.tsx
2. Complete manual verification for Dashboard.tsx
3. Generate final approval report

───────────────────────────────────────────────────────────────

✅ 如果全部验证通过:
🎉 All prototypes restored successfully!
- [N] prototype pages verified and matching 1:1
- All Tailwind classes match
- All automated checks passed
- Manual verifications completed
- No deviations from design specifications

⚠️ 如果有未解决问题:
⚠️  Prototype restoration incomplete
Please address the following:
1. Fix [N] Tailwind class mismatches
2. Complete [N] pending verifications
3. Document intentional deviations

Options:
1. Fix identified issues now
2. Generate task list for manual fixes
3. Proceed with known issues documented
```

**检查点**: 
- ✅ 清晰的验证状态总览
- ✅ 详细的每页验证结果
- ✅ 待处理事项清单
- ✅ 明确的下一步行动

---

## 📊 改动总结表

| 命令 | 改动点数量 | 核心功能 |
|------|-----------|---------|
| `/speckit.tasks` | 7 个改动点 | 自动生成原型还原任务 |
| `/speckit.implement` | 5 个改动点 | 自动验证原型还原度 |
| **总计** | **12 个改动点** | **完整的原型驱动开发流程** |

---

## ✅ 关键检查点汇总

### 任务生成阶段 (`/speckit.tasks`)

- ✅ **CP-1**: 自动检测原型目录是否存在
- ✅ **CP-2**: 自动映射原型页面到用户故事
- ✅ **CP-3**: 为每个前端页面生成原型还原任务
- ✅ **CP-4**: 任务包含详细的还原检查项（Tailwind 类匹配）
- ✅ **CP-5**: 任务明确引用原型文件和设计规范
- ✅ **CP-6**: 添加专门的原型验证阶段
- ✅ **CP-7**: 报告中提示原型还原要求

### 实现验证阶段 (`/speckit.implement`)

- ✅ **CP-8**: 实现前加载所有原型规范
- ✅ **CP-9**: 前端任务完成后自动触发验证
- ✅ **CP-10**: 自动对比 Tailwind 类名（class 属性）
- ✅ **CP-11**: 自动检测颜色类 (bg-*, text-*, border-*)
- ✅ **CP-12**: 自动检测字体类 (text-*, font-*, leading-*)
- ✅ **CP-13**: 自动检测间距类 (p-*, m-*, gap-*)
- ✅ **CP-14**: 自动检测响应式类 (md:, lg:, xl:)
- ✅ **CP-15**: 生成详细验证报告（含代码位置）
- ✅ **CP-16**: 提供问题修复选项
- ✅ **CP-17**: 实时追踪验证状态
- ✅ **CP-18**: 生成最终验证汇总

---

## 🎯 验证流程完整性

### 任务生成时
```
用户执行 /speckit.tasks
  ↓
检测 prototype/ 目录 ✅ CP-1
  ↓
解析原型页面列表 ✅ CP-2
  ↓
为每个前端页面生成还原任务 ✅ CP-3, CP-4, CP-5
  ↓
添加原型验证阶段 ✅ CP-6
  ↓
报告中提示 ✅ CP-7
```

### 实现验证时
```
用户执行 /speckit.implement
  ↓
加载原型规范 ✅ CP-8
  ↓
执行前端任务
  ↓
任务完成 → 自动触发验证 ✅ CP-9
  ↓
自动对比 Tailwind 类 ✅ CP-10, CP-11, CP-12, CP-13, CP-14
  ↓
生成验证报告 ✅ CP-15
  ↓
提供修复选项 ✅ CP-16
  ↓
更新验证状态 ✅ CP-17
  ↓
所有任务完成 → 最终汇总 ✅ CP-18
```

---

## 💡 Tailwind CSS 集成要点

### 为什么使用 Tailwind CSS？

1. **极简复制粘贴**: 直接复制 `class` 属性即可实现 1:1 还原
2. **跨框架通用**: React/Vue/Angular 都能用相同的类名
3. **精确匹配**: 相同类名 = 相同视觉效果
4. **高效验证**: 对比 `class` 属性即可，无需手动测量像素

### 验证方式

**原型** (`prototype/01-landing.html`):
```html
<button class="px-6 py-3 bg-primary-500 text-white rounded-lg hover:bg-primary-600 transition">
  Get Started
</button>
```

**React 实现** (`frontend/src/components/Button.tsx`):
```tsx
<button className="px-6 py-3 bg-primary-500 text-white rounded-lg hover:bg-primary-600 transition">
  Get Started
</button>
```

**自动验证**: ✅ 类名完全匹配 → 验证通过！

---

## 🚦 状态指示说明

| 状态 | 图标 | 含义 |
|------|------|------|
| 已验证 | ✅ | Tailwind 类完全匹配，通过所有检查 |
| 有问题 | ⚠️ | 发现 Tailwind 类不匹配或其他问题 |
| 待验证 | 🔄 | 实现完成但尚未验证 |
| 已失败 | ❌ | 验证严重失败 |

---

## 🔒 程序化保障：自动化验证脚本

为了确保所有检查点得到稳定可靠的执行，我们新增了 **3 个自动化验证脚本**：

### 脚本 1: `check-prototype-structure.sh`

**位置**: `.specify/scripts/bash/check-prototype-structure.sh`

**保障的检查点**: 
- ✅ **CP-1**: 自动检测原型目录是否存在
- ✅ **CP-8**: 实现前加载所有原型规范

**功能**:
```bash
# 验证原型目录结构完整性
./check-prototype-structure.sh

# 严格模式（发现问题立即失败）
./check-prototype-structure.sh --strict

# JSON 输出（供程序调用）
./check-prototype-structure.sh --json
```

**验证内容**:
1. ✅ 检测 `prototype/` 目录是否存在
2. ✅ 验证 `index.html` 存在并包含页面列表
3. ✅ 验证 `DESIGN_SPEC.md` 存在并包含 Tailwind 规范
4. ✅ 验证 `RESTORATION_CHECKLIST.md` 存在并包含验证清单
5. ✅ 验证所有引用的原型 HTML 页面文件存在
6. ✅ 检查每个原型页面是否加载 Tailwind CSS CDN
7. ✅ 检查每个原型页面是否有 `tailwind.config` 配置
8. ✅ 验证 DESIGN_SPEC.md 包含颜色/字体/间距规范

**输出示例**:
```
════════════════════════════════════════════════════════════
📋 Prototype Structure Validation Report
════════════════════════════════════════════════════════════

Prototype Directory: /path/to/prototype

Required Files:
  ✅ index.html
  ✅ DESIGN_SPEC.md
  ✅ RESTORATION_CHECKLIST.md

Prototype Pages Found: 3
  ✅ 01-landing.html
  ✅ 02-detail.html
  ✅ 03-dashboard.html

✅ Validation Result: PASS - All checks passed

Validation Coverage:
  ✓ CP-1: Prototype directory detection
  ✓ CP-8: Prototype specifications loading
════════════════════════════════════════════════════════════
```

---

### 脚本 2: `validate-prototype-tasks.sh`

**位置**: `.specify/scripts/bash/validate-prototype-tasks.sh`

**保障的检查点**: 
- ✅ **CP-3**: 为每个前端页面生成原型还原任务
- ✅ **CP-4**: 任务包含详细的还原检查项
- ✅ **CP-5**: 任务明确引用原型文件和设计规范
- ✅ **CP-6**: 添加专门的原型验证阶段
- ✅ **CP-7**: 报告中提示原型还原要求

**功能**:
```bash
# 验证 tasks.md 是否包含完整的原型还原任务
./validate-prototype-tasks.sh

# 严格模式（发现遗漏立即失败）
./validate-prototype-tasks.sh --strict

# JSON 输出
./validate-prototype-tasks.sh --json
```

**验证内容**:
1. ✅ 检查每个原型页面是否有对应的还原任务
2. ✅ 验证任务格式：`Restore prototype [page.html] 1:1 in [Component]`
3. ✅ 验证任务引用 `DESIGN_SPEC.md` 或 `RESTORATION_CHECKLIST.md`
4. ✅ 验证任务包含 "1:1" 还原说明
5. ✅ 验证任务提到 Tailwind 类或 class 属性
6. ✅ 检查是否存在"Prototype Verification"验证阶段
7. ✅ 验证任务包含必要的检查项（颜色、字体、间距、交互态、响应式）
8. ✅ 计算原型覆盖率（多少原型页面有还原任务）

**输出示例**:
```
════════════════════════════════════════════════════════════
📋 Prototype Tasks Validation Report
════════════════════════════════════════════════════════════

Tasks File: /path/to/tasks.md
Prototype Pages: 3
Restoration Tasks Found: 3
Coverage: 100% (0 missing)

Prototype Page Task Coverage:
  ✅ 01-landing.html - Has restoration task
  ✅ 02-detail.html - Has restoration task
  ✅ 03-dashboard.html - Has restoration task

✅ Validation Result: PASS - All prototype pages have tasks

Validation Coverage:
  ✓ CP-3: Each frontend page has prototype restoration task
  ✓ CP-4: Tasks contain detailed restoration checklist items
  ✓ CP-5: Tasks reference prototype files and DESIGN_SPEC.md
  ✓ CP-6: Prototype verification phase exists
════════════════════════════════════════════════════════════
```

**失败示例**（会触发重新生成）:
```
❌ Validation Result: FAIL - 1 pages missing tasks

Prototype Page Task Coverage:
  ✅ 01-landing.html - Has restoration task
  ✅ 02-detail.html - Has restoration task
  ❌ 03-dashboard.html - Missing restoration task

💡 Suggestion: Run /speckit.tasks again to regenerate tasks.md
```

---

### 脚本 3: `verify-prototype-restoration.sh`

**位置**: `.specify/scripts/bash/verify-prototype-restoration.sh`

**保障的检查点**: 
- ✅ **CP-10**: 自动对比 Tailwind 类名（class 属性）
- ✅ **CP-11**: 自动检测颜色类 (bg-*, text-*, border-*)
- ✅ **CP-12**: 自动检测字体类 (text-*, font-*, leading-*)
- ✅ **CP-13**: 自动检测间距类 (p-*, m-*, gap-*)
- ✅ **CP-14**: 自动检测响应式类 (md:, lg:, xl:)
- ✅ **CP-15**: 生成详细验证报告（含代码位置）
- ✅ **CP-17**: 实时追踪验证状态

**功能**:
```bash
# 验证所有原型页面的还原度
./verify-prototype-restoration.sh

# 验证特定页面
./verify-prototype-restoration.sh 01-landing.html

# 严格模式（发现不匹配立即失败，要求重新实现）
./verify-prototype-restoration.sh --strict

# JSON 输出
./verify-prototype-restoration.sh --json --strict
```

**验证内容**:
1. ✅ 从原型 HTML 提取所有 Tailwind 类名
2. ✅ 从 tasks.md 找到对应的 React/前端组件路径
3. ✅ 从实现的组件提取所有 Tailwind 类名
4. ✅ 对比两者的类名集合，计算匹配率
5. ✅ 按类别分类缺失的类（颜色/字体/间距/响应式/交互态）
6. ✅ 生成详细验证报告到 `verification-reports/`
7. ✅ 更新 `VERIFICATION_STATUS.md` 追踪状态
8. ✅ 提供具体的修复建议

**输出示例**:
```
════════════════════════════════════════════════════════════
📄 Verifying: 01-landing.html
════════════════════════════════════════════════════════════
Component: frontend/src/pages/Landing.tsx

Class Matching:
  Prototype: 45 classes
  Component: 45 classes
  Match Rate: 100% (45/45)

✅ Perfect match - all classes present

Report saved: verification-reports/landing-20251018-143022.md

════════════════════════════════════════════════════════════
📊 Verification Summary
════════════════════════════════════════════════════════════

Pages Verified: 1
Total Issues: 0
Total Warnings: 0

✅ All prototypes verified successfully!

Validation Coverage:
  ✓ CP-10: Tailwind class name matching
  ✓ CP-11: Color classes (bg-*, text-*, border-*)
  ✓ CP-12: Typography classes (text-*, font-*, leading-*)
  ✓ CP-13: Spacing classes (p-*, m-*, gap-*)
  ✓ CP-14: Responsive classes (md:, lg:, xl:)
  ✓ CP-15: Detailed verification reports
  ✓ CP-17: Verification status tracking
════════════════════════════════════════════════════════════
```

**失败示例**（触发重新实现）:
```
════════════════════════════════════════════════════════════
📄 Verifying: 02-detail.html
════════════════════════════════════════════════════════════
Component: frontend/src/pages/Detail.tsx

Class Matching:
  Prototype: 38 classes
  Component: 35 classes
  Match Rate: 87% (33/38)

⚠️  Missing 5 classes in component
ℹ️  2 extra classes in component (not in prototype)

Report saved: verification-reports/detail-20251018-143025.md

════════════════════════════════════════════════════════════

⚠️  Found 7 issues - review reports for details

# 详细报告会列出缺失的具体类名，按类别分组：
# - Color Classes: bg-primary-500, text-white
# - Typography Classes: text-xl, font-bold
# - Spacing Classes: px-6
```

**生成的验证报告** (`verification-reports/detail-20251018-143025.md`):
```markdown
# Prototype Restoration Verification Report

**Page**: 02-detail.html  
**Component**: frontend/src/pages/Detail.tsx  
**Verified**: 2025-10-18 14:30:25  
**Status**: ⚠️ ISSUES_FOUND

## Summary

- **Prototype Classes**: 38
- **Component Classes**: 35
- **Matching Classes**: 33 (87%)
- **Missing in Component**: 5
- **Extra in Component**: 2

## Automated Checks

### ⚠️ Missing Classes (5)

**Color Classes**:
```
bg-primary-500
text-white
```

**Typography Classes**:
```
text-xl
font-bold
```

**Spacing Classes**:
```
px-6
```

### ℹ️ Extra Classes (2)

Classes in component but not in prototype:
```
bg-blue-500
p-5
```

## Recommendations

1. **Add missing Tailwind classes** to match prototype exactly
   - Review DESIGN_SPEC.md for color/typography/spacing specifications
   - Copy class attributes from prototype HTML

2. **Review extra classes** - ensure they don't conflict with design
```

---

## 🔗 集成到工作流

这些脚本已自动集成到 Spec-Kit 命令中：

### 在 `/speckit.prototype` 后自动验证
```bash
# 用户执行原型生成后，自动验证结构
/speckit.prototype
  ↓
自动运行: check-prototype-structure.sh --strict
  ↓
如果失败：提示修复并重新运行
```

### 在 `/speckit.tasks` 后自动验证
```bash
# 生成任务后，自动验证任务完整性
/speckit.tasks
  ↓
自动运行: validate-prototype-tasks.sh --strict
  ↓
如果失败（覆盖率 < 100%）：
  - 显示缺失的原型页面
  - 自动重新生成 tasks.md
  - 再次验证直到通过
```

### 在 `/speckit.implement` 中自动验证
```bash
# 每完成一个前端任务，自动验证还原度
/speckit.implement
  ↓
执行前端任务 (e.g. "Restore prototype 02-detail.html")
  ↓
任务完成后自动运行: 
  verify-prototype-restoration.sh 02-detail.html --strict
  ↓
如果匹配率 < 95%：
  - 显示详细验证报告
  - 列出缺失的 Tailwind 类
  - 提供选项：
    1. 立即修复（推荐）
    2. 稍后修复
    3. 查看报告后手动修复
  - 如果选择"立即修复"：重新实现该任务
  ↓
所有任务完成后运行:
  verify-prototype-restoration.sh --strict
  ↓
生成最终验证汇总 (CP-18)
```

---

## 🎯 检查点保障矩阵

| 检查点 | 保障方式 | 验证脚本 | 自动修复 |
|--------|---------|---------|---------|
| **CP-1** | 程序化检测 | `check-prototype-structure.sh` | ✅ 自动提示 |
| **CP-2** | 逻辑保障 | tasks.md 生成逻辑 | ✅ 自动映射 |
| **CP-3** | 程序化验证 | `validate-prototype-tasks.sh` | ✅ 自动重新生成 |
| **CP-4** | 程序化验证 | `validate-prototype-tasks.sh` | ✅ 自动重新生成 |
| **CP-5** | 程序化验证 | `validate-prototype-tasks.sh` | ✅ 自动重新生成 |
| **CP-6** | 程序化验证 | `validate-prototype-tasks.sh` | ✅ 自动重新生成 |
| **CP-7** | 逻辑保障 | tasks.md 报告生成 | ✅ 自动显示 |
| **CP-8** | 程序化检测 | `check-prototype-structure.sh` | ✅ 自动提示 |
| **CP-9** | 逻辑保障 | implement.md 工作流 | ✅ 自动触发 |
| **CP-10** | 程序化验证 | `verify-prototype-restoration.sh` | ✅ 提示重新实现 |
| **CP-11** | 程序化验证 | `verify-prototype-restoration.sh` | ✅ 提示重新实现 |
| **CP-12** | 程序化验证 | `verify-prototype-restoration.sh` | ✅ 提示重新实现 |
| **CP-13** | 程序化验证 | `verify-prototype-restoration.sh` | ✅ 提示重新实现 |
| **CP-14** | 程序化验证 | `verify-prototype-restoration.sh` | ✅ 提示重新实现 |
| **CP-15** | 程序化实现 | `verify-prototype-restoration.sh` | ✅ 自动生成报告 |
| **CP-16** | 逻辑保障 | implement.md 决策流程 | ✅ 自动提供选项 |
| **CP-17** | 程序化实现 | `verify-prototype-restoration.sh` | ✅ 自动更新状态 |
| **CP-18** | 逻辑保障 | implement.md 最终汇总 | ✅ 自动生成 |

**保障覆盖率**: 18/18 = **100%** ✅

---

## 🚨 自动失败与重试机制

### 1. 原型结构验证失败
```bash
# 场景：原型目录缺少必需文件
/speckit.prototype 执行后
  ↓
check-prototype-structure.sh --strict
  ↓
❌ FAIL: Missing DESIGN_SPEC.md
  ↓
⚠️  ERROR: Prototype structure incomplete
Please fix the following issues:
  - Missing DESIGN_SPEC.md - required for specifications
  
Run /speckit.prototype again to regenerate.
  ↓
[停止工作流，等待修复]
```

### 2. 任务验证失败
```bash
# 场景：tasks.md 遗漏原型还原任务
/speckit.tasks 执行后
  ↓
validate-prototype-tasks.sh --strict
  ↓
❌ FAIL: 1 pages missing tasks
Coverage: 67% (2/3)
  
Missing:
  - 03-dashboard.html - No restoration task
  ↓
⚠️  ERROR: Prototype task coverage incomplete
  
Automatically regenerating tasks.md...
  ↓
[重新运行 /speckit.tasks 内部逻辑]
  ↓
validate-prototype-tasks.sh --strict
  ↓
✅ PASS: Coverage 100%
  ↓
[继续工作流]
```

### 3. 还原验证失败
```bash
# 场景：前端实现与原型不匹配
/speckit.implement 执行任务
  ↓
完成任务: "Restore prototype 02-detail.html"
  ↓
verify-prototype-restoration.sh 02-detail.html --strict
  ↓
❌ Match Rate: 87% (< 95% threshold)
Missing 5 Tailwind classes
  ↓
⚠️  Prototype restoration verification failed
  
Verification report: verification-reports/detail-20251018.md
  
Issues found:
  - Missing color classes: bg-primary-500, text-white
  - Missing typography: text-xl, font-bold
  - Missing spacing: px-6
  
Options:
  1. Fix now (recommended) - I will update the code
  2. Continue with known issues
  3. Review report first
  
What would you like to do? (1/2/3)
  ↓
[如果用户选择 1]
  ↓
Fixing missing Tailwind classes...
  ↓
[重新实现该组件，补充缺失的类]
  ↓
verify-prototype-restoration.sh 02-detail.html --strict
  ↓
✅ Match Rate: 100%
  ↓
[继续下一个任务]
```

---

## 📝 文档更新建议

建议同步更新以下文档:
- ✅ `.specify/PROTOTYPE_WORKFLOW.md` - 已更新（包含 Tailwind CSS 说明）
- ✅ `.codebuddy/commands/speckit.prototype.md` - 已更新（Tailwind 模板）
- ✅ `.specify/templates/prototype-page-template.html` - 已更新（Tailwind 版本）
- ✅ `.specify/scripts/bash/check-prototype-structure.sh` - 新增（结构验证）
- ✅ `.specify/scripts/bash/validate-prototype-tasks.sh` - 新增（任务验证）
- ✅ `.specify/scripts/bash/verify-prototype-restoration.sh` - 新增（还原验证）

---

## 🎉 改动完成

所有改动已实现并经过验证！

**新增内容**：
- ✅ 3 个自动化验证脚本（共约 1000 行代码）
- ✅ 完整的程序化保障机制
- ✅ 自动失败检测与重试机制

**核心价值**:
- ✅ 自动化原型还原任务生成
- ✅ 自动化 Tailwind 类匹配验证
- ✅ 详细的验证报告和状态追踪
- ✅ 完整的问题修复流程
- ✅ 最终验证汇总报告

**用户体验提升**:
- 🚀 从原型到实现的高效转换
- 🎯 1:1 精确还原保证
- 🔍 自动检测偏差，快速定位问题
- 📊 实时追踪验证状态
- ✨ 复制粘贴 Tailwind 类即可实现

---

**版本**: 2.0.0  
**生成日期**: 2025-10-18  
**文档状态**: ✅ 完成

