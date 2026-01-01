import { NextRequest, NextResponse } from 'next/server';
import { authService } from '@/app/services';

/**
 * 用户登录 API
 * POST /api/auth/signin
 *
 * 请求体：
 * {
 *   "email": string,
 *   "password": string
 * }
 *
 * 成功响应：
 * {
 *   "user": { id, email, ... },
 *   "session": { access_token, ... }
 * }
 */

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { email, password } = body;

    // 参数验证
    if (!email || !password) {
      return NextResponse.json(
        { error: '请填写所有必填字段' },
        { status: 400 }
      );
    }

    // 使用 Supabase Auth 登录
    const { data, error } = await authService.signIn(email, password);

    if (error) {
      console.error('登录错误:', error);
      return NextResponse.json(
        { error: '邮箱或密码错误' },
        { status: 401 }
      );
    }

    // 登录成功
    return NextResponse.json({
      message: '登录成功',
      user: data.user,
      session: data.session,
    });

  } catch (error) {
    console.error('登录 API 错误:', error);
    return NextResponse.json(
      { error: '服务器错误，请稍后重试' },
      { status: 500 }
    );
  }
}
