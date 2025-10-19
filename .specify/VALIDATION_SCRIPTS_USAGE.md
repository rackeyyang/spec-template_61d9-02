# 验证脚本使用指南

本文档说明如何使用三个原型验证脚本来保障开发质量。

## 📋 脚本概览

| 脚本 | 用途 | 保障检查点 | 何时使用 |
|------|------|-----------|---------|
| `check-prototype-structure.sh` | 验证原型目录结构完整性 | CP-1, CP-8 | `/speckit.prototype` 后<br>`/speckit.implement` 开始前 |
| `validate-prototype-tasks.sh` | 验证 tasks.md 包含所有原型还原任务 | CP-3, CP-4, CP-5, CP-6 | `/speckit.tasks` 后 |
| `verify-prototype-restoration.sh` | 验证前端实现与原型 1:1 匹配 | CP-10~15, CP-17 | `/speckit.implement` 每个前端任务后<br>所有任务完成后 |

---

## 🔧 脚本 1: check-prototype-structure.sh

### 用途
验证原型目录包含所有必需文件，且文件内容格式正确。

### 使用场景

#### 场景 1: 原型生成后验证
```bash
cd /path/to/repo
./.specify/scripts/bash/check-prototype-structure.sh
```

**预期输出**（成功）:
```
════════════════════════════════════════════════════════════
📋 Prototype Structure Validation Report
════════════════════════════════════════════════════════════

Prototype Directory: specs/feature-name/prototype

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

**预期输出**（失败）:
```
════════════════════════════════════════════════════════════
📋 Prototype Structure Validation Report
════════════════════════════════════════════════════════════

Required Files:
  ✅ index.html
  ❌ DESIGN_SPEC.md (MISSING)
  ✅ RESTORATION_CHECKLIST.md

❌ Issues Found (1):
  - Missing DESIGN_SPEC.md - required for Tailwind class specifications

⚠️  Warnings (1):
  - 02-detail.html doesn't load Tailwind CSS CDN

❌ Validation Result: FAIL - Please fix the issues above
════════════════════════════════════════════════════════════
```

#### 场景 2: 严格模式（失败时自动中止）
```bash
./.specify/scripts/bash/check-prototype-structure.sh --strict
# 如果失败，退出码为 1，脚本会自动停止
```

#### 场景 3: JSON 输出（供程序调用）
```bash
result=$(./.specify/scripts/bash/check-prototype-structure.sh --json)
echo $result
# 输出: {"prototypes_exist":true,"status":"pass","issues":[],"warnings":[],"pages":["01-landing.html","02-detail.html"],"page_count":2}
```

### 在命令中集成

在 `speckit.prototype.md` 末尾添加:
```markdown
## Post-Generation Validation

After generating all prototype files, run validation:

```bash
./.specify/scripts/bash/check-prototype-structure.sh --strict
```

If validation fails, review the error report and regenerate missing/invalid files.
```

在 `speckit.implement.md` 步骤 3 中调用:
```markdown
3. Load and analyze the implementation context:
   ...
   - **IF EXISTS**: Check for prototype/ directory:
     - Run: `.specify/scripts/bash/check-prototype-structure.sh --json`
     - If status != "pass": Display error and stop
     - If status = "pass": Set PROTOTYPES_EXIST = true
```

---

## 🔧 脚本 2: validate-prototype-tasks.sh

### 用途
验证 `tasks.md` 为每个原型页面生成了还原任务，且任务格式正确。

### 使用场景

#### 场景 1: 任务生成后验证
```bash
cd /path/to/repo
./.specify/scripts/bash/validate-prototype-tasks.sh
```

**预期输出**（成功）:
```
════════════════════════════════════════════════════════════
📋 Prototype Tasks Validation Report
════════════════════════════════════════════════════════════

Tasks File: specs/feature-name/tasks.md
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

**预期输出**（失败）:
```
════════════════════════════════════════════════════════════
📋 Prototype Tasks Validation Report
════════════════════════════════════════════════════════════

Tasks File: specs/feature-name/tasks.md
Prototype Pages: 3
Restoration Tasks Found: 2
Coverage: 67% (1 missing)

Prototype Page Task Coverage:
  ✅ 01-landing.html - Has restoration task
  ✅ 02-detail.html - Has restoration task
  ❌ 03-dashboard.html - Missing restoration task

❌ Issues Found (1):
  - No restoration task found for prototype page: 03-dashboard.html

⚠️  Warnings (2):
  - Tasks don't mention Tailwind classes or class attributes
  - No 'Prototype Verification' phase found in tasks.md

❌ Validation Result: FAIL - 1 pages missing tasks

💡 Suggestion: Run /speckit.tasks again to regenerate tasks.md
════════════════════════════════════════════════════════════
```

