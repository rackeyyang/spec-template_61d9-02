# 数据模型设计：现代播客网站

**日期**: 2025-10-19  
**功能**: 现代播客网站  
**基于**: [spec.md](./spec.md) 中定义的关键实体

## 核心实体模型

### 用户 (User)

**用途**: 代表网站的注册用户，管理认证信息和个人偏好

**字段**:
- `id`: 唯一标识符 (UUID)
- `email`: 邮箱地址 (唯一，用于登录)
- `password_hash`: 密码哈希值 (bcrypt)
- `username`: 用户名 (可选，显示名称)
- `avatar_url`: 头像URL (可选)
- `email_verified`: 邮箱验证状态 (boolean)
- `created_at`: 创建时间
- `updated_at`: 更新时间
- `last_login_at`: 最后登录时间

**验证规则**:
- email: 必须符合邮箱格式，全局唯一
- password: 最少8位，包含字母和数字
- username: 3-30字符，可选

**关系**:
- 一对多: Subscription (用户订阅)
- 一对多: Favorite (用户收藏)
- 一对多: ListenHistory (收听历史)

### 播客频道 (PodcastChannel)

**用途**: 代表一个播客节目系列，包含频道基本信息和元数据

**字段**:
- `id`: 唯一标识符 (UUID)
- `title`: 频道标题
- `description`: 频道描述
- `cover_image_url`: 封面图片URL
- `author`: 创建者/主播名称
- `category`: 分类 (技术、商业、娱乐等)
- `language`: 语言代码 (zh-CN, en-US等)
- `rss_feed_url`: RSS源地址 (可选)
- `website_url`: 官方网站 (可选)
- `is_active`: 是否活跃状态
- `subscriber_count`: 订阅者数量 (冗余字段，用于排序)
- `created_at`: 创建时间
- `updated_at`: 更新时间

**验证规则**:
- title: 必填，1-200字符
- description: 可选，最多2000字符
- category: 必须从预定义列表选择
- language: 必须符合ISO 639-1标准

**关系**:
- 一对多: Episode (频道节目)
- 一对多: Subscription (频道订阅)

### 播客节目 (Episode)

**用途**: 代表频道下的具体音频节目，包含音频文件和元数据

**字段**:
- `id`: 唯一标识符 (UUID)
- `channel_id`: 所属频道ID (外键)
- `title`: 节目标题
- `description`: 节目描述
- `audio_url`: 音频文件URL
- `duration_seconds`: 时长（秒）
- `file_size_bytes`: 文件大小（字节）
- `episode_number`: 集数编号 (可选)
- `season_number`: 季数编号 (可选)
- `published_at`: 发布时间
- `transcript`: 音频转录文本 (可选)
- `play_count`: 播放次数 (冗余字段)
- `created_at`: 创建时间
- `updated_at`: 更新时间

**验证规则**:
- title: 必填，1-300字符
- audio_url: 必须是有效的URL
- duration_seconds: 必须大于0
- published_at: 不能晚于当前时间

**关系**:
- 多对一: PodcastChannel (所属频道)
- 一对多: Favorite (节目收藏)
- 一对多: ListenHistory (收听记录)

### 订阅 (Subscription)

**用途**: 代表用户与播客频道的订阅关系

**字段**:
- `id`: 唯一标识符 (UUID)
- `user_id`: 用户ID (外键)
- `channel_id`: 频道ID (外键)
- `subscribed_at`: 订阅时间
- `notification_enabled`: 是否启用新节目通知

**验证规则**:
- user_id + channel_id: 联合唯一约束

**关系**:
- 多对一: User (订阅用户)
- 多对一: PodcastChannel (订阅频道)

### 收藏 (Favorite)

**用途**: 代表用户收藏的特定播客节目

**字段**:
- `id`: 唯一标识符 (UUID)
- `user_id`: 用户ID (外键)
- `episode_id`: 节目ID (外键)
- `favorited_at`: 收藏时间
- `notes`: 用户备注 (可选)

**验证规则**:
- user_id + episode_id: 联合唯一约束
- notes: 最多500字符

**关系**:
- 多对一: User (收藏用户)
- 多对一: Episode (收藏节目)

### 收听历史 (ListenHistory)

**用途**: 记录用户播放过的节目和播放进度

**字段**:
- `id`: 唯一标识符 (UUID)
- `user_id`: 用户ID (外键)
- `episode_id`: 节目ID (外键)
- `progress_seconds`: 播放进度（秒）
- `completed`: 是否播放完成
- `last_listened_at`: 最后收听时间
- `listen_count`: 收听次数
- `created_at`: 首次收听时间
- `updated_at`: 更新时间

