import { NextRequest, NextResponse } from 'next/server';
import { authService } from '@/app/services';

/**
 * 用户登出 API
 * POST /api/auth/signout
 *
 * 请求头：
 * Authorization: Bearer {access_token}
 *
 * 成功响应：
 * {
 *   "message": "登出成功"
 * }
 */

export async function POST(request: NextRequest) {
  try {
    // 从请求头获取 access_token
    const authHeader = request.headers.get('authorization');
    if (!authHeader?.startsWith('Bearer ')) {
      return NextResponse.json(
        { error: '未提供认证令牌' },
        { status: 401 }
      );
    }

    const token = authHeader.substring(7);

    // 设置认证令牌并登出
    const { error } = await authService.signOut(token);

    if (error) {
      console.error('登出错误:', error);
      return NextResponse.json(
        { error: '登出失败' },
        { status: 400 }
      );
    }

    return NextResponse.json({
      message: '登出成功',
    });

  } catch (error) {
    console.error('登出 API 错误:', error);
    return NextResponse.json(
      { error: '服务器错误，请稍后重试' },
      { status: 500 }
    );
  }
}
