import {
  Injectable,
  UnauthorizedException,
  ConflictException,
  BadRequestException,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import {
  RegisterDto,
  LoginDto,
  ForgotPasswordDto,
  ResetPasswordDto,
  VerifyEmailDto,
  ChangePasswordDto,
  GoogleAuthDto,
} from './dto/auth.dto';
import * as bcrypt from 'bcrypt';
import * as crypto from 'crypto';
import { FengShuiElement, UserRole } from '@ptrangsuc/shared-types';

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(private prisma: PrismaService) {}

  // Hash helper using SHA-256 for tokens
  private hashToken(token: string): string {
    return crypto.createHash('sha256').update(token).digest('hex');
  }

  // Calculate Feng Shui Element (Ngũ Hành) from Birth Year (Can Chi / Nạp Âm)
  public calculateFengShuiElement(birthYear?: number): FengShuiElement | null {
    if (!birthYear) return null;
    const canValue = [4, 5, 1, 2, 3, 4, 5, 1, 2, 3];
    const chiValue = [0, 0, 1, 1, 2, 2, 0, 0, 1, 1, 2, 2];

    const canIndex = (birthYear + 6) % 10;
    const chiIndex = (birthYear + 8) % 12;

    const canScore = canValue[canIndex] || 1;
    const chiScore = chiValue[chiIndex] || 0;

    let total = canScore + chiScore;
    if (total > 5) total -= 5;

    switch (total) {
      case 1:
        return FengShuiElement.METAL; // Kim
      case 2:
        return FengShuiElement.WATER; // Thủy
      case 3:
        return FengShuiElement.FIRE;  // Hỏa
      case 4:
        return FengShuiElement.EARTH; // Thổ
      case 5:
        return FengShuiElement.WOOD;  // Mộc
      default:
        return FengShuiElement.WOOD;
    }
  }

  // Generate pair of Access Token + Refresh Token
  private async generateTokens(userId: string, email: string, roles: string[], rememberMe = false) {
    const payload = {
      sub: userId,
      email,
      roles,
      iat: Math.floor(Date.now() / 1000),
      exp: Math.floor(Date.now() / 1000) + 15 * 60, // 15 mins
    };

    // Base64URL JWT signed for development
    const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
    const body = Buffer.from(JSON.stringify(payload)).toString('base64url');
    const secret = process.env.JWT_ACCESS_SECRET || 'ptrangsuc_jwt_access_secret_key_minimum_32_characters_long';
    const signature = crypto.createHmac('sha256', secret).update(`${header}.${body}`).digest('base64url');
    const accessToken = `${header}.${body}.${signature}`;

    // Refresh token is a secure random string
    const rawRefreshToken = crypto.randomBytes(40).toString('hex');
    const refreshHash = this.hashToken(rawRefreshToken);
    const refreshDays = rememberMe ? 30 : 7;
    const expiresAt = new Date(Date.now() + refreshDays * 24 * 60 * 60 * 1000);

    // Save refresh token hash in DB
    try {
      await this.prisma.refreshToken.create({
        data: {
          userId,
          tokenHash: refreshHash,
          expiresAt,
        },
      });
    } catch (e) {
      this.logger.warn(`Could not save refresh token to DB: ${e.message}`);
    }

    return {
      accessToken,
      refreshToken: rawRefreshToken,
      expiresIn: 15 * 60,
    };
  }

  // 1. REGISTER
  async register(dto: RegisterDto) {
    if (dto.password !== dto.confirmPassword) {
      throw new BadRequestException('Xác nhận mật khẩu không khớp');
    }

    const email = dto.email.toLowerCase().trim();

    const existing = await this.prisma.user.findUnique({
      where: { email },
    });
    if (existing) {
      throw new ConflictException('Email này đã được sử dụng. Vui lòng đăng nhập hoặc dùng email khác.');
    }

    const passwordHash = await bcrypt.hash(dto.password, 12);
    const element = this.calculateFengShuiElement(dto.birthYear);

    const customerRole = await this.prisma.role.findUnique({
      where: { code: 'CUSTOMER' },
    });

    const user = await this.prisma.user.create({
      data: {
        email,
        passwordHash,
        fullName: dto.fullName.trim(),
        phone: dto.phone?.trim() || null,
        birthYear: dto.birthYear || null,
        element: element as any,
        roles: customerRole
          ? {
              create: [{ roleId: customerRole.id }],
            }
          : undefined,
      },
      include: {
        roles: { include: { role: true } },
      },
    });

    // Create Email Verification Token
    const rawVerifyToken = crypto.randomBytes(32).toString('hex');
    try {
      await this.prisma.emailVerificationToken.create({
        data: {
          userId: user.id,
          tokenHash: this.hashToken(rawVerifyToken),
          expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000), // 24 hours
        },
      });
      this.logger.log(`[EMAIL DEV] Link xác thực email cho ${user.email}: http://localhost:3088/account/verify-email?token=${rawVerifyToken}`);
    } catch (e) { }

    const roles = user.roles.map((r) => r.role.code);
    const tokens = await this.generateTokens(user.id, user.email, roles);

    return {
      user: {
        id: user.id,
        email: user.email,
        fullName: user.fullName,
        element: user.element,
        roles,
        mustChangePassword: user.mustChangePassword,
      },
      ...tokens,
      message: 'Đăng ký tài khoản thành công! Vui lòng kiểm tra email để xác thực.',
    };
  }

  // 2. LOGIN with Rate Limiting & Lockout
  async login(dto: LoginDto, ipAddress: string) {
    const email = dto.email.toLowerCase().trim();

    // Check rate limiting / lockout
    try {
      const fifteenMinutesAgo = new Date(Date.now() - 15 * 60 * 1000);
      const failedAttempts = await this.prisma.loginAttempt.count({
        where: {
          accountKey: email,
          success: false,
          createdAt: { gte: fifteenMinutesAgo },
        },
      });

      if (failedAttempts >= 10) {
        throw new HttpException(
          'Tài khoản tạm thời bị khóa 15 phút do nhập sai mật khẩu quá 10 lần.',
          HttpStatus.TOO_MANY_REQUESTS,
        );
      }
    } catch (err) {
      if (err instanceof HttpException) throw err;
    }

    const user = await this.prisma.user.findUnique({
      where: { email },
      include: {
        roles: { include: { role: true } },
      },
    });

    const isMatch = user ? await bcrypt.compare(dto.password, user.passwordHash) : false;

    // Record login attempt
    try {
      await this.prisma.loginAttempt.create({
        data: {
          accountKey: email,
          ipAddress: ipAddress || '127.0.0.1',
          success: !!isMatch,
        },
      });
    } catch (e) { }

    if (!user || !isMatch) {
      throw new UnauthorizedException('Email hoặc mật khẩu không chính xác.');
    }

    if (user.status === 'BLOCKED') {
      throw new UnauthorizedException('Tài khoản của bạn đã bị khóa. Vui lòng liên hệ ban quản trị.');
    }

    const roles = user.roles.map((r) => r.role.code);
    const tokens = await this.generateTokens(user.id, user.email, roles, !!dto.rememberMe);

    return {
      user: {
        id: user.id,
        email: user.email,
        fullName: user.fullName,
        element: user.element,
        avatarUrl: user.avatarUrl,
        roles,
        mustChangePassword: user.mustChangePassword,
        totpEnabled: user.totpEnabled,
      },
      ...tokens,
      message: 'Đăng nhập thành công',
    };
  }

  // 3. GOOGLE OAUTH LOGIN / SIGNUP
  async googleLogin(dto: GoogleAuthDto) {
    let googleUser: { email: string; sub: string; name: string; picture?: string };

    try {
      // Decode JWT token payload or verify via Google API
      const parts = dto.idToken.split('.');
      if (parts.length === 3) {
        const payloadStr = Buffer.from(parts[1], 'base64').toString('utf8');
        const parsed = JSON.parse(payloadStr);
        googleUser = {
          email: parsed.email.toLowerCase(),
          sub: parsed.sub,
          name: parsed.name || parsed.email.split('@')[0],
          picture: parsed.picture,
        };
      } else {
        throw new Error('Invalid token structure');
      }
    } catch (e) {
      throw new BadRequestException('Xác thực tài khoản Google thất bại.');
    }

    // Check if OAuth account exists
    let user = await this.prisma.user.findFirst({
      where: {
        oauthAccounts: {
          some: {
            provider: 'google',
            providerAccountId: googleUser.sub,
          },
        },
      },
      include: { roles: { include: { role: true } } },
    });

    if (!user) {
      // Check if user with matching email already exists
      user = await this.prisma.user.findUnique({
        where: { email: googleUser.email },
        include: { roles: { include: { role: true } } },
      });

      if (user) {
        // Link Google account to existing user
        await this.prisma.oAuthAccount.create({
          data: {
            userId: user.id,
            provider: 'google',
            providerAccountId: googleUser.sub,
            profileData: googleUser,
          },
        });
        // Auto verify email since Google verified it
        if (!user.emailVerifiedAt) {
          await this.prisma.user.update({
            where: { id: user.id },
            data: { emailVerifiedAt: new Date() },
          });
        }
      } else {
        // Create new Customer account
        const customerRole = await this.prisma.role.findUnique({ where: { code: 'CUSTOMER' } });
        const randomPass = crypto.randomBytes(24).toString('hex');
        const passwordHash = await bcrypt.hash(randomPass, 12);

        user = await this.prisma.user.create({
          data: {
            email: googleUser.email,
            passwordHash,
            fullName: googleUser.name,
            avatarUrl: googleUser.picture || null,
            emailVerifiedAt: new Date(),
            roles: customerRole ? { create: [{ roleId: customerRole.id }] } : undefined,
            oauthAccounts: {
              create: [{
                provider: 'google',
                providerAccountId: googleUser.sub,
                profileData: googleUser,
              }],
            },
          },
          include: { roles: { include: { role: true } } },
        });
      }
    }

    const roles = user.roles.map((r) => r.role.code);
    const tokens = await this.generateTokens(user.id, user.email, roles, true);

    return {
      user: {
        id: user.id,
        email: user.email,
        fullName: user.fullName,
        element: user.element,
        avatarUrl: user.avatarUrl,
        roles,
        mustChangePassword: user.mustChangePassword,
      },
      ...tokens,
      message: 'Đăng nhập với Google thành công!',
    };
  }

  // 4. REFRESH TOKEN ROTATION
  async refreshToken(oldToken: string) {
    if (!oldToken) throw new UnauthorizedException('Thiếu refresh token.');

    const tokenHash = this.hashToken(oldToken);
    const record = await this.prisma.refreshToken.findFirst({
      where: {
        tokenHash,
        revokedAt: null,
        expiresAt: { gt: new Date() },
      },
      include: {
        user: {
          include: {
            roles: { include: { role: true } },
          },
        },
      },
    });

    if (!record || !record.user) {
      throw new UnauthorizedException('Phiên đăng nhập đã hết hạn hoặc không hợp lệ.');
    }

    // Revoke old token
    await this.prisma.refreshToken.update({
      where: { id: record.id },
      data: { revokedAt: new Date() },
    });

    const user = record.user;
    const roles = user.roles.map((r) => r.role.code);
    const tokens = await this.generateTokens(user.id, user.email, roles);

    return {
      user: {
        id: user.id,
        email: user.email,
        fullName: user.fullName,
        roles,
      },
      ...tokens,
    };
  }

  // 5. FORGOT PASSWORD (Generic neutral response)
  async forgotPassword(dto: ForgotPasswordDto) {
    const email = dto.email.toLowerCase().trim();
    const user = await this.prisma.user.findUnique({ where: { email } });

    if (user) {
      const rawToken = crypto.randomBytes(32).toString('hex');
      const tokenHash = this.hashToken(rawToken);
      const expiresAt = new Date(Date.now() + 30 * 60 * 1000); // 30 mins

      await this.prisma.passwordResetToken.create({
        data: {
          userId: user.id,
          tokenHash,
          expiresAt,
        },
      });

      const resetLink = `http://localhost:3088/account/reset-password?token=${rawToken}`;
      this.logger.log(`[EMAIL DEV] Link đặt lại mật khẩu cho ${user.email}: ${resetLink}`);
    }

    return {
      message: 'Nếu địa chỉ email tồn tại trong hệ thống, hướng dẫn đặt lại mật khẩu đã được gửi đến bạn.',
    };
  }

  // 6. RESET PASSWORD
  async resetPassword(dto: ResetPasswordDto) {
    if (dto.password !== dto.confirmPassword) {
      throw new BadRequestException('Xác nhận mật khẩu mới không khớp.');
    }

    const tokenHash = this.hashToken(dto.token);
    const resetRecord = await this.prisma.passwordResetToken.findFirst({
      where: {
        tokenHash,
        usedAt: null,
        expiresAt: { gt: new Date() },
      },
    });

    if (!resetRecord) {
      throw new BadRequestException('Mã xác thực không hợp lệ hoặc đã hết hạn.');
    }

    const passwordHash = await bcrypt.hash(dto.password, 12);

    await this.prisma.$transaction([
      this.prisma.user.update({
        where: { id: resetRecord.userId },
        data: {
          passwordHash,
          mustChangePassword: false,
        },
      }),
      this.prisma.passwordResetToken.update({
        where: { id: resetRecord.id },
        data: { usedAt: new Date() },
      }),
      // Revoke all active sessions on password reset
      this.prisma.refreshToken.updateMany({
        where: { userId: resetRecord.userId, revokedAt: null },
        data: { revokedAt: new Date() },
      }),
    ]);

    return {
      message: 'Mật khẩu đã được cập nhật thành công. Bạn có thể đăng nhập ngay.',
    };
  }

  // 7. VERIFY EMAIL
  async verifyEmail(dto: VerifyEmailDto) {
    const tokenHash = this.hashToken(dto.token);
    const record = await this.prisma.emailVerificationToken.findFirst({
      where: {
        tokenHash,
        expiresAt: { gt: new Date() },
      },
    });

    if (!record) {
      throw new BadRequestException('Mã xác thực không hợp lệ hoặc đã hết hạn.');
    }

    await this.prisma.$transaction([
      this.prisma.user.update({
        where: { id: record.userId },
        data: { emailVerifiedAt: new Date() },
      }),
      this.prisma.emailVerificationToken.delete({
        where: { id: record.id },
      }),
    ]);

    return {
      message: 'Xác thực email thành công! Tài khoản của bạn đã được kích hoạt.',
    };
  }

  // 8. CHANGE PASSWORD (Force change on first login or user request)
  async changePassword(userId: string, dto: ChangePasswordDto) {
    if (dto.newPassword !== dto.confirmPassword) {
      throw new BadRequestException('Xác nhận mật khẩu mới không khớp.');
    }

    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new UnauthorizedException('Người dùng không tồn tại.');

    const isMatch = await bcrypt.compare(dto.currentPassword, user.passwordHash);
    if (!isMatch) {
      throw new BadRequestException('Mật khẩu hiện tại không chính xác.');
    }

    const passwordHash = await bcrypt.hash(dto.newPassword, 12);

    await this.prisma.user.update({
      where: { id: userId },
      data: {
        passwordHash,
        mustChangePassword: false,
      },
    });

    return {
      message: 'Đổi mật khẩu thành công!',
    };
  }

  // 9. LOGOUT
  async logout(userId?: string, refreshToken?: string) {
    if (refreshToken) {
      const tokenHash = this.hashToken(refreshToken);
      await this.prisma.refreshToken.updateMany({
        where: { tokenHash },
        data: { revokedAt: new Date() },
      });
    } else if (userId) {
      await this.prisma.refreshToken.updateMany({
        where: { userId, revokedAt: null },
        data: { revokedAt: new Date() },
      });
    }
    return { message: 'Đăng xuất thành công' };
  }
}
