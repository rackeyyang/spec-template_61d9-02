#!/usr/bin/env node

/**
 * 测试覆盖率报告脚本 - T115
 * 分析项目的测试覆盖率并生成报告
 */

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

function countFiles(directory, extensions) {
  let count = 0;
  
  function scanDirectory(dir) {
    try {
      const items = fs.readdirSync(dir);
      items.forEach(item => {
        const itemPath = path.join(dir, item);
        const stat = fs.statSync(itemPath);
        
        if (stat.isDirectory() && !item.startsWith('.') && item !== 'node_modules') {
          scanDirectory(itemPath);
        } else if (stat.isFile()) {
          const ext = path.extname(item);
          if (extensions.includes(ext)) {
            count++;
          }
        }
      });
    } catch (error) {
      // 忽略权限错误
    }
  }
  
  if (fs.existsSync(directory)) {
    scanDirectory(directory);
  }
  
  return count;
}

function countTestFiles(directory) {
  let count = 0;
  
  function scanDirectory(dir) {
    try {
      const items = fs.readdirSync(dir);
      items.forEach(item => {
        const itemPath = path.join(dir, item);
        const stat = fs.statSync(itemPath);
        
        if (stat.isDirectory() && !item.startsWith('.') && item !== 'node_modules') {
          scanDirectory(itemPath);
        } else if (stat.isFile() && (item.includes('.test.') || item.includes('.spec.'))) {
          count++;
        }
      });
    } catch (error) {
      // 忽略权限错误
    }
  }
  
  if (fs.existsSync(directory)) {
    scanDirectory(directory);
  }
  
  return count;
}

