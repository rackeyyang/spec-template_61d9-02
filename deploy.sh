#!/bin/bash

# 现代播客网站快速部署脚本
# 使用方法: ./deploy.sh [dev|prod]

set -e

# 颜色定义
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# 日志函数
log_info() {
    echo -e "${BLUE}[INFO]${NC} $1"
}

log_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

log_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

log_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# 检查命令是否存在
check_command() {
    if ! command -v $1 &> /dev/null; then
        log_error "$1 未安装，请先安装后再运行此脚本"
        exit 1
    fi
}

# 检查文件是否存在
check_file() {
    if [ ! -f "$1" ]; then
        log_error "文件不存在: $1"
        exit 1
    fi
}

# 检查目录是否存在
check_directory() {
    if [ ! -d "$1" ]; then
        log_error "目录不存在: $1"
        exit 1
    fi
}

# 获取部署模式
DEPLOY_MODE=${1:-dev}

log_info "开始部署现代播客网站 (模式: $DEPLOY_MODE)"

# 检查必要的命令
log_info "检查系统依赖..."
check_command "node"
check_command "npm"
check_command "git"

# 检查Node.js版本
NODE_VERSION=$(node --version | cut -d'v' -f2 | cut -d'.' -f1)
if [ "$NODE_VERSION" -lt 18 ]; then
    log_error "Node.js版本过低，需要18.x或更高版本"
    exit 1
fi
log_success "Node.js版本检查通过: $(node --version)"

# 检查项目结构
log_info "检查项目结构..."
check_directory "backend"
check_directory "frontend"
check_file "backend/package.json"
check_file "frontend/package.json"

if [ "$DEPLOY_MODE" = "prod" ]; then
    log_info "生产环境部署模式"
    
    # 检查Docker (生产环境推荐)
    if command -v docker &> /dev/null && command -v docker-compose &> /dev/null; then
        log_success "Docker环境检查通过"
        DOCKER_AVAILABLE=true
    else
        log_warning "Docker未安装，将使用传统部署方式"
        DOCKER_AVAILABLE=false
    fi
    
    # 检查生产环境配置
    if [ ! -f "backend/.env.production" ]; then
        log_warning "生产环境配置文件不存在，创建模板..."
        cp backend/.env.example backend/.env.production
        log_warning "请编辑 backend/.env.production 配置生产环境参数"
    fi
    
else
    log_info "开发环境部署模式"
    DOCKER_AVAILABLE=false
fi

# 安装依赖
log_info "安装项目依赖..."

log_info "安装后端依赖..."
cd backend
npm install
log_success "后端依赖安装完成"

log_info "安装前端依赖..."
cd ../frontend
npm install
log_success "前端依赖安装完成"

cd ..

# 环境配置检查
log_info "检查环境配置..."

if [ ! -f "backend/.env" ]; then
    log_info "创建后端环境配置文件..."
    cp backend/.env.example backend/.env
    log_warning "请编辑 backend/.env 配置数据库和Redis连接信息"
fi

if [ ! -f "frontend/.env" ]; then
    log_info "创建前端环境配置文件..."
    cp frontend/.env.example frontend/.env
    log_success "前端环境配置文件已创建"
fi

# 数据库设置
log_info "检查数据库配置..."

# 检查MySQL连接
if command -v mysql &> /dev/null; then
    log_success "MySQL已安装"
    
    # 尝试连接数据库
    if mysql -e "SELECT 1" &> /dev/null; then
        log_success "MySQL连接正常"
    else
        log_warning "MySQL连接失败，请检查配置"
    fi
else
    log_warning "MySQL未安装，请参考DEPLOYMENT.md安装MySQL"
fi

# 检查Redis连接
if command -v redis-cli &> /dev/null; then
    if redis-cli ping &> /dev/null; then
        log_success "Redis连接正常"
    else
        log_warning "Redis连接失败，请检查Redis服务状态"
    fi
else
    log_warning "Redis未安装，请参考DEPLOYMENT.md安装Redis"
fi

