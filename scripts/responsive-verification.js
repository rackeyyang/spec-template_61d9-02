#!/usr/bin/env node

/**
 * 响应式断点验证脚本
 * 验证TailwindCSS响应式类的正确使用和断点覆盖
 */

const fs = require('fs');
const path = require('path');

// TailwindCSS默认断点
const BREAKPOINTS = {
  'sm': '640px',   // @media (min-width: 640px)
  'md': '768px',   // @media (min-width: 768px)
  'lg': '1024px',  // @media (min-width: 1024px)
  'xl': '1280px',  // @media (min-width: 1280px)
  '2xl': '1536px'  // @media (min-width: 1536px)
};

// 需要检查的响应式模式
const RESPONSIVE_PATTERNS = {
  'Hidden/Show': {
    pattern: /(hidden|block|inline|flex)\s+(sm:|md:|lg:|xl:|2xl:)(hidden|block|inline|flex)/g,
    description: '显示/隐藏响应式行为'
  },
  'Grid Columns': {
    pattern: /grid-cols-\d+\s+(sm:|md:|lg:|xl:|2xl:)grid-cols-\d+/g,
    description: '网格列数响应式调整'
  },
  'Flex Direction': {
    pattern: /flex-(row|col)\s+(sm:|md:|lg:|xl:|2xl:)flex-(row|col)/g,
    description: 'Flex方向响应式调整'
  },
  'Text Size': {
    pattern: /text-(xs|sm|base|lg|xl|2xl|3xl|4xl|5xl|6xl)\s+(sm:|md:|lg:|xl:|2xl:)text-(xs|sm|base|lg|xl|2xl|3xl|4xl|5xl|6xl)/g,
    description: '文字大小响应式调整'
  },
  'Spacing': {
    pattern: /(p|m|px|py|mx|my|mt|mb|ml|mr|pt|pb|pl|pr)-\d+\s+(sm:|md:|lg:|xl:|2xl:)(p|m|px|py|mx|my|mt|mb|ml|mr|pt|pb|pl|pr)-\d+/g,
    description: '间距响应式调整'
  },
  'Width/Height': {
    pattern: /(w|h)-(auto|full|\d+|1\/2|1\/3|2\/3|1\/4|3\/4)\s+(sm:|md:|lg:|xl:|2xl:)(w|h)-(auto|full|\d+|1\/2|1\/3|2\/3|1\/4|3\/4)/g,
    description: '宽高响应式调整'
  }
};

// 常见的响应式设计问题
const RESPONSIVE_ISSUES = {
  'Missing Mobile First': {
    pattern: /(?:sm:|md:|lg:|xl:|2xl:)\w+(?!\s+\w)/g,
    description: '可能缺少移动优先的基础样式'
  },
  'Inconsistent Breakpoints': {
    pattern: /(sm:|md:|lg:|xl:|2xl:)\w+/g,
    description: '断点使用情况'
  }
};

/**
 * 扫描文件中的响应式类使用情况
 */
function scanResponsiveUsage(filePath) {
  try {
    const content = fs.readFileSync(filePath, 'utf-8');
    const results = {
      patterns: {},
      issues: {},
      breakpointUsage: {},
      totalResponsiveClasses: 0
    };
    
    // 检查响应式模式
    Object.entries(RESPONSIVE_PATTERNS).forEach(([patternName, patternData]) => {
      const matches = content.match(patternData.pattern) || [];
      if (matches.length > 0) {
        results.patterns[patternName] = {
          count: matches.length,
          matches: matches,
          description: patternData.description
        };
      }
    });
    
    // 统计断点使用情况
    Object.keys(BREAKPOINTS).forEach(breakpoint => {
      const pattern = new RegExp(`${breakpoint}:\\w+`, 'g');
      const matches = content.match(pattern) || [];
      if (matches.length > 0) {
        results.breakpointUsage[breakpoint] = matches.length;
        results.totalResponsiveClasses += matches.length;
      }
    });
    
    // 检查潜在问题
    Object.entries(RESPONSIVE_ISSUES).forEach(([issueName, issueData]) => {
      const matches = content.match(issueData.pattern) || [];
      if (matches.length > 0) {
        results.issues[issueName] = {
          count: matches.length,
          description: issueData.description
        };
      }
    });
    
    return results;
  } catch (error) {
    console.error(`Error reading file ${filePath}:`, error.message);
    return null;
  }
}

