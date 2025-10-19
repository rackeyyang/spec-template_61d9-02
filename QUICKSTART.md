# 🚀 快速开始指南

## 5分钟快速部署

### 前置要求
- Node.js 22.x
- MySQL 8.0+
- Redis 7.0+

### 1️⃣ 克隆并安装

```bash
git clone <your-repo-url>
cd spec-template_61d9-02

# 一键安装依赖
npm run install:all
```

### 2️⃣ 配置环境

```bash
# 复制环境配置模板
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env

# 编辑数据库连接 (必须)
nano backend/.env
```

最小配置：
```env
DATABASE_URL="mysql://root:password@localhost:3306/podcast_db"
REDIS_URL="redis://localhost:6379"
JWT_SECRET="your-secret-key"
```

### 3️⃣ 初始化数据库

```bash
# 创建数据库
mysql -u root -p -e "CREATE DATABASE podcast_db;"

# 运行迁移
cd backend
npx prisma db push
npx prisma generate
```

### 4️⃣ 启动服务

```bash
# 方式1: 使用快速部署脚本
./deploy.sh dev

# 方式2: 手动启动 (两个终端)
# 终端1 - 后端
cd backend && npm run dev

# 终端2 - 前端  
cd frontend && npm run dev
```

### 5️⃣ 访问应用

- **前端**: http://localhost:5173
- **后端API**: http://localhost:3001
- **数据库管理**: `npx prisma studio`

## 🐳 Docker快速部署

```bash
# 确保Docker已安装
docker --version
docker-compose --version

# 一键启动所有服务
docker-compose up -d

# 查看服务状态
docker-compose ps

# 访问应用
open http://localhost:3000
```

## 🔧 常用命令

```bash
# 开发
npm run dev:backend    # 启动后端开发服务器
npm run dev:frontend   # 启动前端开发服务器
npm run dev:all        # 同时启动前后端

# 构建
npm run build:backend  # 构建后端
npm run build:frontend # 构建前端
npm run build:all      # 构建全部

# 测试
npm run test:backend   # 后端测试
npm run test:frontend  # 前端测试
npm run test:all       # 全部测试

# 数据库
npm run db:migrate     # 运行数据库迁移
npm run db:seed        # 填充示例数据
npm run db:studio      # 打开数据库管理界面
npm run db:reset       # 重置数据库

# 代码质量
npm run lint           # 代码检查
npm run format         # 代码格式化
npm run type-check     # 类型检查
```

## 🆘 遇到问题？

### 常见问题

**端口被占用**
```bash
# 查找占用端口的进程
lsof -i :3001
lsof -i :5173

# 杀死进程
kill -9 <PID>
```

**数据库连接失败**
```bash
# 检查MySQL服务
sudo systemctl status mysql

# 重启MySQL
sudo systemctl restart mysql

# 测试连接
mysql -u root -p -e "SELECT 1;"
```

**Redis连接失败**
```bash
# 检查Redis服务
sudo systemctl status redis

# 重启Redis
sudo systemctl restart redis

# 测试连接
redis-cli ping
```

**依赖安装失败**
```bash
# 清理缓存
npm cache clean --force

# 删除node_modules重新安装
rm -rf node_modules package-lock.json
npm install
```

### 获取帮助

1. 查看详细部署文档: `DEPLOYMENT.md`
2. 检查应用日志: `pm2 logs` 或 `docker-compose logs`
3. 查看错误信息: 浏览器开发者工具
4. 重启服务: `pm2 restart all` 或 `docker-compose restart`

## 📚 更多资源

- **完整部署指南**: [DEPLOYMENT.md](./DEPLOYMENT.md)
- **API文档**: http://localhost:3001/api-docs
- **项目架构**: [specs/001-podcast-website/plan.md](./specs/001-podcast-website/plan.md)
- **功能规格**: [specs/001-podcast-website/spec.md](./specs/001-podcast-website/spec.md)

---

🎉 **恭喜！您的现代播客网站已经准备就绪！**