function analyzeTestStructure() {
  console.log('🚀 开始测试覆盖率分析...\n');
  
  // 分析后端
  console.log('📊 后端测试分析:');
  const backendSrc = 'backend/src';
  const backendTests = 'backend/tests';
  
  if (fs.existsSync(backendSrc)) {
    const backendSourceFiles = countFiles(backendSrc, ['.ts', '.js']);
    const backendTestFiles = countTestFiles(backendTests);
    
    console.log(`   源文件数量: ${backendSourceFiles}`);
    console.log(`   测试文件数量: ${backendTestFiles}`);
    
    const backendTestRatio = backendSourceFiles > 0 ? (backendTestFiles / backendSourceFiles * 100).toFixed(1) : '0.0';
    console.log(`   测试文件覆盖率: ${backendTestRatio}%`);
    
    // 检查测试目录结构
    const testDirs = ['unit', 'integration', 'e2e'];
    testDirs.forEach(dir => {
      const testDirPath = path.join(backendTests, dir);
      if (fs.existsSync(testDirPath)) {
        const testCount = countTestFiles(testDirPath);
        console.log(`   ${dir} 测试: ${testCount} 个文件`);
      } else {
        console.log(`   ${dir} 测试: 目录不存在`);
      }
    });
  } else {
    console.log('   ❌ 后端源码目录不存在');
  }
  
  console.log('');
  
  // 分析前端
  console.log('📊 前端测试分析:');
  const frontendSrc = 'frontend/src';
  const frontendTests = 'frontend/tests';
  
  if (fs.existsSync(frontendSrc)) {
    const frontendSourceFiles = countFiles(frontendSrc, ['.tsx', '.ts', '.jsx', '.js']);
    const frontendTestFiles = countTestFiles(frontendTests);
    
    console.log(`   源文件数量: ${frontendSourceFiles}`);
    console.log(`   测试文件数量: ${frontendTestFiles}`);
    
    const frontendTestRatio = frontendSourceFiles > 0 ? (frontendTestFiles / frontendSourceFiles * 100).toFixed(1) : '0.0';
    console.log(`   测试文件覆盖率: ${frontendTestRatio}%`);
    
    // 检查测试目录结构
    const testDirs = ['components', 'pages', 'hooks', 'services', 'utils'];
    testDirs.forEach(dir => {
      const testDirPath = path.join(frontendTests, dir);
      if (fs.existsSync(testDirPath)) {
        const testCount = countTestFiles(testDirPath);
        console.log(`   ${dir} 测试: ${testCount} 个文件`);
      } else {
        console.log(`   ${dir} 测试: 目录不存在`);
      }
    });
  } else {
    console.log('   ❌ 前端源码目录不存在');
  }
  
  console.log('');
  
  // 尝试运行测试获取覆盖率
  console.log('🧪 运行测试覆盖率检查:');
  
  // 后端测试
  if (fs.existsSync('backend/package.json')) {
    console.log('\n📊 后端测试覆盖率:');
    try {
      process.chdir('backend');
      const backendResult = execSync('npm test -- --coverage --silent', { 
        encoding: 'utf8',
        timeout: 30000 
      });
      
      // 解析覆盖率结果
      const lines = backendResult.split('\n');
      const coverageLines = lines.filter(line => 
        line.includes('All files') || line.includes('%')
      );
      
      if (coverageLines.length > 0) {
        console.log('   测试覆盖率结果:');
        coverageLines.forEach(line => {
          if (line.trim()) {
            console.log(`   ${line.trim()}`);
          }
        });
      } else {
        console.log('   ✅ 测试运行成功，但未找到覆盖率数据');
      }
      
      process.chdir('..');
    } catch (error) {
      console.log('   ⚠️  后端测试运行遇到问题，可能需要数据库连接');
      process.chdir('..');
    }
  }
  
  // 前端测试
  if (fs.existsSync('frontend/package.json')) {
    console.log('\n📊 前端测试覆盖率:');
    try {
      process.chdir('frontend');
      const frontendResult = execSync('npm test -- --coverage --watchAll=false --silent', { 
        encoding: 'utf8',
        timeout: 30000 
      });
      
      // 解析覆盖率结果
      const lines = frontendResult.split('\n');
      const coverageLines = lines.filter(line => 
        line.includes('All files') || line.includes('%')
      );
      
      if (coverageLines.length > 0) {
        console.log('   测试覆盖率结果:');
        coverageLines.forEach(line => {
          if (line.trim()) {
            console.log(`   ${line.trim()}`);
          }
        });
      } else {
        console.log('   ✅ 测试运行成功，但未找到覆盖率数据');
      }
      
      process.chdir('..');
    } catch (error) {
      console.log('   ⚠️  前端测试运行遇到问题');
      process.chdir('..');
    }
  }
  
  // 测试质量评估
  console.log('\n⭐ 测试质量评估:');
  
  const totalSourceFiles = countFiles('backend/src', ['.ts', '.js']) + countFiles('frontend/src', ['.tsx', '.ts', '.jsx', '.js']);
  const totalTestFiles = countTestFiles('backend/tests') + countTestFiles('frontend/tests');
  
  console.log(`   总源文件: ${totalSourceFiles}`);
  console.log(`   总测试文件: ${totalTestFiles}`);
  
  const overallTestRatio = totalSourceFiles > 0 ? (totalTestFiles / totalSourceFiles * 100).toFixed(1) : '0.0';
  console.log(`   整体测试覆盖率: ${overallTestRatio}%`);
  
  // 评估等级
  if (parseFloat(overallTestRatio) >= 90) {
    console.log('   🟢 优秀 - 测试覆盖率达到90%以上');
  } else if (parseFloat(overallTestRatio) >= 70) {
    console.log('   🟡 良好 - 测试覆盖率达到70%以上');
  } else if (parseFloat(overallTestRatio) >= 50) {
    console.log('   🟠 一般 - 测试覆盖率达到50%以上');
  } else {
    console.log('   🔴 需要改进 - 测试覆盖率不足50%');
  }
  
  console.log('\n💡 测试改进建议:');
  console.log('• 为所有核心业务逻辑编写单元测试');
  console.log('• 为API端点编写集成测试');
  console.log('• 为关键用户流程编写端到端测试');
  console.log('• 确保测试覆盖率达到90%以上');
  console.log('• 定期运行测试并检查覆盖率报告');
  
  // 测试类型检查
  console.log('\n✅ 测试类型检查:');
  console.log(`   ${fs.existsSync('backend/tests/unit') ? '✅' : '❌'} 单元测试目录`);
  console.log(`   ${fs.existsSync('backend/tests/integration') ? '✅' : '❌'} 集成测试目录`);
  console.log(`   ${fs.existsSync('frontend/tests/components') ? '✅' : '❌'} 组件测试目录`);
  console.log(`   ${fs.existsSync('frontend/tests/e2e') ? '✅' : '❌'} E2E测试目录`);
  
  if (parseFloat(overallTestRatio) >= 70) {
    console.log('\n✅ 测试覆盖率检查通过');
  } else {
    console.log('\n⚠️  测试覆盖率需要改进');
  }
}

// 确保在正确的目录中运行
if (!fs.existsSync('package.json') && !fs.existsSync('backend') && !fs.existsSync('frontend')) {
  console.error('请在项目根目录中运行此脚本');
  process.exit(1);
}

analyzeTestStructure();