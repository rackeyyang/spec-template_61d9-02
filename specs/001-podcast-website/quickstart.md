# 快速开始指南：现代播客网站

**日期**: 2025-10-19  
**功能**: 现代播客网站  
**目标**: 为开发者提供快速搭建和运行播客网站的完整指南

## 📋 前置要求

### 系统要求
- **Node.js**: 22.11+ (推荐使用 nvm 管理版本)
- **npm**: 10+ 或 **yarn**: 4+
- **Docker**: 24+ 和 **Docker Compose**: 2.20+
- **Git**: 2.40+

### 开发工具推荐
- **IDE**: VS Code + 推荐扩展包
- **浏览器**: Chrome/Firefox (开发者工具)
- **API测试**: Postman 或 Insomnia
- **数据库管理**: TablePlus 或 DBeaver

## 🚀 快速启动

### 1. 项目初始化

```bash
# 克隆项目（假设已有仓库）
git clone <repository-url> podcast-website
cd podcast-website

# 或者从零开始创建项目结构
mkdir podcast-website && cd podcast-website
mkdir -p backend frontend docker

# 初始化Git仓库
git init
```

### 2. 后端设置

```bash
# 进入后端目录
cd backend

# 初始化Node.js项目
npm init -y

# 安装核心依赖
npm install express cors helmet morgan compression
npm install @prisma/client prisma bcryptjs jsonwebtoken
npm install express-rate-limit express-validator
npm install redis ioredis multer

# 安装开发依赖
npm install -D typescript @types/node @types/express
npm install -D @types/bcryptjs @types/jsonwebtoken @types/cors
npm install -D nodemon tsx jest supertest @types/jest
npm install -D eslint @typescript-eslint/parser @typescript-eslint/eslint-plugin
npm install -D prettier eslint-config-prettier

# 初始化TypeScript配置
npx tsc --init

# 初始化Prisma
npx prisma init
```

#### 后端配置文件

**package.json scripts**:
```json
{
  "scripts": {
    "dev": "nodemon --exec tsx src/server.ts",
    "build": "tsc",
    "start": "node dist/server.js",
    "test": "jest",
    "test:watch": "jest --watch",
    "db:generate": "prisma generate",
    "db:push": "prisma db push",
    "db:migrate": "prisma migrate dev",
    "db:studio": "prisma studio",
    "lint": "eslint src/**/*.ts",
    "format": "prettier --write src/**/*.ts"
  }
}
```

**tsconfig.json**:
```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "commonjs",
    "lib": ["ES2022"],
    "outDir": "./dist",
    "rootDir": "./src",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "forceConsistentCasingInFileNames": true,
    "resolveJsonModule": true,
    "declaration": true,
    "declarationMap": true,
    "sourceMap": true
  },
  "include": ["src/**/*"],
  "exclude": ["node_modules", "dist", "tests"]
}
```

