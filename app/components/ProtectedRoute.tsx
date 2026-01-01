'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { AuthForm } from './AuthForm';
import { Loader2 } from 'lucide-react';

interface ProtectedRouteProps {
  children: React.ReactNode;
}

/**
 * 路由保护组件
 * 如果用户未登录，显示登录/注册表单
 * 如果用户已登录，显示受保护的内容
 */
export function ProtectedRoute({ children }: ProtectedRouteProps) {
  const { isAuthenticated, isLoading } = useAuth();

  // 加载中
  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center relative overflow-hidden">
        <div className="absolute inset-0 tech-grid-bg z-0 pointer-events-none"></div>
        <div className="ambient-glow"></div>
        <div className="relative z-10 flex flex-col items-center gap-4">
          <Loader2 className="w-12 h-12 text-blue-500 animate-spin" />
          <p className="text-gray-400">加载中...</p>
        </div>
      </div>
    );
  }

  // 未登录，显示登录/注册表单
  if (!isAuthenticated) {
    return <AuthFormWrapper />;
  }

  // 已登录，显示受保护的内容
  return <>{children}</>;
}

/**
 * 登录/注册表单包装器
 * 管理登录/注册模式切换
 */
function AuthFormWrapper() {
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const { setUser, setToken } = useAuth();

  const handleSuccess = async (sessionData?: { user: any; session: any }) => {
    // 登录成功后，直接设置用户信息
    // 注册时如果需要邮箱验证，不会调用这个函数
    if (sessionData?.user && sessionData?.session) {
      setUser({
        id: sessionData.user.id,
        email: sessionData.user.email,
        name: sessionData.user.user_metadata?.name || sessionData.user.email,
      });
      setToken(sessionData.session.access_token);
    }
  };

  return <AuthForm mode={mode} onModeChange={setMode} onSuccess={handleSuccess} />;
}
