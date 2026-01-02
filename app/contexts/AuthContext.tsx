'use client';

import {
  createContext,
  useContext,
  useState,
  useEffect,
  ReactNode,
} from 'react';

interface User {
  id: string;
  email: string;
  name: string;
}

interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string, name: string) => Promise<void>;
  signOut: () => Promise<void>;
  refreshUser: () => Promise<void>;
  setUser: (user: User | null) => void;
  setToken: (token: string | null) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [token, setToken] = useState<string | null>(null);

  // 初始化时从 localStorage 或 URL 参数读取 token 并验证
  useEffect(() => {
    const initAuth = async () => {
      try {
        // 检查 URL 参数中是否有来自邮箱验证回调的 token
        if (typeof window !== 'undefined') {
          const urlParams = new URLSearchParams(window.location.search);
          const accessToken = urlParams.get('access_token');
          const refreshToken = urlParams.get('refresh_token');

          if (accessToken) {
            // 保存从 URL 获取的 token
            localStorage.setItem('auth_token', accessToken);
            if (refreshToken) {
              localStorage.setItem('refresh_token', refreshToken);
            }
            setToken(accessToken);
            await fetchUser(accessToken);

            // 清理 URL 参数
            window.history.replaceState({}, '', window.location.pathname);
            return;
          }
        }

        // 否则从 localStorage 读取
        const storedToken = localStorage.getItem('auth_token');
        if (storedToken) {
          setToken(storedToken);
          await fetchUser(storedToken);
        } else {
          setIsLoading(false);
        }
      } catch (error) {
        console.error('初始化认证失败:', error);
        setIsLoading(false);
      }
    };

    initAuth();
  }, []);

  // 获取用户信息
  const fetchUser = async (accessToken: string) => {
    try {
      const response = await fetch('/api/auth/session', {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      });

      if (response.ok) {
        const data = await response.json();
        setUser(data.user);
      } else {
        // Token 无效，清除本地存储
        localStorage.removeItem('auth_token');
        setToken(null);
        setUser(null);
      }
    } catch (error) {
      console.error('获取用户信息失败:', error);
    } finally {
      setIsLoading(false);
    }
  };

  // 登录
  const signIn = async (email: string, password: string) => {
    const response = await fetch('/api/auth/signin', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });

    if (!response.ok) {
      const data = await response.json();
      throw new Error(data.error || '登录失败');
    }

    const data = await response.json();
    const accessToken = data.session.access_token;

    // 保存 token
    localStorage.setItem('auth_token', accessToken);
    setToken(accessToken);
    setUser({
      id: data.user.id,
      email: data.user.email,
      name: data.user.user_metadata?.name || data.user.email,
    });
  };

  // 注册
  const signUp = async (email: string, password: string, name: string) => {
    const response = await fetch('/api/auth/signup', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password, name }),
    });

    if (!response.ok) {
      const data = await response.json();
      throw new Error(data.error || '注册失败');
    }

    const data = await response.json();

    // 如果注册成功并自动登录（不需要邮箱验证）
    if (data.session) {
      const accessToken = data.session.access_token;
      localStorage.setItem('auth_token', accessToken);
      setToken(accessToken);
      setUser({
        id: data.user.id,
        email: data.user.email,
        name: data.user.user_metadata?.name || name,
      });
    }
  };

  // 登出
  const signOut = async () => {
    try {
      if (token) {
        await fetch('/api/auth/signout', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });
      }
    } catch (error) {
      console.error('登出失败:', error);
    } finally {
      // 清除本地数据
      localStorage.removeItem('auth_token');
      setToken(null);
      setUser(null);
    }
  };

  // 刷新用户信息
  const refreshUser = async () => {
    if (token) {
      setIsLoading(true);
      await fetchUser(token);
    }
  };

  const value: AuthContextType = {
    user,
    isLoading,
    isAuthenticated: !!user,
    signIn,
    signUp,
    signOut,
    refreshUser,
    setUser,
    setToken,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// 自定义 Hook
export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth 必须在 AuthProvider 内部使用');
  }
  return context;
}