**Prisma Schema** (prisma/schema.prisma):
```prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "mysql"
  url      = env("DATABASE_URL")
}

model User {
  id            String   @id @default(uuid())
  email         String   @unique
  passwordHash  String   @map("password_hash")
  username      String?
  avatarUrl     String?  @map("avatar_url")
  emailVerified Boolean  @default(false) @map("email_verified")
  createdAt     DateTime @default(now()) @map("created_at")
  updatedAt     DateTime @updatedAt @map("updated_at")
  lastLoginAt   DateTime? @map("last_login_at")

  subscriptions Subscription[]
  favorites     Favorite[]
  listenHistory ListenHistory[]

  @@map("users")
}

model PodcastChannel {
  id              String   @id @default(uuid())
  title           String
  description     String   @db.Text
  coverImageUrl   String   @map("cover_image_url")
  author          String
  category        String
  language        String
  rssFeedUrl      String?  @map("rss_feed_url")
  websiteUrl      String?  @map("website_url")
  isActive        Boolean  @default(true) @map("is_active")
  subscriberCount Int      @default(0) @map("subscriber_count")
  createdAt       DateTime @default(now()) @map("created_at")
  updatedAt       DateTime @updatedAt @map("updated_at")

  episodes      Episode[]
  subscriptions Subscription[]

  @@map("podcast_channels")
}

model Episode {
  id              String   @id @default(uuid())
  channelId       String   @map("channel_id")
  title           String
  description     String   @db.Text
  audioUrl        String   @map("audio_url")
  durationSeconds Int      @map("duration_seconds")
  fileSizeBytes   BigInt   @map("file_size_bytes")
  episodeNumber   Int?     @map("episode_number")
  seasonNumber    Int?     @map("season_number")
  publishedAt     DateTime @map("published_at")
  transcript      String?  @db.LongText
  playCount       Int      @default(0) @map("play_count")
  createdAt       DateTime @default(now()) @map("created_at")
  updatedAt       DateTime @updatedAt @map("updated_at")

  channel       PodcastChannel  @relation(fields: [channelId], references: [id], onDelete: Cascade)
  favorites     Favorite[]
  listenHistory ListenHistory[]

  @@index([channelId])
  @@index([publishedAt(sort: Desc)])
  @@map("episodes")
}

model Subscription {
  id                  String   @id @default(uuid())
  userId              String   @map("user_id")
  channelId           String   @map("channel_id")
  subscribedAt        DateTime @default(now()) @map("subscribed_at")
  notificationEnabled Boolean  @default(true) @map("notification_enabled")

  user    User           @relation(fields: [userId], references: [id], onDelete: Cascade)
  channel PodcastChannel @relation(fields: [channelId], references: [id], onDelete: Cascade)

  @@unique([userId, channelId])
  @@map("subscriptions")
}

model Favorite {
  id          String   @id @default(uuid())
  userId      String   @map("user_id")
  episodeId   String   @map("episode_id")
  notes       String?
  favoritedAt DateTime @default(now()) @map("favorited_at")

  user    User    @relation(fields: [userId], references: [id], onDelete: Cascade)
  episode Episode @relation(fields: [episodeId], references: [id], onDelete: Cascade)

  @@unique([userId, episodeId])
  @@map("favorites")
}

model ListenHistory {
  id              String   @id @default(uuid())
  userId          String   @map("user_id")
  episodeId       String   @map("episode_id")
  progressSeconds Int      @map("progress_seconds")
  completed       Boolean  @default(false)
  listenCount     Int      @default(1) @map("listen_count")
  lastListenedAt  DateTime @default(now()) @map("last_listened_at")
  createdAt       DateTime @default(now()) @map("created_at")
  updatedAt       DateTime @updatedAt @map("updated_at")

  user    User    @relation(fields: [userId], references: [id], onDelete: Cascade)
  episode Episode @relation(fields: [episodeId], references: [id], onDelete: Cascade)

  @@unique([userId, episodeId])
  @@index([userId, updatedAt(sort: Desc)])
  @@map("listen_history")
}
```

### 3. 前端设置

```bash
# 进入前端目录
cd ../frontend

# 使用Vite创建React项目
npm create vite@latest . -- --template react-ts

# 安装TailwindCSS
npm install -D tailwindcss postcss autoprefixer
npx tailwindcss init -p

# 安装UI和工具库
npm install @headlessui/react @heroicons/react
npm install clsx class-variance-authority
npm install react-router-dom react-query axios
npm install howler @types/howler
npm install react-hook-form @hookform/resolvers zod

# 安装开发工具
npm install -D @types/react @types/react-dom
npm install -D eslint @typescript-eslint/parser @typescript-eslint/eslint-plugin
npm install -D prettier eslint-config-prettier
npm install -D @testing-library/react @testing-library/jest-dom
npm install -D @testing-library/user-event vitest jsdom
```

#### 前端配置文件

**tailwind.config.js**:
```javascript
/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        'podcast-primary': 'oklch(71.7% 0.25 360)',
        'waveform-active': 'oklch(91.5% 0.258 129)',
      },
      fontFamily: {
        'podcast-title': ['Inter', 'sans-serif'],
      },
    },
  },
  plugins: [
    require('@tailwindcss/forms'),
    require('@tailwindcss/typography'),
  ],
}
```

