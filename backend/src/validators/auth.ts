import Joi from 'joi';
import { Request, Response, NextFunction } from 'express';
import { ValidationError } from '../middleware/error';

// Validation schemas
const registerSchema = Joi.object({
  email: Joi.string()
    .email()
    .required()
    .messages({
      'string.email': 'Please enter a valid email address',
      'any.required': 'Email is required',
    }),
  
  password: Joi.string()
    .min(8)
    .max(128)
    .required()
    .messages({
      'string.min': 'Password must be at least 8 characters long',
      'string.max': 'Password must not exceed 128 characters',
      'any.required': 'Password is required',
    }),
  
  username: Joi.string()
    .min(3)
    .max(30)
    .pattern(/^[a-zA-Z0-9_-]+$/)
    .optional()
    .messages({
      'string.min': 'Username must be at least 3 characters long',
      'string.max': 'Username must not exceed 30 characters',
      'string.pattern.base': 'Username can only contain letters, numbers, hyphens, and underscores',
    }),
});

const loginSchema = Joi.object({
  email: Joi.string()
    .email()
    .required()
    .messages({
      'string.email': 'Please enter a valid email address',
      'any.required': 'Email is required',
    }),
  
  password: Joi.string()
    .required()
    .messages({
      'any.required': 'Password is required',
    }),
});

const changePasswordSchema = Joi.object({
  currentPassword: Joi.string()
    .required()
    .messages({
      'any.required': 'Current password is required',
    }),
  
  newPassword: Joi.string()
    .min(8)
    .max(128)
    .required()
    .messages({
      'string.min': 'New password must be at least 8 characters long',
      'string.max': 'New password must not exceed 128 characters',
      'any.required': 'New password is required',
    }),
});

const resetPasswordSchema = Joi.object({
  email: Joi.string()
    .email()
    .required()
    .messages({
      'string.email': 'Please enter a valid email address',
      'any.required': 'Email is required',
    }),
});

// Validation middleware factory
const createValidator = (schema: Joi.ObjectSchema) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    const { error, value } = schema.validate(req.body, {
      abortEarly: false,
      stripUnknown: true,
    });

    if (error) {
      const details: Record<string, string> = {};
      
      error.details.forEach((detail) => {
        const key = detail.path.join('.');
        details[key] = detail.message;
      });

      throw new ValidationError('Validation failed', details);
    }

    // Replace req.body with validated and sanitized data
    req.body = value;
    next();
  };
};

// Export validation middleware
export const validateRegister = createValidator(registerSchema);
export const validateLogin = createValidator(loginSchema);
export const validateChangePassword = createValidator(changePasswordSchema);
export const validateResetPassword = createValidator(resetPasswordSchema);

// Additional custom validators
export const validatePasswordStrength = (req: Request, res: Response, next: NextFunction): void => {
  const { password } = req.body;
  
  if (!password) {
    return next();
  }

  // Check for common weak passwords
  const commonPasswords = [
    'password', '123456', '123456789', 'qwerty', 'abc123',
    'password123', 'admin', 'letmein', 'welcome', 'monkey'
  ];

  if (commonPasswords.includes(password.toLowerCase())) {
    throw new ValidationError('Password is too common', {
      password: 'Please choose a stronger password',
    });
  }

  // Check for repeated characters
  if (/(.)\1{2,}/.test(password)) {
    throw new ValidationError('Password contains too many repeated characters', {
      password: 'Avoid using repeated characters in your password',
    });
  }

  // Check for sequential characters
  const sequences = ['123', '234', '345', '456', '567', '678', '789', 'abc', 'bcd', 'cde'];
  const lowerPassword = password.toLowerCase();
  
  for (const sequence of sequences) {
    if (lowerPassword.includes(sequence)) {
      throw new ValidationError('Password contains sequential characters', {
        password: 'Avoid using sequential characters in your password',
      });
    }
  }

  next();
};

export const validateEmailFormat = (req: Request, res: Response, next: NextFunction): void => {
  const { email } = req.body;
  
  if (!email) {
    return next();
  }

  // Additional email validation beyond Joi
  const emailParts = email.split('@');
  
  if (emailParts.length !== 2) {
    throw new ValidationError('Invalid email format', {
      email: 'Please enter a valid email address',
    });
  }

  const [localPart, domain] = emailParts;

  // Check local part length
  if (localPart.length > 64) {
    throw new ValidationError('Email local part too long', {
      email: 'Email address is too long',
    });
  }

  // Check domain part
  if (domain.length > 253) {
    throw new ValidationError('Email domain too long', {
      email: 'Email domain is too long',
    });
  }

  // Check for valid domain format
  const domainRegex = /^[a-zA-Z0-9]([a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(\.[a-zA-Z0-9]([a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*$/;
  
  if (!domainRegex.test(domain)) {
    throw new ValidationError('Invalid email domain', {
      email: 'Please enter a valid email address',
    });
  }

  next();
};

// Rate limiting validation
export const validateRateLimit = (req: Request, res: Response, next: NextFunction): void => {
  // This would typically integrate with a rate limiting service
  // For now, we'll just add the middleware structure
  
  const userIP = req.ip;
  const userAgent = req.get('User-Agent');
  
  // Log the request for monitoring
  console.log(`Auth request from ${userIP} with User-Agent: ${userAgent}`);
  
  next();
};