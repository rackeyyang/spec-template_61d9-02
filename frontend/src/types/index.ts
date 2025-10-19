/**
 * TypeScript类型定义 - 现代播客网站
 * 基于OpenAPI规范生成的共享类型定义
 * 用于前后端类型一致性保证
 */

// ============================================================================
// 基础类型
// ============================================================================

export type UUID = string;
export type DateTimeString = string;
export type EmailString = string;
export type URLString = string;

// ============================================================================
// 实体类型
// ============================================================================

/**
 * 用户实体
 */
export interface User {
  id: UUID;
  email: EmailString;
  username?: string;
  avatarUrl?: URLString;
  emailVerified: boolean;
  createdAt: DateTimeString;
  updatedAt: DateTimeString;
}

/**
 * 用户资料（扩展用户信息）
 */
export interface UserProfile extends User {
  subscriptionCount: number;
  favoriteCount: number;
  totalListenTime: number; // 总收听时间（秒）
}

/**
 * 播客频道实体
 */
export interface Channel {
  id: UUID;
  title: string;
  description: string;
  coverImageUrl: URLString;
  author: string;
  category: string;
  language: string;
  subscriberCount: number;
  isActive: boolean;
  createdAt: DateTimeString;
  updatedAt: DateTimeString;
}

/**
 * 播客频道详情（扩展频道信息）
 */
export interface ChannelDetail extends Channel {
  websiteUrl?: URLString;
  rssFeedUrl?: URLString;
  episodeCount: number;
  isSubscribed?: boolean; // 当前用户是否已订阅（需要认证）
}

/**
 * 播客节目实体
 */
export interface Episode {
  id: UUID;
  channelId: UUID;
  title: string;
  description: string;
  audioUrl: URLString;
  durationSeconds: number;
  fileSizeBytes: number;
  episodeNumber?: number;
  seasonNumber?: number;
  publishedAt: DateTimeString;
  playCount: number;
  createdAt: DateTimeString;
}

/**
 * 播客节目详情（扩展节目信息）
 */
export interface EpisodeDetail extends Episode {
  channel: Channel;
  transcript?: string;
  isFavorited?: boolean; // 当前用户是否已收藏（需要认证）
  listenProgress?: {
    progressSeconds: number;
    completed: boolean;
  };
}

/**
 * 订阅实体
 */
export interface Subscription {
  id: UUID;
  userId: UUID;
  channel: Channel;
  subscribedAt: DateTimeString;
  notificationEnabled: boolean;
}

/**
 * 收藏实体
 */
export interface Favorite {
  id: UUID;
  userId: UUID;
  episode: Episode;
  notes?: string;
  favoritedAt: DateTimeString;
}

/**
 * 收听历史实体
 */
export interface ListenHistory {
  id: UUID;
  userId: UUID;
  episode: Episode;
  progressSeconds: number;
  completed: boolean;
  listenCount: number;
  lastListenedAt: DateTimeString;
  createdAt: DateTimeString;
}

// ============================================================================
// 请求类型
// ============================================================================

/**
 * 用户注册请求
 */
export interface RegisterRequest {
  email: EmailString;
  password: string;
  username?: string;
}

/**
 * 用户登录请求
 */
export interface LoginRequest {
  email: EmailString;
  password: string;
}

/**
 * 订阅频道请求
 */
export interface SubscribeRequest {
  channelId: UUID;
  notificationEnabled?: boolean;
}

/**
 * 收藏节目请求
 */
export interface FavoriteRequest {
  episodeId: UUID;
  notes?: string;
}

/**
 * 更新收听进度请求
 */
export interface UpdateProgressRequest {
  episodeId: UUID;
  progressSeconds: number;
  completed?: boolean;
}

/**
 * 更新用户资料请求
 */
export interface UpdateProfileRequest {
  username?: string;
  avatarUrl?: URLString;
}

// ============================================================================
// 响应类型
// ============================================================================

/**
 * 分页信息
 */
export interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNext: boolean;
  hasPrev: boolean;
}

/**
 * 基础API响应
 */
export interface BaseResponse<T = any> {
  success: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
    details?: any;
  };
}

/**
 * 成功响应
 */
export interface SuccessResponse extends BaseResponse<null> {
  success: true;
  message: string;
}

/**
 * 错误响应
 */
