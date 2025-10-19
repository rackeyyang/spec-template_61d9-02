#!/usr/bin/env node

/**
 * 浏览器兼容性测试脚本
 * 检查关键CSS特性和JavaScript功能的浏览器支持
 */

const fs = require('fs');
const path = require('path');

// 需要检查的关键CSS特性
const CSS_FEATURES = {
  'CSS Grid': {
    pattern: /display:\s*grid|grid-template|grid-area/g,
    support: {
      chrome: '57+',
      firefox: '52+',
      safari: '10.1+',
      edge: '16+',
      ie: 'Not supported'
    }
  },
  'Flexbox': {
    pattern: /display:\s*flex|flex-direction|justify-content|align-items/g,
    support: {
      chrome: '29+',
      firefox: '28+',
      safari: '9+',
      edge: '12+',
      ie: '11+'
    }
  },
  'CSS Variables': {
    pattern: /var\(--[^)]+\)|--[a-zA-Z-]+:/g,
    support: {
      chrome: '49+',
      firefox: '31+',
      safari: '9.1+',
      edge: '15+',
      ie: 'Not supported'
    }
  },
  'CSS Transforms': {
    pattern: /transform:|transition:/g,
    support: {
      chrome: '36+',
      firefox: '16+',
      safari: '9+',
      edge: '12+',
      ie: '10+'
    }
  },
  'CSS Animations': {
    pattern: /@keyframes|animation:|animate-/g,
    support: {
      chrome: '43+',
      firefox: '16+',
      safari: '9+',
      edge: '12+',
      ie: '10+'
    }
  }
};