# 构建项目
if [ "$DEPLOY_MODE" = "prod" ]; then
    log_info "构建生产版本..."
    
    # 构建后端
    log_info "构建后端..."
    cd backend
    npm run build
    log_success "后端构建完成"
    
    # 构建前端
    log_info "构建前端..."
    cd ../frontend
    npm run build
    log_success "前端构建完成"
    
    cd ..
    
    # 数据库迁移
    log_info "运行数据库迁移..."
    cd backend
    npx prisma generate
    npx prisma db push
    log_success "数据库迁移完成"
    cd ..
fi

# 启动服务
log_info "启动服务..."

if [ "$DEPLOY_MODE" = "prod" ] && [ "$DOCKER_AVAILABLE" = true ]; then
    # Docker生产部署
    log_info "使用Docker Compose启动生产服务..."
    
    if [ -f "docker-compose.prod.yml" ]; then
        docker-compose -f docker-compose.prod.yml up -d
        log_success "Docker服务启动成功"
    else
        log_warning "生产Docker配置不存在，使用开发配置..."
        docker-compose up -d
        log_success "Docker服务启动成功"
    fi
    
elif [ "$DEPLOY_MODE" = "prod" ]; then
    # 传统生产部署
    log_info "使用PM2启动生产服务..."
    
    # 检查PM2
    if ! command -v pm2 &> /dev/null; then
        log_info "安装PM2..."
        sudo npm install -g pm2
    fi
    
    # 启动后端
    cd backend
    pm2 start ecosystem.config.js
    pm2 save
    log_success "后端服务启动成功"
    
    cd ..
    
    # 配置Nginx (如果需要)
    if command -v nginx &> /dev/null; then
        log_info "Nginx已安装，请参考DEPLOYMENT.md配置反向代理"
    else
        log_warning "建议安装Nginx作为反向代理服务器"
    fi
    
else
    # 开发环境部署
    log_info "启动开发服务器..."
    
    # 数据库迁移
    log_info "运行数据库迁移..."
    cd backend
    npx prisma generate
    npx prisma db push
    cd ..
    
    log_success "开发环境准备完成"
    log_info "请在不同终端中运行以下命令:"
    echo ""
    echo "  # 启动后端服务"
    echo "  cd backend && npm run dev"
    echo ""
    echo "  # 启动前端服务"
    echo "  cd frontend && npm run dev"
    echo ""
    log_info "然后访问 http://localhost:5173 查看应用"
fi

# 健康检查
log_info "执行健康检查..."

if [ "$DEPLOY_MODE" = "prod" ]; then
    sleep 10  # 等待服务启动
    
    # 检查后端API
    if curl -f http://localhost:3001/health &> /dev/null; then
        log_success "后端API健康检查通过"
    else
        log_warning "后端API健康检查失败，请检查服务状态"
    fi
    
    # 检查前端 (如果使用Nginx)
    if command -v nginx &> /dev/null; then
        if curl -f http://localhost &> /dev/null; then
            log_success "前端服务健康检查通过"
        else
            log_warning "前端服务健康检查失败，请检查Nginx配置"
        fi
    fi
fi

# 部署完成
log_success "部署完成!"

if [ "$DEPLOY_MODE" = "prod" ]; then
    echo ""
    log_info "生产环境部署信息:"
    echo "  • 后端API: http://localhost:3001"
    echo "  • 前端应用: http://localhost (如果配置了Nginx)"
    echo "  • 管理命令: pm2 status, pm2 logs, pm2 restart"
    echo ""
    log_info "下一步:"
    echo "  1. 配置域名和SSL证书"
    echo "  2. 设置监控和告警"
    echo "  3. 配置备份策略"
    echo "  4. 进行负载测试"
    echo ""
    log_info "详细信息请参考 DEPLOYMENT.md"
else
    echo ""
    log_info "开发环境信息:"
    echo "  • 后端API: http://localhost:3001"
    echo "  • 前端应用: http://localhost:5173"
    echo "  • 数据库: MySQL (localhost:3306)"
    echo "  • 缓存: Redis (localhost:6379)"
    echo ""
    log_info "开发命令:"
    echo "  • 后端开发: cd backend && npm run dev"
    echo "  • 前端开发: cd frontend && npm run dev"
    echo "  • 数据库管理: cd backend && npx prisma studio"
    echo "  • 运行测试: npm test"
fi

echo ""
log_success "🎉 现代播客网站部署完成!"