export interface ErrorResponse extends BaseResponse<null> {
  success: false;
  error: {
    code: string;
    message: string;
    details?: any;
  };
}

/**
 * 认证响应
 */
export interface AuthResponse extends BaseResponse {
  data: {
    user: User;
    accessToken: string;
    refreshToken: string;
    expiresIn: number;
  };
}

/**
 * 令牌刷新响应
 */
export interface TokenResponse extends BaseResponse {
  data: {
    accessToken: string;
    expiresIn: number;
  };
}

/**
 * 频道列表响应
 */
export interface ChannelListResponse extends BaseResponse {
  data: {
    channels: Channel[];
    pagination: Pagination;
  };
}

/**
 * 频道详情响应
 */
export interface ChannelDetailResponse extends BaseResponse {
  data: ChannelDetail;
}

/**
 * 节目列表响应
 */
export interface EpisodeListResponse extends BaseResponse {
  data: {
    episodes: Episode[];
    pagination: Pagination;
  };
}

/**
 * 节目详情响应
 */
export interface EpisodeDetailResponse extends BaseResponse {
  data: EpisodeDetail;
}

/**
 * 订阅列表响应
 */
export interface SubscriptionListResponse extends BaseResponse {
  data: {
    subscriptions: Subscription[];
    pagination: Pagination;
  };
}

/**
 * 订阅响应
 */
export interface SubscriptionResponse extends BaseResponse {
  data: Subscription;
}

/**
 * 收藏列表响应
 */
export interface FavoriteListResponse extends BaseResponse {
  data: {
    favorites: Favorite[];
    pagination: Pagination;
  };
}

/**
 * 收藏响应
 */
export interface FavoriteResponse extends BaseResponse {
  data: Favorite;
}

/**
 * 收听历史响应
 */
export interface ListenHistoryResponse extends BaseResponse {
  data: {
    history: ListenHistory[];
    pagination: Pagination;
  };
}

/**
 * 用户资料响应
 */
export interface UserProfileResponse extends BaseResponse {
  data: UserProfile;
}

/**
 * 搜索响应
 */
export interface SearchResponse extends BaseResponse {
  data: {
    channels: Channel[];
    episodes: Episode[];
    pagination: Pagination;
  };
}

// ============================================================================
// 查询参数类型
// ============================================================================

/**
 * 分页查询参数
 */
export interface PaginationParams {
  page?: number;
  limit?: number;
}

/**
 * 频道列表查询参数
 */
export interface ChannelListParams extends PaginationParams {
  category?: string;
  search?: string;
}

/**
 * 节目列表查询参数
 */
export interface EpisodeListParams extends PaginationParams {
  channelId?: UUID;
}

/**
 * 搜索查询参数
 */
export interface SearchParams extends PaginationParams {
  q: string;
  type?: 'channels' | 'episodes' | 'all';
}

// ============================================================================
// 枚举类型
// ============================================================================

/**
 * 播客分类枚举
 */
export enum PodcastCategory {
  TECHNOLOGY = 'technology',
  BUSINESS = 'business',
  ENTERTAINMENT = 'entertainment',
  EDUCATION = 'education',
  NEWS = 'news',
  HEALTH = 'health',
  SPORTS = 'sports',
  MUSIC = 'music',
  COMEDY = 'comedy',
  HISTORY = 'history',
  SCIENCE = 'science',
  ARTS = 'arts'
}

/**
 * 语言代码枚举
 */
export enum LanguageCode {
  ZH_CN = 'zh-CN',
  ZH_TW = 'zh-TW',
  EN_US = 'en-US',
  EN_GB = 'en-GB',
  JA_JP = 'ja-JP',
  KO_KR = 'ko-KR'
}

/**
 * API错误代码枚举
 */
export enum ErrorCode {
  // 认证错误
  UNAUTHORIZED = 'UNAUTHORIZED',
  FORBIDDEN = 'FORBIDDEN',
  TOKEN_EXPIRED = 'TOKEN_EXPIRED',
  INVALID_CREDENTIALS = 'INVALID_CREDENTIALS',
  
  // 验证错误
  VALIDATION_ERROR = 'VALIDATION_ERROR',
  INVALID_EMAIL = 'INVALID_EMAIL',
  WEAK_PASSWORD = 'WEAK_PASSWORD',
  
