const fs = require('fs');
const path = require('path');
const nodemailer = require('nodemailer');

const EMAILS_DIR = path.resolve(process.env.EMAIL_PREVIEW_DIR || path.join(__dirname, '../data/emails'));
if (!fs.existsSync(EMAILS_DIR)) {
  fs.mkdirSync(EMAILS_DIR, { recursive: true });
}

/**
 * Định dạng ngày theo chuẩn Việt Nam (DD/MM/YYYY)
 */
function formatVnDate(isoDateString) {
  const d = new Date(isoDateString);
  const day = String(d.getDate()).padStart(2, '0');
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const year = d.getFullYear();
  return `${day}/${month}/${year}`;
}

/**
 * Tạo nội dung HTML cho email gửi mã ưu đãi
 */
function generateVoucherEmailHtml({
  email,
  voucherCode,
  discountValue,
  minOrderValue = 500000,
  expiresAt,
  siteUrl = 'http://localhost:3088',
}) {
  const expiryFormatted = formatVnDate(expiresAt);
  const minOrderFormatted = minOrderValue.toLocaleString('vi-VN') + ' ₫';

  return `<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>PTrangSuc gửi bạn mã ưu đãi dành riêng cho thành viên</title>
  <style>
    body {
      margin: 0;
      padding: 0;
      background-color: #260C0A;
      font-family: "Times New Roman", Times, "Liberation Serif", serif;
      color: #292820;
      -webkit-font-smoothing: antialiased;
    }
    .wrapper {
      width: 100%;
      background-color: #260C0A;
      padding: 30px 12px;
    }
    .container {
      max-width: 600px;
      margin: 0 auto;
      background-color: #FAF8F3;
      border: 1px solid #D9B672;
      box-shadow: 0 10px 30px rgba(0,0,0,0.5);
    }
    .header {
      background-color: #3A1512;
      padding: 32px 24px;
      text-align: center;
      border-bottom: 2px solid #D9B672;
    }
    .brand-title {
      color: #F1E6D0;
      font-size: 32px;
      font-weight: 700;
      margin: 0;
      letter-spacing: 2px;
    }
    .brand-tagline {
      color: #D9B672;
      font-size: 14px;
      text-transform: uppercase;
      letter-spacing: 3px;
      margin-top: 6px;
      font-weight: 500;
    }
    .content {
      padding: 36px 28px;
      background-color: #FAF8F3;
      line-height: 1.65;
      font-size: 16px;
      color: #3A3830;
    }
    .greeting {
      font-size: 18px;
      font-weight: 600;
      color: #3F1713;
      margin-bottom: 16px;
    }
    .voucher-card {
      margin: 28px 0;
      padding: 24px;
      background-color: #F5EBD7;
      border: 2px dashed #D9B672;
      text-align: center;
      border-radius: 2px;
    }
    .voucher-badge {
      display: inline-block;
      background-color: #5B2420;
      color: #F4E9D2;
      font-size: 12px;
      text-transform: uppercase;
      letter-spacing: 2px;
      padding: 4px 14px;
      margin-bottom: 12px;
      font-weight: 600;
    }
    .voucher-code {
      font-size: 30px;
      font-weight: 700;
      color: #5B2420;
      letter-spacing: 4px;
      margin: 8px 0 12px 0;
      font-family: "Courier New", Courier, monospace, serif;
    }
    .voucher-benefit {
      font-size: 20px;
      font-weight: 700;
      color: #8A6420;
      margin-bottom: 8px;
    }
    .voucher-terms {
      font-size: 14px;
      color: #7B5B46;
      margin-top: 10px;
      line-height: 1.5;
    }
    .cta-container {
      text-align: center;
      margin: 32px 0 20px 0;
    }
    .cta-button {
      display: inline-block;
      background-color: #D9B672;
      color: #3A1512 !important;
      text-decoration: none;
      font-weight: 700;
      font-size: 17px;
      padding: 14px 38px;
      border: 1px solid #C4A15D;
      letter-spacing: 1px;
      text-transform: uppercase;
    }
    .footer {
      background-color: #2E100D;
      padding: 24px;
      text-align: center;
      color: #D8C6A6;
      font-size: 13px;
      border-top: 1px solid rgba(217, 182, 114, 0.3);
      line-height: 1.6;
    }
    .hotline {
      color: #EBCB8B;
      font-weight: 700;
      font-size: 15px;
    }
    .unsubscribe {
      margin-top: 12px;
      font-size: 11px;
      color: #A99777;
    }
  </style>
</head>
<body>
  <div class="wrapper">
    <div class="container">
      <!-- Header -->
      <div class="header">
        <h1 class="brand-title">PTrangSuc</h1>
        <div class="brand-tagline">Vàng, Bạc và Ngọc Thủ Công</div>
      </div>

      <!-- Main Body -->
      <div class="content">
        <div class="greeting">Kính gửi Quý khách,</div>
        <p>
          Cảm ơn bạn đã tin tưởng và đăng ký nhận bản tin từ <strong>PTrangSuc</strong>. Chúng tôi rất hân hạnh được đồng hành cùng bạn trên hành trình khám phá tinh hoa kim hoàn thủ công Việt Nam kết hợp phong cách Japanese Zen tối giản và sang trọng.
        </p>
        <p>
          Như một lời tri ân nồng ấm, PTrangSuc trân trọng gửi tặng bạn mã ưu đãi đặc quyền dành riêng cho thành viên mới:
        </p>

        <!-- Voucher Card -->
        <div class="voucher-card">
          <div class="voucher-badge">Đặc Quyền Thành Viên Mới</div>
          <div class="voucher-benefit">GIẢM NGAY ${discountValue}%</div>
          <div class="voucher-code">${voucherCode}</div>
          <div class="voucher-terms">
            <div>• Điều kiện: Áp dụng cho đơn hàng từ <strong>${minOrderFormatted}</strong></div>
            <div>• Thời hạn: Có giá trị trong <strong>30 ngày</strong> (đến hết ngày <strong>${expiryFormatted}</strong>)</div>
            <div>• Sử dụng 01 lần duy nhất trên hệ thống website PTrangSuc</div>
          </div>
        </div>

        <p>
          Mã ưu đãi có thể sử dụng khi đặt mua các dòng sản phẩm nhẫn vàng 18K, dây chuyền Nguyệt Quang, vòng ngọc phỉ thúy, bông tai ngọc trai biển và nhiều tuyệt tác kim hoàn chế tác tinh xảo khác.
        </p>

        <!-- CTA Button -->
        <div class="cta-container">
          <a href="${siteUrl}" class="cta-button" target="_blank">
            Mua sắm ngay
          </a>
        </div>
      </div>

      <!-- Footer -->
      <div class="footer">
        <div><strong>PTrangSuc – Tinh Hoa Kim Hoàn Thủ Công</strong></div>
        <div>Địa chỉ: 12 Nhà Thờ, Hàng Trống, Hoàn Kiếm, Hà Nội</div>
        <div style="margin-top: 6px;">
          Hotline hỗ trợ 24/7: <span class="hotline">0865 586 210</span> · Email: chamsoc@ptrangsuc.vn
        </div>
        <div class="unsubscribe">
          Email này được gửi tự động đến địa chỉ <strong>${email}</strong> do có yêu cầu đăng ký nhận tin từ website. Nếu bạn không thực hiện yêu cầu này, xin vui lòng bỏ qua thư hoặc liên hệ tổng đài để hủy nhận tin.
        </div>
      </div>
    </div>
  </div>
</body>
</html>`;
}

