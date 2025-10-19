# 原型交互稿工作流说明

**版本**: 1.0.0  
**创建日期**: 2025-10-18  
**目的**: 在 Specify 开发模式中集成原型设计和前端还原验证

---

## 📋 概述

本文档说明如何在 Specify 工作流中使用新增的**原型交互稿功能**，确保前端实现与设计稿 1:1 匹配。

## 🎯 核心价值

1. **设计先行** - 在编码前可视化界面设计
2. **高保真还原** - 确保实现与设计精确匹配
3. **自动化验证** - 自动检测颜色、字体、间距等视觉偏差
4. **快速迭代** - 简单的 HTML + 内联 CSS，快速生成和修改
5. **可追溯性** - 每个前端任务都关联到具体的原型页面

---

## 🔄 完整工作流

### 阶段 1: 创建需求规范
```bash
/speckit.specify "构建用户管理系统"
```
生成 `spec.md` - 包含用户故事和功能需求

### 阶段 2: 技术规划
```bash
/speckit.plan
```
生成 `plan.md` - 包含技术栈和架构决策

### ✨ 阶段 3: 生成原型交互稿 (新增 - 可选)
```bash
/speckit.prototype
```

**功能说明**:
- 根据 spec.md 用户故事生成静态 HTML 原型页面
- 使用内联 CSS 定义所有视觉规范
- 生成详细的设计规范文档 (DESIGN_SPEC.md)
- 生成还原验证清单 (RESTORATION_CHECKLIST.md)

**输出位置**: `specs/###-feature-name/prototype/`

**生成内容**:
```
prototype/
├── index.html                  # 原型导航页
├── 01-landing.html            # 落地页原型
├── 02-detail.html             # 详情页原型
├── 03-dashboard.html          # 仪表盘原型
├── DESIGN_SPEC.md             # 详细设计规范
└── RESTORATION_CHECKLIST.md   # 还原验证清单
```

**交互流程**:
1. AI 分析 spec.md 和 plan.md
2. 识别所有需要 UI 的页面/视图
3. 为每个页面生成静态 HTML 原型
4. 生成设计规范文档
5. 请求用户确认和反馈
6. 支持迭代修改直到用户批准

**用户反馈示例**:
```
- "头部背景色改为深蓝色 #1e3a8a"
- "增加一个搜索框在导航栏"
- "卡片间距太小，增加到 24px"
- "按钮圆角改为 8px"
```

### 阶段 4: 生成任务分解
```bash
/speckit.tasks
```

**原型集成** (自动检测):
- 检测 `prototype/` 目录是否存在
- 如果存在，为每个用户故事的前端任务添加原型还原要求
- 任务格式: `"Restore prototype 02-detail.html 1:1 in frontend/src/pages/Detail.tsx (ref: prototype/DESIGN_SPEC.md)"`

**任务示例**:
```markdown
## Phase 3: User Story 1 - 用户登录 (Priority: P1)

### 实现任务
- [ ] T015 [US1] Implement login API endpoint in backend/src/api/auth.ts
- [ ] T016 [US1] Restore prototype 01-login.html 1:1 in frontend/src/pages/Login.tsx
  - Match all colors from DESIGN_SPEC.md color palette
  - Match all typography specifications (sizes, weights, line-heights)
  - Match all spacing values (margins, padding)
  - Implement all interactive states (hover, focus, active, disabled)
  - Match responsive breakpoints and behavior
  - Verify with RESTORATION_CHECKLIST.md section for this page
```

**报告输出**:
```
✓ Tasks generated: 45 tasks
✓ User stories: 3
⚠️ Prototypes exist - Frontend implementation MUST match prototypes 1:1
  - 3 prototype pages identified
  - 3 prototype restoration tasks generated
  - Restoration checklist: specs/###-feature/prototype/RESTORATION_CHECKLIST.md
```