  // 资源错误
  NOT_FOUND = 'NOT_FOUND',
  ALREADY_EXISTS = 'ALREADY_EXISTS',
  CONFLICT = 'CONFLICT',
  
  // 服务器错误
  INTERNAL_ERROR = 'INTERNAL_ERROR',
  SERVICE_UNAVAILABLE = 'SERVICE_UNAVAILABLE',
  RATE_LIMIT_EXCEEDED = 'RATE_LIMIT_EXCEEDED'
}

// ============================================================================
// 工具类型
// ============================================================================

/**
 * 创建实体时的输入类型（排除自动生成的字段）
 */
export type CreateInput<T> = Omit<T, 'id' | 'createdAt' | 'updatedAt'>;

/**
 * 更新实体时的输入类型（所有字段可选，排除自动生成的字段）
 */
export type UpdateInput<T> = Partial<Omit<T, 'id' | 'createdAt' | 'updatedAt'>>;

/**
 * API路径参数类型
 */
export interface PathParams {
  channelId?: UUID;
  episodeId?: UUID;
  userId?: UUID;
}

/**
 * HTTP方法类型
 */
export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

/**
 * API端点配置
 */
export interface ApiEndpoint {
  method: HttpMethod;
  path: string;
  requiresAuth?: boolean;
}

// ============================================================================
// 常量定义
// ============================================================================

/**
 * API端点常量
 */
export const API_ENDPOINTS = {
  // 认证
  AUTH: {
    REGISTER: { method: 'POST' as const, path: '/auth/register' },
    LOGIN: { method: 'POST' as const, path: '/auth/login' },
    LOGOUT: { method: 'POST' as const, path: '/auth/logout', requiresAuth: true },
    REFRESH: { method: 'POST' as const, path: '/auth/refresh', requiresAuth: true }
  },
  
  // 频道
  CHANNELS: {
    LIST: { method: 'GET' as const, path: '/channels' },
    DETAIL: { method: 'GET' as const, path: '/channels/:channelId' },
    EPISODES: { method: 'GET' as const, path: '/channels/:channelId/episodes' }
  },
  
  // 节目
  EPISODES: {
    DETAIL: { method: 'GET' as const, path: '/episodes/:episodeId' }
  },
  
  // 订阅
  SUBSCRIPTIONS: {
    LIST: { method: 'GET' as const, path: '/subscriptions', requiresAuth: true },
    CREATE: { method: 'POST' as const, path: '/subscriptions', requiresAuth: true },
    DELETE: { method: 'DELETE' as const, path: '/subscriptions/:channelId', requiresAuth: true }
  },
  
  // 收藏
  FAVORITES: {
    LIST: { method: 'GET' as const, path: '/favorites', requiresAuth: true },
    CREATE: { method: 'POST' as const, path: '/favorites', requiresAuth: true },
    DELETE: { method: 'DELETE' as const, path: '/favorites/:episodeId', requiresAuth: true }
  },
  
  // 收听历史
  LISTEN_HISTORY: {
    LIST: { method: 'GET' as const, path: '/listen-history', requiresAuth: true },
    UPDATE: { method: 'POST' as const, path: '/listen-history', requiresAuth: true }
  },
  
  // 用户资料
  PROFILE: {
    GET: { method: 'GET' as const, path: '/profile', requiresAuth: true },
    UPDATE: { method: 'PUT' as const, path: '/profile', requiresAuth: true }
  },
  
  // 搜索
  SEARCH: {
    QUERY: { method: 'GET' as const, path: '/search' }
  }
} as const;

/**
 * 默认分页配置
 */
export const DEFAULT_PAGINATION = {
  page: 1,
  limit: 20,
  maxLimit: 100
} as const;

/**
 * 音频文件配置
 */
export const AUDIO_CONFIG = {
  supportedFormats: ['mp3', 'aac', 'm4a', 'ogg'] as const,
  maxFileSize: 500 * 1024 * 1024, // 500MB
  minDuration: 60, // 1分钟
  maxDuration: 4 * 60 * 60 // 4小时
} as const;

/**
 * 用户配置限制
 */
export const USER_LIMITS = {
  maxSubscriptions: 1000,
  maxFavorites: 5000,
  usernameMinLength: 3,
  usernameMaxLength: 30,
  passwordMinLength: 8
} as const;