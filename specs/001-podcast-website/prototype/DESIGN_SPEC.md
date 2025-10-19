# Design Specification: 现代播客网站

**Created**: 2025-10-19  
**Feature Branch**: 001-podcast-website  
**For**: Frontend implementation 1:1 restoration reference  
**Framework**: TailwindCSS

## Overview

This document provides exact TailwindCSS class specifications for all visual elements in the prototypes.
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
        podcast: {
          primary: '#3b82f6',
          secondary: '#64748b',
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
| Primary Hover | `hover:bg-primary-600` | #2563eb | Button hover states |
| Primary Text | `text-primary-600` | #2563eb | Primary text color |
| Background | `bg-white` | #ffffff | Card backgrounds |
| Page Background | `bg-gray-50` | #f9fafb | Page background |
| Text Primary | `text-gray-900` | #111827 | Main text |
| Text Secondary | `text-gray-600` | #4b5563 | Helper text |
| Text Muted | `text-gray-500` | #6b7280 | Timestamps, metadata |
| Border | `border-gray-200` | #e5e7eb | Default borders |
| Border Light | `border-gray-300` | #d1d5db | Input borders |
| Success | `bg-green-500` | #10b981 | Success states |
| Warning | `bg-yellow-500` | #eab308 | Warnings |
| Error | `bg-red-500` | #ef4444 | Errors |

## Typography Classes

| Element | Tailwind Classes | Computed Values |
|---------|------------------|-----------------|
| H1 | `text-4xl md:text-5xl font-bold` | 36px → 48px, weight: 700 |
| H2 | `text-3xl font-bold` | 30px, weight: 700 |
| H3 | `text-xl font-semibold` | 20px, weight: 600 |
| Large Text | `text-lg font-semibold` | 18px, weight: 600 |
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

### Navigation Link
```html
<a class="text-gray-600 hover:text-primary-600 transition duration-200">Link Text</a>
```

### Active Navigation Link
```html
<a class="text-primary-600 font-medium border-b-2 border-primary-600 pb-1">Active Link</a>
```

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
<!-- 4-column responsive grid -->
<div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
  Grid Items
</div>
```

### Flex Layout
```html
<!-- Horizontal flex with space between -->
<div class="flex items-center justify-between">
  Flex Items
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

## Page-Specific Components

### Hero Section (01-home.html)
```html
<section class="bg-gradient-to-r from-primary-500 to-primary-600 rounded-2xl p-8 md:p-12 text-white mb-12">
  <div class="max-w-4xl">
    <h1 class="text-4xl md:text-5xl font-bold mb-4 leading-tight">Hero Title</h1>
    <p class="text-xl md:text-2xl text-primary-100 mb-8 leading-relaxed">Hero Description</p>
  </div>
</section>
```

### Podcast Card (Multiple pages)
```html
<div class="bg-white border border-gray-200 rounded-lg p-6 shadow-sm hover:shadow-md hover:-translate-y-1 transition duration-200 group cursor-pointer">
  <div class="relative mb-4">
    <img src="..." alt="..." class="w-full h-48 object-cover rounded-lg">
    <div class="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-30 transition-opacity flex items-center justify-center rounded-lg">
      <button class="w-16 h-16 bg-white bg-opacity-90 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
        <svg class="w-6 h-6 text-primary-600 ml-1" fill="currentColor" viewBox="0 0 24 24">
          <path d="M8 5v14l11-7z"/>
        </svg>
      </button>
    </div>
  </div>
  <h3 class="text-lg font-semibold text-gray-900 mb-2">Podcast Title</h3>
  <p class="text-gray-600 text-sm mb-3 line-clamp-2">Description...</p>
</div>
```

### Navigation Bar (All pages)
```html
<nav class="bg-white shadow-sm border-b border-gray-200">
  <div class="max-w-7xl mx-auto px-6">
    <div class="flex justify-between items-center h-16">
      <!-- Navigation content -->
    </div>
  </div>
</nav>
```

### Form Field with Icon (02-login.html, 03-register.html)
```html
<div class="relative">
  <input class="w-full px-4 py-3 pl-12 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 transition min-h-[48px]" />
  <div class="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
    <svg class="h-5 w-5 text-gray-400"><!-- Icon --></svg>
  </div>
</div>
```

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

## Common Patterns

### Loading States
```html
<svg class="animate-spin -mr-1 ml-3 h-5 w-5 text-white" fill="none" viewBox="0 0 24 24">
  <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
  <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
</svg>
```

### Status Badges
```html
<span class="inline-block px-2 py-1 bg-primary-100 text-primary-700 text-xs font-medium rounded-full">Status</span>
```

### Dropdown Menu Trigger
```html
<button class="flex items-center space-x-2 p-2 text-gray-600 hover:text-primary-600 hover:bg-gray-100 rounded-lg transition duration-200">
  <span>Menu</span>
  <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7"></path>
  </svg>
</button>
```

This design specification ensures consistent implementation across all components and pages. All measurements, colors, and interactions are precisely defined using TailwindCSS utility classes for easy 1:1 restoration.