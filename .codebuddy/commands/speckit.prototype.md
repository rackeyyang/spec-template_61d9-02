---
description: Generate interactive HTML prototypes from feature specifications for visual design validation.
---

## User Input

```text
$ARGUMENTS
```

You **MUST** consider the user input before proceeding (if not empty).

## Goal

Generate static HTML + CSS interactive prototypes based on the feature specification and plan. These prototypes serve as visual design references that frontend implementations must match 1:1.

## Operating Principles

**Efficiency First**: Prototypes should be simple, fast to generate, and easy to iterate. Use Tailwind CSS utility classes (class-based inline styles) for maximum portability and easy 1:1 restoration.

**Visual Fidelity**: Capture all visual elements including layout, colors, typography, spacing, and interactive states (hover, active, disabled) using Tailwind utility classes.

**Iterative Refinement**: Support user feedback and clarification cycles to perfect the design before implementation.

**Tailwind CSS**: All prototypes MUST use Tailwind CSS CDN with utility classes for styling. This ensures frontend developers can easily copy exact classes for 1:1 restoration.

## Execution Steps

### 1. Initialize Prototype Context

Run `.specify/scripts/bash/check-prerequisites.sh --json` from repo root and parse JSON for FEATURE_DIR and AVAILABLE_DOCS. Derive paths:

- SPEC = FEATURE_DIR/spec.md
- PLAN = FEATURE_DIR/plan.md
- PROTOTYPE_DIR = FEATURE_DIR/prototype/

For single quotes in args like "I'm Groot", use escape syntax: e.g 'I'\''m Groot' (or double-quote if possible: "I'm Groot").

### 2. Validate Prerequisites

Check required files:

- **SPEC**: Must exist - contains user stories and requirements
- **PLAN**: Must exist - contains technical context and UI framework decisions

If PLAN is missing:
```
ERROR: plan.md not found. Run /speckit.plan before generating prototypes.
```

### 3. Extract UI Requirements

From SPEC (spec.md):
- User stories and their priorities (P1, P2, P3...)
- User interaction flows
- UI requirements and acceptance scenarios
- Edge cases affecting UI (loading, errors, empty states)

From PLAN (plan.md):
- Frontend framework choice (e.g., React, Vue, vanilla JS)
- Design system / UI library (e.g., Tailwind CSS, Material UI, custom)
- Color scheme and branding (if specified)
- Responsive requirements (mobile, tablet, desktop)

### 4. Identify Pages to Prototype

Analyze user stories to determine distinct pages/views:

**Extraction Rules**:
- Each unique user interaction screen = one prototype page
- Group related interactions into single page with states
- Prioritize by user story priority (P1 first)

**Page Naming Convention**:
```
[page-number]-[descriptive-name].html
```

Examples:
- `01-landing.html` - Landing page with featured content
- `02-detail.html` - Detail view page
- `03-dashboard.html` - User dashboard
- `04-settings.html` - Settings page

### 5. Generate Prototype Pages

For each identified page, create an HTML file with:

**Structure**:
```html
<!DOCTYPE html>
<html lang="zh-CN">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>[Page Title] - [Feature Name]</title>
    
    <!-- Tailwind CSS CDN -->
    <script src="https://cdn.tailwindcss.com"></script>
    
    <!-- Tailwind Config (自定义设计令牌) -->
    <script>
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
    </script>
</head>
<body class="bg-white text-gray-900">
    <!-- Page content using Tailwind utility classes -->
    <!-- Example: <div class="max-w-7xl mx-auto px-6 py-12"> -->
    <!-- All styling via Tailwind classes - easy to copy -->
    
    <script>
        // Minimal JavaScript for interactivity simulation
        // Click handlers, state toggles, form validation display
        // NO backend calls - all mocked/simulated
    </script>
</body>
</html>
```

**Tailwind CSS Guidelines**:
- **ALL styles use Tailwind utility classes** - no custom CSS
- Define custom colors in `tailwind.config` script block
- Use Tailwind's design system:
  ```javascript
  tailwind.config = {
      theme: {
          extend: {
              colors: {
                  primary: { 500: '#3b82f6', 600: '#2563eb' },
                  secondary: { 500: '#64748b' }
              }
          }
      }
  }
  ```
- Interactive states with Tailwind prefixes: `hover:bg-primary-600`, `focus:ring-2`, `active:scale-95`, `disabled:opacity-50`
- Responsive design with breakpoint prefixes:
  ```html
  <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3">
  ```