**vite.config.ts**:
```typescript
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:3000',
        changeOrigin: true,
      },
    },
  },
})
```

### 4. Docker配置

**docker-compose.yml**:
```yaml
version: '3.8'

services:
  # MySQL数据库
  mysql:
    image: mysql:8.0
    container_name: podcast-mysql
    environment:
      MYSQL_ROOT_PASSWORD: rootpassword
      MYSQL_DATABASE: podcast_db
      MYSQL_USER: podcast_user
      MYSQL_PASSWORD: podcast_password
    ports:
      - "3306:3306"
    volumes:
      - mysql_data:/var/lib/mysql
      - ./docker/mysql/init.sql:/docker-entrypoint-initdb.d/init.sql
    networks:
      - podcast-network

  # Redis缓存
  redis:
    image: redis:7-alpine
    container_name: podcast-redis
    ports:
      - "6379:6379"
    volumes:
      - redis_data:/data
    networks:
      - podcast-network

  # 后端API
  backend:
    build:
      context: ./backend
      dockerfile: ../docker/Dockerfile.backend
    container_name: podcast-backend
    environment:
      NODE_ENV: development
      DATABASE_URL: mysql://podcast_user:podcast_password@mysql:3306/podcast_db
      REDIS_URL: redis://redis:6379
      JWT_SECRET: your-jwt-secret-key
      JWT_REFRESH_SECRET: your-jwt-refresh-secret
    ports:
      - "3000:3000"
    volumes:
      - ./backend:/app
      - /app/node_modules
    depends_on:
      - mysql
      - redis
    networks:
      - podcast-network
    command: npm run dev

  # 前端应用
  frontend:
    build:
      context: ./frontend
      dockerfile: ../docker/Dockerfile.frontend
    container_name: podcast-frontend
    environment:
      VITE_API_URL: http://localhost:3000/api/v1
    ports:
      - "5173:5173"
    volumes:
      - ./frontend:/app
      - /app/node_modules
    depends_on:
      - backend
    networks:
      - podcast-network
    command: npm run dev

volumes:
  mysql_data:
  redis_data:

networks:
  podcast-network:
    driver: bridge
```

**docker/Dockerfile.backend**:
```dockerfile
FROM node:22-alpine

WORKDIR /app

# 复制package文件
COPY package*.json ./

# 安装依赖
RUN npm ci --only=production

# 复制源代码
COPY . .

# 生成Prisma客户端
RUN npx prisma generate

# 构建应用
RUN npm run build

# 暴露端口
EXPOSE 3000

# 启动应用
CMD ["npm", "start"]
```

**docker/Dockerfile.frontend**:
```dockerfile
FROM node:22-alpine

WORKDIR /app

# 复制package文件
COPY package*.json ./

# 安装依赖
RUN npm ci

# 复制源代码
COPY . .

# 暴露端口
EXPOSE 5173

# 启动开发服务器
CMD ["npm", "run", "dev", "--", "--host"]
```

## 🏃‍♂️ 运行项目

### 使用Docker Compose（推荐）

```bash
# 启动所有服务
docker-compose up -d

# 查看服务状态
docker-compose ps

# 查看日志
docker-compose logs -f backend
docker-compose logs -f frontend

# 停止服务
docker-compose down
```

### 本地开发模式

```bash
# 启动数据库服务
docker-compose up -d mysql redis

# 后端开发
cd backend
npm install
npx prisma migrate dev
npx prisma generate
npm run dev

# 前端开发（新终端）
cd frontend
npm install
npm run dev
```

## 🧪 测试和验证

### 1. 健康检查

```bash
# 检查后端API
curl http://localhost:3000/api/v1/health

# 检查前端应用
curl http://localhost:5173
```

### 2. 数据库连接测试

```bash
# 进入后端容器
docker-compose exec backend sh

# 运行Prisma Studio
npx prisma studio
```

### 3. API测试

使用提供的Postman集合或手动测试：

