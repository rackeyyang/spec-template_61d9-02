---
description: Generate an actionable, dependency-ordered tasks.md for the feature based on available design artifacts.
---

## User Input

```text
$ARGUMENTS
```

You **MUST** consider the user input before proceeding (if not empty).

## Outline

1. **Setup**: Run `.specify/scripts/bash/check-prerequisites.sh --json` from repo root and parse FEATURE_DIR and AVAILABLE_DOCS list. All paths must be absolute. For single quotes in args like "I'm Groot", use escape syntax: e.g 'I'\''m Groot' (or double-quote if possible: "I'm Groot").

2. **Load design documents**: Read from FEATURE_DIR:
   - **Required**: plan.md (tech stack, libraries, structure), spec.md (user stories with priorities)
   - **Optional**: data-model.md (entities), contracts/ (API endpoints), research.md (decisions), quickstart.md (test scenarios)
   - **Optional - Prototypes**: prototype/ directory with HTML prototypes and DESIGN_SPEC.md (if /speckit.prototype was executed)
   - Note: Not all projects have all documents. Generate tasks based on what's available.

3. **Check for prototypes**: Check if FEATURE_DIR/prototype/ exists and contains prototype files:
   - If prototype directory exists:
     - Parse prototype/index.html to get list of prototype pages
     - Read prototype/DESIGN_SPEC.md for detailed specifications
     - Read prototype/RESTORATION_CHECKLIST.md for restoration requirements
     - Set PROTOTYPES_EXIST flag = true
   - If prototype directory does not exist:
     - Set PROTOTYPES_EXIST flag = false
     - Frontend tasks will be generated without prototype restoration requirements

4. **Execute task generation workflow**:
   - Load plan.md and extract tech stack, libraries, project structure
   - Load spec.md and extract user stories with their priorities (P1, P2, P3, etc.)
   - If data-model.md exists: Extract entities and map to user stories
   - If contracts/ exists: Map endpoints to user stories
   - If research.md exists: Extract decisions for setup tasks
   - **If PROTOTYPES_EXIST = true**:
     - Map each prototype page to corresponding user story/component
     - Identify which user stories involve frontend UI work
     - Prepare prototype restoration task specifications
   - Generate tasks organized by user story (see Task Generation Rules below)
   - Generate dependency graph showing user story completion order
   - Create parallel execution examples per user story
   - Validate task completeness (each user story has all needed tasks, independently testable)

5. **Generate tasks.md**: Use `.specify/templates/tasks-template.md` as structure, fill with:
   - Correct feature name from plan.md
   - Phase 1: Setup tasks (project initialization)
   - Phase 2: Foundational tasks (blocking prerequisites for all user stories)
   - Phase 3+: One phase per user story (in priority order from spec.md)
   - Each phase includes: story goal, independent test criteria, tests (if requested), implementation tasks
   - **If PROTOTYPES_EXIST = true**: Add prototype restoration tasks to each user story phase that involves frontend
   - Final Phase: Polish & cross-cutting concerns
   - **If PROTOTYPES_EXIST = true**: Add final prototype verification phase before polish
   - All tasks must follow the strict checklist format (see Task Generation Rules below)
   - Clear file paths for each task
   - Dependencies section showing story completion order
   - Parallel execution examples per story
   - Implementation strategy section (MVP first, incremental delivery)

6. **Report**: Output path to generated tasks.md and summary:
   - Total task count
   - Task count per user story
   - Parallel opportunities identified
   - Independent test criteria for each story
   - Suggested MVP scope (typically just User Story 1)
   - **If PROTOTYPES_EXIST = true**:
     - Number of prototype pages identified
     - Number of prototype restoration tasks generated
     - Warning: "⚠️ Prototypes exist - Frontend implementation MUST match prototypes 1:1"
   - Format validation: Confirm ALL tasks follow the checklist format (checkbox, ID, labels, file paths)

7. **Validate tasks.md** (if prototypes exist):
   - Run `.specify/scripts/bash/validate-prototype-tasks.sh --json` from repo root
   - Parse JSON output to check validation status
   - **If validation fails** (status != "pass" or coverage < 100%):
     - Display validation report showing missing tasks
     - Automatically regenerate tasks.md by re-executing step 4-5
     - Run validation again until status = "pass"
     - Report: "✅ Prototype tasks validation passed after regeneration"
   - **If validation passes**:
     - Report: "✅ All prototype pages have restoration tasks (coverage: 100%)"
   - This ensures **CP-3, CP-4, CP-5, CP-6** are programmatically guaranteed

Context for task generation: $ARGUMENTS

The tasks.md should be immediately executable - each task must be specific enough that an LLM can complete it without additional context.

## Task Generation Rules

**CRITICAL**: Tasks MUST be organized by user story to enable independent implementation and testing.

**Tests are REQUIRED**: Generate test tasks unless the user explicitly requests not to use TDD or the specification states otherwise.