#### 场景 2: 严格模式 + JSON
```bash
result=$(./.specify/scripts/bash/validate-prototype-tasks.sh --json --strict)
echo $result
# 输出: {"prototypes_exist":true,"status":"fail","prototype_pages":3,"restoration_tasks":2,"missing_tasks":1,"coverage":67,"issues":["No restoration task found for prototype page: 03-dashboard.html"],...}

# 退出码为 1（失败）
```

### 在命令中集成

在 `speckit.tasks.md` 步骤 6 后添加:
```markdown
7. **Validate tasks.md** (if prototypes exist):
   
   Run validation script:
   ```bash
   result=$(./.specify/scripts/bash/validate-prototype-tasks.sh --json)
   status=$(echo $result | jq -r '.status')
   coverage=$(echo $result | jq -r '.coverage')
   ```
   
   **If status != "pass" or coverage < 100**:
   - Display validation report
   - Automatically regenerate tasks.md (re-execute steps 4-5)
   - Run validation again
   - Repeat until validation passes
   
   **If status = "pass"**:
   - Report: "✅ All prototype pages have restoration tasks (coverage: 100%)"
```

### 自动重试逻辑示例

```python
# 伪代码
max_retries = 3
retry_count = 0

while retry_count < max_retries:
    # 生成 tasks.md
    generate_tasks_md()
    
    # 运行验证
    result = run_validation_script()
    
    if result['status'] == 'pass' and result['coverage'] == 100:
        print("✅ Validation passed")
        break
    else:
        print(f"⚠️ Validation failed (coverage: {result['coverage']}%)")
        print(f"Missing tasks for: {result['missing_pages']}")
        retry_count += 1
        
        if retry_count < max_retries:
            print("Regenerating tasks.md...")
        else:
            print("❌ Max retries reached. Please check prototype structure.")
            exit(1)
```

---

## 🔧 脚本 3: verify-prototype-restoration.sh

### 用途
验证前端实现的 Tailwind 类与原型 HTML 完全匹配。

### 使用场景

#### 场景 1: 验证单个页面
```bash
cd /path/to/repo
./.specify/scripts/bash/verify-prototype-restoration.sh 01-landing.html
```

**预期输出**（成功）:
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

Report saved: specs/feature-name/prototype/verification-reports/landing-20251018-143022.md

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

**预期输出**（失败）:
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

Report saved: specs/feature-name/prototype/verification-reports/detail-20251018-143025.md

════════════════════════════════════════════════════════════
📊 Verification Summary
════════════════════════════════════════════════════════════

Pages Verified: 1
Total Issues: 7
Total Warnings: 2

⚠️  Found 7 issues - review reports for details
════════════════════════════════════════════════════════════
```

**生成的详细报告** (`verification-reports/detail-20251018-143025.md`):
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

## Manual Verification Checklist

- [ ] Layout structure matches prototype
- [ ] Interactive states work (hover, focus, active, disabled)
- [ ] Responsive breakpoints match prototype (md:768px, lg:1024px, xl:1280px)
- [ ] Animations and transitions match timing
- [ ] Component proportions match measurements

## Recommendations

1. **Add missing Tailwind classes** to match prototype exactly
   - Review DESIGN_SPEC.md for color/typography/spacing specifications
   - Copy class attributes from prototype HTML

2. **Review extra classes** - ensure they don't conflict with design

---
*Generated by verify-prototype-restoration.sh*
```

#### 场景 2: 验证所有页面
```bash
./.specify/scripts/bash/verify-prototype-restoration.sh
```

会验证 `index.html` 中列出的所有原型页面。

#### 场景 3: 严格模式（用于 CI/CD）
```bash
./.specify/scripts/bash/verify-prototype-restoration.sh --strict
# 如果任何页面匹配率 < 100%，退出码为 1
```

#### 场景 4: JSON 输出
```bash
result=$(./.specify/scripts/bash/verify-prototype-restoration.sh --json)
echo $result | jq '.results[] | select(.status == "issues")'
# 输出所有有问题的页面
```

### 在命令中集成

