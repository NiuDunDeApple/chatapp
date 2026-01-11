import { NextRequest, NextResponse } from 'next/server';
import { authService, type OAuthProvider } from '@/app/services';

const VALID_PROVIDERS: OAuthProvider[] = ['github', 'google'];

export async function POST(request: NextRequest) {
  try {
    const { provider } = await request.json();

    if (!provider || !VALID_PROVIDERS.includes(provider)) {
      return NextResponse.json(
        { error: '无效的登录提供商' },
        { status: 400 }
      );
    }

    const forwardedProto = request.headers.get('x-forwarded-proto');
    const forwardedHost = request.headers.get('x-forwarded-host');
    const headerOrigin = request.headers.get('origin');

    const origin = forwardedProto && forwardedHost
      ? `${forwardedProto}://${forwardedHost}`
      : headerOrigin || new URL(request.url).origin;

    const redirectTo = `${origin}/api/auth/callback`;

    const { data, error } = await authService.signInWithOAuth(provider, redirectTo);

    if (error) {
      console.error('OAuth 登录错误:', error.message);
      return NextResponse.json(
        { error: error.message || 'OAuth 登录失败' },
        { status: 500 }
      );
    }

    return NextResponse.json({ url: data.url });
  } catch (err) {
    console.error('OAuth 请求处理错误:', err);
    return NextResponse.json(
      { error: '服务器错误' },
      { status: 500 }
    );
  }
}
