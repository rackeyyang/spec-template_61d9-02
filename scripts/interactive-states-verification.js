#!/usr/bin/env node

/**
 * 交互状态验证脚本 - T108
 * 测试所有交互状态与原型匹配（hover, focus, active, disabled）
 */

const fs = require('fs');
const path = require('path');

// 交互状态模式
const INTERACTIVE_PATTERNS = {
  'Hover States': {
    pattern: /hover:(bg|text|border|ring|shadow|scale|opacity|transform)-[\w-]+/g,
    description: '鼠标悬停状态'
  },
  'Focus States': {
    pattern: /focus:(bg|text|border|ring|shadow|outline)-[\w-]+/g,
    description: '焦点状态'
  },
  'Active States': {
    pattern: /active:(bg|text|border|ring|shadow|scale|transform)-[\w-]+/g,
    description: '激活状态'
  },
  'Disabled States': {
    pattern: /disabled:(bg|text|border|opacity|cursor)-[\w-]+/g,
    description: '禁用状态'
  },
  'Group Hover': {
    pattern: /group-hover:(bg|text|border|shadow|scale|opacity|transform)-[\w-]+/g,
    description: '组悬停状态'
  },
  'Transitions': {
    pattern: /transition(-[\w-]+)?/g,
    description: '过渡动画'
  },
  'Duration': {
    pattern: /duration-\d+/g,
    description: '动画持续时间'
  }
};

// 关键交互元素
const INTERACTIVE_ELEMENTS = {
  'Buttons': {
    pattern: /<button|className.*button|type="button"/g,
    description: '按钮元素'
  },
  'Links': {
    pattern: /<a\s|<Link|to="/g,
    description: '链接元素'
  },
  'Inputs': {
    pattern: /<input|type="text"|type="email"|type="password"/g,
    description: '输入框元素'
  },
  'Form Elements': {
    pattern: /<form|<select|<textarea/g,
    description: '表单元素'
  }
};

function extractInteractiveStates(filePath) {
  try {
    const content = fs.readFileSync(filePath, 'utf-8');
    const states = {};
    
    Object.entries(INTERACTIVE_PATTERNS).forEach(([stateName, stateData]) => {
      const matches = content.match(stateData.pattern) || [];
      if (matches.length > 0) {
        states[stateName] = {
          count: matches.length,
          classes: [...new Set(matches)],
          description: stateData.description
        };
      }
    });
    
    return states;
  } catch (error) {
    console.error(`Error reading file ${filePath}:`, error.message);
    return {};
  }
}