在 `speckit.implement.md` 步骤 8.1 中调用:
```markdown
### 8.1 Prototype Restoration Verification

**After completing a frontend task**:

1. Extract page name from task (e.g. "02-detail.html")

2. Run verification:
   ```bash
   result=$(./.specify/scripts/bash/verify-prototype-restoration.sh 02-detail.html --json)
   status=$(echo $result | jq -r '.results[0].status')
   match_percent=$(echo $result | jq -r '.results[0].match_percent')
   missing=$(echo $result | jq -r '.results[0].missing')
   report=$(echo $result | jq -r '.results[0].report')
   ```

3. **If match_percent >= 95 and missing <= 2**:
   - Display: "✅ Verification passed (match: {match_percent}%)"
   - Mark task complete
   - Continue to next task

4. **If match_percent < 95 or missing > 2**:
   - Display: "⚠️ Verification failed (match: {match_percent}%)"
   - Show missing classes from report
   - Prompt user:
     ```
     Options:
     1. Fix now (recommended)
     2. Continue with known issues
     3. Review full report
     
     What would you like to do? (1/2/3)
     ```
   - If user selects "1": Re-implement component, re-run verification
```

### 验证阈值建议

| 匹配率 | 缺失类数量 | 评级 | 建议 |
|--------|----------|------|------|
| 100% | 0 | ✅ 完美 | 通过验证 |
| 95-99% | 1-2 | ✅ 优秀 | 可通过，建议修复 |
| 90-94% | 3-5 | ⚠️ 良好 | 建议修复后通过 |
| 80-89% | 6-10 | ⚠️ 需改进 | 必须修复 |
| < 80% | > 10 | ❌ 失败 | 重新实现 |

---

## 🔗 工作流集成示例

### 完整的原型驱动开发工作流

```bash
#!/bin/bash

# 1. 用户编写需求和 plan
/speckit.specify
/speckit.plan

# 2. 生成原型
/speckit.prototype
# ↓ 自动验证原型结构
./.specify/scripts/bash/check-prototype-structure.sh --strict || exit 1
echo "✅ Prototype structure validated"

# 3. 生成任务
/speckit.tasks
# ↓ 自动验证任务完整性
max_retries=3
for i in $(seq 1 $max_retries); do
    result=$(./.specify/scripts/bash/validate-prototype-tasks.sh --json)
    status=$(echo $result | jq -r '.status')
    
    if [ "$status" = "pass" ]; then
        echo "✅ Prototype tasks validated (attempt $i)"
        break
    else
        echo "⚠️ Task validation failed (attempt $i), regenerating..."
        if [ $i -eq $max_retries ]; then
            echo "❌ Max retries reached"
            exit 1
        fi
        # 重新生成 tasks.md
        /speckit.tasks
    fi
done

# 4. 执行实现
/speckit.implement
# ↓ 实现过程中自动验证每个前端任务
# (在 implement 命令内部调用 verify-prototype-restoration.sh)

# 5. 最终验证
./.specify/scripts/bash/verify-prototype-restoration.sh --strict
if [ $? -eq 0 ]; then
    echo "✅ All prototypes verified 1:1"
else
    echo "⚠️ Some issues found, review verification reports"
    cat specs/*/prototype/VERIFICATION_STATUS.md
fi
```

---

## 📊 验证报告目录结构

验证脚本会生成以下文件:

```
specs/
└── feature-name/
    └── prototype/
        ├── 01-landing.html                 # 原型页面
        ├── 02-detail.html
        ├── index.html
        ├── DESIGN_SPEC.md                  # 设计规范
        ├── RESTORATION_CHECKLIST.md        # 还原清单
        ├── VERIFICATION_STATUS.md          # 验证状态汇总（脚本自动生成）
        └── verification-reports/           # 详细验证报告（脚本自动生成）
            ├── landing-20251018-143022.md
            ├── landing-20251018-151530.md  # 同一页面可能有多次验证
            ├── detail-20251018-143025.md
            └── dashboard-20251018-160045.md
```

### VERIFICATION_STATUS.md 示例

```markdown
# Prototype Restoration Verification Status

Last Updated: 2025-10-18 16:00:45

| Page | Status | Match % | Issues | Report |
|------|--------|---------|--------|--------|
| 01-landing.html | ✅ VERIFIED | 100% | 0 | [landing-20251018-151530.md](./verification-reports/landing-20251018-151530.md) |
| 02-detail.html | ⚠️ ISSUES | 87% | 5 | [detail-20251018-143025.md](./verification-reports/detail-20251018-143025.md) |
| 03-dashboard.html | ✅ VERIFIED | 98% | 1 | [dashboard-20251018-160045.md](./verification-reports/dashboard-20251018-160045.md) |

**Summary**:
- Total pages verified: 3
- Total issues: 6
- Total warnings: 1
```

