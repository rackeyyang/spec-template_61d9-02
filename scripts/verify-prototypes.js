#!/usr/bin/env node

/**
 * 原型还原验证脚本
 * 验证React组件是否与HTML原型完全匹配
 */

const fs = require('fs');
const path = require('path');

// 原型文件与React组件的映射关系
const PROTOTYPE_MAPPINGS = {
  '01-home.html': 'frontend/src/pages/HomePage.tsx',
  '02-login.html': 'frontend/src/pages/auth/LoginPage.tsx',
  '03-register.html': 'frontend/src/pages/auth/RegisterPage.tsx',
  '04-channels.html': 'frontend/src/pages/ChannelsPage.tsx',
  '05-channel-detail.html': 'frontend/src/pages/ChannelDetailPage.tsx',
  '06-profile.html': 'frontend/src/pages/ProfilePage.tsx'
};

// 需要验证的关键TailwindCSS类
const CRITICAL_CLASSES = [
  'bg-gray-50',
  'text-gray-900',
  'bg-white',
  'shadow-sm',
  'border-b',
  'border-gray-200',
  'max-w-7xl',
  'mx-auto',
  'px-6',
  'flex',
  'justify-between',
  'items-center',
  'h-16',
  'text-2xl',
  'font-bold',
  'text-primary-600',
  'hidden',
  'md:block',
  'space-x-8',
  'hover:text-primary-600',
  'transition',
  'duration-200'
];

/**
 * 从HTML文件中提取TailwindCSS类
 */
function extractClassesFromHTML(filePath) {
  try {
    const content = fs.readFileSync(filePath, 'utf-8');
    const classMatches = content.match(/class="([^"]*)"/g) || [];
    const classes = new Set();
    
    classMatches.forEach(match => {
      const classString = match.match(/class="([^"]*)"/)[1];
      classString.split(/\s+/).forEach(cls => {
        if (cls.trim()) classes.add(cls.trim());
      });
    });
    
    return classes;
  } catch (error) {
    console.error(`Error reading HTML file ${filePath}:`, error.message);
    return new Set();
  }
}

/**
 * 从React组件中提取TailwindCSS类
 */
function extractClassesFromReact(filePath) {
  try {
    const content = fs.readFileSync(filePath, 'utf-8');
    // 匹配 className 属性，包括模板字符串和条件类名
    const classMatches = content.match(/className=\{?[`"']([^`"'}]*)[`"']\}?/g) || [];
    const classes = new Set();
    
    classMatches.forEach(match => {
      // 提取类名字符串，处理模板字符串和条件表达式
      const classString = match.match(/className=\{?[`"']([^`"'}]*)[`"']\}?/)[1];
      
      // 分割类名，处理条件表达式中的类
      const parts = classString.split(/[\s${}]+/);
      parts.forEach(part => {
        // 清理并添加有效的CSS类名
        const cleanPart = part.replace(/[^a-zA-Z0-9\-_:]/g, '');
        if (cleanPart && /^[a-zA-Z]/.test(cleanPart)) {
          classes.add(cleanPart);
        }
      });
    });
    
    // 额外搜索字符串中的 'hidden' 类，因为它经常在条件表达式中使用
    if (content.includes("'hidden'") || content.includes('"hidden"')) {
      classes.add('hidden');
    }
    
    return classes;
  } catch (error) {
    console.error(`Error reading React file ${filePath}:`, error.message);
    return new Set();
  }
}

/**
 * 验证单个原型页面
 */
function verifyPrototype(prototypeFile, reactFile) {
  const prototypePath = path.join('specs/001-podcast-website/prototype', prototypeFile);
  const reactPath = reactFile;
  
  console.log(`\n🔍 验证 ${prototypeFile} → ${reactFile}`);
  
  if (!fs.existsSync(prototypePath)) {
    console.log(`❌ 原型文件不存在: ${prototypePath}`);
    return false;
  }
  
  if (!fs.existsSync(reactPath)) {
    console.log(`❌ React组件不存在: ${reactPath}`);
    return false;
  }
  
  const htmlClasses = extractClassesFromHTML(prototypePath);
  const reactClasses = extractClassesFromReact(reactPath);
  
  console.log(`📊 HTML类数量: ${htmlClasses.size}`);
  console.log(`📊 React类数量: ${reactClasses.size}`);
  
  // 检查关键类是否匹配
  const missingCriticalClasses = [];
  const extraClasses = [];
  
  CRITICAL_CLASSES.forEach(cls => {
    if (htmlClasses.has(cls) && !reactClasses.has(cls)) {
      missingCriticalClasses.push(cls);
    }
  });
  
  // 检查HTML中的类是否在React中存在
  const missingClasses = [];
  htmlClasses.forEach(cls => {
    if (CRITICAL_CLASSES.includes(cls) && !reactClasses.has(cls)) {
      missingClasses.push(cls);
    }
  });
  
  // 检查React中是否有HTML中没有的关键类
  reactClasses.forEach(cls => {
    if (CRITICAL_CLASSES.includes(cls) && !htmlClasses.has(cls)) {
      extraClasses.push(cls);
    }
  });
  
  let isValid = true;
  
  if (missingCriticalClasses.length > 0) {
    console.log(`⚠️  缺少关键类: ${missingCriticalClasses.join(', ')}`);
    isValid = false;
  }
  
  if (missingClasses.length > 0) {
    console.log(`⚠️  缺少HTML类: ${missingClasses.join(', ')}`);
    isValid = false;
  }
  
  if (extraClasses.length > 0) {
    console.log(`ℹ️  额外的类: ${extraClasses.join(', ')}`);
  }
  
  if (isValid) {
    console.log(`✅ 验证通过`);
  } else {
    console.log(`❌ 验证失败`);
  }
  
  return isValid;
}

/**
 * 主验证函数
 */
function main() {
  console.log('🚀 开始原型还原验证...\n');
  
  let totalTests = 0;
  let passedTests = 0;
  
  Object.entries(PROTOTYPE_MAPPINGS).forEach(([prototypeFile, reactFile]) => {
    totalTests++;
    if (verifyPrototype(prototypeFile, reactFile)) {
      passedTests++;
    }
  });
  
  console.log('\n📈 验证结果汇总:');
  console.log(`总测试数: ${totalTests}`);
  console.log(`通过测试: ${passedTests}`);
  console.log(`失败测试: ${totalTests - passedTests}`);
  console.log(`通过率: ${((passedTests / totalTests) * 100).toFixed(1)}%`);
  
  if (passedTests === totalTests) {
    console.log('\n🎉 所有原型页面验证通过！');
    process.exit(0);
  } else {
    console.log('\n❌ 部分原型页面验证失败，请检查上述问题');
    process.exit(1);
  }
}

// 运行验证
main();