import { NextRequest, NextResponse } from 'next/server';
import { authService } from '@/app/services';

/**
 * 邮箱验证回调 API
 *
 * 当用户点击邮件中的验证链接时，Supabase 会重定向到这个路由
 * 路由参数包含验证码，我们需要用它交换 session
 *
 * GET /auth/callback?code=...
 */

export async function GET(request: NextRequest) {
  const requestUrl = new URL(request.url);
  const code = requestUrl.searchParams.get('code');
  const error = requestUrl.searchParams.get('error');
  const errorDescription = requestUrl.searchParams.get('error_description');

  // 处理错误情况
  if (error) {
    console.error('邮箱验证错误:', error, errorDescription);
    return NextResponse.redirect(
      new URL(`/?authError=${encodeURIComponent(errorDescription || error)}`, request.url)
    );
  }

  // 如果有验证码，交换 session
  if (code) {
    try {
      const { data, error: exchangeError } = await authService.exchangeCodeForSession(code);

      if (exchangeError) {
        console.error('交换 session 失败:', exchangeError);
        return NextResponse.redirect(
          new URL(`/?authError=${encodeURIComponent('验证失败，请重试')}`, request.url)
        );
      }

      // 验证成功，保存 token 到 localStorage（通过 URL 参数传递）
      const redirectUrl = new URL('/', request.url);
      if (data.session?.access_token) {
        redirectUrl.searchParams.set('access_token', data.session.access_token);
        redirectUrl.searchParams.set('refresh_token', data.session.refresh_token);
      }

      return NextResponse.redirect(redirectUrl);
    } catch (err) {
      console.error('验证回调错误:', err);
      return NextResponse.redirect(
        new URL(`/?authError=${encodeURIComponent('验证过程中发生错误')}`, request.url)
      );
    }
  }

  // 没有 code 也没有 error，直接重定向到首页
  return NextResponse.redirect(new URL('/', request.url));
}