/**
 * 递归扫描目录
 */
function scanDirectory(dirPath) {
  const results = {};
  
  function scanRecursive(currentPath) {
    const items = fs.readdirSync(currentPath);
    
    items.forEach(item => {
      const itemPath = path.join(currentPath, item);
      const stat = fs.statSync(itemPath);
      
      if (stat.isDirectory() && !item.startsWith('.') && item !== 'node_modules') {
        scanRecursive(itemPath);
      } else if (stat.isFile() && (item.endsWith('.tsx') || item.endsWith('.ts'))) {
        const scanResult = scanResponsiveUsage(itemPath);
        if (scanResult && scanResult.totalResponsiveClasses > 0) {
          results[itemPath] = scanResult;
        }
      }
    });
  }
  
  scanRecursive(dirPath);
  return results;
}

/**
 * 分析响应式设计质量
 */
function analyzeResponsiveQuality(results) {
  const analysis = {
    totalFiles: Object.keys(results).length,
    totalResponsiveClasses: 0,
    breakpointDistribution: {},
    commonPatterns: {},
    qualityScore: 0,
    recommendations: []
  };
  
  // 统计总体情况
  Object.values(results).forEach(fileResult => {
    analysis.totalResponsiveClasses += fileResult.totalResponsiveClasses;
    
    // 统计断点分布
    Object.entries(fileResult.breakpointUsage).forEach(([breakpoint, count]) => {
      analysis.breakpointDistribution[breakpoint] = (analysis.breakpointDistribution[breakpoint] || 0) + count;
    });
    
    // 统计常见模式
    Object.entries(fileResult.patterns).forEach(([pattern, data]) => {
      analysis.commonPatterns[pattern] = (analysis.commonPatterns[pattern] || 0) + data.count;
    });
  });
  
  // 计算质量分数
  let score = 0;
  
  // 断点覆盖度 (30分)
  const breakpointCoverage = Object.keys(analysis.breakpointDistribution).length / Object.keys(BREAKPOINTS).length;
  score += breakpointCoverage * 30;
  
  // 移动优先设计 (25分)
  const mobileFirstRatio = (analysis.breakpointDistribution['sm'] || 0) / analysis.totalResponsiveClasses;
  score += Math.min(mobileFirstRatio * 100, 25);
  
  // 响应式模式多样性 (25分)
  const patternDiversity = Object.keys(analysis.commonPatterns).length / Object.keys(RESPONSIVE_PATTERNS).length;
  score += patternDiversity * 25;
  
  // 响应式类密度 (20分)
  const responsiveDensity = analysis.totalResponsiveClasses / analysis.totalFiles;
  score += Math.min(responsiveDensity / 10 * 20, 20);
  
  analysis.qualityScore = Math.round(score);
  
  // 生成建议
  if (breakpointCoverage < 0.6) {
    analysis.recommendations.push('考虑增加更多断点的响应式设计，特别是md和lg断点');
  }
  
  if (mobileFirstRatio < 0.3) {
    analysis.recommendations.push('建议采用移动优先的设计方法，增加sm断点的使用');
  }
  
  if (patternDiversity < 0.5) {
    analysis.recommendations.push('考虑使用更多样的响应式模式，如网格布局、文字大小调整等');
  }
  
  if (responsiveDensity < 5) {
    analysis.recommendations.push('考虑增加响应式类的使用密度，提升移动端体验');
  }
  
  return analysis;
}

/**
 * 生成响应式验证报告
 */
