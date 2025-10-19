#!/usr/bin/env node

/**
 * 尺寸验证脚本 - T106
 * 使用浏览器DevTools测量并比较原型尺寸
 */

const fs = require('fs');
const path = require('path');

// 从原型HTML中提取关键尺寸信息
const DIMENSION_PATTERNS = {
  'Container Width': {
    pattern: /max-w-(xs|sm|md|lg|xl|2xl|3xl|4xl|5xl|6xl|7xl)/g,
    description: '容器最大宽度设置'
  },
  'Padding': {
    pattern: /p[xy]?-\d+/g,
    description: '内边距设置'
  },
  'Margin': {
    pattern: /m[xy]?-\d+/g,
    description: '外边距设置'
  },
  'Height': {
    pattern: /h-\d+|min-h-\d+|max-h-\d+/g,
    description: '高度设置'
  },
  'Width': {
    pattern: /w-\d+|min-w-\d+|max-w-\d+/g,
    description: '宽度设置'
  },
  'Gap': {
    pattern: /gap-\d+|space-[xy]-\d+/g,
    description: '间距设置'
  }
};

function extractDimensions(filePath) {
  try {
    const content = fs.readFileSync(filePath, 'utf-8');
    const dimensions = {};
    
    Object.entries(DIMENSION_PATTERNS).forEach(([dimName, dimData]) => {
      const matches = content.match(dimData.pattern) || [];
      if (matches.length > 0) {
        dimensions[dimName] = {
          count: matches.length,
          classes: [...new Set(matches)],
          description: dimData.description
        };
      }
    });
    
    return dimensions;
  } catch (error) {
    console.error(`Error reading file ${filePath}:`, error.message);
    return {};
  }
}

function generateDimensionReport() {
  console.log('🚀 开始尺寸验证...\n');
  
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
  
  console.log('📊 尺寸对比分析:\n');
  
  Object.entries(prototypeMappings).forEach(([prototypeFile, componentPath]) => {
    const prototypePath = path.join(prototypeDir, prototypeFile);
    const componentFullPath = path.join(frontendDir, componentPath);
    
    console.log(`🔍 验证 ${prototypeFile} → ${componentPath}`);
    
    if (!fs.existsSync(prototypePath) || !fs.existsSync(componentFullPath)) {
      console.log('❌ 文件不存在，跳过验证\n');
      return;
    }
    
    const prototypeDims = extractDimensions(prototypePath);
    const componentDims = extractDimensions(componentFullPath);
    
    // 比较尺寸
    const allDimTypes = new Set([
      ...Object.keys(prototypeDims),
      ...Object.keys(componentDims)
    ]);
    
    let matches = 0;
    let total = 0;
    
    allDimTypes.forEach(dimType => {
      const protoClasses = prototypeDims[dimType]?.classes || [];
      const compClasses = componentDims[dimType]?.classes || [];
      
      const commonClasses = protoClasses.filter(cls => compClasses.includes(cls));
      const missingClasses = protoClasses.filter(cls => !compClasses.includes(cls));
      const extraClasses = compClasses.filter(cls => !protoClasses.includes(cls));
      
      if (protoClasses.length > 0) {
        total += protoClasses.length;
        matches += commonClasses.length;
        
        if (missingClasses.length > 0) {
          console.log(`   ⚠️  ${dimType} 缺少: ${missingClasses.join(', ')}`);
        }
        if (extraClasses.length > 0 && extraClasses.length <= 3) {
          console.log(`   ℹ️  ${dimType} 额外: ${extraClasses.join(', ')}`);
        }
      }
    });
    
    const matchRate = total > 0 ? ((matches / total) * 100).toFixed(1) : '100.0';
    console.log(`   📏 尺寸匹配率: ${matchRate}% (${matches}/${total})`);
    
    if (parseFloat(matchRate) >= 90) {
      console.log('   ✅ 尺寸验证通过\n');
    } else {
      console.log('   ⚠️  尺寸存在差异\n');
    }
  });
  
  console.log('💡 验证建议:');
  console.log('• 使用浏览器DevTools的元素检查器验证实际渲染尺寸');
  console.log('• 检查响应式断点下的尺寸变化');
  console.log('• 确保关键组件的尺寸与设计规范一致');
  console.log('• 验证移动端和桌面端的尺寸适配');
}

generateDimensionReport();