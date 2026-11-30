import { IsEmail, IsNotEmpty, IsOptional, IsString, MinLength, Matches, IsBoolean } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class RegisterDto {
  @ApiProperty({ example: 'khachhang@ptrangsuc.vn', description: 'Địa chỉ email người dùng' })
  @IsEmail({}, { message: 'Địa chỉ email không đúng định dạng' })
  email: string;

  @ApiProperty({ example: 'PTrangSuc@2026', description: 'Mật khẩu tối thiểu 8 ký tự, có chữ và số' })
  @IsString({ message: 'Mật khẩu phải là chuỗi ký tự' })
  @MinLength(8, { message: 'Mật khẩu phải có độ dài tối thiểu 8 ký tự' })
  @Matches(/^(?=.*[a-zA-Z])(?=.*[0-9])/, { message: 'Mật khẩu phải chứa ít nhất một chữ cái và một chữ số' })
  password: string;

  @ApiProperty({ example: 'PTrangSuc@2026', description: 'Xác nhận lại mật khẩu' })
  @IsString()
  @IsNotEmpty({ message: 'Vui lòng xác nhận mật khẩu' })
  confirmPassword: string;

  @ApiProperty({ example: 'Nguyễn An Nhiên', description: 'Họ và tên khách hàng' })
  @IsString()
  @IsNotEmpty({ message: 'Họ và tên không được để trống' })
  fullName: string;

  @ApiProperty({ example: '0988776655', required: false, description: 'Số điện thoại liên lạc' })
  @IsOptional()
  @IsString()
  phone?: string;

  @ApiProperty({ example: 1996, required: false, description: 'Năm sinh (tùy chọn để tính mệnh phong thủy)' })
  @IsOptional()
  birthYear?: number;

  @ApiProperty({ example: true, description: 'Đồng ý với Điều khoản dịch vụ và Chính sách bảo mật' })
  @IsBoolean({ message: 'Bạn cần đồng ý với Điều khoản dịch vụ' })
  termsAccepted: boolean;

  @ApiProperty({ example: true, required: false, description: 'Nhận thông tin ưu đãi qua email' })
  @IsOptional()
  @IsBoolean()
  marketingOptIn?: boolean;
}

export class LoginDto {
  @ApiProperty({ example: 'admin@ptrangsuc.vn', description: 'Email tài khoản' })
  @IsEmail({}, { message: 'Địa chỉ email không đúng định dạng' })
  email: string;

  @ApiProperty({ example: 'PTrangSuc@SuperAdmin2026!', description: 'Mật khẩu' })
  @IsString()
  @IsNotEmpty({ message: 'Mật khẩu không được để trống' })
  password: string;

  @ApiProperty({ example: true, required: false, description: 'Ghi nhớ đăng nhập (30 ngày)' })
  @IsOptional()
  @IsBoolean()
  rememberMe?: boolean;
}

export class ForgotPasswordDto {
  @ApiProperty({ example: 'khachhang@ptrangsuc.vn', description: 'Email cần đặt lại mật khẩu' })
  @IsEmail({}, { message: 'Địa chỉ email không đúng định dạng' })
  email: string;
}

export class ResetPasswordDto {
  @ApiProperty({ description: 'Mã xác thực token đặt lại mật khẩu' })
  @IsString()
  @IsNotEmpty({ message: 'Mã token không được để trống' })
  token: string;

  @ApiProperty({ example: 'MatKhauMoi@2026', description: 'Mật khẩu mới' })
  @IsString()
  @MinLength(8, { message: 'Mật khẩu mới phải có tối thiểu 8 ký tự' })
  @Matches(/^(?=.*[a-zA-Z])(?=.*[0-9])/, { message: 'Mật khẩu phải chứa ít nhất chữ cái và số' })
  password: string;

  @ApiProperty({ example: 'MatKhauMoi@2026', description: 'Xác nhận lại mật khẩu mới' })
  @IsString()
  @IsNotEmpty({ message: 'Vui lòng xác nhận mật khẩu mới' })
  confirmPassword: string;
}

export class VerifyEmailDto {
  @ApiProperty({ description: 'Mã xác thực email' })
  @IsString()
  @IsNotEmpty({ message: 'Token xác thực không được để trống' })
  token: string;
}

export class ChangePasswordDto {
  @ApiProperty({ description: 'Mật khẩu hiện tại' })
  @IsString()
  @IsNotEmpty({ message: 'Mật khẩu hiện tại không được để trống' })
  currentPassword: string;

  @ApiProperty({ description: 'Mật khẩu mới' })
  @IsString()
  @MinLength(8, { message: 'Mật khẩu mới phải có tối thiểu 8 ký tự' })
  @Matches(/^(?=.*[a-zA-Z])(?=.*[0-9])/, { message: 'Mật khẩu phải chứa ít nhất chữ cái và số' })
  newPassword: string;

  @ApiProperty({ description: 'Xác nhận mật khẩu mới' })
  @IsString()
  @IsNotEmpty({ message: 'Xác nhận mật khẩu mới không được để trống' })
  confirmPassword: string;
}

export class GoogleAuthDto {
  @ApiProperty({ description: 'Google ID Token / Credential từ Google Identity Services' })
  @IsString()
  @IsNotEmpty({ message: 'ID Token từ Google không được để trống' })
  idToken: string;
}

export class RefreshTokenDto {
  @ApiProperty({ required: false, description: 'Refresh token (nếu không dùng HttpOnly cookie)' })
  @IsOptional()
  @IsString()
  refreshToken?: string;
}
