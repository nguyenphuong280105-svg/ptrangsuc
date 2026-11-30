import {
  Injectable,
  UnauthorizedException,
  ForbiddenException,
  BadRequestException,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import { createHmac, randomBytes, randomUUID, timingSafeEqual } from 'node:crypto';
import * as bcrypt from 'bcrypt';
import { AdminRole, AdminSessionPayload } from './admin-auth.constants';
import { PrismaService } from '../prisma/prisma.service';

const LOCK_DURATION_MS = 15 * 60 * 1000;
const IP_WINDOW_MS = 15 * 60 * 1000;
const MAX_FAILED_ATTEMPTS = 5;
const DUMMY_PASSWORD_HASH = '$2b$12$4TUPApUiSJEuwTW9/jAuuO6FBTlqt26VM6by7X5rN/36Bw4A2gWqK';

@Injectable()
export class AdminAuthService {
  constructor(private readonly prisma: PrismaService) {}

  private get sessionSecret() {
    const secret = process.env.ADMIN_SESSION_SECRET;
    if (!secret || Buffer.byteLength(secret, 'utf8') < 32) {
      throw new Error('ADMIN_SESSION_SECRET phải được cấu hình với ít nhất 32 byte ngẫu nhiên.');
    }
    return secret;
  }

  async login(
    identifierInput: unknown,
    passwordInput: unknown,
    ipAddress: string,
    rememberMe: boolean,
  ) {
    void this.sessionSecret;
    const identifier = String(identifierInput || '').trim().toLowerCase().slice(0, 255);
    const password = typeof passwordInput === 'string' ? passwordInput : '';
    let account = identifier
      ? await this.prisma.adminUser.findFirst({
          where: { OR: [{ email: identifier }, { username: identifier }] },
        })
      : null;
    const now = new Date();
    if (account?.lockedUntil && account.lockedUntil <= now) {
      account = await this.prisma.adminUser.update({
        where: { id: account.id },
        data: { failedLoginAttempts: 0, lockedUntil: null },
      });
    }
    const locked = Boolean(account?.lockedUntil && account.lockedUntil > now);
    const recentIpFailures = await this.prisma.adminLoginAttempt.count({
      where: {
        ipAddress,
        success: false,
        createdAt: { gte: new Date(now.getTime() - IP_WINDOW_MS) },
      },
    });

    if (locked || recentIpFailures >= MAX_FAILED_ATTEMPTS) {
      await this.recordAttempt(account?.id, identifier || 'trống', ipAddress, false);
      if (locked) throw new ForbiddenException('Tài khoản đã bị khóa tạm thời, vui lòng thử lại sau 15 phút');
      throw new HttpException('Quá nhiều lần đăng nhập không thành công. Vui lòng thử lại sau 15 phút.', HttpStatus.TOO_MANY_REQUESTS);
    }

    const passwordMatches = await bcrypt.compare(password, account?.passwordHash || DUMMY_PASSWORD_HASH);
    const success = Boolean(account?.isActive && passwordMatches);

    if (!success || !account) {
      await this.recordAttempt(account?.id, identifier || 'trống', ipAddress, false);
      if (account) {
        const updatedAccount = await this.prisma.adminUser.update({
          where: { id: account.id },
          data: { failedLoginAttempts: { increment: 1 } },
        });
        if (updatedAccount.failedLoginAttempts >= MAX_FAILED_ATTEMPTS) {
          await this.prisma.adminUser.update({
            where: { id: account.id },
            data: { lockedUntil: new Date(now.getTime() + LOCK_DURATION_MS) },
          });
          throw new ForbiddenException('Tài khoản đã bị khóa tạm thời, vui lòng thử lại sau 15 phút');
        }
      }
      throw new UnauthorizedException('Tên đăng nhập hoặc mật khẩu không đúng');
    }

    const signedIn = await this.prisma.adminUser.update({
      where: { id: account.id },
      data: { failedLoginAttempts: 0, lockedUntil: null, lastLoginAt: now },
      select: { id: true, email: true, username: true, fullName: true, role: true },
    });
    await this.recordAttempt(account.id, identifier || 'trống', ipAddress, true);
    const expiresInSeconds = rememberMe ? 30 * 24 * 60 * 60 : 8 * 60 * 60;
    const payload: AdminSessionPayload = {
      ...signedIn,
      role: signedIn.role as AdminRole,
      jti: randomUUID(),
      iat: Math.floor(now.getTime() / 1000),
      exp: Math.floor(now.getTime() / 1000) + expiresInSeconds,
    };
    await this.prisma.adminSession.create({
      data: {
        id: payload.jti,
        adminUserId: payload.id,
        expiresAt: new Date(payload.exp * 1000),
      },
    });
    const csrfToken = randomBytes(32).toString('base64url');

    return {
      token: this.signSession(payload),
      csrfToken,
      maxAge: expiresInSeconds,
      admin: { id: payload.id, email: payload.email, username: payload.username, fullName: payload.fullName, role: payload.role },
    };
  }

  async validateSession(token: string): Promise<AdminSessionPayload | null> {
    const payload = this.verifySession(token);
    if (!payload) return null;
    const admin = await this.prisma.adminUser.findUnique({
      where: { id: payload.id },
      select: { id: true, email: true, username: true, fullName: true, role: true, isActive: true },
    });
    if (!admin?.isActive) return null;
    const activeSession = await this.prisma.adminSession.findFirst({
      where: {
        id: payload.jti,
        adminUserId: admin.id,
        revokedAt: null,
        expiresAt: { gt: new Date() },
      },
    });
    if (!activeSession) return null;
    return { ...payload, ...admin, role: admin.role as AdminRole };
  }

  async logout(sessionId: string) {
    await this.prisma.adminSession.updateMany({
      where: { id: sessionId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }

  async changePassword(adminId: string, sessionId: string, currentPassword: string, nextPassword: string) {
    if (nextPassword.length < 12) {
      throw new BadRequestException('Mật khẩu mới phải có ít nhất 12 ký tự.');
    }
    const admin = await this.prisma.adminUser.findUnique({ where: { id: adminId } });
    if (!admin || !(await bcrypt.compare(currentPassword, admin.passwordHash))) {
      throw new UnauthorizedException('Mật khẩu hiện tại không đúng.');
    }
    await this.prisma.adminUser.update({
      where: { id: adminId },
      data: { passwordHash: await bcrypt.hash(nextPassword, 12) },
    });
    await this.prisma.adminSession.updateMany({
      where: { adminUserId: adminId, id: { not: sessionId }, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }

  verifyCsrf(cookieToken: string | undefined, headerToken: string | undefined) {
    if (!cookieToken || !headerToken || cookieToken.length !== headerToken.length) {
      throw new ForbiddenException('Yêu cầu không hợp lệ. Vui lòng tải lại trang.');
    }
    const expected = Buffer.from(cookieToken);
    const actual = Buffer.from(headerToken);
    if (!timingSafeEqual(expected, actual)) {
      throw new ForbiddenException('Yêu cầu không hợp lệ. Vui lòng tải lại trang.');
    }
  }

  private signSession(payload: AdminSessionPayload) {
    const encoded = Buffer.from(JSON.stringify(payload)).toString('base64url');
    const signature = createHmac('sha256', this.sessionSecret).update(encoded).digest('base64url');
    return `${encoded}.${signature}`;
  }

  private verifySession(token: string): AdminSessionPayload | null {
    const [encoded, signature] = token.split('.');
    if (!encoded || !signature) return null;
    const expected = createHmac('sha256', this.sessionSecret).update(encoded).digest();
    let received: Buffer;
    try {
      received = Buffer.from(signature, 'base64url');
    } catch {
      return null;
    }
    if (received.length !== expected.length || !timingSafeEqual(received, expected)) return null;
    try {
      const payload = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as AdminSessionPayload;
      return payload.exp > Math.floor(Date.now() / 1000) ? payload : null;
    } catch {
      return null;
    }
  }

  private async recordAttempt(adminUserId: string | undefined, identifier: string, ipAddress: string, success: boolean) {
    await this.prisma.adminLoginAttempt.create({
      data: { adminUserId, identifier, ipAddress, success },
    });
  }
}
