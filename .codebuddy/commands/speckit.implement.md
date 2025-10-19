---
description: Execute the implementation plan by processing and executing all tasks defined in tasks.md
---

## User Input

```text
$ARGUMENTS
```

You **MUST** consider the user input before proceeding (if not empty).

## Outline

1. Run `.specify/scripts/bash/check-prerequisites.sh --json --require-tasks --include-tasks` from repo root and parse FEATURE_DIR and AVAILABLE_DOCS list. All paths must be absolute. For single quotes in args like "I'm Groot", use escape syntax: e.g 'I'\''m Groot' (or double-quote if possible: "I'm Groot").

2. **Check checklists status** (if FEATURE_DIR/checklists/ exists):
   - Scan all checklist files in the checklists/ directory
   - For each checklist, count:
     * Total items: All lines matching `- [ ]` or `- [X]` or `- [x]`
     * Completed items: Lines matching `- [X]` or `- [x]`
     * Incomplete items: Lines matching `- [ ]`
   - Create a status table:
     ```
     | Checklist | Total | Completed | Incomplete | Status |
     |-----------|-------|-----------|------------|--------|
     | ux.md     | 12    | 12        | 0          | ✓ PASS |
     | test.md   | 8     | 5         | 3          | ✗ FAIL |
     | security.md | 6   | 6         | 0          | ✓ PASS |
     ```
   - Calculate overall status:
     * **PASS**: All checklists have 0 incomplete items
     * **FAIL**: One or more checklists have incomplete items
   
   - **If any checklist is incomplete**:
     * Display the table with incomplete item counts
     * **STOP** and ask: "Some checklists are incomplete. Do you want to proceed with implementation anyway? (yes/no)"
     * Wait for user response before continuing
     * If user says "no" or "wait" or "stop", halt execution
     * If user says "yes" or "proceed" or "continue", proceed to step 3
   
   - **If all checklists are complete**:
     * Display the table showing all checklists passed
     * Automatically proceed to step 3

3. Load and analyze the implementation context:
   - **REQUIRED**: Read tasks.md for the complete task list and execution plan
   - **REQUIRED**: Read plan.md for tech stack, architecture, and file structure
   - **IF EXISTS**: Read data-model.md for entities and relationships
   - **IF EXISTS**: Read contracts/ for API specifications and test requirements
   - **IF EXISTS**: Read research.md for technical decisions and constraints
   - **IF EXISTS**: Read quickstart.md for integration scenarios
   - **IF EXISTS**: Check for prototype/ directory and set PROTOTYPES_EXIST flag:
     - **Run validation**: `.specify/scripts/bash/check-prototype-structure.sh --json` from repo root
     - Parse JSON output to verify prototype structure integrity
     - **If validation fails**: Display error message and stop execution
     - **If validation passes**: Set PROTOTYPES_EXIST = true
     - Read prototype/DESIGN_SPEC.md for visual specifications
     - Read prototype/RESTORATION_CHECKLIST.md for verification requirements
     - Parse prototype/index.html to identify all prototype pages
     - This ensures **CP-8** is programmatically guaranteed

