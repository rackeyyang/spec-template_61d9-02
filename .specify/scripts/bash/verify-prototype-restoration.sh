#!/usr/bin/env bash

# Verify that frontend implementation matches prototypes 1:1
#
# This script compares implemented components against prototype HTML pages
# to verify Tailwind class matching, color/typography/spacing consistency.
#
# Usage: ./verify-prototype-restoration.sh [OPTIONS] [PAGE]
#
# ARGUMENTS:
#   PAGE                Specific prototype page to verify (e.g. "01-landing.html")
#                       If omitted, verifies all pages
#
# OPTIONS:
#   --json              Output in JSON format
#   --report-dir DIR    Custom directory for verification reports
#                       (default: FEATURE_DIR/prototype/verification-reports)
#   --strict            Fail if any mismatches found (exit code 1)
#   --help, -h          Show help message

set -e

# Parse arguments
JSON_MODE=false
STRICT_MODE=false
REPORT_DIR=""
TARGET_PAGE=""

while [[ $# -gt 0 ]]; do
    case "$1" in
        --json)
            JSON_MODE=true
            shift
            ;;
        --strict)
            STRICT_MODE=true
            shift
            ;;
        --report-dir)
            REPORT_DIR="$2"
            shift 2
            ;;
        --help|-h)
            cat << 'EOF'
Usage: verify-prototype-restoration.sh [OPTIONS] [PAGE]

Verify frontend implementation matches prototypes 1:1.

ARGUMENTS:
  PAGE        Specific prototype page to verify (e.g. "01-landing.html")
              If omitted, verifies all pages

OPTIONS:
  --json              Output in JSON format
  --report-dir DIR    Custom directory for verification reports
  --strict            Exit with code 1 if any mismatches found
  --help, -h          Show this help message

VALIDATION CHECKS:
  ✓ CP-10: Tailwind class name matching
  ✓ CP-11: Color classes (bg-*, text-*, border-*)
  ✓ CP-12: Typography classes (text-*, font-*, leading-*)
  ✓ CP-13: Spacing classes (p-*, m-*, gap-*)
  ✓ CP-14: Responsive classes (md:, lg:, xl:)
  ✓ CP-15: Generate detailed verification reports
  ✓ CP-17: Track verification status

VERIFICATION PROCESS:
  1. Extract Tailwind classes from prototype HTML
  2. Find corresponding React/frontend component
  3. Extract Tailwind classes from implementation
  4. Compare class sets and report differences
  5. Generate detailed verification report
  6. Update VERIFICATION_STATUS.md

EXIT CODES:
  0 - Verification passed (or prototypes don't exist)
  1 - Mismatches found (in --strict mode)
  2 - Script error (missing files, etc.)

EXAMPLES:
  # Verify all prototype pages
  ./verify-prototype-restoration.sh
  
  # Verify specific page
  ./verify-prototype-restoration.sh 01-landing.html
  
  # Strict mode with JSON output
  ./verify-prototype-restoration.sh --strict --json

NOTE:
  This script performs basic text-based class matching.
  For full verification, manual testing is still required.

EOF
            exit 0
            ;;
        -*)
            echo "ERROR: Unknown option '$1'. Use --help for usage." >&2
            exit 1
            ;;
        *)
            TARGET_PAGE="$1"
            shift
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
DESIGN_SPEC="$PROTOTYPE_DIR/DESIGN_SPEC.md"
RESTORATION_CHECKLIST="$PROTOTYPE_DIR/RESTORATION_CHECKLIST.md"
VERIFICATION_STATUS="$PROTOTYPE_DIR/VERIFICATION_STATUS.md"

# Set report directory
if [[ -z "$REPORT_DIR" ]]; then
    REPORT_DIR="$PROTOTYPE_DIR/verification-reports"
fi

# Check if prototypes exist
if [[ ! -d "$PROTOTYPE_DIR" ]]; then
    if $JSON_MODE; then
        printf '{"prototypes_exist":false,"status":"skip","message":"No prototypes to verify"}\n'
    else
        echo "📋 Prototype Verification: SKIPPED (no prototypes)"
    fi
    exit 0
