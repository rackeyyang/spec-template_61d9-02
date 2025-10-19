import { useMutation, useQuery, useQueryClient } from 'react-query';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { authService, LoginData, RegisterData } from '../services/authService';
import { useAuth as useAuthContext } from '../contexts/AuthContext';

export const useAuth = () => {
  const { user, login: contextLogin, logout: contextLogout, isAuthenticated } = useAuthContext();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  // Login mutation
  const loginMutation = useMutation({
    mutationFn: authService.login,
    onSuccess: (data) => {
      contextLogin(data.user, data.token);
      toast.success('登录成功！');
      navigate('/');
    },
    onError: (error: Error) => {
      toast.error(error.message || '登录失败');
    },
  });

  // Register mutation
  const registerMutation = useMutation({
    mutationFn: authService.register,
    onSuccess: (data) => {
      contextLogin(data.user, data.token);
      toast.success('注册成功！');
      navigate('/');
    },
    onError: (error: Error) => {
      toast.error(error.message || '注册失败');
    },
  });

  // Logout mutation
  const logoutMutation = useMutation({
    mutationFn: authService.logout,
    onSuccess: () => {
      contextLogout();
      queryClient.clear();
      toast.success('已退出登录');
      navigate('/');
    },
    onError: (error: Error) => {
      // Still logout locally even if server request fails
      contextLogout();
      queryClient.clear();
      toast.error('退出登录时发生错误');
      navigate('/');
    },
  });

  // Profile query
  const profileQuery = useQuery({
    queryKey: ['profile'],
    queryFn: authService.getProfile,
    enabled: isAuthenticated,
    staleTime: 5 * 60 * 1000, // 5 minutes
    retry: 1,
    onError: (error: Error) => {
      if (error.message.includes('401') || error.message.includes('unauthorized')) {
        contextLogout();
        navigate('/login');
      }
    },
  });

  // Refresh token mutation
  const refreshTokenMutation = useMutation({
    mutationFn: authService.refreshToken,
    onSuccess: (data) => {
      localStorage.setItem('auth_token', data.token);
      toast.success('会话已刷新');
    },
    onError: (error: Error) => {
      toast.error('会话刷新失败，请重新登录');
      contextLogout();
      navigate('/login');
    },
  });

  return {
    // User state
    user,
    isAuthenticated,
    isLoading: profileQuery.isLoading,

    // Auth actions
    login: (data: LoginData) => loginMutation.mutate(data),
    register: (data: RegisterData) => registerMutation.mutate(data),
    logout: () => logoutMutation.mutate(),
    refreshToken: () => refreshTokenMutation.mutate(),

    // Loading states
    isLoggingIn: loginMutation.isLoading,
    isRegistering: registerMutation.isLoading,
    isLoggingOut: logoutMutation.isLoading,
    isRefreshing: refreshTokenMutation.isLoading,

    // Profile data
    profile: profileQuery.data,
    isProfileLoading: profileQuery.isLoading,
    profileError: profileQuery.error,
    refetchProfile: profileQuery.refetch,
  };
};