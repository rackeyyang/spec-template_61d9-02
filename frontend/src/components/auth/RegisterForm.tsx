import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import Input from '../ui/Input';
import Button from '../ui/Button';
import FormField from '../ui/FormField';

interface RegisterFormData {
  email: string;
  username: string;
  password: string;
  confirmPassword: string;
}

interface PasswordStrength {
  score: number;
  level: 'weak' | 'medium' | 'strong';
  feedback: string[];
}

const RegisterForm: React.FC = () => {
  const { register: registerUser, isRegistering } = useAuth();
  const [passwordStrength, setPasswordStrength] = useState<PasswordStrength | null>(null);
  
  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<RegisterFormData>();

  const password = watch('password');
  const confirmPassword = watch('confirmPassword');

  const calculatePasswordStrength = (password: string): PasswordStrength => {
    let score = 0;
    const feedback: string[] = [];

    // Length check
    if (password.length >= 8) {
      score += 1;
    } else {
      feedback.push('至少需要8个字符');
    }

    if (password.length >= 12) {
      score += 1;
    }

    // Character variety checks
    if (/[a-z]/.test(password)) {
      score += 1;
    } else {
      feedback.push('包含小写字母');
    }

    if (/[A-Z]/.test(password)) {
      score += 1;
    } else {
      feedback.push('包含大写字母');
    }

    if (/[0-9]/.test(password)) {
      score += 1;
    } else {
      feedback.push('包含数字');
    }

    if (/[^a-zA-Z0-9]/.test(password)) {
      score += 1;
    } else {
      feedback.push('包含特殊字符');
    }

    let level: 'weak' | 'medium' | 'strong';
    if (score <= 2) {
      level = 'weak';
    } else if (score <= 4) {
      level = 'medium';
    } else {
      level = 'strong';
    }

    return { score, level, feedback };
  };

  React.useEffect(() => {
    if (password) {
      setPasswordStrength(calculatePasswordStrength(password));
    } else {
      setPasswordStrength(null);
    }
  }, [password]);

  const onSubmit = (data: RegisterFormData) => {
    registerUser({
      email: data.email,
      username: data.username,
      password: data.password,
    });
  };

  const getStrengthColor = (level: string) => {
    switch (level) {
      case 'weak':
        return 'text-red-600 bg-red-100';
      case 'medium':
        return 'text-yellow-600 bg-yellow-100';
      case 'strong':
        return 'text-green-600 bg-green-100';
      default:
        return 'text-gray-600 bg-gray-100';
    }
  };

  const getStrengthText = (level: string) => {
    switch (level) {
      case 'weak':
        return '弱';
      case 'medium':
        return '中等';
      case 'strong':
        return '强';
      default:
        return '';
    }
  };

  return (
    <div className="w-full max-w-md mx-auto">
      <div className="bg-white py-8 px-6 shadow-soft rounded-lg">
        <div className="mb-6 text-center">
          <h2 className="text-2xl font-bold text-gray-900 mb-2">
            注册账户
          </h2>
          <p className="text-gray-600">
            创建您的播客账户，开始探索精彩内容
          </p>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <FormField
            label="邮箱"
            error={errors.email?.message}
            required
          >
            <Input
              type="email"
              placeholder="请输入邮箱地址"
              {...register('email', {
                required: '邮箱是必填项',
                pattern: {
                  value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
                  message: '请输入有效的邮箱地址',
                },
              })}
              leftIcon={
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 12a4 4 0 10-8 0 4 4 0 008 0zm0 0v1.5a2.5 2.5 0 005 0V12a9 9 0 10-9 9m4.5-1.206a8.959 8.959 0 01-4.5 1.207" />
                </svg>
              }
            />
          </FormField>

          <FormField
            label="用户名"
            error={errors.username?.message}
            helperText="3-30个字符，只能包含字母、数字、下划线和连字符"
          >
            <Input
              type="text"
              placeholder="请输入用户名"
              {...register('username', {
                minLength: {
                  value: 3,
                  message: '用户名至少需要3个字符',
                },
                maxLength: {
                  value: 30,
                  message: '用户名不能超过30个字符',
                },
                pattern: {
                  value: /^[a-zA-Z0-9_-]+$/,
                  message: '用户名只能包含字母、数字、下划线和连字符',
                },
              })}
              leftIcon={
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                </svg>
              }
            />
          </FormField>

          <FormField
            label="密码"
            error={errors.password?.message}
            required
          >
            <Input
              type="password"
              placeholder="请输入密码"
              showPasswordToggle
              {...register('password', {
                required: '密码是必填项',
                minLength: {
                  value: 8,
                  message: '密码至少需要8个字符',
                },
                maxLength: {
                  value: 128,
                  message: '密码不能超过128个字符',
                },
              })}
              leftIcon={
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                </svg>
              }
            />
            
            {/* Password Strength Indicator */}
            {passwordStrength && (
              <div className="mt-2">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs text-gray-600">密码强度</span>
                  <span className={`text-xs px-2 py-1 rounded-full ${getStrengthColor(passwordStrength.level)}`}>
                    {getStrengthText(passwordStrength.level)}
                  </span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-1.5">
                  <div
                    className={`h-1.5 rounded-full transition-all duration-300 ${
                      passwordStrength.level === 'weak' ? 'bg-red-500' :
                      passwordStrength.level === 'medium' ? 'bg-yellow-500' : 'bg-green-500'
                    }`}
                    style={{ width: `${(passwordStrength.score / 6) * 100}%` }}
                  />
                </div>
                {passwordStrength.feedback.length > 0 && (
                  <div className="mt-1">
                    <p className="text-xs text-gray-500">建议：{passwordStrength.feedback.join('、')}</p>
                  </div>
                )}
              </div>
            )}
          </FormField>

          <FormField
            label="确认密码"
            error={errors.confirmPassword?.message}
            required
          >
            <Input
              type="password"
              placeholder="请再次输入密码"
              showPasswordToggle
              {...register('confirmPassword', {
                required: '确认密码是必填项',
                validate: (value) => {
                  if (value !== password) {
                    return '密码不匹配';
                  }
                },
              })}
              leftIcon={
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              }
            />
          </FormField>

          <div className="flex items-start">
            <input
              type="checkbox"
              className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded mt-0.5"
              required
            />
            <label className="ml-2 text-sm text-gray-600">
              我已阅读并同意{' '}
              <Link to="/terms" className="text-primary-600 hover:text-primary-500 transition-colors">
                服务条款
              </Link>
              {' '}和{' '}
              <Link to="/privacy" className="text-primary-600 hover:text-primary-500 transition-colors">
                隐私政策
              </Link>
            </label>
          </div>

          <Button
            type="submit"
            variant="primary"
            size="lg"
            fullWidth
            loading={isRegistering}
          >
            {isRegistering ? '注册中...' : '注册'}
          </Button>
        </form>

        <div className="mt-6 text-center">
          <p className="text-sm text-gray-600">
            已有账户？{' '}
            <Link
              to="/login"
              className="font-medium text-primary-600 hover:text-primary-500 transition-colors"
            >
              立即登录
            </Link>
          </p>
        </div>

        {/* Social Login */}
        <div className="mt-6">
          <div className="relative">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-gray-300" />
            </div>
            <div className="relative flex justify-center text-sm">
              <span className="px-2 bg-white text-gray-500">或者</span>
            </div>
          </div>

          <div className="mt-6 grid grid-cols-2 gap-3">
            <Button
              variant="outline"
              size="md"
              fullWidth
              leftIcon={
                <svg className="w-5 h-5" viewBox="0 0 24 24">
                  <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                  <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                  <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                  <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
                </svg>
              }
            >
              Google
            </Button>
            <Button
              variant="outline"
              size="md"
              fullWidth
              leftIcon={
                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M12.017 0C5.396 0 .029 5.367.029 11.987c0 5.079 3.158 9.417 7.618 11.024-.105-.949-.199-2.403.041-3.439.219-.937 1.219-5.160 1.219-5.160s-.312-.623-.312-1.544c0-1.448.839-2.529 1.884-2.529.888 0 1.317.664 1.317 1.460 0 .889-.566 2.219-.858 3.449-.244 1.013.508 1.839 1.506 1.839 1.808 0 3.200-1.907 3.200-4.665 0-2.439-1.753-4.143-4.258-4.143-2.905 0-4.612 2.181-4.612 4.438 0 .878.338 1.821.761 2.331.083.101.095.19.070.293-.077.315-.249 1.017-.283 1.160-.043.184-.142.223-.328.134-1.249-.581-2.03-2.407-2.03-3.874 0-3.154 2.292-6.052 6.608-6.052 3.469 0 6.165 2.473 6.165 5.776 0 3.447-2.173 6.22-5.19 6.22-1.013 0-1.966-.527-2.287-1.155l-.623 2.378c-.226.869-.835 1.958-1.244 2.621.937.29 1.931.446 2.962.446 6.624 0 11.99-5.367 11.99-11.987C24.007 5.367 18.641.001.012.001z"/>
                </svg>
              }
            >
              微信
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default RegisterForm;