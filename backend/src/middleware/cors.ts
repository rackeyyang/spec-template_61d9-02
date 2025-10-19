import cors from 'cors';
import { CorsOptions } from 'cors';

const isDevelopment = process.env.NODE_ENV === 'development';
const isProduction = process.env.NODE_ENV === 'production';

// Allowed origins based on environment
const getAllowedOrigins = (): string[] => {
  const origins: string[] = [];

  if (isDevelopment) {
    // Development origins
    origins.push(
      'http://localhost:3000',
      'http://localhost:3001',
      'http://127.0.0.1:3000',
      'http://127.0.0.1:3001'
    );
  }

  if (isProduction) {
    // Production origins - add your production domains here
    const productionOrigins = process.env.ALLOWED_ORIGINS?.split(',') || [];
    origins.push(...productionOrigins);
  }

  return origins;
};

const corsOptions: CorsOptions = {
  origin: (origin, callback) => {
    const allowedOrigins = getAllowedOrigins();
    
    // Allow requests with no origin (like mobile apps or curl requests)
    if (!origin) {
      return callback(null, true);
    }

    if (allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  },
  
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  
  allowedHeaders: [
    'Origin',
    'X-Requested-With',
    'Content-Type',
    'Accept',
    'Authorization',
    'Cache-Control',
    'X-Access-Token',
  ],
  
  credentials: true, // Allow cookies and authorization headers
  
  // Preflight cache duration (in seconds)
  maxAge: isDevelopment ? 0 : 86400, // 24 hours in production, 0 in development
  
  // Enable preflight for all routes
  preflightContinue: false,
  
  // Pass the CORS preflight response to the next handler
  optionsSuccessStatus: 200,
};

export const corsMiddleware = cors(corsOptions);

// Custom CORS error handler
export const corsErrorHandler = (error: Error, req: any, res: any, next: any): void => {
  if (error.message === 'Not allowed by CORS') {
    res.status(403).json({
      success: false,
      error: 'CORS policy violation',
      message: 'Origin not allowed',
      code: 'CORS_ERROR',
    });
  } else {
    next(error);
  }
};