// 需要检查的JavaScript特性
const JS_FEATURES = {
  'ES6 Arrow Functions': {
    pattern: /=>\s*[{(]|=>\s*\w/g,
    support: {
      chrome: '45+',
      firefox: '22+',
      safari: '10+',
      edge: '12+',
      ie: 'Not supported'
    }
  },
  'ES6 Destructuring': {
    pattern: /const\s*\{\s*\w+.*\}\s*=|let\s*\{\s*\w+.*\}\s*=/g,
    support: {
      chrome: '49+',
      firefox: '41+',
      safari: '8+',
      edge: '14+',
      ie: 'Not supported'
    }
  },
  'ES6 Template Literals': {
    pattern: /`[^`]*\$\{[^}]*\}[^`]*`/g,
    support: {
      chrome: '41+',
      firefox: '34+',
      safari: '9+',
      edge: '12+',
      ie: 'Not supported'
    }
  },
  'Async/Await': {
    pattern: /async\s+function|await\s+\w/g,
    support: {
      chrome: '55+',
      firefox: '52+',
      safari: '10.1+',
      edge: '14+',
      ie: 'Not supported'
    }
  },
  'Fetch API': {
    pattern: /fetch\s*\(/g,
    support: {
      chrome: '42+',
      firefox: '39+',
      safari: '10.1+',
      edge: '14+',
      ie: 'Not supported'
    }
  }
};

/**
 * 扫描文件中的特性使用情况
 */
function scanFile(filePath, features) {
  try {
    const content = fs.readFileSync(filePath, 'utf-8');
    const usedFeatures = [];
    
    Object.entries(features).forEach(([featureName, featureData]) => {
      const matches = content.match(featureData.pattern);
      if (matches && matches.length > 0) {
        usedFeatures.push({
          name: featureName,
          count: matches.length,
          support: featureData.support
        });
      }
    });
    
    return usedFeatures;
  } catch (error) {
    console.error(`Error reading file ${filePath}:`, error.message);
    return [];
  }
}

/**
 * 递归扫描目录
 */
function scanDirectory(dirPath, extensions, features) {
  const results = {};
  
  function scanRecursive(currentPath) {
    const items = fs.readdirSync(currentPath);
    
    items.forEach(item => {
      const itemPath = path.join(currentPath, item);
      const stat = fs.statSync(itemPath);
      
      if (stat.isDirectory() && !item.startsWith('.') && item !== 'node_modules') {
        scanRecursive(itemPath);
      } else if (stat.isFile()) {
        const ext = path.extname(item);
        if (extensions.includes(ext)) {
          const usedFeatures = scanFile(itemPath, features);
          if (usedFeatures.length > 0) {
            results[itemPath] = usedFeatures;
          }
        }
      }
    });
  }
  
  scanRecursive(dirPath);
  return results;
}

/**
 * 生成兼容性报告
 */
function generateCompatibilityReport() {
  console.log('🚀 开始浏览器兼容性测试...\n');
  
  // 扫描CSS文件和组件
  console.log('📊 扫描CSS特性使用情况...');
  const cssResults = scanDirectory('frontend/src', ['.tsx', '.ts', '.css'], CSS_FEATURES);
  
  // 扫描JavaScript文件
  console.log('📊 扫描JavaScript特性使用情况...');
  const jsResults = scanDirectory('frontend/src', ['.tsx', '.ts', '.js'], JS_FEATURES);
  
  // 合并结果
  const allResults = { ...cssResults };
  Object.entries(jsResults).forEach(([filePath, features]) => {
    if (allResults[filePath]) {
      allResults[filePath] = [...allResults[filePath], ...features];
    } else {
      allResults[filePath] = features;
    }
  });
  
  // 统计特性使用情况
  const featureStats = {};
  Object.values(allResults).forEach(fileFeatures => {
    fileFeatures.forEach(feature => {
      if (!featureStats[feature.name]) {
        featureStats[feature.name] = {
          count: 0,
          support: feature.support,
          files: []
        };
      }
      featureStats[feature.name].count += feature.count;
      featureStats[feature.name].files.push(feature.count);
    });
  });
  
  // 生成报告
  console.log('\n📈 浏览器兼容性报告:\n');
  
  if (Object.keys(featureStats).length === 0) {
    console.log('✅ 未发现需要特别关注的兼容性问题');
    return;
  }
  
  // 按兼容性风险排序
  const sortedFeatures = Object.entries(featureStats).sort((a, b) => {
    const aHasIE = a[1].support.ie !== 'Not supported';
    const bHasIE = b[1].support.ie !== 'Not supported';
    if (aHasIE !== bHasIE) return aHasIE ? 1 : -1;
    return b[1].count - a[1].count;
  });
  
  sortedFeatures.forEach(([featureName, stats]) => {
    const riskLevel = stats.support.ie === 'Not supported' ? '🔴 高风险' : '🟡 中等风险';
    console.log(`${riskLevel} ${featureName} (使用 ${stats.count} 次)`);
    console.log(`   Chrome: ${stats.support.chrome}`);
    console.log(`   Firefox: ${stats.support.firefox}`);
    console.log(`   Safari: ${stats.support.safari}`);
    console.log(`   Edge: ${stats.support.edge}`);
    console.log(`   IE: ${stats.support.ie}`);
    console.log('');
  });
  
  // 生成建议
  console.log('💡 兼容性建议:');
  
  const hasHighRisk = sortedFeatures.some(([, stats]) => stats.support.ie === 'Not supported');
  const hasMediumRisk = sortedFeatures.some(([, stats]) => stats.support.ie !== 'Not supported');
  
  if (hasHighRisk) {
    console.log('• 考虑使用 Babel 转译 ES6+ 特性以支持旧版浏览器');
    console.log('• 为不支持的CSS特性提供 fallback 样式');
    console.log('• 考虑使用 polyfills 来支持现代JavaScript API');
  }
  
  if (hasMediumRisk) {
    console.log('• 在目标浏览器中进行充分测试');
    console.log('• 考虑使用 autoprefixer 添加厂商前缀');
  }
  
  console.log('• 建议支持的最低浏览器版本:');
  console.log('  - Chrome 55+, Firefox 52+, Safari 10.1+, Edge 14+');
  console.log('  - 不建议支持 Internet Explorer');
  
  // 生成详细的文件报告
  console.log('\n📄 详细文件报告:');
  Object.entries(allResults).forEach(([filePath, features]) => {
    if (features.length > 0) {
      console.log(`\n${filePath}:`);
      features.forEach(feature => {
        console.log(`  • ${feature.name} (${feature.count} 次)`);
      });
    }
  });
}

// 运行兼容性测试
generateCompatibilityReport();