/**
 * Tạo nội dung Plain Text dự phòng
 */
function generateVoucherEmailText({
  email,
  voucherCode,
  discountValue,
  minOrderValue = 500000,
  expiresAt,
  siteUrl = 'http://localhost:3088',
}) {
  const expiryFormatted = formatVnDate(expiresAt);
  const minOrderFormatted = minOrderValue.toLocaleString('vi-VN') + ' ₫';

  return `PTrangSuc – Tinh Hoa Kim Hoàn Thủ Công
=============================================

Kính gửi Quý khách,

Cảm ơn bạn đã đăng ký nhận bản tin từ PTrangSuc.
Chúng tôi trân trọng gửi tặng bạn mã ưu đãi thành viên mới:

MÃ ƯU ĐÃI: ${voucherCode}
ƯU ĐÃI: GIẢM ${discountValue}%
ĐIỀU KIỆN: Đơn hàng từ ${minOrderFormatted}
HẠN DÙNG: Đến hết ngày ${expiryFormatted} (30 ngày)
QUY ĐỊNH: Áp dụng 01 lần cho đơn hàng trên website, không cộng gộp mã khác.

Khám phá bộ sưu tập và mua sắm ngay tại:
${siteUrl}

---------------------------------------------
PTrangSuc · Hotline hỗ trợ 24/7: 0865 586 210
Địa chỉ: 12 Nhà Thờ, Hàng Trống, Hoàn Kiếm, Hà Nội
Nếu bạn không yêu cầu đăng ký nhận thư này, xin vui lòng bỏ qua.`;
}

function parseSender(fromStr) {
  const match = String(fromStr || '').match(/^"?([^"<]+)"?\s*<([^>]+)>$/);
  if (match) {
    return { name: match[1].trim(), email: match[2].trim() };
  }
  return { name: 'PTrangSuc', email: String(fromStr || 'chamsoc@ptrangsuc.vn').trim() };
}

/**
 * Gửi email thông qua Resend, SendGrid, Brevo, SMTP hoặc chế độ Mock an toàn
 */
