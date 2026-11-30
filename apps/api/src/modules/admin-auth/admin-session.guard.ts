import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
  ForbiddenException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Request } from 'express';
import { ADMIN_CSRF_COOKIE, ADMIN_ROLE_METADATA, ADMIN_SESSION_COOKIE, AdminRole } from './admin-auth.constants';
import { AdminAuthService } from './admin-auth.service';

export interface AdminRequest extends Request {
  adminUser: { id: string; email: string; username: string; fullName: string; role: AdminRole };
  adminSessionId: string;
}

function getCookie(request: Request, name: string) {
  const cookies = request.headers.cookie?.split(';') || [];
  const value = cookies.find((cookie) => cookie.trim().startsWith(`${name}=`))?.trim().slice(name.length + 1);
  if (!value) return undefined;
  try {
    return decodeURIComponent(value);
  } catch {
    return undefined;
  }
}

@Injectable()
export class AdminSessionGuard implements CanActivate {
  constructor(private readonly auth: AdminAuthService) {}

  async canActivate(context: ExecutionContext) {
    const request = context.switchToHttp().getRequest<AdminRequest>();
    const token = getCookie(request, ADMIN_SESSION_COOKIE);
    const admin = token ? await this.auth.validateSession(token) : null;
    if (!admin) throw new UnauthorizedException('Vui lòng đăng nhập quản trị.');

    if (!['GET', 'HEAD', 'OPTIONS'].includes(request.method.toUpperCase())) {
      const origin = request.headers.origin;
      const allowedOrigins = (process.env.CORS_ORIGINS || 'http://localhost:3088,http://localhost:3089,http://127.0.0.1:3088,http://127.0.0.1:3089')
        .split(',').map((item) => item.trim()).filter(Boolean);
      if (origin && !allowedOrigins.includes(origin)) {
        throw new ForbiddenException('Nguồn yêu cầu không được phép.');
      }
      this.auth.verifyCsrf(getCookie(request, ADMIN_CSRF_COOKIE), request.headers['x-csrf-token'] as string | undefined);
    }

    request.adminUser = admin;
    request.adminSessionId = admin.jti;
    return true;
  }
}

@Injectable()
export class AdminRolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext) {
    const roles = this.reflector.getAllAndOverride<AdminRole[]>(ADMIN_ROLE_METADATA, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (!roles?.length) return true;
    const request = context.switchToHttp().getRequest<AdminRequest>();
    if (request.adminUser && roles.includes(request.adminUser.role)) return true;
    throw new ForbiddenException('Bạn không có quyền truy cập trang này.');
  }
}
