#!/usr/bin/env node

/**
 * 跨页面导航一致性检查脚本 - T111
 * 检查header、footer、导航状态的一致性
 */

const fs = require('fs');
const path = require('path');

// 导航相关模式
const NAVIGATION_PATTERNS = {
  'Header Navigation': {
    pattern: /<nav|<header|navigation|navbar/gi,
    description: '导航栏结构'
  },
  'Footer Navigation': {
    pattern: /<footer|footer/gi,
    description: '页脚结构'
  },
  'Navigation Links': {
    pattern: /to="|href="|Link.*to/g,
    description: '导航链接'
  },
  'Active States': {
    pattern: /active|current|selected/gi,
    description: '激活状态'
  },
  'Brand Logo': {
    pattern: /logo|brand|播客FM/gi,
    description: '品牌标识'
  }
};

// 布局组件模式
const LAYOUT_PATTERNS = {
  'Layout Component': {
    pattern: /Layout|layout/g,
    description: '布局组件使用'
  },
  'Header Component': {
    pattern: /Header|header/g,
    description: '头部组件使用'
  },
  'Footer Component': {
    pattern: /Footer|footer/g,
    description: '页脚组件使用'
  }
};

function extractNavigationElements(filePath) {
  try {
    const content = fs.readFileSync(filePath, 'utf-8');
    const elements = {};
    
    Object.entries(NAVIGATION_PATTERNS).forEach(([elementName, elementData]) => {
      const matches = content.match(elementData.pattern) || [];
      if (matches.length > 0) {
        elements[elementName] = {
          count: matches.length,
          matches: [...new Set(matches)],
          description: elementData.description
        };
      }
    });
    
    Object.entries(LAYOUT_PATTERNS).forEach(([elementName, elementData]) => {
      const matches = content.match(elementData.pattern) || [];
      if (matches.length > 0) {
        elements[elementName] = {
          count: matches.length,
          matches: [...new Set(matches)],
          description: elementData.description
        };
      }
    });
    
    return elements;
  } catch (error) {
    console.error(`Error reading file ${filePath}:`, error.message);
    return {};
  }
}

function extractNavigationLinks(filePath) {
  try {
    const content = fs.readFileSync(filePath, 'utf-8');
    
    // 提取所有导航链接
    const linkMatches = content.match(/to="([^"]+)"|href="([^"]+)"/g) || [];
    const links = linkMatches.map(match => {
      const toMatch = match.match(/to="([^"]+)"/);
      const hrefMatch = match.match(/href="([^"]+)"/);
      return toMatch ? toMatch[1] : (hrefMatch ? hrefMatch[1] : '');
    }).filter(link => link && !link.startsWith('http') && !link.startsWith('#'));
    
    return [...new Set(links)];
  } catch (error) {
    console.error(`Error reading file ${filePath}:`, error.message);
    return [];
  }
}