async function sendVoucherEmail({
  email,
  voucherCode,
  discountValue,
  minOrderValue = 500000,
  expiresAt,
}) {
  const siteUrl = process.env.SITE_URL || 'http://localhost:3088';
  const from = process.env.EMAIL_FROM || 'PTrangSuc <chamsoc@ptrangsuc.vn>';
  const subject = 'PTrangSuc gửi bạn mã ưu đãi dành riêng cho thành viên';
  const sender = parseSender(from);

  const html = generateVoucherEmailHtml({
    email,
    voucherCode,
    discountValue,
    minOrderValue,
    expiresAt,
    siteUrl,
  });

  const text = generateVoucherEmailText({
    email,
    voucherCode,
    discountValue,
    minOrderValue,
    expiresAt,
    siteUrl,
  });

  const emailId = `mail-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const timestamp = new Date().toISOString();

  // 1. Luôn lưu bản ghi xem trước phục vụ kiểm thử và xem trên giao diện web
  const previewPath = path.join(EMAILS_DIR, 'latest.html');
  const specificPath = path.join(EMAILS_DIR, `${emailId}.html`);
  const previewJsonPath = path.join(EMAILS_DIR, 'latest.json');
  fs.writeFileSync(previewPath, html, 'utf8');
  fs.writeFileSync(specificPath, html, 'utf8');

  const emailPayload = {
    emailId,
    email,
    voucherCode,
    discountValue,
    minOrderValue,
    expiresAt,
    timestamp,
    subject,
    from,
  };
  fs.writeFileSync(previewJsonPath, JSON.stringify(emailPayload, null, 2), 'utf8');

  return deliverEmail({
    to: email,
    subject,
    html,
    text,
    emailId,
    previewFileName: emailId,
    metadata: emailPayload,
  });
}

/**
 * Helper gửi email thống nhất qua Resend / SendGrid / Brevo / SMTP (Gmail) / Mock
 */
async function deliverEmail({ to, subject, html, text, emailId, previewFileName, metadata = {} }) {
  const senderEmail = process.env.EMAIL_FROM || process.env.SMTP_USER || 'chamsoc@ptrangsuc.vn';
  const sender = {
    name: 'PTrangSuc',
    email: senderEmail.includes('<') ? senderEmail.match(/<([^>]+)>/)?.[1] || senderEmail : senderEmail,
  };
  const from = senderEmail.includes('<') ? senderEmail : `"${sender.name}" <${sender.email}>`;

  const previewPath = path.join(EMAILS_DIR, `${previewFileName || emailId}.html`);
  fs.writeFileSync(previewPath, html, 'utf8');
  fs.writeFileSync(path.join(EMAILS_DIR, 'latest.html'), html, 'utf8');
  fs.appendFileSync(
    path.join(EMAILS_DIR, 'sent_emails.jsonl'),
    JSON.stringify({ emailId, to, subject, timestamp: new Date().toISOString(), ...metadata }) + '\n',
    'utf8',
  );

  const provider = String(process.env.EMAIL_PROVIDER || '').trim().toLowerCase();
  const apiKey = String(process.env.EMAIL_API_KEY || '').trim();

  // 1. RESEND
  if (provider === 'resend' || process.env.RESEND_API_KEY || (apiKey && apiKey.startsWith('re_'))) {
    const resendKey = process.env.RESEND_API_KEY || apiKey;
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${resendKey}`,
      },
      body: JSON.stringify({ from, to: [to], subject, html, text }),
    });
    if (!res.ok) {
      const errJson = await res.json().catch(() => ({}));
      throw new Error(`Resend API error (${res.status}): ${JSON.stringify(errJson)}`);
    }
    const data = await res.json().catch(() => ({}));
    console.log(`[MAILER] Đã gửi email qua Resend tới ${to} (ID: ${data.id || emailId})`);
    return { success: true, provider: 'resend', id: data.id || emailId };
  }

  // 2. SENDGRID
  if (provider === 'sendgrid' || process.env.SENDGRID_API_KEY || (apiKey && apiKey.startsWith('SG.'))) {
    const sendgridKey = process.env.SENDGRID_API_KEY || apiKey;
    const res = await fetch('https://api.sendgrid.com/v3/mail/send', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${sendgridKey}`,
      },
      body: JSON.stringify({
        personalizations: [{ to: [{ email: to }] }],
        from: { email: sender.email, name: sender.name },
        subject,
        content: [
          { type: 'text/plain', value: text },
          { type: 'text/html', value: html },
        ],
      }),
    });
    if (!res.ok) {
      const errText = await res.text();
      throw new Error(`SendGrid API error (${res.status}): ${errText}`);
    }
    console.log(`[MAILER] Đã gửi email qua SendGrid tới ${to}`);
    return { success: true, provider: 'sendgrid', emailId };
  }

  // 3. BREVO
  if (provider === 'brevo' || process.env.BREVO_API_KEY || (apiKey && apiKey.startsWith('xkeysib-'))) {
    const brevoKey = process.env.BREVO_API_KEY || apiKey;
    const res = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'api-key': brevoKey,
      },
      body: JSON.stringify({
        sender: { name: sender.name, email: sender.email },
        to: [{ email: to }],
        subject,
        htmlContent: html,
        textContent: text,
      }),
    });
    if (!res.ok) {
      const errJson = await res.json().catch(() => ({}));
      throw new Error(`Brevo API error (${res.status}): ${JSON.stringify(errJson)}`);
    }
    const data = await res.json().catch(() => ({}));
    console.log(`[MAILER] Đã gửi email qua Brevo tới ${to} (MessageId: ${data.messageId || emailId})`);
    return { success: true, provider: 'brevo', messageId: data.messageId || emailId };
  }

  // 4. SMTP (NODEMAILER - GMAIL)
  if (provider === 'smtp' || (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS)) {
    if (!process.env.SMTP_HOST || !process.env.SMTP_USER || !process.env.SMTP_PASS) {
      throw new Error('Cấu hình EMAIL_PROVIDER=smtp nhưng thiếu SMTP_HOST, SMTP_USER hoặc SMTP_PASS.');
    }
    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT || 587),
      secure: process.env.SMTP_SECURE === 'true',
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });
    const info = await transporter.sendMail({
      from,
      to,
      subject,
      text,
      html,
    });
    console.log(`[MAILER] Đã gửi email qua SMTP tới ${to} (MessageId: ${info.messageId})`);
    return { success: true, provider: 'smtp', messageId: info.messageId, emailId };
  }

  // 5. FALLBACK MOCK
  console.log(`[MAILER MOCK] Đã lưu email cho ${to} (${subject}). Xem trước tại: ${previewPath}`);
  return { success: true, provider: 'mock_filesystem', emailId, previewPath };
}

/**
 * Tạo nội dung HTML cho email xác nhận thanh toán đơn hàng thành công
 */
function generateOrderConfirmationHtml({ order, transaction, siteUrl = 'http://localhost:3088' }) {
  const customerName = order.shippingAddress?.fullName || order.customerName || 'Quý khách';
  const orderNumber = order.orderNumber || order.id;
  const bankInfo = order.bankInfo || {};
  const items = Array.isArray(order.items) ? order.items : [];
  const totalAmountFormatted = Number(order.totalAmount || 0).toLocaleString('vi-VN') + ' ₫';
  const paidAtFormatted = formatVnDate(order.paidAt || new Date().toISOString()) + ' ' + new Date(order.paidAt || Date.now()).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });

  const itemsHtml = items.map((item) => {
    const itemTotal = (Number(item.unitPrice || 0) * Number(item.quantity || 1)).toLocaleString('vi-VN') + ' ₫';
    return `
      <tr>
        <td style="padding: 12px 0; border-bottom: 1px solid #E5E0D5; font-family: 'Times New Roman', serif;">
          <strong style="color: #292820; font-size: 15px;">${item.productName || item.name || 'Trang sức PTrangSuc'}</strong>
          ${item.wristSizeMm ? `<div style="font-size: 12px; color: #777568;">Cỡ tay: ${item.wristSizeMm / 10} cm</div>` : ''}
          ${item.beadSizeMm ? `<div style="font-size: 12px; color: #777568;">Cỡ hạt: ${item.beadSizeMm} mm</div>` : ''}
          <div style="font-size: 12px; color: #777568;">Số lượng: ${item.quantity || 1}</div>
        </td>
        <td style="padding: 12px 0; border-bottom: 1px solid #E5E0D5; text-align: right; vertical-align: top; font-family: 'Times New Roman', serif; font-weight: 700; color: #4A5240; font-size: 15px;">
          ${itemTotal}
        </td>
      </tr>
    `;
  }).join('');

  return `<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>PTrangSuc - Xác nhận thanh toán thành công đơn hàng #${orderNumber}</title>
  <style>
    body {
      margin: 0;
      padding: 0;
      background-color: #260C0A;
      font-family: "Times New Roman", Times, "Liberation Serif", serif;
      color: #292820;
    }
  </style>
</head>
<body style="margin: 0; padding: 0; background-color: #260C0A; font-family: 'Times New Roman', Times, serif;">
  <div style="width: 100%; background-color: #260C0A; padding: 30px 12px; box-sizing: border-box;">
    <div style="max-width: 600px; margin: 0 auto; background-color: #FAF8F3; border: 1px solid #D9B672; box-shadow: 0 10px 30px rgba(0,0,0,0.5);">
      
      <!-- HEADER -->
      <div style="background-color: #3A1512; padding: 32px 24px; text-align: center; border-bottom: 2px solid #D9B672;">
        <h1 style="color: #F1E6D0; font-size: 32px; font-weight: 700; margin: 0; letter-spacing: 2px;">PTrangSuc</h1>
        <div style="color: #D9B672; font-size: 13px; text-transform: uppercase; letter-spacing: 3px; margin-top: 6px; font-weight: 500;">
          Vàng, Bạc và Ngọc · Chế Tác Thủ Công
        </div>
      </div>

      <!-- MAIN CONTENT -->
      <div style="padding: 32px 28px; line-height: 1.65; font-size: 15px; color: #3A3830;">
        <div style="text-align: center; margin-bottom: 24px;">
          <div style="display: inline-block; background-color: #E8F0E4; border: 1px solid #56624A; color: #34402A; font-size: 14px; font-weight: 700; padding: 6px 16px; border-radius: 20px; text-transform: uppercase; letter-spacing: 1px;">
            ✓ Đã Thanh Toán Thành Công
          </div>
          <h2 style="font-size: 24px; font-weight: 700; color: #3F1713; margin: 16px 0 6px 0;">
            Xác Nhận Đơn Hàng #${orderNumber}
          </h2>
          <p style="font-size: 14px; color: #777568; margin: 0;">
            Thời gian xác nhận: <strong>${paidAtFormatted}</strong>
          </p>
        </div>

        <p style="margin: 0 0 16px 0;">
          Kính chào <strong>${customerName}</strong>,
        </p>
        <p style="margin: 0 0 20px 0;">
          PTrangSuc xin trân trọng thông báo: Hệ thống đã nhận được đầy đủ số tiền thanh toán cho đơn hàng <strong>#${orderNumber}</strong> qua phương thức <strong>Chuyển khoản VietQR (${transaction?.gateway || bankInfo.bankName || 'ngân hàng'})</strong>. Nghệ nhân kim hoàn của PTrangSuc đang tiến hành chuẩn bị vật phẩm, kiểm định đá quý và hoàn thiện đóng gói để giao tới Quý khách trong thời gian sớm nhất.
        </p>

        <!-- TRANSACTION INFO BOX -->
        <div style="background-color: #F5EBD7; border-left: 4px solid #B69A68; padding: 16px 20px; margin-bottom: 24px;">
          <table style="width: 100%; border-collapse: collapse; font-size: 13px;">
            <tr>
              <td style="color: #777568; padding: 4px 0;">Mã giao dịch ngân hàng:</td>
              <td style="text-align: right; font-weight: 700; color: #292820;">${transaction?.referenceCode || transaction?.transactionId || 'Chưa có thông tin'}</td>
            </tr>
            <tr>
              <td style="color: #777568; padding: 4px 0;">Ngân hàng thụ hưởng:</td>
              <td style="text-align: right; font-weight: 700; color: #292820;">${bankInfo.bankName || 'Không có thông tin'}</td>
            </tr>
            <tr>
              <td style="color: #777568; padding: 4px 0;">Số tài khoản thụ hưởng:</td>
              <td style="text-align: right; font-weight: 700; font-family: monospace; color: #4A5240;">${bankInfo.accountNumber || 'Không có thông tin'}</td>
            </tr>
            <tr>
              <td style="color: #777568; padding: 4px 0;">Chủ tài khoản:</td>
              <td style="text-align: right; font-weight: 700; color: #292820;">${bankInfo.accountHolder || 'Không có thông tin'}</td>
            </tr>
            <tr>
              <td style="color: #777568; padding: 4px 0;">Tổng số tiền đã chuyển:</td>
              <td style="text-align: right; font-size: 16px; font-weight: 700; color: #8A261D;">${totalAmountFormatted}</td>
            </tr>
          </table>
        </div>

        <!-- ITEMS TABLE -->
        <h3 style="font-size: 17px; font-weight: 700; color: #3F1713; margin: 24px 0 12px 0; border-bottom: 2px solid #D9B672; padding-bottom: 6px;">
          Chi Tiết Sản Phẩm
        </h3>
        <table style="width: 100%; border-collapse: collapse; margin-bottom: 20px;">
          ${itemsHtml}
          <tr>
            <td style="padding: 10px 0; color: #777568; font-size: 13px;">Phí vận chuyển:</td>
            <td style="padding: 10px 0; text-align: right; font-weight: 700; color: #34402A; font-size: 13px;">Miễn phí toàn quốc</td>
          </tr>
          <tr>
            <td style="padding: 12px 0; border-top: 2px solid #D9B672; font-size: 16px; font-weight: 700; color: #3F1713;">
              Tổng thanh toán:
            </td>
            <td style="padding: 12px 0; border-top: 2px solid #D9B672; text-align: right; font-size: 18px; font-weight: 700; color: #8A261D;">
              ${totalAmountFormatted}
            </td>
          </tr>
        </table>

        <!-- SHIPPING ADDRESS -->
        <div style="background-color: #FFFFFF; border: 1px solid #E5E0D5; padding: 16px 20px; margin-bottom: 24px;">
          <h4 style="margin: 0 0 8px 0; font-size: 15px; font-weight: 700; color: #3F1713;">Địa Chỉ Giao Hàng</h4>
          <div style="font-size: 14px; line-height: 1.5; color: #4A4840;">
            <strong>${order.shippingAddress?.fullName || customerName}</strong> · ${order.shippingAddress?.phone || ''}<br>
            ${order.shippingAddress?.streetAddress || ''}, ${order.shippingAddress?.ward || ''}, ${order.shippingAddress?.district || ''}, ${order.shippingAddress?.city || ''}
            ${order.note ? `<div style="margin-top: 6px; font-style: italic; color: #777568;">Ghi chú: ${order.note}</div>` : ''}
          </div>
        </div>

        <!-- JEWELRY CARE NOTES -->
        <div style="background-color: #FAF4E8; border: 1px solid #D9B672; padding: 16px 20px; margin-bottom: 28px;">
          <h4 style="margin: 0 0 8px 0; font-size: 14px; font-weight: 700; color: #7A5714; text-transform: uppercase; letter-spacing: 1px;">
            ✦ Hướng Dẫn Bảo Quản &amp; Cam Kết Chất Lượng
          </h4>
          <ul style="margin: 0; padding-left: 20px; font-size: 13px; color: #5A5240; line-height: 1.6;">
            <li>Mọi tác phẩm trang sức PTrangSuc đều được đính kèm Thẻ bảo hành và Giấy kiểm định đá quý tự nhiên.</li>
            <li>Tránh tiếp xúc trực tiếp với hóa chất tẩy rửa mạnh, nước hoa hoặc cồn để giữ độ sáng bóng của vàng và ngọc.</li>
            <li>Lau nhẹ bằng khăn mềm khô sau mỗi lần sử dụng; bảo quản trong hộp lót nhung được tặng kèm.</li>
            <li>Miễn phí làm sạch, đánh bóng và đổi size trong vòng 7 ngày kể từ khi nhận hàng.</li>
          </ul>
        </div>

        <div style="text-align: center; margin: 30px 0 10px 0;">
          <a href="${siteUrl}/don-hang/${orderNumber}" style="display: inline-block; background-color: #4A5240; color: #FFFFFF; text-decoration: none; padding: 12px 28px; font-size: 14px; font-weight: 700; border-radius: 2px; letter-spacing: 1px;">
            Theo Dõi Tiến Trình Đơn Hàng →
          </a>
        </div>
      </div>

      <!-- FOOTER -->
      <div style="background-color: #3A1512; padding: 24px 20px; text-align: center; font-size: 13px; color: #DED9CC; border-top: 1px solid #D9B672;">
        <p style="margin: 0 0 6px 0; color: #F1E6D0; font-weight: 700;">
          PTrangSuc · Tinh Hoa Kim Hoàn &amp; Trang Sức Phong Thủy
        </p>
        <p style="margin: 0 0 6px 0;">
          Hotline / Zalo: <strong>0865 586 210</strong> · Email: support@ptrangsuc.vn
        </p>
        <p style="margin: 0; font-size: 11px; color: #9A9588;">
          Hà Nội: Phố Hàng Bạc, Quận Hoàn Kiếm · TP. Hồ Chí Minh: Quận 1
        </p>
      </div>

    </div>
  </div>
</body>
</html>`;
}

/**
 * Tính thời gian dự kiến nhận hàng dựa trên địa chỉ giao
 */
function estimateDeliveryWindow(order) {
  const city = String(order.shippingAddress?.city || '').toLowerCase();
  const isMajorCity =
    city.includes('hà nội') ||
    city.includes('ha noi') ||
    city.includes('hồ chí minh') ||
    city.includes('ho chi minh') ||
    city.includes('tp.hcm') ||
    city.includes('tp hcm');

  const minDays = isMajorCity ? 1 : 2;
  const maxDays = isMajorCity ? 2 : 4;
  const baseMs = order.createdAt ? new Date(order.createdAt).getTime() : Date.now();
  const startDate = formatVnDate(new Date(baseMs + minDays * 86400000).toISOString());
  const endDate = formatVnDate(new Date(baseMs + maxDays * 86400000).toISOString());

  return {
    minDays,
    maxDays,
    label: `${minDays}–${maxDays} ngày làm việc`,
    dateRange: `${startDate} – ${endDate}`,
  };
}

function buildItemsRowsHtml(items = []) {
  return items.map((item) => {
    const itemTotal = (Number(item.unitPrice || 0) * Number(item.quantity || 1)).toLocaleString('vi-VN') + ' ₫';
    return `
      <tr>
        <td style="padding: 12px 0; border-bottom: 1px solid #E5E0D5; font-family: 'Times New Roman', serif;">
          <strong style="color: #292820; font-size: 15px;">${item.productName || item.name || 'Trang sức PTrangSuc'}</strong>
          ${item.wristSizeMm ? `<div style="font-size: 12px; color: #777568;">Cỡ tay: ${item.wristSizeMm / 10} cm</div>` : ''}
          ${item.beadSizeMm ? `<div style="font-size: 12px; color: #777568;">Cỡ hạt: ${item.beadSizeMm} mm</div>` : ''}
          <div style="font-size: 12px; color: #777568;">Số lượng: ${item.quantity || 1}</div>
        </td>
        <td style="padding: 12px 0; border-bottom: 1px solid #E5E0D5; text-align: right; vertical-align: top; font-family: 'Times New Roman', serif; font-weight: 700; color: #4A5240; font-size: 15px;">
          ${itemTotal}
        </td>
      </tr>
    `;
  }).join('');
}

/**
 * Tạo nội dung HTML cho email đặt hàng thành công (kèm dự kiến ngày nhận)
 */
function generateOrderPlacedHtml({ order, siteUrl = 'http://localhost:3088' }) {
  const customerName = order.shippingAddress?.fullName || order.customerName || 'Quý khách';
  const orderNumber = order.orderNumber || order.id;
  const items = Array.isArray(order.items) ? order.items : [];
  const totalAmountFormatted = Number(order.totalAmount || 0).toLocaleString('vi-VN') + ' ₫';
  const createdAtFormatted = formatVnDate(order.createdAt || new Date().toISOString()) + ' ' + new Date(order.createdAt || Date.now()).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
  const paymentLabel = order.paymentMethod === 'BANK_TRANSFER' ? 'Chuyển khoản ngân hàng (VietQR)' : 'Thanh toán khi nhận hàng (COD)';
  const estimate = estimateDeliveryWindow(order);

  return `<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>PTrangSuc - Đặt hàng thành công #${orderNumber}</title>
</head>
<body style="margin: 0; padding: 0; background-color: #260C0A; font-family: 'Times New Roman', Times, serif;">
  <div style="width: 100%; background-color: #260C0A; padding: 30px 12px; box-sizing: border-box;">
    <div style="max-width: 600px; margin: 0 auto; background-color: #FAF8F3; border: 1px solid #D9B672; box-shadow: 0 10px 30px rgba(0,0,0,0.5);">
      <div style="background-color: #3A1512; padding: 32px 24px; text-align: center; border-bottom: 2px solid #D9B672;">
        <h1 style="color: #F1E6D0; font-size: 32px; font-weight: 700; margin: 0; letter-spacing: 2px;">PTrangSuc</h1>
        <div style="color: #D9B672; font-size: 13px; text-transform: uppercase; letter-spacing: 3px; margin-top: 6px; font-weight: 500;">
          Vàng, Bạc và Ngọc · Chế Tác Thủ Công
        </div>
      </div>

      <div style="padding: 32px 28px; line-height: 1.65; font-size: 15px; color: #3A3830;">
        <div style="text-align: center; margin-bottom: 24px;">
          <div style="display: inline-block; background-color: #E8F0E4; border: 1px solid #56624A; color: #34402A; font-size: 14px; font-weight: 700; padding: 6px 16px; border-radius: 20px; text-transform: uppercase; letter-spacing: 1px;">
            ✓ Đặt Hàng Thành Công
          </div>
          <h2 style="font-size: 24px; font-weight: 700; color: #3F1713; margin: 16px 0 6px 0;">
            Đơn Hàng #${orderNumber}
          </h2>
          <p style="font-size: 14px; color: #777568; margin: 0;">
            Thời gian đặt: <strong>${createdAtFormatted}</strong>
          </p>
        </div>

        <p style="margin: 0 0 14px 0;">Kính chào <strong>${customerName}</strong>,</p>
        <p style="margin: 0 0 20px 0;">
          PTrangSuc đã tiếp nhận thành công đơn hàng <strong>#${orderNumber}</strong> của Quý khách. Nghệ nhân của chúng tôi đang kiểm tra và chuẩn bị vật phẩm để bàn giao cho đơn vị vận chuyển trong thời gian sớm nhất.
        </p>

        <div style="background-color: #F5EBD7; border-left: 4px solid #B69A68; padding: 16px 20px; margin-bottom: 24px;">
          <table style="width: 100%; border-collapse: collapse; font-size: 14px;">
            <tr>
              <td style="color: #777568; padding: 4px 0;">Hình thức thanh toán:</td>
              <td style="text-align: right; font-weight: 700; color: #292820;">${paymentLabel}</td>
            </tr>
            <tr>
              <td style="color: #777568; padding: 4px 0;">Dự kiến nhận hàng:</td>
              <td style="text-align: right; font-weight: 700; color: #8A261D;">${estimate.dateRange} (${estimate.label})</td>
            </tr>
            <tr>
              <td style="color: #777568; padding: 4px 0;">Tổng thanh toán:</td>
              <td style="text-align: right; font-size: 16px; font-weight: 700; color: #8A261D;">${totalAmountFormatted}</td>
            </tr>
          </table>
        </div>

        <h3 style="font-size: 17px; font-weight: 700; color: #3F1713; margin: 20px 0 12px 0; border-bottom: 2px solid #D9B672; padding-bottom: 6px;">
          Chi Tiết Sản Phẩm
        </h3>
        <table style="width: 100%; border-collapse: collapse; margin-bottom: 20px;">
          ${buildItemsRowsHtml(items)}
          <tr>
            <td style="padding: 12px 0; border-top: 2px solid #D9B672; font-size: 16px; font-weight: 700; color: #3F1713;">Tổng cộng:</td>
            <td style="padding: 12px 0; border-top: 2px solid #D9B672; text-align: right; font-size: 18px; font-weight: 700; color: #8A261D;">${totalAmountFormatted}</td>
          </tr>
        </table>

        <div style="background-color: #FFFFFF; border: 1px solid #E5E0D5; padding: 16px 20px; margin-bottom: 24px;">
          <h4 style="margin: 0 0 8px 0; font-size: 15px; font-weight: 700; color: #3F1713;">Địa Chỉ Giao Hàng</h4>
          <div style="font-size: 14px; line-height: 1.5; color: #4A4840;">
            <strong>${order.shippingAddress?.fullName || customerName}</strong> · ${order.shippingAddress?.phone || ''}<br>
            ${[order.shippingAddress?.streetAddress, order.shippingAddress?.ward, order.shippingAddress?.district, order.shippingAddress?.city].filter(Boolean).join(', ')}
            ${order.note ? `<div style="margin-top: 6px; font-style: italic; color: #777568;">Ghi chú: ${order.note}</div>` : ''}
          </div>
        </div>

        <div style="text-align: center; margin: 28px 0 10px 0;">
          <a href="${siteUrl}/don-hang/${orderNumber}" style="display: inline-block; background-color: #4A5240; color: #FFFFFF; text-decoration: none; padding: 12px 28px; font-size: 14px; font-weight: 700; border-radius: 2px; letter-spacing: 1px;">
            Theo Dõi Đơn Hàng →
          </a>
        </div>
      </div>

      <div style="background-color: #3A1512; padding: 24px 20px; text-align: center; font-size: 13px; color: #DED9CC; border-top: 1px solid #D9B672;">
        <p style="margin: 0 0 6px 0; color: #F1E6D0; font-weight: 700;">PTrangSuc · Tinh Hoa Kim Hoàn &amp; Trang Sức Phong Thủy</p>
        <p style="margin: 0;">Hotline / Zalo: <strong>0865 586 210</strong> · Email: chamsoc@ptrangsuc.vn</p>
      </div>
    </div>
  </div>
</body>
</html>`;
}

/**
 * Tạo nội dung HTML cho email thông báo vận chuyển & thời gian dự kiến nhận hàng
 */
function generateOrderShippingHtml({ order, siteUrl = 'http://localhost:3088' }) {
  const customerName = order.shippingAddress?.fullName || order.customerName || 'Quý khách';
  const orderNumber = order.orderNumber || order.id;
  const waybill = order.waybill || {};
  const estimate = estimateDeliveryWindow(order);
  const estimatedText = waybill.estimatedDelivery
    ? `${waybill.estimatedDelivery} (dự kiến ${estimate.dateRange})`
    : `${estimate.dateRange} (${estimate.label})`;
  const codFormatted = Number(waybill.codAmount || 0).toLocaleString('vi-VN') + ' ₫';

  return `<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>PTrangSuc - Thông báo vận chuyển đơn hàng #${orderNumber}</title>
</head>
<body style="margin: 0; padding: 0; background-color: #260C0A; font-family: 'Times New Roman', Times, serif;">
  <div style="width: 100%; background-color: #260C0A; padding: 30px 12px; box-sizing: border-box;">
    <div style="max-width: 600px; margin: 0 auto; background-color: #FAF8F3; border: 1px solid #D9B672; box-shadow: 0 10px 30px rgba(0,0,0,0.5);">
      <div style="background-color: #3A1512; padding: 32px 24px; text-align: center; border-bottom: 2px solid #D9B672;">
        <h1 style="color: #F1E6D0; font-size: 32px; font-weight: 700; margin: 0; letter-spacing: 2px;">PTrangSuc</h1>
        <div style="color: #D9B672; font-size: 13px; text-transform: uppercase; letter-spacing: 3px; margin-top: 6px; font-weight: 500;">
          Vàng, Bạc và Ngọc · Chế Tác Thủ Công
        </div>
      </div>

      <div style="padding: 32px 28px; line-height: 1.65; font-size: 15px; color: #3A3830;">
        <div style="text-align: center; margin-bottom: 24px;">
          <div style="display: inline-block; background-color: #FDF3DC; border: 1px solid #C4A15D; color: #6E4B12; font-size: 14px; font-weight: 700; padding: 6px 16px; border-radius: 20px; text-transform: uppercase; letter-spacing: 1px;">
            Đơn Hàng Đang Vận Chuyển
          </div>
          <h2 style="font-size: 24px; font-weight: 700; color: #3F1713; margin: 16px 0 6px 0;">
            Vận Đơn #${waybill.waybillNumber || orderNumber}
          </h2>
          <p style="font-size: 14px; color: #777568; margin: 0;">
            Đơn hàng <strong>#${orderNumber}</strong> · Trạng thái: <strong>${waybill.statusText || 'Đang giao hàng'}</strong>
          </p>
        </div>

        <p style="margin: 0 0 14px 0;">Kính chào <strong>${customerName}</strong>,</p>
        <p style="margin: 0 0 20px 0;">
          Đơn hàng <strong>#${orderNumber}</strong> của Quý khách đã được đóng gói niêm phong bảo hiểm và bàn giao cho đơn vị vận chuyển <strong>${waybill.carrier || 'Viettel Post'}</strong>.
        </p>

        <div style="background-color: #F5EBD7; border-left: 4px solid #8A261D; padding: 18px 20px; margin-bottom: 24px;">
          <div style="font-size: 13px; text-transform: uppercase; letter-spacing: 1px; color: #7A5714; font-weight: 700; margin-bottom: 6px;">
            Thời Gian Dự Kiến Nhận Hàng
          </div>
          <div style="font-size: 20px; font-weight: 700; color: #8A261D; margin-bottom: 10px;">
            ${estimatedText}
          </div>
          <table style="width: 100%; border-collapse: collapse; font-size: 13px;">
            <tr>
              <td style="color: #777568; padding: 4px 0;">Đơn vị vận chuyển:</td>
              <td style="text-align: right; font-weight: 700; color: #292820;">${waybill.carrier || 'Viettel Post'}</td>
            </tr>
            <tr>
              <td style="color: #777568; padding: 4px 0;">Mã vận đơn:</td>
              <td style="text-align: right; font-weight: 700; font-family: monospace; color: #4A5240;">${waybill.waybillNumber || 'Đang cập nhật'}</td>
            </tr>
            ${waybill.shipper?.fullName ? `
            <tr>
              <td style="color: #777568; padding: 4px 0;">Bưu tá phụ trách:</td>
              <td style="text-align: right; font-weight: 700; color: #292820;">${waybill.shipper.fullName}${waybill.shipper.phone ? ` · ${waybill.shipper.phone}` : ''}</td>
            </tr>` : ''}
            <tr>
              <td style="color: #777568; padding: 4px 0;">Thu hộ khi nhận hàng (COD):</td>
              <td style="text-align: right; font-weight: 700; color: #292820;">${Number(waybill.codAmount || 0) === 0 ? '0 ₫ (Đã thanh toán)' : codFormatted}</td>
            </tr>
          </table>
        </div>

        <div style="background-color: #FFFFFF; border: 1px solid #E5E0D5; padding: 16px 20px; margin-bottom: 24px;">
          <h4 style="margin: 0 0 8px 0; font-size: 15px; font-weight: 700; color: #3F1713;">Địa Chỉ Giao Hàng</h4>
          <div style="font-size: 14px; line-height: 1.5; color: #4A4840;">
            <strong>${waybill.recipient?.fullName || customerName}</strong> · ${waybill.recipient?.phone || order.shippingAddress?.phone || ''}<br>
            ${waybill.recipient?.address || [order.shippingAddress?.streetAddress, order.shippingAddress?.ward, order.shippingAddress?.district, order.shippingAddress?.city].filter(Boolean).join(', ')}
          </div>
        </div>

        <div style="text-align: center; margin: 28px 0 10px 0;">
          <a href="${siteUrl}/don-hang/${orderNumber}" style="display: inline-block; background-color: #4A5240; color: #FFFFFF; text-decoration: none; padding: 12px 26px; font-size: 14px; font-weight: 700; border-radius: 2px; letter-spacing: 1px; margin: 4px;">
            Xem Hành Trình Trên PTrangSuc →
          </a>
          ${waybill.trackingUrl ? `
          <a href="${waybill.trackingUrl}" style="display: inline-block; background-color: #D9B672; color: #3A1512; text-decoration: none; padding: 12px 22px; font-size: 14px; font-weight: 700; border-radius: 2px; letter-spacing: 1px; margin: 4px;">
            Tra Cứu ${waybill.carrier || 'Vận Đơn'}
          </a>` : ''}
        </div>
      </div>

      <div style="background-color: #3A1512; padding: 24px 20px; text-align: center; font-size: 13px; color: #DED9CC; border-top: 1px solid #D9B672;">
        <p style="margin: 0 0 6px 0; color: #F1E6D0; font-weight: 700;">PTrangSuc · Tinh Hoa Kim Hoàn &amp; Trang Sức Phong Thủy</p>
        <p style="margin: 0;">Hotline / Zalo: <strong>0865 586 210</strong> · Email: chamsoc@ptrangsuc.vn</p>
      </div>
    </div>
  </div>
</body>
</html>`;
}

/**
 * Gửi email xác nhận đặt hàng thành công (kèm thời gian dự kiến nhận hàng)
 */
async function sendOrderPlacedEmail({ order, siteUrl = 'http://localhost:3088' }) {
  const email = order.shippingAddress?.email || order.customerEmail;
  if (!email) {
    console.warn(`[MAILER] Đơn hàng #${order.orderNumber} không có địa chỉ email để gửi xác nhận đặt hàng.`);
    return { success: false, reason: 'missing_email' };
  }

  const orderNumber = order.orderNumber || order.id;
  const estimate = estimateDeliveryWindow(order);
  const subject = `[PTrangSuc] Đặt hàng thành công #${orderNumber} (Dự kiến nhận ${estimate.dateRange})`;
  const html = generateOrderPlacedHtml({ order, siteUrl });
  const text = `Kính chào Quý khách, PTrangSuc đã nhận đơn hàng #${orderNumber} trị giá ${Number(order.totalAmount || 0).toLocaleString('vi-VN')} đ. Dự kiến giao hàng: ${estimate.dateRange} (${estimate.label}). Theo dõi đơn tại: ${siteUrl}/don-hang/${orderNumber}`;

  return deliverEmail({
    to: email,
    subject,
    html,
    text,
    emailId: `order-placed-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    previewFileName: `order-${orderNumber}-placed`,
    metadata: { type: 'order_placed', orderNumber },
  });
}

/**
 * Gửi email thông báo đơn hàng đang vận chuyển & thời gian dự kiến nhận hàng
 */
async function sendOrderShippingEmail({ order, siteUrl = 'http://localhost:3088' }) {
  const email = order.shippingAddress?.email || order.customerEmail;
  if (!email) {
    console.warn(`[MAILER] Đơn hàng #${order.orderNumber} không có địa chỉ email để gửi thông báo vận chuyển.`);
    return { success: false, reason: 'missing_email' };
  }

  const orderNumber = order.orderNumber || order.id;
  const waybill = order.waybill || {};
  const estimate = estimateDeliveryWindow(order);
  const estimatedSummary = waybill.estimatedDelivery || estimate.dateRange;
  const subject = `[PTrangSuc] Đơn hàng #${orderNumber} đang giao · Dự kiến nhận: ${estimatedSummary}`;
  const html = generateOrderShippingHtml({ order, siteUrl });
  const text = `Kính chào Quý khách, đơn hàng #${orderNumber} đã được bàn giao cho ${waybill.carrier || 'đơn vị vận chuyển'} (Mã vận đơn: ${waybill.waybillNumber || ''}). Thời gian dự kiến nhận hàng: ${estimatedSummary}. Theo dõi tại: ${siteUrl}/don-hang/${orderNumber}`;

  return deliverEmail({
    to: email,
    subject,
    html,
    text,
    emailId: `order-shipping-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    previewFileName: `order-${orderNumber}-shipping`,
    metadata: { type: 'order_shipping', orderNumber, waybillNumber: waybill.waybillNumber },
  });
}

/**
 * Gửi email xác nhận thanh toán đơn hàng thành công
 */
async function sendOrderPaymentSuccessEmail({ order, transaction, siteUrl = 'http://localhost:3088' }) {
  const email = order.shippingAddress?.email || order.customerEmail;
  if (!email) {
    console.warn(`[MAILER] Đơn hàng #${order.orderNumber} không có địa chỉ email để gửi xác nhận thanh toán.`);
    return { success: false, reason: 'missing_email' };
  }

  const orderNumber = order.orderNumber || order.id;
  const subject = `[PTrangSuc] Xác nhận thanh toán thành công đơn hàng #${orderNumber}`;
  const html = generateOrderConfirmationHtml({ order, transaction, siteUrl });
  const text = `Kính chào Quý khách, PTrangSuc xin thông báo đơn hàng #${orderNumber} trị giá ${Number(order.totalAmount || 0).toLocaleString('vi-VN')} đ đã được thanh toán thành công qua chuyển khoản ngân hàng. Xin cảm ơn Quý khách!`;

  return deliverEmail({
    to: email,
    subject,
    html,
    text,
    emailId: `order-paid-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    previewFileName: `order-${orderNumber}-paid`,
    metadata: { type: 'order_paid', orderNumber },
  });
}

module.exports = {
  sendVoucherEmail,
  sendOrderPlacedEmail,
  sendOrderShippingEmail,
  sendOrderPaymentSuccessEmail,
  generateOrderPlacedHtml,
  generateOrderShippingHtml,
  generateOrderConfirmationHtml,
  generateVoucherEmailHtml,
  generateVoucherEmailText,
  formatVnDate,
};