**Prototype Restoration (if prototypes exist)**: For each user story that involves frontend UI:
- Add prototype restoration tasks AFTER core implementation tasks
- Each prototype page restoration is a separate task
- Tasks must specify exact prototype file being restored
- Tasks must reference DESIGN_SPEC.md for exact specifications
- Tasks should include verification checklist items from RESTORATION_CHECKLIST.md

### Checklist Format (REQUIRED)

Every task MUST strictly follow this format:

```text
- [ ] [TaskID] [P?] [Story?] Description with file path
```

**Format Components**:

1. **Checkbox**: ALWAYS start with `- [ ]` (markdown checkbox)
2. **Task ID**: Sequential number (T001, T002, T003...) in execution order
3. **[P] marker**: Include ONLY if task is parallelizable (different files, no dependencies on incomplete tasks)
4. **[Story] label**: REQUIRED for user story phase tasks only
   - Format: [US1], [US2], [US3], etc. (maps to user stories from spec.md)
   - Setup phase: NO story label
   - Foundational phase: NO story label  
   - User Story phases: MUST have story label
   - Polish phase: NO story label
5. **Description**: Clear action with exact file path

**Examples**:

- ✅ CORRECT: `- [ ] T001 Create project structure per implementation plan`
- ✅ CORRECT: `- [ ] T005 [P] Implement authentication middleware in src/middleware/auth.py`
- ✅ CORRECT: `- [ ] T012 [P] [US1] Create User model in src/models/user.py`
- ✅ CORRECT: `- [ ] T014 [US1] Implement UserService in src/services/user_service.py`
- ✅ CORRECT (with prototype): `- [ ] T025 [US2] Restore prototype 02-detail.html 1:1 in frontend/src/pages/Detail.tsx (ref: prototype/DESIGN_SPEC.md)`
- ❌ WRONG: `- [ ] Create User model` (missing ID and Story label)
- ❌ WRONG: `T001 [US1] Create model` (missing checkbox)
- ❌ WRONG: `- [ ] [US1] Create User model` (missing Task ID)
- ❌ WRONG: `- [ ] T001 [US1] Create model` (missing file path)
- ❌ WRONG (prototype): `- [ ] T025 [US2] Implement detail page` (missing prototype reference when prototypes exist)

### Task Organization

1. **From User Stories (spec.md)** - PRIMARY ORGANIZATION:
   - Each user story (P1, P2, P3...) gets its own phase
   - Map all related components to their story:
     - Models needed for that story
     - Services needed for that story
     - Endpoints/UI needed for that story
     - If tests requested: Tests specific to that story
     - **If prototypes exist**: Prototype restoration tasks for UI pages in that story
   - Mark story dependencies (most stories should be independent)
   
2. **From Contracts**:
   - Map each contract/endpoint → to the user story it serves
   - If tests requested: Each contract → contract test task [P] before implementation in that story's phase
   
3. **From Data Model**:
   - Map each entity to the user story(ies) that need it
   - If entity serves multiple stories: Put in earliest story or Setup phase
   - Relationships → service layer tasks in appropriate story phase
   
4. **From Setup/Infrastructure**:
   - Shared infrastructure → Setup phase (Phase 1)
   - Foundational/blocking tasks → Foundational phase (Phase 2)
   - Story-specific setup → within that story's phase

### Phase Structure

- **Phase 1**: Setup (project initialization)
- **Phase 2**: Foundational (blocking prerequisites - MUST complete before user stories)
- **Phase 3+**: User Stories in priority order (P1, P2, P3...)
  - Within each story: Tests → Models → Services → Endpoints → **Frontend UI (with prototype restoration if applicable)** → Integration
  - Each phase should be a complete, independently testable increment
  - **If prototypes exist for this story**: Add prototype restoration tasks in format:
    ```
    ### Prototype Restoration for User Story N
    - [ ] TXXX [USN] Restore prototype [XX-page-name.html] 1:1 in [frontend/path/Component.tsx]
      - Match all colors from DESIGN_SPEC.md color palette
      - Match all typography specifications (sizes, weights, line-heights)
      - Match all spacing values (margins, padding)
      - Implement all interactive states (hover, focus, active, disabled)
      - Match responsive breakpoints and behavior
      - Verify with RESTORATION_CHECKLIST.md section for this page
    ```
- **Phase N-1** (if prototypes exist): Prototype Verification & Final UI Polish
  - Verify all prototype pages are restored 1:1
  - Cross-page consistency checks
  - Responsive behavior validation
  - Interactive states verification
  - Tasks format:
    ```
    - [ ] TXXX Verify prototype restoration for all pages using RESTORATION_CHECKLIST.md
    - [ ] TXXX [P] Use browser DevTools to measure and compare dimensions
    - [ ] TXXX [P] Use color picker to verify hex values match DESIGN_SPEC.md
    - [ ] TXXX [P] Test all interactive states against prototypes
    - [ ] TXXX [P] Validate responsive breakpoints match prototype behavior
    - [ ] TXXX Document any intentional deviations with justification
    ```
- **Final Phase**: Polish & Cross-Cutting Concerns