4. **Project Setup Verification**:
   - **REQUIRED**: Create/verify ignore files based on actual project setup:
   
   **Detection & Creation Logic**:
   - Check if the following command succeeds to determine if the repository is a git repo (create/verify .gitignore if so):

     ```sh
     git rev-parse --git-dir 2>/dev/null
     ```
   - Check if Dockerfile* exists or Docker in plan.md → create/verify .dockerignore
   - Check if .eslintrc* or eslint.config.* exists → create/verify .eslintignore
   - Check if .prettierrc* exists → create/verify .prettierignore
   - Check if .npmrc or package.json exists → create/verify .npmignore (if publishing)
   - Check if terraform files (*.tf) exist → create/verify .terraformignore
   - Check if .helmignore needed (helm charts present) → create/verify .helmignore
   
   **If ignore file already exists**: Verify it contains essential patterns, append missing critical patterns only
   **If ignore file missing**: Create with full pattern set for detected technology
   
   **Common Patterns by Technology** (from plan.md tech stack):
   - **Node.js/JavaScript**: `node_modules/`, `dist/`, `build/`, `*.log`, `.env*`
   - **Python**: `__pycache__/`, `*.pyc`, `.venv/`, `venv/`, `dist/`, `*.egg-info/`
   - **Java**: `target/`, `*.class`, `*.jar`, `.gradle/`, `build/`
   - **C#/.NET**: `bin/`, `obj/`, `*.user`, `*.suo`, `packages/`
   - **Go**: `*.exe`, `*.test`, `vendor/`, `*.out`
   - **Ruby**: `.bundle/`, `log/`, `tmp/`, `*.gem`, `vendor/bundle/`
   - **PHP**: `vendor/`, `*.log`, `*.cache`, `*.env`
   - **Rust**: `target/`, `debug/`, `release/`, `*.rs.bk`, `*.rlib`, `*.prof*`, `.idea/`, `*.log`, `.env*`
   - **Kotlin**: `build/`, `out/`, `.gradle/`, `.idea/`, `*.class`, `*.jar`, `*.iml`, `*.log`, `.env*`
   - **C++**: `build/`, `bin/`, `obj/`, `out/`, `*.o`, `*.so`, `*.a`, `*.exe`, `*.dll`, `.idea/`, `*.log`, `.env*`
   - **C**: `build/`, `bin/`, `obj/`, `out/`, `*.o`, `*.a`, `*.so`, `*.exe`, `Makefile`, `config.log`, `.idea/`, `*.log`, `.env*`
   - **Universal**: `.DS_Store`, `Thumbs.db`, `*.tmp`, `*.swp`, `.vscode/`, `.idea/`
   
   **Tool-Specific Patterns**:
   - **Docker**: `node_modules/`, `.git/`, `Dockerfile*`, `.dockerignore`, `*.log*`, `.env*`, `coverage/`
   - **ESLint**: `node_modules/`, `dist/`, `build/`, `coverage/`, `*.min.js`
   - **Prettier**: `node_modules/`, `dist/`, `build/`, `coverage/`, `package-lock.json`, `yarn.lock`, `pnpm-lock.yaml`
   - **Terraform**: `.terraform/`, `*.tfstate*`, `*.tfvars`, `.terraform.lock.hcl`

5. Parse tasks.md structure and extract:
   - **Task phases**: Setup, Tests, Core, Integration, Polish
   - **Task dependencies**: Sequential vs parallel execution rules
   - **Task details**: ID, description, file paths, parallel markers [P]
   - **Execution flow**: Order and dependency requirements

6. Execute implementation following the task plan:
   - **Phase-by-phase execution**: Complete each phase before moving to the next
   - **Respect dependencies**: Run sequential tasks in order, parallel tasks [P] can run together  
   - **Follow TDD approach**: Execute test tasks before their corresponding implementation tasks
   - **File-based coordination**: Tasks affecting the same files must run sequentially
   - **Validation checkpoints**: Verify each phase completion before proceeding

7. Implementation execution rules:
   - **Setup first**: Initialize project structure, dependencies, configuration
   - **Tests before code**: If you need to write tests for contracts, entities, and integration scenarios
   - **Core development**: Implement models, services, CLI commands, endpoints
   - **Integration work**: Database connections, middleware, logging, external services
   - **Polish and validation**: Unit tests, performance optimization, documentation

8. Progress tracking and error handling:
   - Report progress after each completed task
   - Halt execution if any non-parallel task fails
   - For parallel tasks [P], continue with successful tasks, report failed ones
   - Provide clear error messages with context for debugging
   - Suggest next steps if implementation cannot proceed
   - **IMPORTANT** For completed tasks, make sure to mark the task off as [X] in the tasks file.
   - **IF PROTOTYPES_EXIST**: After completing frontend tasks, run prototype restoration verification (see step 8.1 below)

### 8.1 Prototype Restoration Verification (if prototypes exist)

**Trigger**: After any frontend page implementation task is completed

**Process**:

1. **Identify Implemented Page**: Extract which prototype page the task was restoring
   - Example: Task "Restore prototype 02-detail.html" → Check against prototype/02-detail.html

2. **Run Automated Verification**:
   - **Execute**: `.specify/scripts/bash/verify-prototype-restoration.sh [page-name] --json` from repo root
   - Parse JSON output to get verification results:
     - status: "verified" or "issues"
     - match_percent: percentage of matching classes
     - missing: count of missing classes
     - extra: count of extra classes
     - report: path to detailed verification report
   - This programmatically guarantees **CP-10, CP-11, CP-12, CP-13, CP-14, CP-15, CP-17**