function generateResponsiveReport() {
  console.log('🚀 开始响应式断点验证...\n');
  
  // 扫描前端代码
  console.log('📊 扫描响应式类使用情况...');
  const results = scanDirectory('frontend/src');
  
  if (Object.keys(results).length === 0) {
    console.log('❌ 未发现响应式类的使用');
    return;
  }
  
  // 分析响应式设计质量
  const analysis = analyzeResponsiveQuality(results);
  
  console.log('\n📈 响应式设计分析报告:\n');
  
  // 总体统计
  console.log('📊 总体统计:');
  console.log(`   文件数量: ${analysis.totalFiles}`);
  console.log(`   响应式类总数: ${analysis.totalResponsiveClasses}`);
  console.log(`   平均每文件: ${(analysis.totalResponsiveClasses / analysis.totalFiles).toFixed(1)} 个响应式类`);
  console.log(`   质量评分: ${analysis.qualityScore}/100`);
  
  // 断点分布
  console.log('\n📱 断点使用分布:');
  Object.entries(BREAKPOINTS).forEach(([breakpoint, size]) => {
    const count = analysis.breakpointDistribution[breakpoint] || 0;
    const percentage = analysis.totalResponsiveClasses > 0 ? 
      ((count / analysis.totalResponsiveClasses) * 100).toFixed(1) : '0.0';
    const bar = '█'.repeat(Math.round(count / Math.max(...Object.values(analysis.breakpointDistribution)) * 20));
    console.log(`   ${breakpoint.padEnd(3)} (${size.padEnd(7)}): ${count.toString().padStart(3)} 次 (${percentage.padStart(5)}%) ${bar}`);
  });
  
  // 常见响应式模式
  if (Object.keys(analysis.commonPatterns).length > 0) {
    console.log('\n🎨 响应式模式使用情况:');
    Object.entries(analysis.commonPatterns)
      .sort((a, b) => b[1] - a[1])
      .forEach(([pattern, count]) => {
        console.log(`   ${pattern}: ${count} 次`);
      });
  }
  
  // 质量评估
  console.log('\n⭐ 质量评估:');
  if (analysis.qualityScore >= 80) {
    console.log('   🟢 优秀 - 响应式设计实现良好');
  } else if (analysis.qualityScore >= 60) {
    console.log('   🟡 良好 - 响应式设计基本合格，有改进空间');
  } else {
    console.log('   🔴 需要改进 - 响应式设计需要加强');
  }
  
  // 建议
  if (analysis.recommendations.length > 0) {
    console.log('\n💡 改进建议:');
    analysis.recommendations.forEach(rec => {
      console.log(`   • ${rec}`);
    });
  }
  
  // 详细文件报告
  console.log('\n📄 详细文件报告:');
  Object.entries(results)
    .sort((a, b) => b[1].totalResponsiveClasses - a[1].totalResponsiveClasses)
    .slice(0, 10) // 显示前10个文件
    .forEach(([filePath, fileResult]) => {
      console.log(`\n${filePath}:`);
      console.log(`   响应式类: ${fileResult.totalResponsiveClasses} 个`);
      
      if (Object.keys(fileResult.breakpointUsage).length > 0) {
        console.log('   断点分布:', Object.entries(fileResult.breakpointUsage)
          .map(([bp, count]) => `${bp}:${count}`)
          .join(', '));
      }
      
      if (Object.keys(fileResult.patterns).length > 0) {
        console.log('   响应式模式:', Object.keys(fileResult.patterns).join(', '));
      }
    });
  
  // 最佳实践检查
  console.log('\n✅ 最佳实践检查:');
  
  const hasSmBreakpoint = analysis.breakpointDistribution['sm'] > 0;
  const hasMdBreakpoint = analysis.breakpointDistribution['md'] > 0;
  const hasLgBreakpoint = analysis.breakpointDistribution['lg'] > 0;
  
  console.log(`   ${hasSmBreakpoint ? '✅' : '❌'} 使用了sm断点 (移动端优化)`);
  console.log(`   ${hasMdBreakpoint ? '✅' : '❌'} 使用了md断点 (平板端优化)`);
  console.log(`   ${hasLgBreakpoint ? '✅' : '❌'} 使用了lg断点 (桌面端优化)`);
  console.log(`   ${analysis.commonPatterns['Hidden/Show'] ? '✅' : '❌'} 实现了响应式显示/隐藏`);
  console.log(`   ${analysis.commonPatterns['Grid Columns'] ? '✅' : '❌'} 实现了响应式网格布局`);
  
  console.log('\n🎯 总结:');
  if (analysis.qualityScore >= 70) {
    console.log('响应式设计实现良好，能够适配多种设备尺寸。');
  } else {
    console.log('响应式设计需要进一步优化，建议参考上述改进建议。');
  }
}

// 运行响应式验证
generateResponsiveReport();