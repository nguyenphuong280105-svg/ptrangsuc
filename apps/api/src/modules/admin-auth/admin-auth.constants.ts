export const ADMIN_ROLE_METADATA = 'admin-roles';
export const ADMIN_SESSION_COOKIE = 'pts_admin_session';
export const ADMIN_CSRF_COOKIE = 'pts_admin_csrf';
export const ADMIN_GENERIC_LOGIN_ERROR = 'Tên đăng nhập hoặc mật khẩu không đúng';
export const ADMIN_LOCKED_LOGIN_ERROR = 'Tài khoản đã bị khóa tạm thời, vui lòng thử lại sau 15 phút';

export type AdminRole = 'super_admin' | 'admin' | 'staff';

export interface AdminSessionPayload {
  id: string;
  email: string;
  username: string;
  fullName: string;
  role: AdminRole;
  jti: string;
  exp: number;
  iat: number;
}