fi

# Initialize results
PAGES_TO_VERIFY=()
TOTAL_VERIFIED=0
TOTAL_ISSUES=0
TOTAL_WARNINGS=0
ALL_RESULTS=()

# Get pages to verify
if [[ -n "$TARGET_PAGE" ]]; then
    # Verify specific page
    if [[ -f "$PROTOTYPE_DIR/$TARGET_PAGE" ]]; then
        PAGES_TO_VERIFY=("$TARGET_PAGE")
    else
        echo "ERROR: Prototype page not found: $TARGET_PAGE" >&2
        exit 2
    fi
else
    # Verify all pages from index.html
    if [[ -f "$PROTOTYPE_INDEX" ]]; then
        while IFS= read -r line; do
            if [[ "$line" =~ href=\"([^\"]+\.html)\" ]]; then
                page="${BASH_REMATCH[1]}"
                if [[ ! "$page" =~ ^http && ! "$page" =~ ^# && "$page" != "index.html" ]]; then
                    if [[ -f "$PROTOTYPE_DIR/$page" ]]; then
                        PAGES_TO_VERIFY+=("$page")
                    fi
                fi
            fi
        done < "$PROTOTYPE_INDEX"
    fi
fi

if [[ ${#PAGES_TO_VERIFY[@]} -eq 0 ]]; then
    echo "WARNING: No prototype pages to verify" >&2
    exit 0
fi

# Create report directory
mkdir -p "$REPORT_DIR"

# Function to extract Tailwind classes from HTML
extract_classes_from_html() {
    local file="$1"
    # Extract all class="..." attributes and split into individual classes
    grep -o 'class="[^"]*"' "$file" | sed 's/class="//g' | sed 's/"//g' | tr ' ' '\n' | sort -u
}

# Function to find component file path from tasks.md
find_component_for_page() {
    local page="$1"
    local tasks_file="$FEATURE_DIR/tasks.md"
    
    if [[ ! -f "$tasks_file" ]]; then
        echo ""
        return
    fi
    
    # Look for task mentioning this page and extract component path
    # Pattern: "Restore prototype XX-page.html ... in frontend/path/Component.tsx"
    local component=$(grep -i "restore.*prototype.*$page" "$tasks_file" | grep -oE "(frontend|src)/[^)[:space:]]+(\.tsx|\.ts|\.jsx|\.js)" | head -1)
    
    echo "$component"
}

# Function to extract Tailwind classes from React/TS component
extract_classes_from_component() {
    local file="$1"
    
    if [[ ! -f "$file" ]]; then
        echo ""
        return
    fi
    
    # Extract className="..." and class="..." attributes
    grep -oE '(className|class)="[^"]*"' "$file" | sed 's/className="//g' | sed 's/class="//g' | sed 's/"//g' | tr ' ' '\n' | \
        # Filter for Tailwind-like classes (ignore variables)
        grep -vE '^\$|^\{' | sort -u
}

# Function to categorize Tailwind classes
categorize_class() {
    local class="$1"
    
    if [[ "$class" =~ ^(bg-|text-|border-|from-|to-|via-) ]]; then
        echo "color"
    elif [[ "$class" =~ ^(text-|font-|leading-|tracking-) ]]; then
        echo "typography"
    elif [[ "$class" =~ ^(p-|px-|py-|pt-|pb-|pl-|pr-|m-|mx-|my-|mt-|mb-|ml-|mr-|gap-|space-) ]]; then
        echo "spacing"
    elif [[ "$class" =~ ^(md:|lg:|xl:|2xl:|sm:) ]]; then
        echo "responsive"
    elif [[ "$class" =~ ^(hover:|focus:|active:|disabled:) ]]; then
        echo "interactive"
    else
        echo "other"
    fi
}

# Verify each page
for page in "${PAGES_TO_VERIFY[@]}"; do
    page_name=$(basename "$page" .html)
    prototype_file="$PROTOTYPE_DIR/$page"
    
    if ! $JSON_MODE; then
        echo ""
        echo "════════════════════════════════════════════════════════════"
        echo "📄 Verifying: $page"
        echo "════════════════════════════════════════════════════════════"
    fi
    
    # Extract prototype classes
    prototype_classes=$(extract_classes_from_html "$prototype_file")
    prototype_count=$(echo "$prototype_classes" | grep -v '^$' | wc -l | tr -d ' ')
    
    # Find corresponding component
    component_path=$(find_component_for_page "$page")
    
    if [[ -z "$component_path" ]]; then
        if ! $JSON_MODE; then
            echo "⚠️  Component path not found in tasks.md for $page"
            echo "   Skipping verification (implementation may not exist yet)"
        fi
        continue
    fi
    
    # Resolve component path (try both from repo root and as relative path)
    component_file=""
    if [[ -f "$REPO_ROOT/$component_path" ]]; then
        component_file="$REPO_ROOT/$component_path"
    elif [[ -f "$component_path" ]]; then
        component_file="$component_path"
    fi
    
    if [[ ! -f "$component_file" ]]; then
        if ! $JSON_MODE; then
            echo "⚠️  Component file not found: $component_path"
            echo "   Skipping verification (implementation may not exist yet)"
        fi
        continue
    fi
    
    # Extract component classes
    component_classes=$(extract_classes_from_component "$component_file")
    component_count=$(echo "$component_classes" | grep -v '^$' | wc -l | tr -d ' ')
    
    # Compare classes
    missing_in_component=$(comm -23 <(echo "$prototype_classes") <(echo "$component_classes"))
    extra_in_component=$(comm -13 <(echo "$prototype_classes") <(echo "$component_classes"))
    common_classes=$(comm -12 <(echo "$prototype_classes") <(echo "$component_classes"))
    
    missing_count=$(echo "$missing_in_component" | grep -v '^$' | wc -l | tr -d ' ')
    extra_count=$(echo "$extra_in_component" | grep -v '^$' | wc -l | tr -d ' ')
    common_count=$(echo "$common_classes" | grep -v '^$' | wc -l | tr -d ' ')
    
    # Calculate match percentage
    if [[ "$prototype_count" -gt 0 ]]; then
        match_percent=$((common_count * 100 / prototype_count))
    else
        match_percent=0
    fi
    
    # Categorize missing classes
    declare -A missing_by_category
    while IFS= read -r class; do
        if [[ -n "$class" ]]; then
            category=$(categorize_class "$class")
            missing_by_category[$category]+="$class "
        fi
    done <<< "$missing_in_component"
    
    # Determine status
    page_status="verified"
    if [[ "$missing_count" -gt 0 ]] || [[ "$extra_count" -gt 0 ]]; then
        page_status="issues"
        TOTAL_ISSUES=$((TOTAL_ISSUES + missing_count + extra_count))
    fi
    
    if [[ "$extra_count" -gt 0 ]]; then
        TOTAL_WARNINGS=$((TOTAL_WARNINGS + extra_count))
    fi
    
    TOTAL_VERIFIED=$((TOTAL_VERIFIED + 1))
    
    # Generate report
    timestamp=$(date +"%Y%m%d-%H%M%S")
    report_file="$REPORT_DIR/${page_name}-${timestamp}.md"
    
    cat > "$report_file" << EOF
# Prototype Restoration Verification Report

**Page**: $page  
**Component**: $component_path  
**Verified**: $(date +"%Y-%m-%d %H:%M:%S")  
**Status**: $(if [[ "$page_status" == "verified" ]]; then echo "✅ PASS"; else echo "⚠️ ISSUES_FOUND"; fi)

## Summary

- **Prototype Classes**: $prototype_count
- **Component Classes**: $component_count
- **Matching Classes**: $common_count ($match_percent%)
- **Missing in Component**: $missing_count
- **Extra in Component**: $extra_count

## Automated Checks

### Tailwind Class Matching

EOF
    
    if [[ "$missing_count" -eq 0 && "$extra_count" -eq 0 ]]; then
        echo "✅ **PASS** - All Tailwind classes match perfectly" >> "$report_file"
    else
        echo "⚠️ **ISSUES FOUND** - Class mismatches detected" >> "$report_file"
    fi
    
    echo "" >> "$report_file"
    
    # Detail missing classes by category
    if [[ "$missing_count" -gt 0 ]]; then
        echo "### ⚠️ Missing Classes ($missing_count)" >> "$report_file"
        echo "" >> "$report_file"
        
        for category in "${!missing_by_category[@]}"; do
            classes="${missing_by_category[$category]}"
            if [[ -n "$classes" ]]; then
                echo "**${category^} Classes**:" >> "$report_file"
                echo '```' >> "$report_file"
                echo "$classes" | tr ' ' '\n' | grep -v '^$' >> "$report_file"
                echo '```' >> "$report_file"
                echo "" >> "$report_file"
            fi
        done
    fi
    
    # Detail extra classes
    if [[ "$extra_count" -gt 0 ]]; then
        echo "### ℹ️ Extra Classes ($extra_count)" >> "$report_file"
        echo "" >> "$report_file"
        echo "Classes in component but not in prototype:" >> "$report_file"
        echo '```' >> "$report_file"
        echo "$extra_in_component" >> "$report_file"
        echo '```' >> "$report_file"
        echo "" >> "$report_file"
    fi
    
    # Add manual verification section
    cat >> "$report_file" << EOF

## Manual Verification Checklist

- [ ] Layout structure matches prototype
- [ ] Interactive states work (hover, focus, active, disabled)
- [ ] Responsive breakpoints match prototype (md:768px, lg:1024px, xl:1280px)
- [ ] Animations and transitions match timing
- [ ] Component proportions match measurements

## Recommendations

EOF
    
    if [[ "$missing_count" -gt 0 ]]; then
        echo "1. **Add missing Tailwind classes** to match prototype exactly" >> "$report_file"
        echo "   - Review DESIGN_SPEC.md for color/typography/spacing specifications" >> "$report_file"
        echo "   - Copy class attributes from prototype HTML" >> "$report_file"
    fi
    
    if [[ "$extra_count" -gt 0 ]]; then
        echo "2. **Review extra classes** - ensure they don't conflict with design" >> "$report_file"
    fi
    
    if [[ "$missing_count" -eq 0 && "$extra_count" -eq 0 ]]; then
        echo "✅ **No issues found** - Component matches prototype 1:1" >> "$report_file"
    fi
    
    echo "" >> "$report_file"
    echo "---" >> "$report_file"
    echo "*Generated by verify-prototype-restoration.sh*" >> "$report_file"
    
    # Console output
    if ! $JSON_MODE; then
        echo "Component: $component_path"
        echo ""
        echo "Class Matching:"
        echo "  Prototype: $prototype_count classes"
        echo "  Component: $component_count classes"
        echo "  Match Rate: $match_percent% ($common_count/$prototype_count)"
        echo ""
        
        if [[ "$missing_count" -gt 0 ]]; then
            echo "⚠️  Missing $missing_count classes in component"
        fi
        
        if [[ "$extra_count" -gt 0 ]]; then
            echo "ℹ️  $extra_count extra classes in component (not in prototype)"
        fi
        
        if [[ "$missing_count" -eq 0 && "$extra_count" -eq 0 ]]; then
            echo "✅ Perfect match - all classes present"
        fi
        
        echo ""
        echo "Report saved: $report_file"
    fi
    
    # Store result for JSON output
    ALL_RESULTS+=("$page:$page_status:$match_percent:$missing_count:$extra_count:$report_file")
done

# Update VERIFICATION_STATUS.md
echo "# Prototype Restoration Verification Status" > "$VERIFICATION_STATUS"
echo "" >> "$VERIFICATION_STATUS"
echo "Last Updated: $(date +"%Y-%m-%d %H:%M:%S")" >> "$VERIFICATION_STATUS"
echo "" >> "$VERIFICATION_STATUS"
echo "| Page | Status | Match % | Issues | Report |" >> "$VERIFICATION_STATUS"
echo "|------|--------|---------|--------|--------|" >> "$VERIFICATION_STATUS"

for result in "${ALL_RESULTS[@]}"; do
    IFS=':' read -r page status match_pct missing extra report <<< "$result"
    
    if [[ "$status" == "verified" ]]; then
        status_icon="✅ VERIFIED"
    else
        status_icon="⚠️ ISSUES"
    fi
    
    issues=$((missing + extra))
    report_name=$(basename "$report")
    
    echo "| $page | $status_icon | ${match_pct}% | $issues | [$report_name](./verification-reports/$report_name) |" >> "$VERIFICATION_STATUS"
done

echo "" >> "$VERIFICATION_STATUS"
echo "**Summary**:" >> "$VERIFICATION_STATUS"
echo "- Total pages verified: $TOTAL_VERIFIED" >> "$VERIFICATION_STATUS"
echo "- Total issues: $TOTAL_ISSUES" >> "$VERIFICATION_STATUS"
echo "- Total warnings: $TOTAL_WARNINGS" >> "$VERIFICATION_STATUS"

# Final output
if $JSON_MODE; then
    # Build JSON output
    json_results=""
    for result in "${ALL_RESULTS[@]}"; do
        IFS=':' read -r page status match_pct missing extra report <<< "$result"
        json_results+=$(printf '{"page":"%s","status":"%s","match_percent":%d,"missing":%d,"extra":%d,"report":"%s"},' \
            "$page" "$status" "$match_pct" "$missing" "$extra" "$report")
    done
    json_results="[${json_results%,}]"
    
    overall_status="pass"
    if [[ "$TOTAL_ISSUES" -gt 0 ]]; then
        overall_status="issues"
    fi
    
    printf '{"prototypes_exist":true,"status":"%s","verified":%d,"total_issues":%d,"total_warnings":%d,"results":%s}\n' \
        "$overall_status" "$TOTAL_VERIFIED" "$TOTAL_ISSUES" "$TOTAL_WARNINGS" "$json_results"
else
    echo ""
    echo "════════════════════════════════════════════════════════════"
    echo "📊 Verification Summary"
    echo "════════════════════════════════════════════════════════════"
    echo ""
    echo "Pages Verified: $TOTAL_VERIFIED"
    echo "Total Issues: $TOTAL_ISSUES"
    echo "Total Warnings: $TOTAL_WARNINGS"
    echo ""
    echo "Status File: $VERIFICATION_STATUS"
    echo "Reports Directory: $REPORT_DIR"
    echo ""
    echo "Validation Coverage:"
    echo "  ✓ CP-10: Tailwind class name matching"
    echo "  ✓ CP-11: Color classes (bg-*, text-*, border-*)"
    echo "  ✓ CP-12: Typography classes (text-*, font-*, leading-*)"
    echo "  ✓ CP-13: Spacing classes (p-*, m-*, gap-*)"
    echo "  ✓ CP-14: Responsive classes (md:, lg:, xl:)"
    echo "  ✓ CP-15: Detailed verification reports"
    echo "  ✓ CP-17: Verification status tracking"
    
    if [[ "$TOTAL_ISSUES" -eq 0 ]]; then
        echo ""
        echo "✅ All prototypes verified successfully!"
    else
        echo ""
        echo "⚠️  Found $TOTAL_ISSUES issues - review reports for details"
    fi
    echo "════════════════════════════════════════════════════════════"
fi

# Exit with error if strict mode and issues found
if $STRICT_MODE && [[ "$TOTAL_ISSUES" -gt 0 ]]; then
    exit 1
fi

exit 0

