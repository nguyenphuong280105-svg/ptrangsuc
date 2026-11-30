import { NextRequest, NextResponse } from 'next/server';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4088/api/v1';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));

    // Forward to Express backend with client IP headers
    const clientIp = req.headers.get('x-forwarded-for') || req.headers.get('x-real-ip') || '127.0.0.1';

    const res = await fetch(`${API_BASE_URL}/newsletter/subscribe`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-forwarded-for': clientIp,
      },
      body: JSON.stringify(body),
    });

    const data = await res.json().catch(() => null);

    return NextResponse.json(data || { success: res.ok }, {
      status: res.status,
    });
  } catch (err: any) {
    console.error('[API Proxy] Error subscribing newsletter:', err);
    return NextResponse.json(
      {
        success: false,
        message: 'Gửi không thành công, vui lòng thử lại sau.',
      },
      { status: 500 }
    );
  }
}
