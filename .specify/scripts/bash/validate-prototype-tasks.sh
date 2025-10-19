#!/usr/bin/env bash

# Validate that tasks.md contains proper prototype restoration tasks
#
# This script checks if prototype restoration tasks are properly defined in tasks.md
# when prototypes exist. It validates task format, references, and completeness.
#
# Usage: ./validate-prototype-tasks.sh [OPTIONS]
#
# OPTIONS:
#   --json              Output in JSON format
#   --strict            Fail if validation errors found (exit code 1)
#   --help, -h          Show help message

set -e

# Parse arguments
JSON_MODE=false
STRICT_MODE=false

for arg in "$@"; do
    case "$arg" in
        --json)
            JSON_MODE=true
            ;;
        --strict)
            STRICT_MODE=true
            ;;
        --help|-h)
            cat << 'EOF'
Usage: validate-prototype-tasks.sh [OPTIONS]

Validate that tasks.md properly includes prototype restoration tasks.

OPTIONS:
  --json      Output in JSON format
  --strict    Exit with code 1 if validation fails
  --help, -h  Show this help message

VALIDATION CHECKS:
  ✓ CP-3: Each frontend page has prototype restoration task
  ✓ CP-4: Tasks contain detailed restoration checklist items
  ✓ CP-5: Tasks reference prototype files and DESIGN_SPEC.md
  ✓ CP-6: Prototype verification phase exists
  ✓ CP-7: Report shows prototype restoration requirements

  - Prototype restoration tasks exist for each prototype page
  - Task format: "Restore prototype [page.html] 1:1 in [Component.tsx]"
  - Tasks reference DESIGN_SPEC.md or RESTORATION_CHECKLIST.md
  - Tasks include Tailwind class matching requirements
  - Prototype verification phase exists (if prototypes exist)

EXIT CODES:
  0 - Validation passed
  1 - Validation failed (in --strict mode)

EXAMPLES:
  # Validate tasks.md
  ./validate-prototype-tasks.sh
  
  # Validate and fail if issues found
  ./validate-prototype-tasks.sh --strict --json

EOF
            exit 0
            ;;
        *)
            echo "ERROR: Unknown option '$arg'. Use --help for usage." >&2
            exit 1
            ;;
    esac
done

# Source common functions
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
source "$SCRIPT_DIR/common.sh"

# Get feature paths
eval $(get_feature_paths)

PROTOTYPE_DIR="$FEATURE_DIR/prototype"
PROTOTYPE_INDEX="$PROTOTYPE_DIR/index.html"
TASKS_FILE="$FEATURE_DIR/tasks.md"

# Initialize validation results
STATUS="pass"
ISSUES=()
WARNINGS=()
PROTOTYPE_PAGES=()
RESTORATION_TASKS=()
MISSING_TASKS=()

# Check if prototypes exist
if [[ ! -d "$PROTOTYPE_DIR" ]]; then
    if $JSON_MODE; then
        printf '{"prototypes_exist":false,"status":"skip","message":"No prototypes - validation skipped"}\n'
    else
        echo "📋 Prototype Tasks Validation: SKIPPED (no prototypes)"
    fi
    exit 0
fi

# Check if tasks.md exists
if [[ ! -f "$TASKS_FILE" ]]; then
    if $JSON_MODE; then
        printf '{"prototypes_exist":true,"status":"error","message":"tasks.md not found"}\n'
    else
        echo "❌ ERROR: tasks.md not found at $TASKS_FILE"
    fi
    exit 1
fi

