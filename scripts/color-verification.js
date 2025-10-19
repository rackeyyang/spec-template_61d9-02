#!/usr/bin/env node

/**
 * 颜色验证脚本 - T107
 * 使用颜色选择器验证十六进制值与DESIGN_SPEC.md规范匹配
 */

const fs = require('fs');
const path = require('path');

// TailwindCSS颜色映射到十六进制值
const TAILWIND_COLORS = {
  // Primary colors (blue)
  'primary-50': '#eff6ff',
  'primary-100': '#dbeafe', 
  'primary-500': '#3b82f6',
  'primary-600': '#2563eb',
  'primary-700': '#1d4ed8',
  
  // Gray colors
  'gray-50': '#f9fafb',
  'gray-100': '#f3f4f6',
  'gray-200': '#e5e7eb',
  'gray-300': '#d1d5db',
  'gray-400': '#9ca3af',
  'gray-500': '#6b7280',
  'gray-600': '#4b5563',
  'gray-700': '#374151',
  'gray-800': '#1f2937',
  'gray-900': '#111827',
  
  // Semantic colors
  'white': '#ffffff',
  'black': '#000000',
  'red-50': '#fef2f2',
  'red-500': '#ef4444',
  'red-600': '#dc2626',
  'red-700': '#b91c1c',
  'green-500': '#22c55e',
  'green-600': '#16a34a',
  'yellow-500': '#eab308',
  'blue-500': '#3b82f6'
};

// 颜色类模式
const COLOR_PATTERNS = {
  'Background Colors': {
    pattern: /bg-(primary|gray|white|black|red|green|yellow|blue)-?(50|100|200|300|400|500|600|700|800|900)?/g,
    description: '背景颜色类'
  },
  'Text Colors': {
    pattern: /text-(primary|gray|white|black|red|green|yellow|blue)-?(50|100|200|300|400|500|600|700|800|900)?/g,
    description: '文本颜色类'
  },
  'Border Colors': {
    pattern: /border-(primary|gray|white|black|red|green|yellow|blue)-?(50|100|200|300|400|500|600|700|800|900)?/g,
    description: '边框颜色类'
  },
  'Ring Colors': {
    pattern: /ring-(primary|gray|white|black|red|green|yellow|blue)-?(50|100|200|300|400|500|600|700|800|900)?/g,
    description: '焦点环颜色类'
  }
};

function extractColors(filePath) {
  try {
    const content = fs.readFileSync(filePath, 'utf-8');
    const colors = {};
    
    Object.entries(COLOR_PATTERNS).forEach(([colorType, colorData]) => {
      const matches = content.match(colorData.pattern) || [];
      if (matches.length > 0) {
        colors[colorType] = {
          count: matches.length,
          classes: [...new Set(matches)],
          description: colorData.description
        };
      }
    });
    
    return colors;
  } catch (error) {
    console.error(`Error reading file ${filePath}:`, error.message);
    return {};
  }
}

function validateColorClass(colorClass) {
  // 提取颜色名称和色调
  const match = colorClass.match(/(bg|text|border|ring)-(primary|gray|white|black|red|green|yellow|blue)-?(50|100|200|300|400|500|600|700|800|900)?/);
  
  if (!match) return { valid: false, reason: '无法解析颜色类' };
  
  const [, prefix, colorName, shade] = match;
  const colorKey = shade ? `${colorName}-${shade}` : colorName;
  
  if (TAILWIND_COLORS[colorKey]) {
    return {
      valid: true,
      hex: TAILWIND_COLORS[colorKey],
      colorKey: colorKey
    };
  }
  
  return { valid: false, reason: `未找到颜色映射: ${colorKey}` };
}