```bash
# 用户注册
curl -X POST http://localhost:3000/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"password123","username":"testuser"}'

# 用户登录
curl -X POST http://localhost:3000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"password123"}'
```

## 📁 项目结构概览

```
podcast-website/
├── backend/                 # Express.js后端
│   ├── src/
│   │   ├── controllers/    # 路由控制器
│   │   ├── middleware/     # 中间件
│   │   ├── models/        # 数据模型
│   │   ├── services/      # 业务逻辑
│   │   ├── utils/         # 工具函数
│   │   └── server.ts      # 服务器入口
│   ├── prisma/            # 数据库配置
│   ├── tests/             # 测试文件
│   └── package.json
├── frontend/               # React前端
│   ├── src/
│   │   ├── components/    # React组件
│   │   ├── pages/         # 页面组件
│   │   ├── hooks/         # 自定义hooks
│   │   ├── services/      # API服务
│   │   ├── types/         # TypeScript类型
│   │   └── main.tsx       # 应用入口
│   ├── public/            # 静态资源
│   └── package.json
├── docker/                # Docker配置
│   ├── docker-compose.yml
│   ├── Dockerfile.backend
│   └── Dockerfile.frontend
└── README.md
```

## 🔧 开发工具配置

### VS Code扩展推荐

创建 `.vscode/extensions.json`:
```json
{
  "recommendations": [
    "bradlc.vscode-tailwindcss",
    "esbenp.prettier-vscode",
    "dbaeumer.vscode-eslint",
    "ms-vscode.vscode-typescript-next",
    "prisma.prisma",
    "ms-vscode.vscode-json"
  ]
}
```

### 环境变量配置

**backend/.env**:
```env
# 数据库配置
DATABASE_URL="mysql://podcast_user:podcast_password@localhost:3306/podcast_db"

# Redis配置
REDIS_URL="redis://localhost:6379"

# JWT配置
JWT_SECRET="your-super-secret-jwt-key"
JWT_REFRESH_SECRET="your-super-secret-refresh-key"
JWT_EXPIRES_IN="1h"
JWT_REFRESH_EXPIRES_IN="7d"

# 应用配置
NODE_ENV="development"
PORT=3000
CORS_ORIGIN="http://localhost:5173"

# 文件上传配置
UPLOAD_DIR="./uploads"
MAX_FILE_SIZE=500000000

# 邮件配置（可选）
SMTP_HOST="smtp.gmail.com"
SMTP_PORT=587
SMTP_USER="your-email@gmail.com"
SMTP_PASS="your-app-password"
```

**frontend/.env**:
```env
VITE_API_URL=http://localhost:3000/api/v1
VITE_APP_NAME="现代播客网站"
VITE_UPLOAD_MAX_SIZE=500000000
```

## 🚀 下一步

1. **完善功能实现**: 根据API规范实现具体的控制器和服务
2. **添加测试**: 编写单元测试和集成测试
3. **优化性能**: 实施缓存策略和数据库优化
4. **部署准备**: 配置生产环境的Docker镜像和CI/CD流程

## 📚 相关文档

- [API规范](./contracts/api-spec.yaml)
- [数据模型](./data-model.md)
- [TypeScript类型](./contracts/types.ts)
- [技术研究报告](./research.md)

## 🆘 故障排除

### 常见问题

1. **数据库连接失败**
   ```bash
   # 检查MySQL服务状态
   docker-compose logs mysql
   
   # 重置数据库
   docker-compose down -v
   docker-compose up -d mysql
   ```

2. **端口冲突**
   ```bash
   # 查看端口占用
   lsof -i :3000
   lsof -i :5173
   
   # 修改docker-compose.yml中的端口映射
   ```

3. **依赖安装失败**
   ```bash
   # 清理npm缓存
   npm cache clean --force
   
   # 删除node_modules重新安装
   rm -rf node_modules package-lock.json
   npm install
   ```

这个快速开始指南提供了完整的项目搭建流程，开发者可以按照步骤快速启动播客网站的开发工作。