**验证规则**:
- progress_seconds: 必须 >= 0
- user_id + episode_id: 联合唯一约束

**关系**:
- 多对一: User (收听用户)
- 多对一: Episode (收听节目)

## 数据库索引策略

### 主要索引

```sql
-- 用户表
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_created_at ON users(created_at);

-- 频道表
CREATE INDEX idx_channels_category ON podcast_channels(category);
CREATE INDEX idx_channels_active ON podcast_channels(is_active);
CREATE INDEX idx_channels_subscriber_count ON podcast_channels(subscriber_count DESC);

-- 节目表
CREATE INDEX idx_episodes_channel_id ON episodes(channel_id);
CREATE INDEX idx_episodes_published_at ON episodes(published_at DESC);
CREATE INDEX idx_episodes_channel_published ON episodes(channel_id, published_at DESC);

-- 订阅表
CREATE UNIQUE INDEX idx_subscriptions_user_channel ON subscriptions(user_id, channel_id);
CREATE INDEX idx_subscriptions_channel_id ON subscriptions(channel_id);

-- 收藏表
CREATE UNIQUE INDEX idx_favorites_user_episode ON favorites(user_id, episode_id);
CREATE INDEX idx_favorites_user_id ON favorites(user_id);

-- 收听历史表
CREATE UNIQUE INDEX idx_listen_history_user_episode ON listen_history(user_id, episode_id);
CREATE INDEX idx_listen_history_user_updated ON listen_history(user_id, updated_at DESC);
```

### 查询优化索引

```sql
-- 复合索引用于常见查询
CREATE INDEX idx_episodes_active_channel_published 
ON episodes(channel_id, published_at DESC) 
WHERE channel_id IN (SELECT id FROM podcast_channels WHERE is_active = true);

-- 全文搜索索引
CREATE FULLTEXT INDEX idx_episodes_search ON episodes(title, description);
CREATE FULLTEXT INDEX idx_channels_search ON podcast_channels(title, description);
```

## 状态转换

### 用户状态
```
未注册 → 已注册(未验证) → 已验证 → 活跃用户
                ↓
              已注册(未验证) → 账户过期 → 删除
```

### 频道状态
```
创建 → 活跃 → 暂停 → 归档
  ↓     ↓      ↓
 删除 ← 删除 ← 删除
```

### 节目状态
```
上传 → 处理中 → 已发布 → 归档
  ↓      ↓       ↓      ↓
 失败 → 删除 ← 删除 ← 删除
```

## 数据完整性约束

### 外键约束
```sql
-- 节目必须属于有效频道
ALTER TABLE episodes 
ADD CONSTRAINT fk_episodes_channel 
FOREIGN KEY (channel_id) REFERENCES podcast_channels(id) ON DELETE CASCADE;

-- 订阅必须关联有效用户和频道
ALTER TABLE subscriptions 
ADD CONSTRAINT fk_subscriptions_user 
FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE;

ALTER TABLE subscriptions 
ADD CONSTRAINT fk_subscriptions_channel 
FOREIGN KEY (channel_id) REFERENCES podcast_channels(id) ON DELETE CASCADE;
```

### 检查约束
```sql
-- 确保时长为正数
ALTER TABLE episodes 
ADD CONSTRAINT chk_episodes_duration 
CHECK (duration_seconds > 0);

-- 确保播放进度不超过总时长
ALTER TABLE listen_history 
ADD CONSTRAINT chk_listen_progress 
CHECK (progress_seconds >= 0);

-- 确保邮箱格式正确
ALTER TABLE users 
ADD CONSTRAINT chk_users_email 
CHECK (email REGEXP '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$');
```

## 性能考虑

### 分区策略
```sql
-- 按时间分区收听历史表（提高查询性能）
CREATE TABLE listen_history (
  -- 字段定义...
) PARTITION BY RANGE (YEAR(created_at)) (
  PARTITION p2024 VALUES LESS THAN (2025),
  PARTITION p2025 VALUES LESS THAN (2026),
  PARTITION p_future VALUES LESS THAN MAXVALUE
);
```

### 缓存策略
- **热门频道**: Redis缓存，TTL 1小时
- **用户订阅列表**: Redis缓存，TTL 30分钟
- **节目元数据**: Redis缓存，TTL 24小时
- **播放进度**: Redis实时更新，定期同步到MySQL

### 数据归档
- **收听历史**: 超过1年的记录归档到冷存储
- **已删除用户数据**: 30天后物理删除
- **临时文件**: 24小时后自动清理

这个数据模型设计确保了播客网站的核心功能需求，同时考虑了性能优化和数据完整性。模型支持扩展，可以根据未来需求添加新的实体和关系。