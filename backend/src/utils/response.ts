import { Response } from 'express';

export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
  code?: string;
  timestamp: string;
  pagination?: PaginationMeta;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNext: boolean;
  hasPrev: boolean;
}

export interface PaginationParams {
  page?: number;
  limit?: number;
}

export const createSuccessResponse = <T>(
  data: T,
  message?: string,
  pagination?: PaginationMeta
): ApiResponse<T> => {
  const response: ApiResponse<T> = {
    success: true,
    data,
    timestamp: new Date().toISOString(),
  };

  if (message) {
    response.message = message;
  }

  if (pagination) {
    response.pagination = pagination;
  }

  return response;
};

export const createErrorResponse = (
  error: string,
  code?: string,
  statusCode?: number
): ApiResponse => {
  return {
    success: false,
    error,
    code,
    timestamp: new Date().toISOString(),
  };
};

export const sendSuccess = <T>(
  res: Response,
  data: T,
  message?: string,
  statusCode = 200,
  pagination?: PaginationMeta
): void => {
  const response = createSuccessResponse(data, message, pagination);
  res.status(statusCode).json(response);
};

export const sendError = (
  res: Response,
  error: string,
  statusCode = 400,
  code?: string
): void => {
  const response = createErrorResponse(error, code, statusCode);
  res.status(statusCode).json(response);
};

export const sendCreated = <T>(
  res: Response,
  data: T,
  message = 'Resource created successfully'
): void => {
  sendSuccess(res, data, message, 201);
};

export const sendNoContent = (res: Response): void => {
  res.status(204).send();
};

export const sendNotFound = (
  res: Response,
  message = 'Resource not found'
): void => {
  sendError(res, message, 404, 'NOT_FOUND');
};

export const sendUnauthorized = (
  res: Response,
  message = 'Unauthorized access'
): void => {
  sendError(res, message, 401, 'UNAUTHORIZED');
};

export const sendForbidden = (
  res: Response,
  message = 'Forbidden access'
): void => {
  sendError(res, message, 403, 'FORBIDDEN');
};

export const sendValidationError = (
  res: Response,
  message = 'Validation failed',
  details?: Record<string, unknown>
): void => {
  const response = createErrorResponse(message, 'VALIDATION_ERROR');
  if (details) {
    (response as any).details = details;
  }
  res.status(400).json(response);
};

export const sendConflict = (
  res: Response,
  message = 'Resource conflict'
): void => {
  sendError(res, message, 409, 'CONFLICT');
};

export const sendInternalError = (
  res: Response,
  message = 'Internal server error'
): void => {
  sendError(res, message, 500, 'INTERNAL_SERVER_ERROR');
};

// Pagination utilities
export const parsePaginationParams = (
  query: Record<string, unknown>
): PaginationParams => {
  const page = Math.max(1, parseInt(String(query.page || 1), 10));
  const limit = Math.min(100, Math.max(1, parseInt(String(query.limit || 20), 10)));

  return { page, limit };
};

export const calculatePagination = (
  page: number,
  limit: number,
  total: number
): PaginationMeta => {
  const totalPages = Math.ceil(total / limit);
  
  return {
    page,
    limit,
    total,
    totalPages,
    hasNext: page < totalPages,
    hasPrev: page > 1,
  };
};

export const getPaginationOffset = (page: number, limit: number): number => {
  return (page - 1) * limit;
};