3. **Analyze Verification Results**:
   
   **From Verification Script Output**:
   - **Tailwind Class Matching**: Compares class attributes between prototype HTML and implementation
   - **Color Classes**: Checks bg-*, text-*, border-* classes match DESIGN_SPEC.md
   - **Typography Classes**: Checks text-*, font-*, leading-* classes
   - **Spacing Classes**: Checks p-*, m-*, gap-* classes
   - **Responsive Classes**: Checks md:, lg:, xl: prefixes
   - **Interactive States**: Notes hover:, focus:, active:, disabled: classes
   
   Example output from script:
     ```
     Match Rate: 87% (33/38 classes)
     Missing 5 classes: bg-primary-500, text-white, text-xl, font-bold, px-6
     Extra 2 classes: bg-blue-500, p-5
     
     Report: verification-reports/detail-20251018.md
     ```

4. **Interpret Results and Take Action**:

   **If match_percent >= 95% and missing <= 2**:
   ```
   ✅ Prototype restoration verified for [page-name]
   - Match rate: [X]%
   - All critical Tailwind classes present
   - Ready for manual verification
   
   Verification report: [path-to-report]
   ```
   → Mark task as complete, continue to next task
   
   **If match_percent < 95% or missing > 2**:
   ```
   ⚠️ Prototype restoration verification found issues for [page-name]
   
   Match Rate: [X]% (threshold: 95%)
   Missing Classes: [N]
   Extra Classes: [N]
   
   Detailed report: [path-to-report]
   
   Key missing Tailwind classes:
   - Color: bg-primary-500, text-white
   - Typography: text-xl, font-bold
   - Spacing: px-6
   
   Options:
   1. Fix issues now (recommended) - I will update the code to match prototype
   2. Continue and fix later - Mark task complete with known issues
   3. Review report first - Show full verification report
   
   What would you like to do? (1/2/3)
   ```
   
   → Wait for user decision (**CP-16**)
   → If user selects "1": Re-implement the component with missing classes, then re-run verification
   → If user selects "2": Mark task complete, log issues in VERIFICATION_STATUS.md
   → If user selects "3": Display full report, then re-present options

5. **Verification Report** (auto-generated by script):

   Script automatically generates report in `FEATURE_DIR/prototype/verification-reports/[page-name]-[timestamp].md`:

   ```markdown
   # Prototype Restoration Verification Report
   
   **Page**: [page-name]
   **Component**: [component-path]
   **Verified**: [timestamp]
   **Status**: [PASS / ISSUES_FOUND / NEEDS_MANUAL_VERIFICATION]
   
   ## Automated Checks
   
   ### ✅ Color Verification: PASS
   - All colors match DESIGN_SPEC.md color palette
   - 12 color instances verified
   
   ### ⚠️ Typography Verification: ISSUES FOUND
   - 3 mismatches detected:
     1. H2 font-size: 20px (expected: 24px)
     2. Body line-height: 1.4 (expected: 1.5)
     3. Caption weight: 500 (expected: 400)
   
   ### ✅ Spacing Verification: PASS
   - All spacing values follow spacing scale
   - No arbitrary values detected
   
   ### ⚠️ Interactive States: NEEDS VERIFICATION
   - Hover state: [description]
   - Focus state: [description]
   - Active state: [description]
   - Disabled state: [description]
   
   ## Manual Verification
   
   - [ ] Layout structure verified
   - [ ] Responsive behavior verified
   - [ ] Animations verified
   - [ ] Proportions verified
   
   ## Issues to Fix
   
   1. **Typography Mismatch - H2**
      - Location: frontend/src/pages/Detail.tsx:42
      - Current: font-size: 20px
      - Expected: font-size: 24px / 1.5rem
      - Fix: Update to match DESIGN_SPEC.md
   
   2. **Typography Mismatch - Body**
      - Location: frontend/src/components/Content.tsx:18
      - Current: line-height: 1.4
      - Expected: line-height: 1.5
      - Fix: Update to match DESIGN_SPEC.md
   
   ## Screenshots
   
   [Include side-by-side comparison screenshots if possible]
   
   ## Approval
   
   - [ ] All automated issues fixed
   - [ ] Manual verification completed
   - [ ] Page matches prototype 1:1
   
   **Verified by**: [AI/Human]
   **Date**: [timestamp]
   ```

