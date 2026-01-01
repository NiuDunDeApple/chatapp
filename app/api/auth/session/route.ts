import { NextRequest, NextResponse } from 'next/server';
import { authService } from '@/app/services';

/**
 * 获取当前会话 API
 * GET /api/auth/session
 *
 * 响应：
 * {
 *   "user": { id, email, user_metadata: { name }, ... } | null
 * }
 */

export async function GET(request: NextRequest) {
  try {
    // 从请求头获取 access_token
    const authHeader = request.headers.get('authorization');

    if (!authHeader?.startsWith('Bearer ')) {
      return NextResponse.json({
        user: null,
      });
    }

    const token = authHeader.substring(7);

    // 验证令牌并获取用户信息
    const { data: { user }, error } = await authService.getUserByToken(token);

    if (error || !user) {
      return NextResponse.json({
        user: null,
      });
    }

    return NextResponse.json({
      user: {
        id: user.id,
        email: user.email,
        name: user.user_metadata?.name || user.email?.split('@')[0],
      },
    });

  } catch (error) {
    console.error('获取会话 API 错误:', error);
    return NextResponse.json(
      { user: null },
      { status: 500 }
    );
  }
}
