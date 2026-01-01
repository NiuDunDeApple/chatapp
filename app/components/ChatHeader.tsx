import { Bell, GitBranch, LogOut, User } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

/**
 * 聊天页面头部导航栏组件
 *
 * 显示内容:
 * - 左侧: 应用图标和标题
 * - 右侧: 用户信息和功能图标
 *
 * 特性:
 * - 简洁的顶部导航
 * - 透明背景
 * - 显示当前登录用户
 * - 支持登出操作
 */
export function ChatHeader() {
  const { user, signOut } = useAuth();

  const handleSignOut = async () => {
    await signOut();
    // 登出后会话会被清除，ProtectedRoute 会自动重定向到登录页
  };

  return (
    <header className='h-16 flex items-center justify-between px-8 z-50 w-full mb-0 bg-transparent border-b-0 shadow-none sticky top-0'>
      {/* 左侧：应用标识 */}
      <div className='flex items-center gap-3'></div>

      {/* 右侧：用户信息和功能图标 */}
      <div className='flex items-center gap-5 text-slate-400 text-sm'>
        {/* 用户信息 */}
        {user && (
          <div className='flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white/5 border border-white/10'>
            <User className='w-4 h-4 text-blue-400' />
            <span className='text-gray-300'>{user.name}</span>
          </div>
        )}

        {/* 功能图标 */}
        <button
          className='hover:text-white transition p-2 rounded-lg hover:bg-white/5'
          title='通知'
        >
          <Bell className='w-4 h-4' />
        </button>
        <button
          className='hover:text-white transition p-2 rounded-lg hover:bg-white/5'
          title='分支'
        >
          <GitBranch className='w-4 h-4' />
        </button>

        {/* 登出按钮 */}
        <button
          onClick={handleSignOut}
          className='hover:text-red-400 transition p-2 rounded-lg hover:bg-red-500/10'
          title='登出'
        >
          <LogOut className='w-4 h-4' />
        </button>
      </div>
    </header>
  );
}
