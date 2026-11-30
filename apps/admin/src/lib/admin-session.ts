import { cookies } from 'next/headers';

export interface AdminIdentity {
  id: string;
  email: string;
  username: string;
  fullName: string;
  role: 'super_admin' | 'admin' | 'staff';
  mustChangePassword?: boolean;
}

const adminAuthApiUrl = process.env.ADMIN_AUTH_API_URL || 'http://127.0.0.1:4088/api/v1';

export async function getAdminSession(): Promise<AdminIdentity | null> {
  const sessionCookie = (await cookies()).get('pts_admin_session')?.value;
  if (!sessionCookie) return null;

  const response = await fetch(`${adminAuthApiUrl}/admin/session`, {
    headers: { cookie: `pts_admin_session=${encodeURIComponent(sessionCookie)}` },
    cache: 'no-store',
  });
  if (response.status === 401) return null;
  if (!response.ok) {
    throw new Error(`Dịch vụ xác thực quản trị trả về mã ${response.status}.`);
  }

  const payload = await response.json();
  const admin = payload?.data;
  if (
    typeof admin?.id !== 'string' ||
    typeof admin?.email !== 'string' ||
    typeof admin?.username !== 'string' ||
    typeof admin?.fullName !== 'string' ||
    (admin?.role !== 'super_admin' && admin?.role !== 'admin' && admin?.role !== 'staff')
  ) {
    throw new Error('Dịch vụ xác thực quản trị trả về thông tin phiên không hợp lệ.');
  }
  return {
    id: admin.id,
    email: admin.email,
    username: admin.username,
    fullName: admin.fullName,
    role: admin.role,
    mustChangePassword: Boolean(admin.mustChangePassword ?? admin.must_change_password),
  };
}