### 阶段 5: 执行实现
```bash
/speckit.implement
```

**原型验证集成** (自动触发):

#### 5.1 前端任务完成后自动验证

当完成包含"Restore prototype"的任务时,系统会:

1. **自动化检查**:
   - ✅ 颜色验证 - 对比 DESIGN_SPEC.md 色板
   - ✅ 字体验证 - 检查字号、字重、行高
   - ✅ 间距验证 - 确保使用设计系统的间距单位
   - ⚠️ 标记任意值 - 不在设计系统中的值

2. **生成验证报告**:
   ```
   specs/###-feature/prototype/verification-reports/
   ├── landing-20251018-143022.md
   ├── detail-20251018-145130.md
   └── dashboard-20251018-151245.md
   ```

3. **报告内容示例**:
   ```markdown
   # Prototype Restoration Verification Report
   
   **Page**: 02-detail.html
   **Component**: frontend/src/pages/Detail.tsx
   **Verified**: 2025-10-18 14:51:30
   **Status**: ISSUES_FOUND
   
   ## Automated Checks
   
   ### ✅ Color Verification: PASS
   - All colors match DESIGN_SPEC.md
   - 15 color instances verified
   
   ### ⚠️ Typography Verification: ISSUES FOUND
   - 2 mismatches detected:
     1. H2 font-size: 20px (expected: 24px)
     2. Body line-height: 1.4 (expected: 1.5)
   
   ### ⚠️ Spacing Verification: WARNING
   - 1 arbitrary value: margin: 18px (should use 16px or 24px from scale)
   
   ## Issues to Fix
   
   1. **Typography - H2 Size**
      - Location: Detail.tsx:42
      - Current: 20px
      - Expected: 24px (1.5rem)
   
   2. **Typography - Body Line Height**
      - Location: Detail.tsx:58
      - Current: 1.4
      - Expected: 1.5
   
   3. **Spacing - Arbitrary Value**
      - Location: Detail.tsx:72
      - Current: margin: 18px
      - Expected: Use --spacing-md (16px) or --spacing-lg (24px)
   ```

4. **交互决策**:
   ```
   ⚠️ Prototype restoration verification found 3 issues for detail page
   
   Options:
   1. Fix issues now (recommended) - 我会立即修复
   2. Continue and fix later - 标记任务完成但记录问题
   3. Review report and provide guidance - 查看详细报告
   
   What would you like to do? (1/2/3)
   ```

#### 5.2 最终验证总结

所有任务完成后生成最终报告:

```
═══════════════════════════════════════════════════════════════
📊 Final Prototype Restoration Verification Summary
═══════════════════════════════════════════════════════════════

Total Prototype Pages: 3
✅ Fully Verified: 2
⚠️  With Issues: 1
❌ Failed: 0
🔄 Pending Verification: 0

───────────────────────────────────────────────────────────────
Detailed Status:
───────────────────────────────────────────────────────────────

✅ 01-landing.html → frontend/src/pages/Landing.tsx
   - All automated checks passed
   - Manual verification completed
   - 100% match to prototype

✅ 02-detail.html → frontend/src/pages/Detail.tsx
   - Previously found issues: FIXED
   - All checks now passing
   - Verified 1:1 match

⚠️  03-dashboard.html → frontend/src/pages/Dashboard.tsx
   - 1 color mismatch (using #2563eb instead of #3b82f6)
   - Intentional deviation documented: "Darker blue for better contrast"

═══════════════════════════════════════════════════════════════
```

---

## 📁 文件结构说明