# Get list of prototype pages
if [[ -f "$PROTOTYPE_INDEX" ]]; then
    while IFS= read -r line; do
        if [[ "$line" =~ href=\"([^\"]+\.html)\" ]]; then
            page="${BASH_REMATCH[1]}"
            if [[ ! "$page" =~ ^http && ! "$page" =~ ^# && "$page" != "index.html" ]]; then
                PROTOTYPE_PAGES+=("$page")
            fi
        fi
    done < "$PROTOTYPE_INDEX"
fi

if [[ ${#PROTOTYPE_PAGES[@]} -eq 0 ]]; then
    if $JSON_MODE; then
        printf '{"prototypes_exist":true,"status":"warning","message":"No prototype pages found in index.html"}\n'
    else
        echo "⚠️  WARNING: No prototype pages found in index.html"
    fi
    exit 0
fi

# Scan tasks.md for prototype restoration tasks
while IFS= read -r line; do
    # Match tasks that mention "prototype" or "Restore prototype"
    if [[ "$line" =~ [Rr]estore.*prototype.*\.html ]] || [[ "$line" =~ prototype.*restoration ]]; then
        RESTORATION_TASKS+=("$line")
    fi
done < "$TASKS_FILE"

# Check if each prototype page has a corresponding restoration task
for page in "${PROTOTYPE_PAGES[@]}"; do
    found=false
    for task in "${RESTORATION_TASKS[@]}"; do
        if [[ "$task" =~ $page ]]; then
            found=true
            
            # Validate task format and content
            # Should reference DESIGN_SPEC.md or RESTORATION_CHECKLIST.md
            if [[ ! "$task" =~ DESIGN_SPEC\.md && ! "$task" =~ RESTORATION_CHECKLIST\.md ]]; then
                WARNINGS+=("Task for $page doesn't reference DESIGN_SPEC.md or RESTORATION_CHECKLIST.md")
            fi
            
            # Should mention "1:1" restoration
            if [[ ! "$task" =~ 1:1 ]]; then
                WARNINGS+=("Task for $page doesn't mention '1:1' restoration")
            fi
            
            break
        fi
    done
    
    if ! $found; then
        MISSING_TASKS+=("$page")
        ISSUES+=("No restoration task found for prototype page: $page")
        STATUS="fail"
    fi
done

# Check for prototype verification phase
if ! grep -q -i "prototype.*verification\|verification.*prototype" "$TASKS_FILE"; then
    WARNINGS+=("No 'Prototype Verification' phase found in tasks.md")
fi

# Check if tasks mention Tailwind
if ! grep -q -i "tailwind\|class.*attribute" "$TASKS_FILE"; then
    WARNINGS+=("Tasks don't mention Tailwind classes or class attributes")
fi

# Check for verification checklist items in tasks
CHECKLIST_ITEMS=(
    "Match.*color\|颜色"
    "Match.*typography\|font\|字体"
    "Match.*spacing\|间距"
    "interactive.*state\|hover\|focus"
    "responsive\|breakpoint\|响应式"
)

missing_checklist=()
for item_pattern in "${CHECKLIST_ITEMS[@]}"; do
    if ! grep -q -iE "$item_pattern" "$TASKS_FILE"; then
        item_name=$(echo "$item_pattern" | cut -d'|' -f1 | sed 's/Match\.\*//')
        missing_checklist+=("$item_name")
    fi
done

if [[ ${#missing_checklist[@]} -gt 0 ]]; then
    WARNINGS+=("Tasks missing checklist items: ${missing_checklist[*]}")
fi

# Count task quality metrics
TOTAL_PAGES=${#PROTOTYPE_PAGES[@]}
TASKS_FOUND=${#RESTORATION_TASKS[@]}
TASKS_MISSING=${#MISSING_TASKS[@]}
COVERAGE=$((($TOTAL_PAGES - $TASKS_MISSING) * 100 / $TOTAL_PAGES))

# Output results
if $JSON_MODE; then
    # Build JSON arrays
    if [[ ${#ISSUES[@]} -eq 0 ]]; then
        json_issues="[]"
    else
        json_issues=$(printf '"%s",' "${ISSUES[@]}")
        json_issues="[${json_issues%,}]"
    fi
    
    if [[ ${#WARNINGS[@]} -eq 0 ]]; then
        json_warnings="[]"
    else
        json_warnings=$(printf '"%s",' "${WARNINGS[@]}")
        json_warnings="[${json_warnings%,}]"
    fi
    
    if [[ ${#MISSING_TASKS[@]} -eq 0 ]]; then
        json_missing="[]"
    else
        json_missing=$(printf '"%s",' "${MISSING_TASKS[@]}")
        json_missing="[${json_missing%,}]"
    fi
    
    printf '{"prototypes_exist":true,"status":"%s","prototype_pages":%d,"restoration_tasks":%d,"missing_tasks":%d,"coverage":%d,"issues":%s,"warnings":%s,"missing_pages":%s}\n' \
        "$STATUS" "$TOTAL_PAGES" "$TASKS_FOUND" "$TASKS_MISSING" "$COVERAGE" "$json_issues" "$json_warnings" "$json_missing"
else
    # Text output
    echo "════════════════════════════════════════════════════════════"
    echo "📋 Prototype Tasks Validation Report"
    echo "════════════════════════════════════════════════════════════"
    echo ""
    echo "Tasks File: $TASKS_FILE"
    echo "Prototype Pages: ${#PROTOTYPE_PAGES[@]}"
    echo "Restoration Tasks Found: ${#RESTORATION_TASKS[@]}"
    echo "Coverage: $COVERAGE% (${#MISSING_TASKS[@]} missing)"
    echo ""
    
    # Show prototype pages and their task status
    echo "Prototype Page Task Coverage:"
    for page in "${PROTOTYPE_PAGES[@]}"; do
        found=false
        for task in "${RESTORATION_TASKS[@]}"; do
            if [[ "$task" =~ $page ]]; then
                echo "  ✅ $page - Has restoration task"
                found=true
                break
            fi
        done
        
        if ! $found; then
            echo "  ❌ $page - Missing restoration task"
        fi
    done
    echo ""
    
    # Issues
    if [[ ${#ISSUES[@]} -gt 0 ]]; then
        echo "❌ Issues Found (${#ISSUES[@]}):"
        for issue in "${ISSUES[@]}"; do
            echo "  - $issue"
        done
        echo ""
    fi
    
    # Warnings
    if [[ ${#WARNINGS[@]} -gt 0 ]]; then
        echo "⚠️  Warnings (${#WARNINGS[@]}):"
        for warning in "${WARNINGS[@]}"; do
            echo "  - $warning"
        done
        echo ""
    fi
    
    # Final status
    echo "════════════════════════════════════════════════════════════"
    if [[ "$STATUS" == "pass" ]]; then
        if [[ ${#WARNINGS[@]} -eq 0 ]]; then
            echo "✅ Validation Result: PASS - All prototype pages have tasks"
        else
            echo "✅ Validation Result: PASS (with ${#WARNINGS[@]} warnings)"
        fi
    else
        echo "❌ Validation Result: FAIL - ${#MISSING_TASKS[@]} pages missing tasks"
        echo ""
        echo "💡 Suggestion: Run /speckit.tasks again to regenerate tasks.md"
    fi
    echo "════════════════════════════════════════════════════════════"
    echo ""
    echo "Validation Coverage:"
    echo "  ✓ CP-3: Each frontend page has prototype restoration task"
    echo "  ✓ CP-4: Tasks contain detailed restoration checklist items"
    echo "  ✓ CP-5: Tasks reference prototype files and DESIGN_SPEC.md"
    echo "  ✓ CP-6: Prototype verification phase exists"
fi

# Exit with error if strict mode and failed
if $STRICT_MODE && [[ "$STATUS" != "pass" ]]; then
    exit 1
fi

exit 0

