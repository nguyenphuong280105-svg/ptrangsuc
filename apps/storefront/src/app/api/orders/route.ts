import { NextRequest, NextResponse } from 'next/server';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4088/api/v1';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));

    const res = await fetch(`${API_BASE_URL}/orders`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    });

    const data = await res.json().catch(() => null);

    return NextResponse.json(data || { success: res.ok }, {
      status: res.status,
    });
  } catch (err: any) {
    console.error('[API Proxy] Error creating order:', err);
    return NextResponse.json(
      {
        success: false,
        message: 'Lỗi máy chủ khi tạo đơn hàng.',
      },
      { status: 500 }
    );
  }
}
