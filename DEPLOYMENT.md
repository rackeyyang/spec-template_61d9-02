# 现代播客网站部署指南

**项目**: 现代播客网站  
**版本**: 1.0.0  
**更新时间**: 2025-10-19

## 📋 目录

- [系统要求](#系统要求)
- [环境准备](#环境准备)
- [本地开发部署](#本地开发部署)
- [生产环境部署](#生产环境部署)
- [Docker部署](#docker部署)
- [云服务部署](#云服务部署)
- [监控和维护](#监控和维护)
- [故障排除](#故障排除)

## 🖥️ 系统要求

### 最低配置
- **CPU**: 2核心
- **内存**: 4GB RAM
- **存储**: 20GB可用空间
- **操作系统**: Ubuntu 20.04+ / CentOS 8+ / macOS 10.15+ / Windows 10+

### 推荐配置
- **CPU**: 4核心或更多
- **内存**: 8GB RAM或更多
- **存储**: 50GB SSD
- **网络**: 100Mbps带宽

### 软件依赖
- **Node.js**: 22.x LTS
- **npm**: 10.x或更高
- **MySQL**: 8.0+
- **Redis**: 7.0+
- **Docker**: 24.0+ (可选)
- **Docker Compose**: 2.20+ (可选)

## 🔧 环境准备

### 1. 安装Node.js

```bash
# Ubuntu/Debian
curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
sudo apt-get install -y nodejs

# CentOS/RHEL
curl -fsSL https://rpm.nodesource.com/setup_22.x | sudo bash -
sudo yum install -y nodejs

# macOS (使用Homebrew)
brew install node@22

# 验证安装
node --version  # 应显示 v22.x.x
npm --version   # 应显示 10.x.x
```

### 2. 安装MySQL

```bash
# Ubuntu/Debian
sudo apt update
sudo apt install mysql-server mysql-client

# CentOS/RHEL
sudo yum install mysql-server mysql

# macOS
brew install mysql

# 启动MySQL服务
sudo systemctl start mysql
sudo systemctl enable mysql

# 安全配置
sudo mysql_secure_installation
```

### 3. 安装Redis

```bash
# Ubuntu/Debian
sudo apt install redis-server

# CentOS/RHEL
sudo yum install redis

# macOS
brew install redis

# 启动Redis服务
sudo systemctl start redis
sudo systemctl enable redis

# 验证Redis
redis-cli ping  # 应返回 PONG
```

## 🚀 本地开发部署

### 1. 克隆项目

```bash
git clone <your-repository-url>
cd spec-template_61d9-02
```

### 2. 安装依赖

```bash
# 安装后端依赖
cd backend
npm install

# 安装前端依赖
cd ../frontend
npm install

# 返回项目根目录
cd ..
```

### 3. 配置环境变量

#### 后端环境配置 (.env)

```bash
# 创建后端环境文件
cd backend
cp .env.example .env
```

编辑 `backend/.env` 文件：

```env
# 应用配置
NODE_ENV=development
PORT=3001
APP_NAME=现代播客网站

# 数据库配置
DATABASE_URL="mysql://username:password@localhost:3306/podcast_db"
DB_HOST=localhost
DB_PORT=3306
DB_USER=your_username
DB_PASSWORD=your_password
DB_NAME=podcast_db

# Redis配置
REDIS_URL=redis://localhost:6379
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=

# JWT配置
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production
JWT_EXPIRES_IN=7d
JWT_REFRESH_EXPIRES_IN=30d

# 文件上传配置
UPLOAD_DIR=uploads
MAX_FILE_SIZE=10485760

# 邮件配置 (可选)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@gmail.com
SMTP_PASS=your-app-password

# 外部API配置 (可选)
PODCAST_API_KEY=your-podcast-api-key
```

#### 前端环境配置

```bash
# 创建前端环境文件
cd ../frontend
cp .env.example .env
```

编辑 `frontend/.env` 文件：

```env
# API配置
VITE_API_BASE_URL=http://localhost:3001/api
VITE_APP_NAME=现代播客网站

# 功能开关
VITE_ENABLE_ANALYTICS=false
VITE_ENABLE_PWA=true

# 外部服务配置
VITE_GOOGLE_ANALYTICS_ID=
VITE_SENTRY_DSN=
```

### 4. 数据库设置

```bash
# 创建数据库
mysql -u root -p
CREATE DATABASE podcast_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER 'podcast_user'@'localhost' IDENTIFIED BY 'your_password';
GRANT ALL PRIVILEGES ON podcast_db.* TO 'podcast_user'@'localhost';
FLUSH PRIVILEGES;
EXIT;

# 运行数据库迁移
cd backend
npx prisma generate
npx prisma db push

# 可选: 填充示例数据
npx prisma db seed
```

### 5. 启动开发服务器

```bash
# 启动后端服务 (终端1)
cd backend
npm run dev

# 启动前端服务 (终端2)
cd frontend
npm run dev
```

访问 `http://localhost:5173` 查看应用。

## 🏭 生产环境部署

### 1. 服务器准备

```bash
# 更新系统
sudo apt update && sudo apt upgrade -y

# 安装必要工具
sudo apt install -y curl wget git nginx certbot python3-certbot-nginx

# 创建应用用户
sudo useradd -m -s /bin/bash podcast
sudo usermod -aG sudo podcast
```

### 2. 安装PM2进程管理器

```bash
# 全局安装PM2
sudo npm install -g pm2

# 设置PM2开机自启
pm2 startup
sudo env PATH=$PATH:/usr/bin /usr/lib/node_modules/pm2/bin/pm2 startup systemd -u podcast --hp /home/podcast
```

### 3. 部署应用代码

```bash
# 切换到应用用户
sudo su - podcast

# 克隆代码
git clone <your-repository-url> /home/podcast/podcast-app
cd /home/podcast/podcast-app

# 安装依赖
cd backend && npm ci --only=production
cd ../frontend && npm ci

# 构建前端
npm run build
```

### 4. 生产环境配置

#### 后端生产配置

编辑 `backend/.env.production`:

```env
NODE_ENV=production
PORT=3001
APP_NAME=现代播客网站

# 数据库配置 (使用生产数据库)
DATABASE_URL="mysql://podcast_user:secure_password@localhost:3306/podcast_production"

# Redis配置
REDIS_URL=redis://localhost:6379

# JWT配置 (使用强密钥)
JWT_SECRET=your-super-secure-production-jwt-secret-key-256-bits-long
JWT_EXPIRES_IN=7d

# 安全配置
CORS_ORIGIN=https://yourdomain.com
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100

# 日志配置
LOG_LEVEL=info
LOG_FILE=/var/log/podcast/app.log
```

### 5. 配置PM2

创建 `ecosystem.config.js`:

```javascript
module.exports = {
  apps: [
    {
      name: 'podcast-backend',
      script: './backend/dist/server.js',
      cwd: '/home/podcast/podcast-app',
      instances: 'max',
      exec_mode: 'cluster',
      env: {
        NODE_ENV: 'production',
        PORT: 3001
      },
      error_file: '/var/log/podcast/backend-error.log',
      out_file: '/var/log/podcast/backend-out.log',
      log_file: '/var/log/podcast/backend.log',
      time: true,
      max_memory_restart: '1G',
      node_args: '--max-old-space-size=1024'
    }
  ]
};
```

### 6. 配置Nginx

创建 `/etc/nginx/sites-available/podcast`:

```nginx
server {
    listen 80;
    server_name yourdomain.com www.yourdomain.com;
    
    # 重定向到HTTPS
    return 301 https://$server_name$request_uri;
}

server {
    listen 443 ssl http2;
    server_name yourdomain.com www.yourdomain.com;
    
    # SSL证书配置
    ssl_certificate /etc/letsencrypt/live/yourdomain.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/yourdomain.com/privkey.pem;
    
    # SSL安全配置
    ssl_protocols TLSv1.2 TLSv1.3;
    ssl_ciphers ECDHE-RSA-AES256-GCM-SHA512:DHE-RSA-AES256-GCM-SHA512:ECDHE-RSA-AES256-GCM-SHA384:DHE-RSA-AES256-GCM-SHA384;
    ssl_prefer_server_ciphers off;
    ssl_session_cache shared:SSL:10m;
    
    # 安全头
    add_header X-Frame-Options "SAMEORIGIN" always;
    add_header X-XSS-Protection "1; mode=block" always;
    add_header X-Content-Type-Options "nosniff" always;
    add_header Referrer-Policy "no-referrer-when-downgrade" always;
    add_header Content-Security-Policy "default-src 'self' http: https: data: blob: 'unsafe-inline'" always;
    
    # Gzip压缩
    gzip on;
    gzip_vary on;
    gzip_min_length 1024;
    gzip_proxied expired no-cache no-store private must-revalidate auth;
    gzip_types text/plain text/css text/xml text/javascript application/javascript application/xml+rss application/json;
    
    # 前端静态文件
    location / {
        root /home/podcast/podcast-app/frontend/dist;
        try_files $uri $uri/ /index.html;
        
        # 缓存静态资源
        location ~* \.(js|css|png|jpg|jpeg|gif|ico|svg|woff|woff2|ttf|eot)$ {
            expires 1y;
            add_header Cache-Control "public, immutable";
        }
    }
    
    # API代理
    location /api {
        proxy_pass http://localhost:3001;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
        
        # 超时设置
        proxy_connect_timeout 60s;
        proxy_send_timeout 60s;
        proxy_read_timeout 60s;
    }
    
    # 文件上传大小限制
    client_max_body_size 10M;
}
```

### 7. 启用SSL证书

```bash
# 启用站点配置
sudo ln -s /etc/nginx/sites-available/podcast /etc/nginx/sites-enabled/
sudo nginx -t

# 获取SSL证书
sudo certbot --nginx -d yourdomain.com -d www.yourdomain.com

# 设置自动续期
sudo crontab -e
# 添加以下行
0 12 * * * /usr/bin/certbot renew --quiet
```

### 8. 启动生产服务

```bash
# 创建日志目录
sudo mkdir -p /var/log/podcast
sudo chown podcast:podcast /var/log/podcast

# 构建后端
cd /home/podcast/podcast-app/backend
npm run build

# 启动应用
pm2 start ecosystem.config.js
pm2 save

# 启动Nginx
sudo systemctl start nginx
sudo systemctl enable nginx
```

## 🐳 Docker部署

### 1. 使用Docker Compose (推荐)

```bash
# 确保Docker和Docker Compose已安装
docker --version
docker-compose --version

# 启动所有服务
docker-compose up -d

# 查看服务状态
docker-compose ps

# 查看日志
docker-compose logs -f
```

### 2. 生产环境Docker配置

创建 `docker-compose.prod.yml`:

```yaml
version: '3.8'

services:
  mysql:
    image: mysql:8.0
    restart: unless-stopped
    environment:
      MYSQL_ROOT_PASSWORD: ${MYSQL_ROOT_PASSWORD}
      MYSQL_DATABASE: ${MYSQL_DATABASE}
      MYSQL_USER: ${MYSQL_USER}
      MYSQL_PASSWORD: ${MYSQL_PASSWORD}
    volumes:
      - mysql_data:/var/lib/mysql
      - ./backend/prisma/schema.prisma:/docker-entrypoint-initdb.d/schema.sql
    ports:
      - "3306:3306"
    command: --default-authentication-plugin=mysql_native_password
    healthcheck:
      test: ["CMD", "mysqladmin", "ping", "-h", "localhost"]
      timeout: 20s
      retries: 10

  redis:
    image: redis:7-alpine
    restart: unless-stopped
    ports:
      - "6379:6379"
    volumes:
      - redis_data:/data
    command: redis-server --appendonly yes
    healthcheck:
      test: ["CMD", "redis-cli", "ping"]
      timeout: 20s
      retries: 10

  backend:
    build:
      context: ./backend
      dockerfile: ../docker/Dockerfile.backend
    restart: unless-stopped
    environment:
      NODE_ENV: production
      DATABASE_URL: mysql://${MYSQL_USER}:${MYSQL_PASSWORD}@mysql:3306/${MYSQL_DATABASE}
      REDIS_URL: redis://redis:6379
      JWT_SECRET: ${JWT_SECRET}
    ports:
      - "3001:3001"
    depends_on:
      mysql:
        condition: service_healthy
      redis:
        condition: service_healthy
    volumes:
      - ./uploads:/app/uploads
    healthcheck:
      test: ["CMD", "curl", "-f", "http://localhost:3001/health"]
      timeout: 20s
      retries: 10

  frontend:
    build:
      context: ./frontend
      dockerfile: ../docker/Dockerfile.frontend
      args:
        VITE_API_BASE_URL: ${VITE_API_BASE_URL}
    restart: unless-stopped
    ports:
      - "80:80"
      - "443:443"
    depends_on:
      backend:
        condition: service_healthy
    volumes:
      - ./nginx.conf:/etc/nginx/nginx.conf
      - ./ssl:/etc/nginx/ssl

volumes:
  mysql_data:
  redis_data:
```

### 3. 生产环境变量

创建 `.env.prod`:

```env
# 数据库配置
MYSQL_ROOT_PASSWORD=your-super-secure-root-password
MYSQL_DATABASE=podcast_production
MYSQL_USER=podcast_user
MYSQL_PASSWORD=your-secure-database-password

# 应用配置
JWT_SECRET=your-super-secure-jwt-secret-key-for-production
VITE_API_BASE_URL=https://yourdomain.com/api

# 其他配置
COMPOSE_PROJECT_NAME=podcast-production
```

### 4. 部署命令

```bash
# 生产环境部署
docker-compose -f docker-compose.prod.yml --env-file .env.prod up -d

# 更新部署
docker-compose -f docker-compose.prod.yml --env-file .env.prod pull
docker-compose -f docker-compose.prod.yml --env-file .env.prod up -d --force-recreate

# 备份数据库
docker-compose -f docker-compose.prod.yml exec mysql mysqldump -u root -p podcast_production > backup.sql
```

## ☁️ 云服务部署

### 1. AWS部署

#### 使用AWS ECS

```bash
# 安装AWS CLI
pip install awscli

# 配置AWS凭证
aws configure

# 创建ECR仓库
aws ecr create-repository --repository-name podcast-backend
aws ecr create-repository --repository-name podcast-frontend

# 构建并推送镜像
$(aws ecr get-login --no-include-email --region us-west-2)
docker build -t podcast-backend ./backend
docker tag podcast-backend:latest 123456789012.dkr.ecr.us-west-2.amazonaws.com/podcast-backend:latest
docker push 123456789012.dkr.ecr.us-west-2.amazonaws.com/podcast-backend:latest
```

#### 使用AWS RDS和ElastiCache

```bash
# 创建RDS MySQL实例
aws rds create-db-instance \
    --db-instance-identifier podcast-db \
    --db-instance-class db.t3.micro \
    --engine mysql \
    --master-username admin \
    --master-user-password your-password \
    --allocated-storage 20

# 创建ElastiCache Redis集群
aws elasticache create-cache-cluster \
    --cache-cluster-id podcast-redis \
    --cache-node-type cache.t3.micro \
    --engine redis \
    --num-cache-nodes 1
```

### 2. 阿里云部署

#### 使用容器服务ACK

```bash
# 安装阿里云CLI
wget https://aliyuncli.alicdn.com/aliyun-cli-linux-latest-amd64.tgz
tar xzvf aliyun-cli-linux-latest-amd64.tgz
sudo mv aliyun /usr/local/bin/

# 配置阿里云凭证
aliyun configure

# 创建ACR镜像仓库
aliyun cr CreateRepository --RepoName podcast-backend --RepoType PUBLIC

# 推送镜像到ACR
docker login --username=your-username registry.cn-hangzhou.aliyuncs.com
docker tag podcast-backend registry.cn-hangzhou.aliyuncs.com/your-namespace/podcast-backend:latest
docker push registry.cn-hangzhou.aliyuncs.com/your-namespace/podcast-backend:latest
```

### 3. 腾讯云部署

#### 使用TKE容器服务

```bash
# 安装腾讯云CLI
pip install tccli

# 配置腾讯云凭证
tccli configure

# 创建TCR镜像仓库
tccli tcr CreateRepository --cli-unfold-argument \
    --RegistryId your-registry-id \
    --NamespaceName your-namespace \
    --RepositoryName podcast-backend
```

## 📊 监控和维护

### 1. 应用监控

#### PM2监控

```bash
# 查看应用状态
pm2 status

# 查看日志
pm2 logs

# 监控资源使用
pm2 monit

# 重启应用
pm2 restart podcast-backend

# 重新加载配置
pm2 reload ecosystem.config.js
```

#### 系统监控

```bash
# 安装htop
sudo apt install htop

# 监控系统资源
htop

# 监控磁盘使用
df -h

# 监控网络连接
netstat -tulpn

# 监控MySQL
mysqladmin -u root -p status
mysqladmin -u root -p processlist

# 监控Redis
redis-cli info
redis-cli monitor
```

### 2. 日志管理

#### 配置日志轮转

创建 `/etc/logrotate.d/podcast`:

```
/var/log/podcast/*.log {
    daily
    missingok
    rotate 52
    compress
    delaycompress
    notifempty
    create 644 podcast podcast
    postrotate
        pm2 reloadLogs
    endscript
}
```

#### 集中日志收集 (可选)

```bash
# 安装ELK Stack
# Elasticsearch
wget -qO - https://artifacts.elastic.co/GPG-KEY-elasticsearch | sudo apt-key add -
echo "deb https://artifacts.elastic.co/packages/7.x/apt stable main" | sudo tee /etc/apt/sources.list.d/elastic-7.x.list
sudo apt update && sudo apt install elasticsearch

# Logstash
sudo apt install logstash

# Kibana
sudo apt install kibana
```

### 3. 备份策略

#### 数据库备份

创建备份脚本 `/home/podcast/backup.sh`:

```bash
#!/bin/bash

# 配置
DB_NAME="podcast_production"
DB_USER="podcast_user"
DB_PASS="your_password"
BACKUP_DIR="/home/podcast/backups"
DATE=$(date +%Y%m%d_%H%M%S)

# 创建备份目录
mkdir -p $BACKUP_DIR

# 数据库备份
mysqldump -u $DB_USER -p$DB_PASS $DB_NAME > $BACKUP_DIR/db_backup_$DATE.sql

# 压缩备份
gzip $BACKUP_DIR/db_backup_$DATE.sql

# 删除7天前的备份
find $BACKUP_DIR -name "db_backup_*.sql.gz" -mtime +7 -delete

# 上传到云存储 (可选)
# aws s3 cp $BACKUP_DIR/db_backup_$DATE.sql.gz s3://your-backup-bucket/
```

设置定时备份:

```bash
# 添加到crontab
crontab -e

# 每天凌晨2点备份
0 2 * * * /home/podcast/backup.sh
```

### 4. 安全维护

#### 系统更新

```bash
# 定期更新系统
sudo apt update && sudo apt upgrade -y

# 更新Node.js依赖
cd /home/podcast/podcast-app
npm audit
npm audit fix

# 更新Docker镜像
docker-compose pull
docker-compose up -d
```

#### 安全检查

```bash
# 检查开放端口
sudo netstat -tulpn

# 检查登录日志
sudo tail -f /var/log/auth.log

# 检查防火墙状态
sudo ufw status

# 配置防火墙
sudo ufw allow ssh
sudo ufw allow 80
sudo ufw allow 443
sudo ufw enable
```

## 🔧 故障排除

### 常见问题

#### 1. 应用无法启动

```bash
# 检查端口占用
sudo lsof -i :3001

# 检查PM2日志
pm2 logs podcast-backend --lines 50

# 检查环境变量
pm2 env 0

# 重启应用
pm2 restart podcast-backend
```

#### 2. 数据库连接失败

```bash
# 检查MySQL状态
sudo systemctl status mysql

# 测试数据库连接
mysql -u podcast_user -p -h localhost podcast_production

# 检查数据库日志
sudo tail -f /var/log/mysql/error.log

# 重启MySQL
sudo systemctl restart mysql
```

#### 3. Redis连接失败

```bash
# 检查Redis状态
sudo systemctl status redis

# 测试Redis连接
redis-cli ping

# 检查Redis配置
redis-cli config get "*"

# 重启Redis
sudo systemctl restart redis
```

#### 4. Nginx配置问题

```bash
# 测试Nginx配置
sudo nginx -t

# 重新加载Nginx配置
sudo nginx -s reload

# 检查Nginx日志
sudo tail -f /var/log/nginx/error.log

# 重启Nginx
sudo systemctl restart nginx
```

#### 5. SSL证书问题

```bash
# 检查证书状态
sudo certbot certificates

# 手动续期证书
sudo certbot renew

# 测试续期
sudo certbot renew --dry-run
```

### 性能优化

#### 1. 数据库优化

```sql
-- 检查慢查询
SHOW VARIABLES LIKE 'slow_query_log';
SET GLOBAL slow_query_log = 'ON';
SET GLOBAL long_query_time = 2;

-- 分析查询性能
EXPLAIN SELECT * FROM users WHERE email = 'user@example.com';

-- 添加索引
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_episodes_channel_id ON episodes(channel_id);
```

#### 2. Redis优化

```bash
# 检查Redis内存使用
redis-cli info memory

# 设置内存策略
redis-cli config set maxmemory-policy allkeys-lru

# 监控Redis性能
redis-cli --latency-history
```

#### 3. Node.js优化

```javascript
// PM2配置优化
module.exports = {
  apps: [{
    name: 'podcast-backend',
    script: './dist/server.js',
    instances: 'max',
    exec_mode: 'cluster',
    max_memory_restart: '1G',
    node_args: '--max-old-space-size=1024 --optimize-for-size',
    env: {
      NODE_ENV: 'production',
      UV_THREADPOOL_SIZE: 128
    }
  }]
};
```

### 监控告警

#### 1. 设置监控脚本

创建 `/home/podcast/monitor.sh`:

```bash
#!/bin/bash

# 检查应用状态
if ! pm2 list | grep -q "online"; then
    echo "应用离线!" | mail -s "播客网站告警" admin@yourdomain.com
fi

# 检查磁盘空间
DISK_USAGE=$(df / | grep -vE '^Filesystem' | awk '{print $5}' | sed 's/%//g')
if [ $DISK_USAGE -gt 80 ]; then
    echo "磁盘使用率超过80%: $DISK_USAGE%" | mail -s "磁盘空间告警" admin@yourdomain.com
fi

# 检查内存使用
MEMORY_USAGE=$(free | grep Mem | awk '{printf("%.2f", $3/$2 * 100.0)}')
if (( $(echo "$MEMORY_USAGE > 90" | bc -l) )); then
    echo "内存使用率超过90%: $MEMORY_USAGE%" | mail -s "内存告警" admin@yourdomain.com
fi
```

#### 2. 设置定时监控

```bash
# 每5分钟检查一次
*/5 * * * * /home/podcast/monitor.sh
```

## 📞 技术支持

如果在部署过程中遇到问题，请检查：

1. **系统日志**: `/var/log/syslog`
2. **应用日志**: `/var/log/podcast/`
3. **Nginx日志**: `/var/log/nginx/`
4. **MySQL日志**: `/var/log/mysql/`

### 联系方式

- **技术文档**: 查看项目README.md
- **问题反馈**: 创建GitHub Issue
- **紧急支持**: 联系系统管理员

---

**部署文档版本**: 1.0.0  
**最后更新**: 2025-10-19  
**维护者**: 开发团队