6. **Manual Verification Reminder**:
   
   After automated verification passes, remind user of manual checks:
   ```
   📋 Manual Verification Recommended for [page-name]:
   
   The following require manual testing (automated script cannot verify):
   □ Layout structure and positioning
   □ Interactive state transitions (hover animations, etc.)
   □ Responsive breakpoint behavior
   □ Visual proportions and spacing feel
   
   You can verify these later or mark as complete now.
   ```

7. **Verification Status Tracking** (auto-updated by script):
   
   Script automatically maintains `FEATURE_DIR/prototype/VERIFICATION_STATUS.md`:
   
   ```markdown
   # Prototype Restoration Verification Status
   
   Last Updated: 2025-10-18 14:30:25
   
   | Page | Status | Match % | Issues | Report |
   |------|--------|---------|--------|--------|
   | 01-landing.html | ✅ VERIFIED | 100% | 0 | [report](./verification-reports/landing-20251018.md) |
   | 02-detail.html | ⚠️ ISSUES | 87% | 5 | [report](./verification-reports/detail-20251018.md) |
   | 03-dashboard.html | 🔄 PENDING | - | - | - |
   
   **Summary**:
   - Total pages verified: 1
   - Total issues: 5
   - Total warnings: 2
   ```
   
   This status file is automatically updated after each verification run (**CP-17**)

9. Completion validation:
   - Verify all required tasks are completed
   - Check that implemented features match the original specification
   - Validate that tests pass and coverage meets requirements
   - Confirm the implementation follows the technical plan
   - **IF PROTOTYPES_EXIST**: Run final prototype restoration verification:
     1. **Execute**: `.specify/scripts/bash/verify-prototype-restoration.sh --json` (verify all pages)
     2. Parse JSON output to get overall verification status
     3. Read VERIFICATION_STATUS.md for detailed status of each page
     4. Generate final verification summary report (see step 9.1 below)
     5. **If any issues found** (status = "issues" or total_issues > 0):
        - Present consolidated list of issues
        - Offer to fix issues before completion
        - Document any intentional deviations
     6. **If all verified** (status = "pass" and total_issues = 0):
        - Confirm all prototypes restored 1:1
        - Generate success summary
     7. This ensures **CP-18** is programmatically guaranteed
   - Report final status with summary of completed work

### 9.1 Final Prototype Verification Summary (if prototypes exist)

After all tasks complete, generate final summary:

```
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
   - All automated checks passed
   - Manual verification completed
   - 100% match to prototype

⚠️  02-detail.html → frontend/src/pages/Detail.tsx
   - 3 typography mismatches found
   - Colors: ✅ Match
   - Spacing: ✅ Match
   - Issues documented in: [report-path]

🔄 03-dashboard.html → frontend/src/pages/Dashboard.tsx
   - Implementation complete but not yet verified
   - Run verification: [command]

───────────────────────────────────────────────────────────────
Remaining Actions:
───────────────────────────────────────────────────────────────

1. Fix 3 typography issues in Detail.tsx
2. Complete manual verification for Dashboard.tsx
3. Generate final approval report

───────────────────────────────────────────────────────────────
Verification Reports:
───────────────────────────────────────────────────────────────

All reports available in: [FEATURE_DIR]/prototype/verification-reports/
Verification status: [FEATURE_DIR]/prototype/VERIFICATION_STATUS.md

═══════════════════════════════════════════════════════════════
```

**If all verified**:
```
🎉 All prototypes restored successfully!

✅ [N] prototype pages verified and matching 1:1
✅ All automated checks passed
✅ Manual verifications completed
✅ No deviations from design specifications

Implementation is ready for review and deployment.
```

**If issues remain**:
```
⚠️  Prototype restoration incomplete

Please address the following before proceeding:
1. Fix [N] typography mismatches
2. Complete [N] pending verifications
3. Document any intentional deviations

Would you like me to:
1. Fix the identified issues now
2. Generate a task list for manual fixes
3. Proceed with known issues documented
```

Note: This command assumes a complete task breakdown exists in tasks.md. If tasks are incomplete or missing, suggest running `/tasks` first to regenerate the task list.
