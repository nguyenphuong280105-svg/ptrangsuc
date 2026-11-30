import { NextResponse } from 'next/server';

const DEFAULT_FEATURED_COLLECTION = {
  tagline: 'Chủ Đề Tiêu Biểu',
  title: 'Bộ sưu tập Nguyệt Quang',
  description: 'Lấy cảm hứng từ vầng trăng rằm thanh tịnh và bích ngọc tròn lỗ vuông. Dáng gọn, từng chi tiết vàng 18K được bo tròn mượt mà, sẵn sàng đồng hành từ công sở thường nhật đến tiệc tối trang trọng.',
  buttonLabel: 'Xem Toàn Bộ Bộ Sưu Tập',
  buttonLink: '/bo-suu-tap/nguyet-quang',
  products: [
    {
      name: 'Dây chuyền Nguyệt Quang',
      subtitle: 'Vàng 18K, mặt ngọc bích',
      price: 12800000,
      slug: 'day-chuyen-nguyet-quang-vang-18k-ngoc-bich',
    },
    {
      name: 'Nhẫn Vàng 18K Đính Ruby',
      subtitle: 'Hồng ngọc ruby thiên nhiên',
      price: 8900000,
      slug: 'nhan-nguyet-quang-vang-18k-ruby',
    },
    {
      name: 'Vòng Ngọc Phỉ Thúy',
      subtitle: 'Ngọc bích nguyên khối',
      price: 6450000,
      slug: 'vong-tay-phi-thuy-ngoc-bich',
    },
  ],
};

const BACKEND_API = process.env.INTERNAL_API_URL || process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:4088/api/v1';

export async function GET() {
  try {
    const res = await fetch(`${BACKEND_API}/cms/featured-collection`, {
      cache: 'no-store',
    });
    if (!res.ok) {
      return NextResponse.json(DEFAULT_FEATURED_COLLECTION);
    }
    const data = await res.json();
    if (data?.data && Object.keys(data.data).length > 0) {
      return NextResponse.json(data.data);
    }
    return NextResponse.json(DEFAULT_FEATURED_COLLECTION);
  } catch {
    return NextResponse.json(DEFAULT_FEATURED_COLLECTION);
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const res = await fetch(`${BACKEND_API}/cms/featured-collection`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    if (!res.ok) {
      return NextResponse.json({ success: false, message: 'Lỗi cập nhật cấu hình phía máy chủ.' }, { status: 500 });
    }
    const data = await res.json();
    return NextResponse.json(data);
  } catch (err: any) {
    return NextResponse.json({ success: false, message: err.message || 'Lỗi kết nối máy chủ.' }, { status: 500 });
  }
}
