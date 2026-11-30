import { NextRequest, NextResponse } from 'next/server';

const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:4088/api/v1';
const adminAuthApiUrl = process.env.ADMIN_AUTH_API_URL || process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:4088/api/v1';

async function proxy(request: NextRequest, context: { params: Promise<{ path: string[] }> }) {
  const { path } = await context.params;
  const endpoint = path[0] || '';
  if (endpoint === 'analytics') {
    if (request.method !== 'GET' || path.length !== 2 || !['consultations', 'personality-quiz'].includes(path[1])) {
      return NextResponse.json({ success: false, message: 'Không tìm thấy báo cáo.' }, { status: 404 });
    }
    const target = `${apiUrl}/analytics/${encodeURIComponent(path[1])}${request.nextUrl.search}`;
    const headers = new Headers();
    for (const name of ['cookie', 'origin']) {
      const value = request.headers.get(name);
      if (value) headers.set(name, value);
    }
    try {
      const upstream = await fetch(target, { method: 'GET', headers, cache: 'no-store' });
      return new NextResponse(upstream.body, {
        status: upstream.status,
        headers: { 'content-type': upstream.headers.get('content-type') || 'application/json; charset=utf-8' },
      });
    } catch (error) {
      console.error('Không thể tải báo cáo phân tích quản trị:', error);
      return NextResponse.json({ success: false, message: 'Dịch vụ báo cáo hiện chưa sẵn sàng.' }, { status: 503 });
    }
  }
  const upstreamUrl = ['login', 'session', 'logout', 'change-password'].includes(endpoint)
    ? adminAuthApiUrl
    : apiUrl;
  const target = `${upstreamUrl}/admin/${path.map(encodeURIComponent).join('/')}${request.nextUrl.search}`;
  const headers = new Headers();
  for (const name of ['content-type', 'cookie', 'origin', 'x-csrf-token']) {
    const value = request.headers.get(name);
    if (value) headers.set(name, value);
  }

  const upstream = await fetch(target, {
    method: request.method,
    headers,
    body: ['GET', 'HEAD'].includes(request.method) ? undefined : await request.arrayBuffer(),
    cache: 'no-store',
  });
  const responseHeaders = new Headers();
  responseHeaders.set('content-type', upstream.headers.get('content-type') || 'application/json; charset=utf-8');
  for (const cookie of upstream.headers.getSetCookie()) responseHeaders.append('set-cookie', cookie);
  return new NextResponse(upstream.body, { status: upstream.status, headers: responseHeaders });
}

export const GET = proxy;
export const POST = proxy;
export const PUT = proxy;
export const PATCH = proxy;
export const DELETE = proxy;
