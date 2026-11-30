import { NextRequest, NextResponse } from 'next/server';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4088/api/v1';
const ALLOWED_ANALYTICS_TYPES = new Set(['consultations', 'personality-quiz']);

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ type: string }> },
) {
  const { type } = await context.params;
  if (!ALLOWED_ANALYTICS_TYPES.has(type)) {
    return NextResponse.json({ success: false, message: 'Không tìm thấy báo cáo.' }, { status: 404 });
  }

  let payload: unknown;
  try {
    payload = await request.json();
  } catch (error) {
    console.error('Dữ liệu gửi tới dịch vụ phân tích không hợp lệ:', error);
    return NextResponse.json({ success: false, message: 'Dữ liệu gửi lên không hợp lệ.' }, { status: 400 });
  }

  try {
    const response = await fetch(`${API_BASE_URL}/analytics/${type}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
      body: JSON.stringify(payload),
      cache: 'no-store',
    });
    const data = await response.json().catch((error) => {
      console.error(`Dịch vụ phân tích ${type} trả về dữ liệu không hợp lệ:`, error);
      return null;
    });
    return NextResponse.json(data || { success: false, message: 'Dịch vụ phân tích chưa phản hồi hợp lệ.' }, {
      status: data ? response.status : 502,
    });
  } catch (error) {
    console.error(`Không thể kết nối dịch vụ phân tích ${type}:`, error);
    return NextResponse.json(
      { success: false, message: 'Dịch vụ ghi nhận hiện chưa sẵn sàng.' },
      { status: 503 },
    );
  }
}
