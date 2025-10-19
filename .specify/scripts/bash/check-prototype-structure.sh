#!/usr/bin/env bash

# Check prototype structure and completeness
#
# This script validates that the prototype directory has the correct structure
# and all required files for prototype-driven development.
#
# Usage: ./check-prototype-structure.sh [OPTIONS]
#
# OPTIONS:
#   --json              Output in JSON format
#   --strict            Fail if any issues found (exit code 1)
#   --help, -h          Show help message
#
# OUTPUTS:
#   JSON mode: {"prototypes_exist":true, "status":"pass", "issues":[], "pages":["01-landing.html"]}
#   Text mode: Human-readable validation report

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
Usage: check-prototype-structure.sh [OPTIONS]

Validate prototype directory structure and completeness.

OPTIONS:
  --json      Output in JSON format
  --strict    Exit with code 1 if any issues found
  --help, -h  Show this help message

VALIDATION CHECKS:
  ✓ CP-1: Prototype directory detection
  ✓ CP-8: Prototype specifications loading
  
  - prototype/ directory structure
  - index.html with page list
  - DESIGN_SPEC.md with Tailwind specifications
  - RESTORATION_CHECKLIST.md with verification items
  - All referenced prototype HTML pages exist

EXIT CODES:
  0 - All checks passed (or prototypes don't exist)
  1 - Validation failed (only in --strict mode)

EXAMPLES:
  # Check prototype structure (non-strict)
  ./check-prototype-structure.sh
  
  # Check and fail if issues found
  ./check-prototype-structure.sh --strict
  
  # Get JSON output for programmatic use
  ./check-prototype-structure.sh --json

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

# Define prototype paths
PROTOTYPE_DIR="$FEATURE_DIR/prototype"
PROTOTYPE_INDEX="$PROTOTYPE_DIR/index.html"
DESIGN_SPEC="$PROTOTYPE_DIR/DESIGN_SPEC.md"
RESTORATION_CHECKLIST="$PROTOTYPE_DIR/RESTORATION_CHECKLIST.md"

# Initialize validation results
PROTOTYPES_EXIST=false
STATUS="pass"
ISSUES=()
PAGES=()
WARNINGS=()

# Check if prototype directory exists
if [[ ! -d "$PROTOTYPE_DIR" ]]; then
    # No prototypes is valid - not an error
    if $JSON_MODE; then
        printf '{"prototypes_exist":false,"status":"no_prototypes","message":"No prototype directory found"}\n'
    else
        echo "📋 Prototype Status: Not using prototypes (prototype/ directory not found)"
        echo "   This is valid - prototypes are optional."
    fi
    exit 0
fi

PROTOTYPES_EXIST=true

# Validate required files
if [[ ! -f "$PROTOTYPE_INDEX" ]]; then
    ISSUES+=("Missing index.html - required to list all prototype pages")
    STATUS="fail"
fi

if [[ ! -f "$DESIGN_SPEC" ]]; then
    ISSUES+=("Missing DESIGN_SPEC.md - required for Tailwind class specifications")
    STATUS="fail"
fi

if [[ ! -f "$RESTORATION_CHECKLIST" ]]; then
    ISSUES+=("Missing RESTORATION_CHECKLIST.md - required for verification checklist")
    STATUS="fail"
fi

# Parse prototype pages from index.html (if exists)
if [[ -f "$PROTOTYPE_INDEX" ]]; then
    # Extract href links to .html files (simple grep, not full HTML parsing)
    while IFS= read -r line; do
        if [[ "$line" =~ href=\"([^\"]+\.html)\" ]]; then
            page="${BASH_REMATCH[1]}"
            # Skip external links and anchors
            if [[ ! "$page" =~ ^http && ! "$page" =~ ^# ]]; then
                PAGES+=("$page")
                
                # Check if referenced page exists
                if [[ ! -f "$PROTOTYPE_DIR/$page" ]]; then
                    ISSUES+=("Referenced page not found: $page")
                    STATUS="fail"
                fi
            fi
        fi
    done < "$PROTOTYPE_INDEX"
    
    if [[ ${#PAGES[@]} -eq 0 ]]; then
        WARNINGS+=("No prototype pages found in index.html")
    fi
fi

# Validate DESIGN_SPEC.md contains Tailwind specifications
if [[ -f "$DESIGN_SPEC" ]]; then
    # Check for key sections
    if ! grep -q -i "tailwind" "$DESIGN_SPEC"; then
        WARNINGS+=("DESIGN_SPEC.md doesn't mention Tailwind CSS")
    fi
    
    if ! grep -q -i "color" "$DESIGN_SPEC" && ! grep -q -i "颜色" "$DESIGN_SPEC"; then
        WARNINGS+=("DESIGN_SPEC.md missing color specifications")
    fi
    
    if ! grep -q -i "typography\|font\|字体" "$DESIGN_SPEC"; then
        WARNINGS+=("DESIGN_SPEC.md missing typography specifications")
    fi
    
    if ! grep -q -i "spacing\|间距" "$DESIGN_SPEC"; then
        WARNINGS+=("DESIGN_SPEC.md missing spacing specifications")
    fi
fi

# Validate RESTORATION_CHECKLIST.md has checklist items
if [[ -f "$RESTORATION_CHECKLIST" ]]; then
    checklist_count=$(grep -c "^\s*-\s*\[" "$RESTORATION_CHECKLIST" || echo "0")
    if [[ "$checklist_count" -eq 0 ]]; then
        WARNINGS+=("RESTORATION_CHECKLIST.md has no checklist items (- [ ])")
    fi
fi

# Validate each prototype HTML uses Tailwind
for page in "${PAGES[@]}"; do
    page_path="$PROTOTYPE_DIR/$page"
    if [[ -f "$page_path" ]]; then
        # Check for Tailwind CDN
        if ! grep -q "cdn.tailwindcss.com" "$page_path"; then
            WARNINGS+=("$page doesn't load Tailwind CSS CDN")
        fi
        
        # Check for tailwind.config
        if ! grep -q "tailwind.config" "$page_path"; then
            WARNINGS+=("$page missing tailwind.config script block")
        fi
        
        # Check if there are class attributes (basic validation)
        if ! grep -q 'class="' "$page_path"; then
            WARNINGS+=("$page has no class attributes (might not use Tailwind classes)")
        fi
    fi
done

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
    
    if [[ ${#PAGES[@]} -eq 0 ]]; then
        json_pages="[]"
    else
        json_pages=$(printf '"%s",' "${PAGES[@]}")
        json_pages="[${json_pages%,}]"
    fi
    
    printf '{"prototypes_exist":true,"status":"%s","issues":%s,"warnings":%s,"pages":%s,"page_count":%d}\n' \
        "$STATUS" "$json_issues" "$json_warnings" "$json_pages" "${#PAGES[@]}"
else
    # Text output
    echo "════════════════════════════════════════════════════════════"
    echo "📋 Prototype Structure Validation Report"
    echo "════════════════════════════════════════════════════════════"
    echo ""
    echo "Prototype Directory: $PROTOTYPE_DIR"
    echo ""
    
    # Required files check
    echo "Required Files:"
    if [[ -f "$PROTOTYPE_INDEX" ]]; then
        echo "  ✅ index.html"
    else
        echo "  ❌ index.html (MISSING)"
    fi
    
    if [[ -f "$DESIGN_SPEC" ]]; then
        echo "  ✅ DESIGN_SPEC.md"
    else
        echo "  ❌ DESIGN_SPEC.md (MISSING)"
    fi
    
    if [[ -f "$RESTORATION_CHECKLIST" ]]; then
        echo "  ✅ RESTORATION_CHECKLIST.md"
    else
        echo "  ❌ RESTORATION_CHECKLIST.md (MISSING)"
    fi
    
    echo ""
    
    # Prototype pages
    if [[ ${#PAGES[@]} -gt 0 ]]; then
        echo "Prototype Pages Found: ${#PAGES[@]}"
        for page in "${PAGES[@]}"; do
            if [[ -f "$PROTOTYPE_DIR/$page" ]]; then
                echo "  ✅ $page"
            else
                echo "  ❌ $page (MISSING)"
            fi
        done
    else
        echo "Prototype Pages: None found in index.html"
    fi
    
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
            echo "✅ Validation Result: PASS - All checks passed"
        else
            echo "✅ Validation Result: PASS (with ${#WARNINGS[@]} warnings)"
        fi
    else
        echo "❌ Validation Result: FAIL - Please fix the issues above"
    fi
    echo "════════════════════════════════════════════════════════════"
    echo ""
    echo "Validation Coverage:"
    echo "  ✓ CP-1: Prototype directory detection"
    echo "  ✓ CP-8: Prototype specifications loading"
fi

# Exit with error code if strict mode and failed
if $STRICT_MODE && [[ "$STATUS" != "pass" ]]; then
    exit 1
fi

exit 0