---

## 🚨 常见问题与解决方案

### 问题 1: 脚本报告"Component file not found"

**原因**: tasks.md 中引用的组件路径不存在

**解决方案**:
```bash
# 检查 tasks.md 中的组件路径
grep "Restore prototype" specs/*/tasks.md

# 确保组件已创建
ls -la frontend/src/pages/

# 或者手动指定组件路径
./.specify/scripts/bash/verify-prototype-restoration.sh 01-landing.html
# 然后手动检查 frontend/ 目录
```

### 问题 2: 验证显示大量"extra classes"

**原因**: 实现使用了原型中没有的额外样式

**解决方案**:
1. 检查是否为必要的样式（如 JavaScript 动态类）
2. 如果不必要，移除额外类以保持与原型一致
3. 如果必要，在 DESIGN_SPEC.md 中记录偏差原因

### 问题 3: 脚本无法提取 className

**原因**: 使用了动态类名或 CSS-in-JS

**解决方案**:
- **推荐**: 使用静态 Tailwind 类
- **临时方案**: 手动验证并更新 VERIFICATION_STATUS.md

```tsx
// ❌ 脚本无法提取
<div className={`bg-${color}-500`}>

// ✅ 脚本可以提取
<div className="bg-primary-500">
```

### 问题 4: 验证报告缺失

**原因**: 报告目录不存在或权限问题

**解决方案**:
```bash
# 手动创建报告目录
mkdir -p specs/feature-name/prototype/verification-reports

# 检查权限
chmod 755 specs/feature-name/prototype/verification-reports

# 重新运行验证
./.specify/scripts/bash/verify-prototype-restoration.sh
```

---

## 📈 性能与优化

### 脚本执行时间

| 脚本 | 平均执行时间 | 影响因素 |
|------|------------|---------|
| `check-prototype-structure.sh` | < 1 秒 | 原型页面数量 |
| `validate-prototype-tasks.sh` | < 2 秒 | tasks.md 文件大小 |
| `verify-prototype-restoration.sh` | 2-5 秒/页面 | 组件大小、类数量 |

### 优化建议

1. **并行验证多个页面** (TODO: 未来优化)
   ```bash
   # 当前: 串行验证
   for page in *.html; do
       verify-prototype-restoration.sh $page
   done
   
   # 未来: 并行验证
   ls *.html | xargs -P 4 -I {} verify-prototype-restoration.sh {}
   ```

2. **缓存验证结果** (TODO: 未来优化)
   - 仅在组件文件修改后重新验证
   - 使用 Git 哈希值跟踪变更

3. **增量验证**
   ```bash
   # 仅验证已修改的页面
   git diff --name-only HEAD~1 HEAD | grep ".tsx\|.jsx" | \
       xargs -I {} basename {} .tsx | \
       xargs -I {} verify-prototype-restoration.sh {}.html
   ```

---

## 🎯 总结

### 三个脚本的职责分工

| 阶段 | 脚本 | 验证内容 | 失败后果 |
|------|------|---------|---------|
| **原型阶段** | `check-prototype-structure.sh` | 原型文件完整性 | 阻止 implement 开始 |
| **任务阶段** | `validate-prototype-tasks.sh` | 任务覆盖完整性 | 自动重新生成 tasks.md |
| **实现阶段** | `verify-prototype-restoration.sh` | 实现与原型匹配度 | 提示修复或重新实现 |

### 使用原则

1. **原型生成后**: 立即运行 `check-prototype-structure.sh --strict`
2. **任务生成后**: 自动运行 `validate-prototype-tasks.sh --strict`，失败则重新生成
3. **每个前端任务后**: 自动运行 `verify-prototype-restoration.sh [page]`，匹配率 < 95% 时提示修复
4. **所有任务完成后**: 运行 `verify-prototype-restoration.sh --strict` 最终验证

### 自动化程度

- ✅ **完全自动**: 结构检查、任务验证、类名对比
- ⚠️ **半自动**: 交互态、动画、视觉效果（需人工确认）
- ❌ **不可自动**: 用户体验、边缘情况处理

---

**文档版本**: 1.0  
**最后更新**: 2025-10-18  
**维护者**: Spec-Kit Team

