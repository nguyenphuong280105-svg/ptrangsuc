import {
  Body,
  Controller,
  Get,
  HttpCode,
  ForbiddenException,
  Post,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Request, Response } from 'express';
import {
  ADMIN_CSRF_COOKIE,
  ADMIN_SESSION_COOKIE,
} from './admin-auth.constants';
import { AdminAuthService } from './admin-auth.service';
import { AdminRequest, AdminSessionGuard } from './admin-session.guard';

const isProduction = () => process.env.NODE_ENV === 'production';
const cookieOptions = () => ({
  httpOnly: true,
  secure: isProduction(),
  sameSite: 'lax' as const,
  path: '/',
});

@ApiTags('Admin Authentication')
@Controller('admin')
export class AdminAuthController {
  constructor(private readonly auth: AdminAuthService) {}

  @Post('login')
  @HttpCode(200)
  @ApiOperation({ summary: 'Đăng nhập trang quản trị' })
  async login(
    @Body() body: { identifier?: string; password?: string; rememberMe?: boolean },
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ) {
    const origin = request.headers.origin;
    const allowedOrigins = (process.env.CORS_ORIGINS || 'http://localhost:3088,http://localhost:3089,http://127.0.0.1:3088,http://127.0.0.1:3089')
      .split(',').map((item) => item.trim()).filter(Boolean);
    if (origin && !allowedOrigins.includes(origin)) {
      throw new ForbiddenException('Nguồn yêu cầu không được phép.');
    }
    const result = await this.auth.login(
      body?.identifier,
      body?.password,
      request.ip || request.socket.remoteAddress || 'unknown',
      Boolean(body?.rememberMe),
    );
    response.cookie(ADMIN_SESSION_COOKIE, result.token, {
      ...cookieOptions(),
      maxAge: result.maxAge * 1000,
    });
    response.cookie(ADMIN_CSRF_COOKIE, result.csrfToken, {
      ...cookieOptions(),
      httpOnly: false,
      maxAge: result.maxAge * 1000,
    });
    return { data: result.admin };
  }

  @Get('session')
  @UseGuards(AdminSessionGuard)
  @ApiOperation({ summary: 'Xác minh phiên quản trị' })
  getSession(@Req() request: AdminRequest) {
    const { id, email, username, fullName, role } = request.adminUser;
    return { data: { id, email, username, fullName, role } };
  }

  @Post('logout')
  @HttpCode(200)
  @UseGuards(AdminSessionGuard)
  @ApiOperation({ summary: 'Đăng xuất quản trị' })
  async logout(
    @Req() request: AdminRequest,
    @Res({ passthrough: true }) response: Response,
  ) {
    await this.auth.logout(request.adminSessionId);
    response.clearCookie(ADMIN_SESSION_COOKIE, cookieOptions());
    response.clearCookie(ADMIN_CSRF_COOKIE, { ...cookieOptions(), httpOnly: false });
    return { data: { message: 'Đã đăng xuất.' } };
  }

  @Post('change-password')
  @HttpCode(200)
  @UseGuards(AdminSessionGuard)
  @ApiOperation({ summary: 'Đổi mật khẩu quản trị' })
  async changePassword(
    @Req() request: AdminRequest,
    @Body() body: { currentPassword?: string; newPassword?: string },
  ) {
    await this.auth.changePassword(
      request.adminUser.id,
      request.adminSessionId,
      String(body?.currentPassword || ''),
      String(body?.newPassword || ''),
    );
    return { data: { message: 'Đã đổi mật khẩu thành công.' } };
  }
}