- Common patterns:
  - **Layout**: `max-w-7xl mx-auto px-6 py-12`
  - **Buttons**: `px-6 py-3 bg-primary-500 text-white rounded-lg hover:bg-primary-600 transition`
  - **Cards**: `bg-white border border-gray-200 rounded-lg p-6 shadow-sm hover:shadow-md`
  - **Forms**: `w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500`

**JavaScript Guidelines**:
- Keep minimal - only for prototype interactivity
- Simulate interactions: button clicks, form submissions, state changes
- Mock data where needed - embed as JSON in script
- NO external dependencies - pure vanilla JS

**Visual Specification Requirements** (via Tailwind Classes):
Each prototype MUST specify using Tailwind utility classes:
- **Layout**: `flex`, `grid`, `grid-cols-3`, `max-w-7xl`, `mx-auto`
- **Colors**: `bg-primary-500`, `text-gray-900`, `border-gray-200`
- **Typography**: `text-xl`, `font-bold`, `leading-tight`, `tracking-normal`
- **Spacing**: `p-6` (padding: 24px), `m-4` (margin: 16px), `gap-6` (gap: 24px)
- **Borders**: `border`, `border-2`, `border-gray-300`, `rounded-lg`
- **Shadows**: `shadow-sm`, `shadow-md`, `shadow-lg`, `shadow-xl`
- **Interactive States**: 
  - Hover: `hover:bg-primary-600`, `hover:-translate-y-1`, `hover:shadow-lg`
  - Focus: `focus:ring-2`, `focus:ring-primary-500`, `focus:border-primary-500`
  - Active: `active:scale-95`
  - Disabled: `disabled:opacity-50`, `disabled:cursor-not-allowed`
- **Transitions**: `transition`, `duration-200`, `ease-in-out`
- **Responsive**: `md:grid-cols-2`, `lg:grid-cols-3`, `md:flex`, `lg:px-8`

### 6. Create Prototype Index

Generate `PROTOTYPE_DIR/index.html` as navigation hub:

```html
<!DOCTYPE html>
<html lang="zh-CN">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Prototype Index - [Feature Name]</title>
    <style>
        /* Simple navigation page styling */
    </style>
</head>
<body>
    <h1>[Feature Name] - Interactive Prototypes</h1>
    <p><strong>Feature Branch:</strong> [branch-name]</p>
    <p><strong>Created:</strong> [date]</p>
    
    <h2>Prototype Pages</h2>
    <ul>
        <li><a href="01-landing.html">01 - Landing Page</a> - [Description]</li>
        <li><a href="02-detail.html">02 - Detail Page</a> - [Description]</li>
        <!-- More pages -->
    </ul>
    
    <h2>Design Specifications</h2>
    <h3>Color Palette</h3>
    <ul>
        <li>Primary: #3b82f6</li>
        <!-- List all colors used -->
    </ul>
    
    <h3>Typography</h3>
    <ul>
        <li>Heading 1: 32px / 2rem, font-weight: 700</li>
        <!-- List all text styles -->
    </ul>
    
    <h3>Spacing Scale</h3>
    <ul>
        <li>xs: 4px, sm: 8px, md: 16px, lg: 24px, xl: 32px</li>
    </ul>
    
    <h3>Interactive States</h3>
    <ul>
        <li>Hover: [description]</li>
        <li>Active: [description]</li>
        <li>Disabled: [description]</li>
    </ul>
    
    <h2>User Flow</h2>
    <p>[Describe the user journey across pages]</p>
    
    <h2>Notes</h2>
    <ul>
        <li>All prototypes use inline CSS for easy distribution</li>
        <li>JavaScript is minimal and for demonstration only</li>
        <li>Frontend implementation must match these prototypes 1:1</li>
    </ul>
</body>
</html>
```

### 7. Create Design Specification Document

Generate `PROTOTYPE_DIR/DESIGN_SPEC.md` with Tailwind-based specifications:

```markdown
# Design Specification: [Feature Name]

**Created**: [DATE]
**Feature Branch**: [branch]
**For**: Frontend implementation 1:1 restoration reference
**Framework**: Tailwind CSS

## Overview

This document provides exact Tailwind CSS class specifications for all visual elements in the prototypes.
Frontend implementation MUST use the same Tailwind classes for 1:1 restoration.

## Tailwind Configuration

```javascript
// tailwind.config.js
module.exports = {
  theme: {
    extend: {
      colors: {
        primary: {
          50: '#eff6ff',
          100: '#dbeafe',
          500: '#3b82f6',  // Main primary
          600: '#2563eb',  // Hover state
          700: '#1d4ed8',  // Active state
        },
        secondary: {
          500: '#64748b',
          600: '#475569',
        }
      }
    }
  }
}
```

## Color Classes

| Purpose | Tailwind Class | Hex Value | Usage |
|---------|----------------|-----------|-------|
| Primary Background | `bg-primary-500` | #3b82f6 | Primary buttons, links |
| Primary Text | `text-primary-500` | #3b82f6 | Primary text color |
| Background | `bg-white` | #ffffff | Page background |
| Surface | `bg-gray-50` | #f9fafb | Card backgrounds |
| Text Primary | `text-gray-900` | #111827 | Main text |
| Text Secondary | `text-gray-600` | #4b5563 | Helper text |
| Border | `border-gray-200` | #e5e7eb | Default borders |
| Success | `bg-green-500` | #10b981 | Success states |
| Warning | `bg-yellow-500` | #eab308 | Warnings |
| Error | `bg-red-500` | #ef4444 | Errors |

## Typography Classes

| Element | Tailwind Classes | Computed Values |
|---------|------------------|-----------------|
| H1 | `text-4xl md:text-5xl font-bold` | 36px → 48px, weight: 700 |
| H2 | `text-3xl font-bold` | 30px, weight: 700 |
| H3 | `text-xl font-semibold` | 20px, weight: 600 |
| Body | `text-base` | 16px, weight: 400 |
| Small | `text-sm` | 14px, weight: 400 |
| Caption | `text-xs` | 12px, weight: 400 |

**Line Heights**:
- `leading-tight`: 1.25
- `leading-normal`: 1.5
- `leading-relaxed`: 1.625

## Spacing Classes

| Tailwind | Value | Usage |
|----------|-------|-------|
| `p-1` or `m-1` | 4px | Tight spacing |
| `p-2` or `m-2` | 8px | Small spacing |
| `p-4` or `m-4` | 16px | Standard spacing |
| `p-6` or `m-6` | 24px | Medium spacing |
| `p-8` or `m-8` | 32px | Large spacing |
| `p-12` or `m-12` | 48px | Extra large spacing |
| `gap-4` | 16px | Grid/flex gap |
| `gap-6` | 24px | Grid/flex gap |

## Component Classes

### Primary Button
```html
<button class="inline-flex items-center justify-center px-6 py-3 bg-primary-500 text-white font-medium rounded-lg hover:bg-primary-600 hover:-translate-y-0.5 hover:shadow-lg transition transform duration-200 min-h-[44px]">
  Button Text
</button>
```

**Class Breakdown**:
- Layout: `inline-flex items-center justify-center`
- Spacing: `px-6 py-3` (24px horizontal, 12px vertical)
- Colors: `bg-primary-500 text-white`
- Typography: `font-medium` (500)
- Border: `rounded-lg` (8px)
- States: `hover:bg-primary-600 hover:-translate-y-0.5 hover:shadow-lg`
- Transition: `transition transform duration-200`
- Accessibility: `min-h-[44px]`

### Secondary Button
```html
<button class="inline-flex items-center justify-center px-6 py-2.5 border-2 border-primary-500 text-primary-500 font-medium rounded-lg hover:bg-primary-500 hover:text-white transition duration-200 min-h-[44px]">
  Button Text
</button>
```

### Card Component
```html
<div class="bg-white border border-gray-200 rounded-lg p-6 shadow-sm hover:shadow-md hover:-translate-y-1 transition duration-200">
  Card Content
</div>
```

**Class Breakdown**:
- Background: `bg-white`
- Border: `border border-gray-200 rounded-lg`
- Spacing: `p-6` (24px all sides)
- Shadow: `shadow-sm hover:shadow-md`
- Hover Effect: `hover:-translate-y-1`
- Transition: `transition duration-200`

### Input Field
```html
<input class="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 transition min-h-[44px]" />
```

**Class Breakdown**:
- Width: `w-full`
- Spacing: `px-4 py-3` (16px horizontal, 12px vertical)
- Border: `border border-gray-300 rounded-lg`
- Focus: `focus:ring-2 focus:ring-primary-500 focus:border-primary-500`
- Transition: `transition`
- Accessibility: `min-h-[44px]`

## Layout Classes

### Container
```html
<div class="max-w-7xl mx-auto px-6">
  Content
