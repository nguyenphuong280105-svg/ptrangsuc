import type { Metadata } from 'next';
import { cookies } from 'next/headers';
import './globals.css';
import { EditModeToolbar } from '../components/EditModeToolbar';
import { FloatingContactWidget } from '../components/FloatingContactWidget';

export const metadata: Metadata = {
  title: 'ptrangsuc – Trang Sức Đá Tự Nhiên Handmade & Chế Tác Thủ Công',
  description:
    'ptrangsuc – Trang sức đá quý thiên nhiên, vòng tay, dây chuyền, nhẫn và bông tai chế tác thủ công tinh hoa. Khám phá vẻ đẹp thuần khiết của đá tự nhiên.',
  keywords: [
    'ptrangsuc',
    'trang sức đá tự nhiên',
    'trang sức thủ công',
    'vòng tay handmade',
    'bạc 925',
    'ngọc bích',
    'thạch anh',
    'thiết kế 3D',
  ],
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const apiUrl = process.env.ADMIN_AUTH_API_URL || 'http://localhost:4089/api/v1';
  const adminUrl = process.env.ADMIN_URL || 'http://localhost:3089/admin';
  return renderLayout(children, apiUrl, adminUrl);
}

async function renderLayout(children: React.ReactNode, apiUrl: string, adminUrl: string) {
  const cookieStore = await cookies();
  const sessionCookie = cookieStore.get('pts_admin_session')?.value;
  const csrfToken = cookieStore.get('pts_admin_csrf')?.value;
  let admin: { fullName: string; role: string } | null = null;

  if (sessionCookie) {
    try {
      const response = await fetch(`${apiUrl}/admin/session`, {
        headers: { cookie: `pts_admin_session=${encodeURIComponent(sessionCookie)}` },
        cache: 'no-store',
      });
      if (response.ok) {
        const payload = await response.json();
        admin = payload?.data || null;
      }
    } catch (error) {
      console.error('Không thể xác minh phiên quản trị cho thanh công cụ cửa hàng:', error);
    }
  }

  return (
    <html lang="vi">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Be+Vietnam+Pro:wght@400;500;600;700&family=Playfair+Display:ital,wght@0,600;0,700;1,600&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-screen bg-[#F5F0E8] text-[#2A2820] flex flex-col justify-between selection:bg-[#B8965A] selection:text-[#FFFFFF] font-sans antialiased">
        {admin && csrfToken && (
          <EditModeToolbar
            adminName={admin.fullName}
            adminUrl={adminUrl}
            apiUrl={apiUrl}
            csrfToken={csrfToken}
          />
        )}
        {children}
        <FloatingContactWidget />
      </body>
    </html>
  );
}