```
specs/###-feature-name/
├── spec.md                        # 需求规范
├── plan.md                        # 技术计划
├── tasks.md                       # 任务分解 (包含原型还原任务)
├── prototype/                     # 原型目录 (可选)
│   ├── index.html                 # 原型导航页
│   ├── 01-landing.html            # 各个页面原型
│   ├── 02-detail.html
│   ├── 03-dashboard.html
│   ├── DESIGN_SPEC.md             # 详细设计规范
│   ├── RESTORATION_CHECKLIST.md   # 手动验证清单
│   ├── VERIFICATION_STATUS.md     # 验证状态追踪
│   ├── CHANGELOG.md               # 原型修改记录
│   └── verification-reports/      # 验证报告
│       ├── landing-20251018.md
│       ├── detail-20251018.md
│       └── dashboard-20251018.md
```

---

## 🎨 原型页面特点

### 1. Tailwind CSS Utility Classes
- 所有样式使用 Tailwind 实用类（行内类样式）
- 通过 CDN 加载，无需构建步骤
- 直接在浏览器打开即可查看
- 易于复制和还原

**示例**:
```html
<button class="px-6 py-3 bg-primary-500 text-white rounded-lg hover:bg-primary-600 transition">
  Button
</button>
```

### 2. Tailwind 配置
```javascript
tailwind.config = {
  theme: {
    extend: {
      colors: {
        primary: {
          500: '#3b82f6',
          600: '#2563eb',
        }
      }
    }
  }
}
```

### 3. 精确的类名规范
- 颜色: `bg-primary-500`, `text-gray-900`, `border-gray-200`
- 间距: `p-6` (24px), `m-4` (16px), `gap-6`
- 字体: `text-xl` (20px), `font-bold` (700)
- 交互态: `hover:bg-primary-600`, `focus:ring-2`, `active:scale-95`
- 响应式: `md:grid-cols-2` (≥768px), `lg:grid-cols-3` (≥1024px)

### 4. 最小 JavaScript
- 仅用于交互模拟
- 无后端调用
- 无外部库依赖（除 Tailwind CDN）

### 5. 1:1 还原优势
- **复制粘贴即可** - 直接复制 Tailwind 类名
- **无需转换** - 不需要从 CSS 转换为框架样式
- **精确匹配** - 使用相同的类名即可获得相同的效果

---

## ✅ 还原验证清单

### 自动检测项

