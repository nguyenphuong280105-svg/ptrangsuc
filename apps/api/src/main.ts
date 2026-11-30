import { config } from 'dotenv';
import { resolve } from 'node:path';
config({ path: resolve(__dirname, '../../../.env') });

const COMMON_WEAK_PASSWORDS = new Set([
  'admin123',
  'admin123@',
  'password',
  '123456',
  'admin',
  '12345678',
  '123456789',
  'qwerty',
  'password123',
  'admin@123',
  'pass123',
  'ptrangsuc',
  'ptrangsuc123',
  'root',
  'root123',
  '<mật-khẩu-mới-mạnh-từ-12-ký-tự>',
]);

function checkAdminSecurityStartup() {
  const isProd = process.env.NODE_ENV === 'production';
  const username = String(process.env.ADMIN_USERNAME || '').trim();
  const password = String(process.env.ADMIN_PASSWORD || '');

  if (isProd) {
    const isUsernameAdmin = username.toLowerCase() === 'admin';
    const isPasswordShort = password.length < 12;
    const isPasswordCommon = COMMON_WEAK_PASSWORDS.has(password.toLowerCase().trim());

    if (isUsernameAdmin || isPasswordShort || isPasswordCommon || !username || !password) {
      const reasons: string[] = [];
      if (!username) {
        reasons.push('Thiếu biến môi trường ADMIN_USERNAME.');
      } else if (isUsernameAdmin) {
        reasons.push('Tên đăng nhập quản trị không được là "admin" (dễ bị tấn công dò quét brute-force).');
      }

      if (!password) {
        reasons.push('Thiếu biến môi trường ADMIN_PASSWORD.');
      } else {
        if (isPasswordShort) {
          reasons.push(`Mật khẩu ADMIN_PASSWORD quá ngắn (${password.length} ký tự). Yêu cầu tối thiểu 12 ký tự.`);
        }
        if (isPasswordCommon) {
          reasons.push('Mật khẩu ADMIN_PASSWORD nằm trong danh sách mật khẩu yếu phổ biến (admin123, admin123@, password, 123456...).');
        }
      }

      const banner = [
        '================================================================================',
        '❌ [LỖI BẢO MẬT KHỞI ĐỘNG - PRODUCTION]',
        'HỆ THỐNG TỪ CHỐI KHỞI CHẠY VÌ THIẾT LẬP TÀI KHOẢN QUẢN TRỊ KHÔNG AN TOÀN!',
        '--------------------------------------------------------------------------------',
        ...reasons.map((r) => `  ● ${r}`),
        '--------------------------------------------------------------------------------',
        'Vui lòng cấu hình lại biến môi trường trong tệp .env:',
        '  1. ADMIN_USERNAME: Tên đăng nhập riêng biệt, không được đặt là "admin".',
        '  2. ADMIN_PASSWORD: Mật khẩu mạnh, tối thiểu 12 ký tự, không được nằm trong danh sách mật khẩu yếu.',
        '================================================================================',
      ].join('\n');

      console.error(banner);
      throw new Error(`[LỖI BẢO MẬT KHỞI ĐỘNG PRODUCTION] ${reasons.join(' ')}`);
    }
  }
}

checkAdminSecurityStartup();

import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { ValidationPipe, Logger } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { TransformInterceptor } from './common/interceptors/transform.interceptor';
import { HttpExceptionFilter } from './common/filters/http-exception.filter';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const logger = new Logger('ZenoraBootstrap');

  app.use((_request, response, next) => {
    response.setHeader('X-Frame-Options', 'DENY');
    response.setHeader('X-Content-Type-Options', 'nosniff');
    response.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  // Prefix: /api/v1
  app.setGlobalPrefix('api/v1');

  const allowedOrigins = (process.env.CORS_ORIGINS || 'http://localhost:3088,http://localhost:3089,http://127.0.0.1:3088,http://127.0.0.1:3089,http://localhost:3000,http://localhost:3001')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

  app.enableCors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin)) {
        callback(null, true);
        return;
      }

      callback(new Error(`Origin ${origin} is not allowed by CORS`));
    },
    credentials: true,
  });

  // Global Interceptor and Exception Filter
  app.useGlobalInterceptors(new TransformInterceptor());
  app.useGlobalFilters(new HttpExceptionFilter());

  // Global Validation Pipe
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: false,
    }),
  );

  // Swagger OpenAPI Documentation
  const config = new DocumentBuilder()
    .setTitle('ZENORA API – Handmade Feng Shui E-commerce')
    .setDescription(
      'Hệ thống API RESTful của ZENORA: Quản lý đá tự nhiên phong thủy, danh mục sản phẩm, tính giá 3D Customizer, gợi ý ngũ hành AI và quản lý vòng đời đơn hàng.',
    )
    .setVersion('1.0')
    .addBearerAuth()
    .build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('docs', app, document);

  const port = process.env.ADMIN_API_PORT || process.env.PORT || 4088;
  await app.listen(port);
  logger.log(`🌿 PTrangSuc Backend API running on: http://localhost:${port}/api/v1`);
  logger.log(`📖 Swagger API Docs accessible at: http://localhost:${port}/docs`);
}

bootstrap();