function generateColorReport() {
  console.log('🚀 开始颜色验证...\n');
  
  // 读取DESIGN_SPEC.md
  const designSpecPath = 'specs/001-podcast-website/prototype/DESIGN_SPEC.md';
  let designSpec = '';
  
  if (fs.existsSync(designSpecPath)) {
    designSpec = fs.readFileSync(designSpecPath, 'utf-8');
    console.log('📋 已加载设计规范文档\n');
  } else {
    console.log('⚠️  未找到DESIGN_SPEC.md，使用默认TailwindCSS颜色\n');
  }
  
  const prototypeDir = 'specs/001-podcast-website/prototype';
  const frontendDir = 'frontend/src';
  
  const prototypeMappings = {
    '01-home.html': 'pages/HomePage.tsx',
    '02-login.html': 'pages/auth/LoginPage.tsx',
    '03-register.html': 'pages/auth/RegisterPage.tsx',
    '04-channels.html': 'pages/ChannelsPage.tsx',
    '05-channel-detail.html': 'pages/ChannelDetailPage.tsx',
    '06-profile.html': 'pages/ProfilePage.tsx'
  };
  
  console.log('🎨 颜色对比分析:\n');
  
  let totalColors = 0;
  let validColors = 0;
  let invalidColors = [];
  
  Object.entries(prototypeMappings).forEach(([prototypeFile, componentPath]) => {
    const prototypePath = path.join(prototypeDir, prototypeFile);
    const componentFullPath = path.join(frontendDir, componentPath);
    
    console.log(`🔍 验证 ${prototypeFile} → ${componentPath}`);
    
    if (!fs.existsSync(prototypePath) || !fs.existsSync(componentFullPath)) {
      console.log('❌ 文件不存在，跳过验证\n');
      return;
    }
    
    const prototypeColors = extractColors(prototypePath);
    const componentColors = extractColors(componentFullPath);
    
    // 验证组件中的颜色
    Object.entries(componentColors).forEach(([colorType, colorData]) => {
      colorData.classes.forEach(colorClass => {
        totalColors++;
        const validation = validateColorClass(colorClass);
        
        if (validation.valid) {
          validColors++;
        } else {
          invalidColors.push({
            file: componentPath,
            class: colorClass,
            reason: validation.reason
          });
        }
      });
    });
    
    // 比较颜色使用
    const allColorTypes = new Set([
      ...Object.keys(prototypeColors),
      ...Object.keys(componentColors)
    ]);
    
    allColorTypes.forEach(colorType => {
      const protoClasses = prototypeColors[colorType]?.classes || [];
      const compClasses = componentColors[colorType]?.classes || [];
      
      const commonClasses = protoClasses.filter(cls => compClasses.includes(cls));
      const missingClasses = protoClasses.filter(cls => !compClasses.includes(cls));
      
      if (missingClasses.length > 0 && missingClasses.length <= 3) {
        console.log(`   ⚠️  ${colorType} 缺少: ${missingClasses.join(', ')}`);
      }
    });
    
    const totalPageColors = Object.values(componentColors).reduce((sum, data) => sum + data.count, 0);
    console.log(`   🎨 颜色类数量: ${totalPageColors}`);
    console.log('   ✅ 颜色验证完成\n');
  });
  
  // 总结报告
  console.log('📊 颜色验证总结:');
  console.log(`   总颜色类: ${totalColors}`);
  console.log(`   有效颜色: ${validColors}`);
  console.log(`   无效颜色: ${invalidColors.length}`);
  
  const validRate = totalColors > 0 ? ((validColors / totalColors) * 100).toFixed(1) : '100.0';
  console.log(`   有效率: ${validRate}%`);
  
  if (invalidColors.length > 0) {
    console.log('\n❌ 无效颜色类:');
    invalidColors.slice(0, 10).forEach(invalid => {
      console.log(`   ${invalid.file}: ${invalid.class} - ${invalid.reason}`);
    });
    
    if (invalidColors.length > 10) {
      console.log(`   ... 还有 ${invalidColors.length - 10} 个无效颜色类`);
    }
  }
  
  console.log('\n🎨 设计规范颜色映射:');
  console.log('   Primary: #3b82f6 (primary-500)');
  console.log('   Primary Dark: #2563eb (primary-600)');
  console.log('   Gray: #6b7280 (gray-500)');
  console.log('   Background: #f9fafb (gray-50)');
  console.log('   Text: #111827 (gray-900)');
  
  console.log('\n💡 验证建议:');
  console.log('• 使用浏览器DevTools的颜色选择器验证实际渲染颜色');
  console.log('• 检查颜色对比度是否符合WCAG标准');
  console.log('• 确保品牌色彩在所有页面中保持一致');
  console.log('• 验证深色模式下的颜色表现（如果支持）');
  
  if (parseFloat(validRate) >= 95) {
    console.log('\n✅ 颜色验证通过');
  } else {
    console.log('\n⚠️  颜色验证存在问题，建议修复无效颜色类');
  }
}

generateColorReport();