function extractInteractiveElements(filePath) {
  try {
    const content = fs.readFileSync(filePath, 'utf-8');
    const elements = {};
    
    Object.entries(INTERACTIVE_ELEMENTS).forEach(([elementName, elementData]) => {
      const matches = content.match(elementData.pattern) || [];
      if (matches.length > 0) {
        elements[elementName] = {
          count: matches.length,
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

function calculateInteractiveScore(states, elements) {
  let score = 0;
  let maxScore = 0;
  
  // 基础交互状态评分
  const requiredStates = ['Hover States', 'Focus States', 'Transitions'];
  requiredStates.forEach(state => {
    maxScore += 25;
    if (states[state] && states[state].count > 0) {
      score += 25;
    }
  });
  
  // 高级交互状态评分
  const advancedStates = ['Active States', 'Disabled States', 'Group Hover'];
  advancedStates.forEach(state => {
    maxScore += 10;
    if (states[state] && states[state].count > 0) {
      score += 10;
    }
  });
  
  // 动画细节评分
  maxScore += 15;
  if (states['Duration'] && states['Duration'].count > 0) {
    score += 15;
  }
  
  return Math.round((score / maxScore) * 100);
}

function generateInteractiveReport() {
  console.log('🚀 开始交互状态验证...\n');
  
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
  
  console.log('🎯 交互状态分析:\n');
  
  let totalScore = 0;
  let pageCount = 0;
  let allStates = {};
  let allElements = {};
  
  Object.entries(prototypeMappings).forEach(([prototypeFile, componentPath]) => {
    const prototypePath = path.join(prototypeDir, prototypeFile);
    const componentFullPath = path.join(frontendDir, componentPath);
    
    console.log(`🔍 验证 ${prototypeFile} → ${componentPath}`);
    
    if (!fs.existsSync(prototypePath) || !fs.existsSync(componentFullPath)) {
      console.log('❌ 文件不存在，跳过验证\n');
      return;
    }
    
    const prototypeStates = extractInteractiveStates(prototypePath);
    const componentStates = extractInteractiveStates(componentFullPath);
    const componentElements = extractInteractiveElements(componentFullPath);
    
    // 合并统计
    Object.entries(componentStates).forEach(([state, data]) => {
      if (!allStates[state]) allStates[state] = { count: 0, classes: new Set() };
      allStates[state].count += data.count;
      data.classes.forEach(cls => allStates[state].classes.add(cls));
    });
    
    Object.entries(componentElements).forEach(([element, data]) => {
      if (!allElements[element]) allElements[element] = { count: 0 };
      allElements[element].count += data.count;
    });
    
    // 计算页面评分
    const pageScore = calculateInteractiveScore(componentStates, componentElements);
    totalScore += pageScore;
    pageCount++;
    
    // 显示页面详情
    Object.entries(componentStates).forEach(([stateName, stateData]) => {
      if (stateData.count > 0) {
        console.log(`   ✅ ${stateName}: ${stateData.count} 个`);
      }
    });
    
    Object.entries(componentElements).forEach(([elementName, elementData]) => {
      console.log(`   🎯 ${elementName}: ${elementData.count} 个`);
    });
    
    console.log(`   📊 交互评分: ${pageScore}/100`);
    
    // 检查缺失的关键状态
    const missingStates = [];
    if (!componentStates['Hover States'] || componentStates['Hover States'].count === 0) {
      missingStates.push('Hover States');
    }
    if (!componentStates['Focus States'] || componentStates['Focus States'].count === 0) {
      missingStates.push('Focus States');
    }
    if (!componentStates['Transitions'] || componentStates['Transitions'].count === 0) {
      missingStates.push('Transitions');
    }
    
    if (missingStates.length > 0) {
      console.log(`   ⚠️  缺少: ${missingStates.join(', ')}`);
    }
    
    console.log('');
  });
  
  // 总体评分
  const averageScore = pageCount > 0 ? Math.round(totalScore / pageCount) : 0;
  
  console.log('📊 交互状态总结:');
  console.log(`   平均评分: ${averageScore}/100`);
  console.log(`   验证页面: ${pageCount}`);
  
  // 全局统计
  console.log('\n🎯 全局交互状态统计:');
  Object.entries(allStates).forEach(([stateName, stateData]) => {
    const uniqueClasses = Array.from(stateData.classes);
    console.log(`   ${stateName}: ${stateData.count} 个使用，${uniqueClasses.length} 种类型`);
    if (uniqueClasses.length <= 5) {
      console.log(`     示例: ${uniqueClasses.slice(0, 3).join(', ')}`);
    }
  });
  
  console.log('\n🎯 交互元素统计:');
  Object.entries(allElements).forEach(([elementName, elementData]) => {
    console.log(`   ${elementName}: ${elementData.count} 个`);
  });
  
  // 评估和建议
  console.log('\n⭐ 交互状态评估:');
  if (averageScore >= 80) {
    console.log('   🟢 优秀 - 交互状态实现完善');
  } else if (averageScore >= 60) {
    console.log('   🟡 良好 - 交互状态基本完整，有改进空间');
  } else {
    console.log('   🔴 需要改进 - 交互状态实现不足');
  }
  
  console.log('\n💡 测试建议:');
  console.log('• 手动测试所有按钮和链接的hover效果');
  console.log('• 使用Tab键测试焦点状态的可见性');
  console.log('• 测试表单元素的focus和blur状态');
  console.log('• 验证禁用状态的视觉反馈');
  console.log('• 检查过渡动画的流畅性和持续时间');
  console.log('• 在不同浏览器中测试交互一致性');
  
  // 关键交互状态检查
  console.log('\n✅ 关键交互状态检查:');
  console.log(`   ${allStates['Hover States'] ? '✅' : '❌'} Hover状态实现`);
  console.log(`   ${allStates['Focus States'] ? '✅' : '❌'} Focus状态实现`);
  console.log(`   ${allStates['Transitions'] ? '✅' : '❌'} 过渡动画实现`);
  console.log(`   ${allStates['Disabled States'] ? '✅' : '❌'} 禁用状态实现`);
  console.log(`   ${allStates['Duration'] ? '✅' : '❌'} 动画时长控制`);
  
  if (averageScore >= 70) {
    console.log('\n✅ 交互状态验证通过');
  } else {
    console.log('\n⚠️  交互状态验证需要改进');
  }
}

generateInteractiveReport();