function checkLayoutConsistency() {
  console.log('🚀 开始跨页面导航一致性检查...\n');
  
  // 首先检查布局组件
  console.log('📋 检查布局组件结构:\n');
  
  const layoutComponents = [
    'frontend/src/components/layout/Layout.tsx',
    'frontend/src/components/layout/Header.tsx',
    'frontend/src/components/layout/Footer.tsx'
  ];
  
  layoutComponents.forEach(componentPath => {
    if (fs.existsSync(componentPath)) {
      console.log(`✅ ${componentPath} 存在`);
      const elements = extractNavigationElements(componentPath);
      Object.entries(elements).forEach(([elementName, elementData]) => {
        console.log(`   ${elementName}: ${elementData.count} 个`);
      });
    } else {
      console.log(`❌ ${componentPath} 不存在`);
    }
  });
  
  console.log('\n📄 检查页面组件导航一致性:\n');
  
  const pageComponents = [
    'frontend/src/pages/HomePage.tsx',
    'frontend/src/pages/auth/LoginPage.tsx',
    'frontend/src/pages/auth/RegisterPage.tsx',
    'frontend/src/pages/ChannelsPage.tsx',
    'frontend/src/pages/ChannelDetailPage.tsx',
    'frontend/src/pages/ProfilePage.tsx'
  ];
  
  const pageNavigation = {};
  const allLinks = new Set();
  
  pageComponents.forEach(pagePath => {
    if (!fs.existsSync(pagePath)) {
      console.log(`❌ ${pagePath} 不存在`);
      return;
    }
    
    const pageName = path.basename(pagePath, '.tsx');
    const elements = extractNavigationElements(pagePath);
    const links = extractNavigationLinks(pagePath);
    
    pageNavigation[pageName] = {
      elements: elements,
      links: links
    };
    
    links.forEach(link => allLinks.add(link));
    
    console.log(`🔍 ${pageName}:`);
    
    // 检查是否使用了Layout组件
    if (elements['Layout Component']) {
      console.log('   ✅ 使用Layout组件');
    } else if (elements['Header Component'] && elements['Footer Component']) {
      console.log('   ✅ 使用Header和Footer组件');
    } else {
      console.log('   ⚠️  可能缺少统一布局');
    }
    
    // 检查品牌标识
    if (elements['Brand Logo']) {
      console.log('   ✅ 包含品牌标识');
    } else {
      console.log('   ⚠️  缺少品牌标识');
    }
    
    // 显示导航链接
    if (links.length > 0) {
      console.log(`   🔗 导航链接: ${links.join(', ')}`);
    }
    
    console.log('');
  });
  
  // 分析导航一致性
  console.log('📊 导航一致性分析:\n');
  
  // 检查所有页面的导航元素一致性
  const elementConsistency = {};
  Object.values(pageNavigation).forEach(pageData => {
    Object.keys(pageData.elements).forEach(elementName => {
      if (!elementConsistency[elementName]) {
        elementConsistency[elementName] = 0;
      }
      elementConsistency[elementName]++;
    });
  });
  
  const totalPages = Object.keys(pageNavigation).length;
  
  console.log('🎯 导航元素一致性:');
  Object.entries(elementConsistency).forEach(([elementName, count]) => {
    const percentage = ((count / totalPages) * 100).toFixed(1);
    const status = count === totalPages ? '✅' : count >= totalPages * 0.8 ? '⚠️' : '❌';
    console.log(`   ${status} ${elementName}: ${count}/${totalPages} 页面 (${percentage}%)`);
  });
  
  // 检查导航链接一致性
  console.log('\n🔗 导航链接分析:');
  console.log(`   发现的所有链接: ${Array.from(allLinks).join(', ')}`);
  
  // 检查常见导航链接在各页面的出现情况
  const commonLinks = ['/', '/channels', '/profile', '/login', '/register'];
  console.log('\n🎯 常见导航链接一致性:');
  
  commonLinks.forEach(link => {
    const pagesWithLink = Object.entries(pageNavigation).filter(([pageName, pageData]) => 
      pageData.links.includes(link)
    ).map(([pageName]) => pageName);
    
    const percentage = ((pagesWithLink.length / totalPages) * 100).toFixed(1);
    const status = pagesWithLink.length >= totalPages * 0.8 ? '✅' : pagesWithLink.length >= totalPages * 0.5 ? '⚠️' : '❌';
    
    console.log(`   ${status} ${link}: ${pagesWithLink.length}/${totalPages} 页面 (${percentage}%)`);
    if (pagesWithLink.length > 0 && pagesWithLink.length < totalPages) {
      console.log(`     出现在: ${pagesWithLink.join(', ')}`);
    }
  });
  
  // 检查App.tsx的路由配置
  console.log('\n🛣️  路由配置检查:');
  const appPath = 'frontend/src/App.tsx';
  if (fs.existsSync(appPath)) {
    const appContent = fs.readFileSync(appPath, 'utf-8');
    const routeMatches = appContent.match(/path="([^"]+)"/g) || [];
    const routes = routeMatches.map(match => match.match(/path="([^"]+)"/)[1]);
    
    console.log(`   📍 定义的路由: ${routes.join(', ')}`);
    
    // 检查路由和导航链接的匹配
    const unmatchedLinks = Array.from(allLinks).filter(link => !routes.includes(link));
    const unmatchedRoutes = routes.filter(route => !allLinks.has(route));
    
    if (unmatchedLinks.length > 0) {
      console.log(`   ⚠️  导航链接缺少路由: ${unmatchedLinks.join(', ')}`);
    }
    if (unmatchedRoutes.length > 0) {
      console.log(`   ℹ️  路由缺少导航链接: ${unmatchedRoutes.join(', ')}`);
    }
    if (unmatchedLinks.length === 0 && unmatchedRoutes.length === 0) {
      console.log('   ✅ 路由和导航链接匹配');
    }
  } else {
    console.log('   ❌ App.tsx 不存在');
  }
  
  // 总体评估
  console.log('\n⭐ 导航一致性评估:');
  
  const layoutConsistencyScore = elementConsistency['Layout Component'] || elementConsistency['Header Component'] || 0;
  const brandConsistencyScore = elementConsistency['Brand Logo'] || 0;
  const linkConsistencyScore = commonLinks.filter(link => {
    const pagesWithLink = Object.values(pageNavigation).filter(pageData => 
      pageData.links.includes(link)
    ).length;
    return pagesWithLink >= totalPages * 0.8;
  }).length;
  
  const totalScore = Math.round(
    (layoutConsistencyScore / totalPages * 40) +
    (brandConsistencyScore / totalPages * 30) +
    (linkConsistencyScore / commonLinks.length * 30)
  );
  
  console.log(`   导航一致性评分: ${totalScore}/100`);
  
  if (totalScore >= 80) {
    console.log('   🟢 优秀 - 导航一致性良好');
  } else if (totalScore >= 60) {
    console.log('   🟡 良好 - 导航一致性基本合格');
  } else {
    console.log('   🔴 需要改进 - 导航一致性不足');
  }
  
  console.log('\n💡 改进建议:');
  console.log('• 确保所有页面使用统一的Layout组件');
  console.log('• 在所有页面保持品牌标识的一致性');
  console.log('• 统一导航链接的样式和行为');
  console.log('• 确保当前页面状态的正确显示');
  console.log('• 验证所有导航链接的可访问性');
  
  if (totalScore >= 70) {
    console.log('\n✅ 导航一致性检查通过');
  } else {
    console.log('\n⚠️  导航一致性检查需要改进');
  }
}

checkLayoutConsistency();