| 检查项 | 方法 | 来源 |
|--------|------|------|
| Tailwind 类匹配 | 提取 class 属性对比原型 | prototype/*.html |
| 颜色类验证 | 检查 bg-*, text-*, border-* 类 | DESIGN_SPEC.md |
| 间距类验证 | 检查 p-*, m-*, gap-* 类 | DESIGN_SPEC.md |
| 响应式类验证 | 检查 md:*, lg:* 前缀 | DESIGN_SPEC.md |

### 手动验证项

- □ 布局结构与原型一致 (使用 DevTools 对比)
- □ 交互状态完整 (hover, focus, active, disabled)
- □ 响应式行为匹配 (各断点测试)
- □ 动画时序正确
- □ 组件比例匹配

### 验证工具建议

1. **浏览器 DevTools** - 检查 class 属性，对比原型
2. **Tailwind CSS IntelliSense** (VS Code) - 自动补全和验证 Tailwind 类
3. **Responsive Design Mode** - 响应式断点测试
4. **Accessibility Insights** - 对比度和可访问性检查
5. **类名对比** - 直接对比实现和原型的 class 属性

---

## 🔧 使用场景

### 场景 1: 需要精确设计的项目
✅ **推荐使用原型**
- 用户界面复杂
- 设计要求高
- 多页面应用
- 需要设计评审

### 场景 2: 简单功能或后端为主
⏭️ **跳过原型**
- 纯 API 服务
- CLI 工具
- 简单的管理后台
- 快速原型验证

---

## 📝 最佳实践

### 1. 原型设计阶段
- 保持简单 - 只关注布局和视觉,不实现复杂逻辑
- 使用设计令牌 - 便于后续提取到设计系统
- 文档化决策 - 在 DESIGN_SPEC.md 中记录所有规格
- 迭代确认 - 与用户充分沟通直到批准

### 2. 任务生成阶段
- 检查原型映射 - 确保每个原型页面都有对应任务
- 明确还原要求 - 任务描述中引用 DESIGN_SPEC.md
- 优先级排序 - P1 用户故事的原型优先还原

### 3. 实现阶段
- 先验证后继续 - 每完成一个页面立即验证
- 及时修复偏差 - 不要累积问题
- **复制 Tailwind 类** - 直接从原型复制 class 属性
- 文档化偏离 - 如有意偏离设计,必须记录原因
- 保持一致性 - 使用 Tailwind 类,避免自定义 CSS

### 4. 验证阶段
- 使用自动检查 - 快速发现明显偏差
- **对比 class 属性** - 检查 Tailwind 类是否完全匹配
- 手动细致对比 - DevTools 检查渲染效果
- 跨浏览器测试 - Chrome, Firefox, Safari
- 真机测试 - 移动设备实际体验

---

## ⚠️ 常见问题

### Q1: 原型必须生成吗?
**A**: 不是必须的。原型生成是**可选步骤**。如果跳过 `/speckit.prototype`,后续流程会正常工作,只是不会有原型还原验证。

### Q2: 原型修改后如何更新?
**A**: 再次运行 `/speckit.prototype`,AI 会识别已有原型并支持更新。修改记录在 `CHANGELOG.md` 中。

### Q3: 如何处理验证失败?
**A**: 
1. 查看详细报告了解问题
2. 选择立即修复或稍后处理
3. 所有偏差都会被记录和追踪

### Q4: 可以手动修改原型吗?
**A**: 可以,但建议:
- 修改后更新 DESIGN_SPEC.md
- 记录在 CHANGELOG.md
- 确保 RESTORATION_CHECKLIST.md 同步

### Q5: 原型和最终实现技术栈不同怎么办?
**A**: 完全没问题。原型使用 **Tailwind CSS utility classes**,可以直接在任何框架中使用:
- **React**: `className="px-6 py-3 bg-primary-500..."`
- **Vue**: `class="px-6 py-3 bg-primary-500..."`
- **Angular**: `class="px-6 py-3 bg-primary-500..."`
- **普通 HTML**: `class="px-6 py-3 bg-primary-500..."`

只需复制粘贴 Tailwind 类名即可实现 1:1 还原，非常简单！

---

## 🚀 快速开始示例

```bash
# 1. 创建功能规范
/speckit.specify "创建一个博客系统"

# 2. 技术规划
/speckit.plan

# 3. 生成原型 (可选)
/speckit.prototype

# 浏览器查看原型
open specs/001-blog-system/prototype/index.html

# 确认原型无误后继续

# 4. 生成任务
/speckit.tasks

# 5. 执行实现 (自动验证原型还原)
/speckit.implement
```

---

## 📊 工作流对比

### 不使用原型
```
specify → plan → tasks → implement
```
- 速度快
- 适合简单项目
- 设计在实现中迭代

### 使用原型
```
specify → plan → prototype → tasks → implement
                    ↓
            (验证 + 迭代)
```
- 设计先行
- 高保真还原
- 减少返工
- 适合复杂 UI

---

## 🎯 总结

原型交互稿功能为 Specify 开发模式增加了**可视化设计验证层**,确保前端实现与设计精确匹配:

✅ **可选使用** - 不影响现有工作流  
✅ **高效生成** - HTML + 内联 CSS,快速迭代  
✅ **自动验证** - 减少人工对比成本  
✅ **可追溯性** - 每个任务关联原型页面  
✅ **1:1 还原** - 确保视觉高保真度

---

**版本历史**:
- v1.0.0 (2025-10-18): 初始版本,新增原型工作流

**相关命令**:
- `/speckit.prototype` - 生成原型交互稿
- `/speckit.tasks` - 生成任务 (包含原型还原要求)
- `/speckit.implement` - 执行实现 (包含原型验证)