</div>
```
- Max width: `max-w-7xl` (1280px)
- Centering: `mx-auto`
- Padding: `px-6` (24px horizontal)

### Grid System
```html
<!-- 3-column responsive grid -->
<div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
  Grid Items
</div>
```

## Responsive Breakpoints

| Breakpoint | Class Prefix | Width |
|------------|--------------|-------|
| Mobile | (default) | < 768px |
| Tablet | `md:` | ≥ 768px |
| Desktop | `lg:` | ≥ 1024px |
| Large Desktop | `xl:` | ≥ 1280px |

**Example**:
```html
<div class="text-2xl md:text-3xl lg:text-4xl">
  Responsive Text
</div>
```

## Interactive State Classes

### Hover States
- `hover:bg-primary-600` - Background color change
- `hover:-translate-y-1` - Move up 4px
- `hover:shadow-lg` - Larger shadow
- `hover:scale-105` - Scale to 105%

### Focus States
- `focus:ring-2` - 2px ring
- `focus:ring-primary-500` - Primary color ring
- `focus:outline-none` - Remove default outline
- `focus:border-primary-500` - Border color on focus

### Active States
- `active:scale-95` - Scale down on click
- `active:bg-primary-700` - Darker on click

### Disabled States
- `disabled:opacity-50` - 50% opacity
- `disabled:cursor-not-allowed` - Not-allowed cursor

## Transition & Animation Classes

- `transition` - Default transitions (all properties, 150ms)
- `transition-colors` - Only color transitions
- `duration-150` - 150ms
- `duration-200` - 200ms
- `duration-300` - 300ms
- `ease-in-out` - Ease timing function

## Accessibility Guidelines

1. **Touch Targets**: All interactive elements use `min-h-[44px]`
2. **Focus Indicators**: Use `focus:ring-2 focus:ring-primary-500`
3. **Color Contrast**: Verify text meets 4.5:1 ratio
4. **ARIA Labels**: Add where needed (not in Tailwind classes)

## Notes for Implementation

1. **Exact Classes**: Copy Tailwind classes exactly as specified
2. **Tailwind Config**: Copy custom colors to your tailwind.config.js
3. **CDN vs Build**: Prototype uses CDN; production should use build process
4. **Custom Classes**: Avoid custom CSS; use Tailwind utilities
5. **Responsive**: Test all breakpoint classes (md:, lg:, xl:)
6. **Verification**: Use browser DevTools to confirm rendered styles match prototype
```

### 8. User Confirmation and Iteration

After generating prototypes:

1. **Present Summary**:
   ```
   ✓ Generated [N] prototype pages in [PROTOTYPE_DIR]/
   ✓ Created index.html navigation hub
   ✓ Created DESIGN_SPEC.md with detailed specifications
   
   Pages generated:
   - 01-landing.html - [Description]
   - 02-detail.html - [Description]
   ...
   
   To view prototypes:
   - Open [PROTOTYPE_DIR]/index.html in a browser
   - Or serve locally: python -m http.server 8000 (then visit http://localhost:8000)
   ```

2. **Request Feedback**:
   ```
   Please review the prototypes and provide feedback:
   
   Questions for refinement:
   1. Do the layouts match your vision? Any adjustments needed?
   2. Are the colors appropriate? Should any be changed?
   3. Do the interactive elements behave as expected?
   4. Is the responsive behavior suitable for your target devices?
   5. Any missing pages or interactions?
   
   You can provide feedback by:
   - Describing specific changes (e.g., "Make the header larger")
   - Pointing out missing elements
   - Requesting alternative layouts
   - Asking for additional pages
   
   Type "approved" when prototypes are finalized, or describe changes needed.
   ```

3. **Iteration Loop**:
   - If user requests changes: Update affected prototype files
   - Document changes in a `PROTOTYPE_DIR/CHANGELOG.md`
   - Present updated prototypes again
   - Repeat until user approval

### 9. Finalization

When user approves prototypes:

1. **Create restoration checklist** at `PROTOTYPE_DIR/RESTORATION_CHECKLIST.md`:

```markdown
# Prototype Restoration Checklist

**Purpose**: Verify that frontend implementation matches prototypes 1:1

**Feature**: [feature-name]
**Created**: [date]

## Page-by-Page Verification

### Page: 01-landing.html

- [ ] Layout structure matches prototype grid/flexbox
- [ ] All colors match DESIGN_SPEC.md exactly (use color picker to verify)
- [ ] Typography sizes and weights match specification
- [ ] Spacing (margins/padding) matches prototype measurements
- [ ] Border styles and radius match
- [ ] Shadows match prototype exactly
- [ ] All interactive states implemented (hover, focus, active, disabled)
- [ ] Responsive breakpoints match prototype behavior
- [ ] Animations/transitions match timing and easing

**Element-by-Element Checklist**:

#### Header Section
- [ ] Height: [value]px
- [ ] Background: [color]
- [ ] Logo: size [W]x[H]px, position [X],[Y]
- [ ] Navigation items: font-size [value]px, spacing [value]px
- [ ] Hover effect: [description]

#### Hero Section
- [ ] Padding: [top] [right] [bottom] [left]
- [ ] Heading: font-size [value]px, color [hex], weight [value]
- [ ] Subheading: font-size [value]px, color [hex], line-height [value]
- [ ] CTA Button: width [value]px, height [value]px, colors match

[Continue for all sections...]

### Page: 02-detail.html

[Same structure as above...]

## Design Token Verification

### Colors
- [ ] Primary: #[hex] used correctly
- [ ] Secondary: #[hex] used correctly
- [ ] All colors from palette verified

### Typography
- [ ] H1 uses [size]px, [weight], [line-height]
- [ ] Body text uses [size]px, [weight], [line-height]
- [ ] Font family matches: [family]

### Spacing
- [ ] Spacing scale followed (no arbitrary values)
- [ ] Consistent padding/margins across pages

## Cross-Browser Testing
- [ ] Chrome: All elements render correctly
- [ ] Firefox: All elements render correctly  
- [ ] Safari: All elements render correctly
- [ ] Edge: All elements render correctly

## Responsive Testing
- [ ] Mobile (< 768px): Layout matches prototype
- [ ] Tablet (768-1024px): Layout matches prototype
- [ ] Desktop (> 1024px): Layout matches prototype

## Accessibility Verification
- [ ] Color contrast meets 4.5:1 minimum
- [ ] Focus indicators visible
- [ ] Touch targets minimum 44x44px
- [ ] ARIA labels present

## Notes

- Use browser DevTools to measure exact dimensions
- Use color picker extensions to verify hex values
- Compare screenshots side-by-side
- Test interactive states thoroughly
```

2. **Update prototype index.html** with approval notice:
```html
<div style="background: #10b981; color: white; padding: 16px; border-radius: 8px; margin-bottom: 24px;">
    <strong>✓ Prototypes Approved</strong> - [date]<br>
    Ready for frontend implementation. All pages must be restored 1:1 as specified.
</div>
```

3. **Report Completion**:
```
✓ Prototypes finalized and approved

Summary:
- [N] pages created in [PROTOTYPE_DIR]/
- Design specifications documented in DESIGN_SPEC.md
- Restoration checklist created in RESTORATION_CHECKLIST.md
- Prototypes approved on [date]

Next steps:
1. Run /speckit.tasks to generate implementation tasks
   (Frontend tasks will automatically include prototype restoration requirements)
2. During implementation, refer to DESIGN_SPEC.md for exact values
3. Use RESTORATION_CHECKLIST.md to verify 1:1 restoration

Prototype location: [PROTOTYPE_DIR]/
View: open [PROTOTYPE_DIR]/index.html
```

## Output Format

**Success Output**:
```json
{
  "status": "success",
  "prototype_dir": "[absolute-path]",
  "pages_generated": ["01-landing.html", "02-detail.html", ...],
  "approved": true/false,
  "iteration_count": N
}
```

**Error Output**:
```json
{
  "status": "error",
  "message": "[error description]",
  "suggestion": "[how to fix]"
}
```

## Notes

- Prototypes are **static** - no backend, no real data
- Focus on **visual design**, not business logic
- **Tailwind CSS only** - use utility classes, no custom CSS
- **CDN for prototypes** - production should use build process
- **Minimal JS** - just for interaction simulation
- **Fast iteration** - quick to generate and modify
- **Portability** - can be opened directly in any browser (CDN loads Tailwind)
- **Easy 1:1 restoration** - copy exact Tailwind classes from prototype
- **Reference** - serves as design spec and class reference for implementation

## Context

$ARGUMENTS

