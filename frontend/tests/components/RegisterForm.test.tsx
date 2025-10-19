import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { BrowserRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from 'react-query';
import RegisterForm from '../../src/components/auth/RegisterForm';
import { AuthProvider } from '../../src/contexts/AuthContext';

// Mock the auth service
jest.mock('../../src/services/authService', () => ({
  register: jest.fn(),
}));

const mockRegister = require('../../src/services/authService').register;

const TestWrapper: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });

  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <AuthProvider>
          {children}
        </AuthProvider>
      </BrowserRouter>
    </QueryClientProvider>
  );
};

describe('RegisterForm Component', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should render registration form with all required fields', () => {
    render(
      <TestWrapper>
        <RegisterForm />
      </TestWrapper>
    );

    expect(screen.getByLabelText(/邮箱/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/用户名/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/^密码$/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/确认密码/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /注册/i })).toBeInTheDocument();
    expect(screen.getByText(/已有账户/i)).toBeInTheDocument();
  });

  it('should validate required fields', async () => {
    const user = userEvent.setup();

    render(
      <TestWrapper>
        <RegisterForm />
      </TestWrapper>
    );

    const submitButton = screen.getByRole('button', { name: /注册/i });
    
    await user.click(submitButton);

    await waitFor(() => {
      expect(screen.getByText(/邮箱是必填项/i)).toBeInTheDocument();
      expect(screen.getByText(/密码是必填项/i)).toBeInTheDocument();
      expect(screen.getByText(/确认密码是必填项/i)).toBeInTheDocument();
    });
  });

  it('should validate email format', async () => {
    const user = userEvent.setup();

    render(
      <TestWrapper>
        <RegisterForm />
      </TestWrapper>
    );

    const emailInput = screen.getByLabelText(/邮箱/i);
    const submitButton = screen.getByRole('button', { name: /注册/i });

    await user.type(emailInput, 'invalid-email');
    await user.click(submitButton);

    await waitFor(() => {
      expect(screen.getByText(/请输入有效的邮箱地址/i)).toBeInTheDocument();
    });
  });

  it('should validate password strength', async () => {
    const user = userEvent.setup();

    render(
      <TestWrapper>
        <RegisterForm />
      </TestWrapper>
    );

    const passwordInput = screen.getByLabelText(/^密码$/i);
    
    // Test weak password
    await user.type(passwordInput, '123');
    
    await waitFor(() => {
      expect(screen.getByText(/密码至少需要8个字符/i)).toBeInTheDocument();
    });

    // Clear and test stronger password
    await user.clear(passwordInput);
    await user.type(passwordInput, 'password123');

    await waitFor(() => {
      expect(screen.queryByText(/密码至少需要8个字符/i)).not.toBeInTheDocument();
    });
  });

  it('should validate password confirmation match', async () => {
    const user = userEvent.setup();

    render(
      <TestWrapper>
        <RegisterForm />
      </TestWrapper>
    );

    const passwordInput = screen.getByLabelText(/^密码$/i);
    const confirmPasswordInput = screen.getByLabelText(/确认密码/i);
    const submitButton = screen.getByRole('button', { name: /注册/i });

    await user.type(passwordInput, 'password123');
    await user.type(confirmPasswordInput, 'differentpassword');
    await user.click(submitButton);

    await waitFor(() => {
      expect(screen.getByText(/密码不匹配/i)).toBeInTheDocument();
    });
  });

  it('should validate username length', async () => {
    const user = userEvent.setup();

    render(
      <TestWrapper>
        <RegisterForm />
      </TestWrapper>
    );

    const usernameInput = screen.getByLabelText(/用户名/i);
    const submitButton = screen.getByRole('button', { name: /注册/i });

    // Test too short username
    await user.type(usernameInput, 'ab');
    await user.click(submitButton);

    await waitFor(() => {
      expect(screen.getByText(/用户名至少需要3个字符/i)).toBeInTheDocument();
    });

    // Test too long username
    await user.clear(usernameInput);
    await user.type(usernameInput, 'a'.repeat(31));
    await user.click(submitButton);

    await waitFor(() => {
      expect(screen.getByText(/用户名不能超过30个字符/i)).toBeInTheDocument();
    });
  });

  it('should show password strength indicator', async () => {
    const user = userEvent.setup();

    render(
      <TestWrapper>
        <RegisterForm />
      </TestWrapper>
    );

    const passwordInput = screen.getByLabelText(/^密码$/i);

    // Test weak password
    await user.type(passwordInput, '123');
    expect(screen.getByText(/弱/i)).toBeInTheDocument();

    // Test medium password
    await user.clear(passwordInput);
    await user.type(passwordInput, 'password');
    expect(screen.getByText(/中等/i)).toBeInTheDocument();

    // Test strong password
    await user.clear(passwordInput);
    await user.type(passwordInput, 'Password123!');
    expect(screen.getByText(/强/i)).toBeInTheDocument();
  });

  it('should toggle password visibility', async () => {
    const user = userEvent.setup();

    render(
      <TestWrapper>
        <RegisterForm />
      </TestWrapper>
    );

    const passwordInput = screen.getByLabelText(/^密码$/i) as HTMLInputElement;
    const confirmPasswordInput = screen.getByLabelText(/确认密码/i) as HTMLInputElement;
    const toggleButtons = screen.getAllByRole('button', { name: /显示密码/i });

    expect(passwordInput.type).toBe('password');
    expect(confirmPasswordInput.type).toBe('password');

    // Toggle first password field
    await user.click(toggleButtons[0]);
    expect(passwordInput.type).toBe('text');

    // Toggle second password field
    await user.click(toggleButtons[1]);
    expect(confirmPasswordInput.type).toBe('text');
  });

  it('should submit form with valid data', async () => {
    const user = userEvent.setup();
    const mockRegisterResponse = {
      user: {
        id: '1',
        email: 'test@example.com',
        username: 'testuser',
      },
      token: 'mock-token',
    };

    mockRegister.mockResolvedValue(mockRegisterResponse);

    render(
      <TestWrapper>
        <RegisterForm />
      </TestWrapper>
    );

    const emailInput = screen.getByLabelText(/邮箱/i);
    const usernameInput = screen.getByLabelText(/用户名/i);
    const passwordInput = screen.getByLabelText(/^密码$/i);
    const confirmPasswordInput = screen.getByLabelText(/确认密码/i);
    const submitButton = screen.getByRole('button', { name: /注册/i });

    await user.type(emailInput, 'test@example.com');
    await user.type(usernameInput, 'testuser');
    await user.type(passwordInput, 'password123');
    await user.type(confirmPasswordInput, 'password123');
    await user.click(submitButton);

    await waitFor(() => {
      expect(mockRegister).toHaveBeenCalledWith({
        email: 'test@example.com',
        username: 'testuser',
        password: 'password123',
      });
    });
  });

  it('should show loading state during submission', async () => {
    const user = userEvent.setup();
    
    // Mock a delayed response
    mockRegister.mockImplementation(() => new Promise(resolve => 
      setTimeout(() => resolve({
        user: { id: '1', email: 'test@example.com' },
        token: 'token'
      }), 100)
    ));

    render(
      <TestWrapper>
        <RegisterForm />
      </TestWrapper>
    );

    const emailInput = screen.getByLabelText(/邮箱/i);
    const usernameInput = screen.getByLabelText(/用户名/i);
    const passwordInput = screen.getByLabelText(/^密码$/i);
    const confirmPasswordInput = screen.getByLabelText(/确认密码/i);
    const submitButton = screen.getByRole('button', { name: /注册/i });

    await user.type(emailInput, 'test@example.com');
    await user.type(usernameInput, 'testuser');
    await user.type(passwordInput, 'password123');
    await user.type(confirmPasswordInput, 'password123');
    await user.click(submitButton);

    expect(screen.getByText(/注册中/i)).toBeInTheDocument();
    expect(submitButton).toBeDisabled();

    await waitFor(() => {
      expect(screen.queryByText(/注册中/i)).not.toBeInTheDocument();
    });
  });

  it('should handle registration errors', async () => {
    const user = userEvent.setup();
    
    mockRegister.mockRejectedValue(new Error('Email already exists'));

    render(
      <TestWrapper>
        <RegisterForm />
      </TestWrapper>
    );

    const emailInput = screen.getByLabelText(/邮箱/i);
    const usernameInput = screen.getByLabelText(/用户名/i);
    const passwordInput = screen.getByLabelText(/^密码$/i);
    const confirmPasswordInput = screen.getByLabelText(/确认密码/i);
    const submitButton = screen.getByRole('button', { name: /注册/i });

    await user.type(emailInput, 'existing@example.com');
    await user.type(usernameInput, 'testuser');
    await user.type(passwordInput, 'password123');
    await user.type(confirmPasswordInput, 'password123');
    await user.click(submitButton);

    await waitFor(() => {
      expect(screen.getByText(/注册失败/i)).toBeInTheDocument();
    });
  });

  it('should have proper accessibility attributes', () => {
    render(
      <TestWrapper>
        <RegisterForm />
      </TestWrapper>
    );

    const emailInput = screen.getByLabelText(/邮箱/i);
    const usernameInput = screen.getByLabelText(/用户名/i);
    const passwordInput = screen.getByLabelText(/^密码$/i);
    const confirmPasswordInput = screen.getByLabelText(/确认密码/i);
    const submitButton = screen.getByRole('button', { name: /注册/i });

    expect(emailInput).toHaveAttribute('type', 'email');
    expect(emailInput).toHaveAttribute('required');
    expect(usernameInput).toHaveAttribute('type', 'text');
    expect(passwordInput).toHaveAttribute('type', 'password');
    expect(passwordInput).toHaveAttribute('required');
    expect(confirmPasswordInput).toHaveAttribute('type', 'password');
    expect(confirmPasswordInput).toHaveAttribute('required');
    expect(submitButton).toHaveAttribute('type', 'submit');
  });
});