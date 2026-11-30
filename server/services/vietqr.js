const QRCode = require('qrcode');

/**
 * Bảng mã các ngân hàng Việt Nam (VietQR BIN)
 */
const VIETNAMESE_BANKS = {
  '970405': { name: 'Agribank (Ngân hàng Nông nghiệp & PTNT Việt Nam)', code: 'VBA', shortName: 'Agribank' },
  '970407': { name: 'Techcombank (Ngân hàng TMCP Kỹ Thương Việt Nam)', code: 'TCB', shortName: 'Techcombank' },
  '970415': { name: 'VietinBank (Ngân hàng TMCP Công Thương Việt Nam)', code: 'CTG', shortName: 'VietinBank' },
  '970418': { name: 'BIDV (Ngân hàng TMCP Đầu tư và Phát triển Việt Nam)', code: 'BIDV', shortName: 'BIDV' },
  '970422': { name: 'MBBank (Ngân hàng TMCP Quân Đội)', code: 'MB', shortName: 'MBBank' },
  '970423': { name: 'TPBank (Ngân hàng TMCP Tiên Phong)', code: 'TPB', shortName: 'TPBank' },
  '970432': { name: 'VPBank (Ngân hàng TMCP Việt Nam Thịnh Vượng)', code: 'VPB', shortName: 'VPBank' },
  '970436': { name: 'Vietcombank (Ngân hàng TMCP Ngoại Thương Việt Nam)', code: 'VCB', shortName: 'Vietcombank' },
  '970441': { name: 'VIB (Ngân hàng TMCP Quốc tế Việt Nam)', code: 'VIB', shortName: 'VIB' },
  '970448': { name: 'OCB (Ngân hàng TMCP Phương Đông)', code: 'OCB', shortName: 'OCB' },
  '970403': { name: 'Sacombank (Ngân hàng TMCP Sài Gòn Thương Tín)', code: 'STB', shortName: 'Sacombank' },
  '970416': { name: 'ACB (Ngân hàng TMCP Á Châu)', code: 'ACB', shortName: 'ACB' },
};

/**
 * Loại bỏ dấu tiếng Việt để đưa về chuẩn ký tự ASCII (theo chuẩn EMVCo / Napas VietQR)
 */
function removeVietnameseDiacritics(str) {
  if (!str) return '';
  return str
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[đĐ]/g, (c) => (c === 'đ' ? 'd' : 'D'))
    .replace(/[^a-zA-Z0-9\s\-_.#]/g, '')
    .trim()
    .toUpperCase();
}

/**
 * Tính mã kiểm tra CRC-16/CCITT-FALSE (chuẩn EMVCo QR Code)
 * Đa thức: 0x1021, Giá trị khởi tạo: 0xFFFF
 */
function crc16CCITT(str) {
  let crc = 0xffff;
  for (let i = 0; i < str.length; i++) {
    crc ^= str.charCodeAt(i) << 8;
    for (let j = 0; j < 8; j++) {
      if ((crc & 0x8000) !== 0) {
        crc = ((crc << 1) ^ 0x1021) & 0xffff;
      } else {
        crc = (crc << 1) & 0xffff;
      }
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, '0');
}

/**
 * Đóng gói dữ liệu dạng TLV (Tag - Length - Value)
 */
function formatTLV(tag, value) {
  const valStr = String(value ?? '');
  const lenStr = String(valStr.length).padStart(2, '0');
  return `${tag}${lenStr}${valStr}`;
}

/**
 * Tạo chuỗi VietQR chuẩn EMVCo động cho từng đơn hàng
 * @param {Object} params
 * @param {string} params.bin - Mã BIN ngân hàng (ví dụ: '970422')
 * @param {string} params.accountNumber - Số tài khoản ngân hàng thụ hưởng
 * @param {number|string} params.amount - Số tiền cần thanh toán chính xác
 * @param {string} params.transferContent - Nội dung chuyển khoản duy nhất (ví dụ: 'PTS123456')
 * @param {string} [params.accountHolder] - Tên chủ tài khoản thụ hưởng
 */
function generateVietQREMVCo({ bin, accountNumber, amount, transferContent, accountHolder = '' }) {
  const cleanBin = String(bin || '').trim();
  const cleanAccount = String(accountNumber || '').trim();
  const cleanHolder = removeVietnameseDiacritics(accountHolder);
  const cleanContent = removeVietnameseDiacritics(transferContent);
  const numAmount = Math.round(Number(amount || 0));

  // Subtag 01 của Tag 38: Thông tin định danh thụ hưởng
  const sub38_01 = formatTLV('00', cleanBin) + formatTLV('01', cleanAccount);

  // Tag 38: Merchant Account Information cho VietQR (GUID Napas: A000000727)
  const tag38Value =
    formatTLV('00', 'A000000727') +
    formatTLV('01', sub38_01) +
    formatTLV('02', 'QRIBFTTA'); // Dịch vụ chuyển nhanh Napas 24/7 đến tài khoản

  // Tag 62: Additional Data Field Template (chứa nội dung chuyển khoản tại subtag 08)
  const tag62Value = formatTLV('08', cleanContent);

  // Lắp ráp các trường EMVCo cơ bản
  let payload = '';
  payload += formatTLV('00', '01'); // Payload Format Indicator
  payload += formatTLV('01', '12'); // Point of Initiation Method: 12 = Dynamic (động theo từng đơn)
  payload += formatTLV('38', tag38Value);
  payload += formatTLV('53', '704'); // Đơn vị tiền tệ: 704 = VNĐ
  if (numAmount > 0) {
    payload += formatTLV('54', String(numAmount)); // Số tiền chính xác
  }
  payload += formatTLV('58', 'VN'); // Quốc gia: Việt Nam
  if (cleanHolder) {
    payload += formatTLV('59', cleanHolder); // Tên người thụ hưởng
  }
  payload += formatTLV('62', tag62Value); // Nội dung chuyển khoản

  // Thêm Tag 63 và tiền tố độ dài '04', sau đó tính CRC-16
  const payloadWithTag63Prefix = payload + '6304';
  const checksum = crc16CCITT(payloadWithTag63Prefix);

  return `${payloadWithTag63Prefix}${checksum}`;
}

/**
 * Tạo URL ảnh VietQR chuẩn từ vietqr.io (hỗ trợ hiển thị logo ngân hàng và giao diện thanh toán tiêu chuẩn)
 */
function generateVietQRImageUrl({ bin, accountNumber, amount, transferContent, accountHolder = '' }) {
  const cleanBin = String(bin || '').trim();
  const cleanAccount = String(accountNumber || '').trim();
  const cleanAmount = Math.round(Number(amount || 0));
  const cleanContent = encodeURIComponent(removeVietnameseDiacritics(transferContent));
  const cleanHolder = encodeURIComponent(removeVietnameseDiacritics(accountHolder));

  return `https://img.vietqr.io/image/${cleanBin}-${cleanAccount}-compact2.png?amount=${cleanAmount}&addInfo=${cleanContent}&accountName=${cleanHolder}`;
}

/**
 * Tạo Data URL (base64 PNG) từ chuỗi EMVCo trực tiếp trên server
 * Đảm bảo hệ thống vẫn hiển thị mã QR scannable ngay cả khi không có kết nối internet bên ngoài
 */
async function generateVietQRDataUrl(emvcoString) {
  try {
    return await QRCode.toDataURL(emvcoString, {
      errorCorrectionLevel: 'M',
      margin: 2,
      scale: 8,
      color: {
        dark: '#1E1E1E',
        light: '#FFFFFF',
      },
    });
  } catch (err) {
    console.error('[VIETQR] Lỗi khi tạo Data URL mã QR:', err);
    return null;
  }
}

/**
 * Trích xuất mã đơn hàng từ nội dung tin nhắn chuyển khoản
 * Khớp chuẩn các mẫu mã đơn hàng của hệ thống: PTS123456, ZEN-123456, ORD-123456
 */
function extractOrderNumberFromContent(content) {
  if (!content || typeof content !== 'string') return null;
  const match = content.match(/\b(PTS[A-Z0-9]{4,10}|ZEN-[A-Z0-9]{4,12}|ORD-[A-Z0-9]{4,14})\b/i);
  return match ? match[1].toUpperCase() : null;
}

/**
 * Phân tích chuỗi TLV (Tag-Length-Value) theo chuẩn EMVCo
 */
function parseTLV(data) {
  const result = {};
  let i = 0;
  while (i < data.length) {
    if (i + 4 > data.length) break;
    const tag = data.substring(i, i + 2);
    const len = parseInt(data.substring(i + 2, i + 4), 10);
    i += 4;
    if (i + len > data.length) break;
    const value = data.substring(i, i + len);
    result[tag] = value;
    i += len;
  }
  return result;
}

/**
 * Phân tích chuỗi VietQR EMVCo thành object chi tiết
 */
function parseEMVCoPayload(qrString) {
  if (!qrString || typeof qrString !== 'string') return null;
  const root = parseTLV(qrString);

  let bankBin = null;
  let accountNo = null;
  let serviceCode = null;

  // Tag 38 chứa thông tin thanh toán chuyển khoản qua tài khoản Napas
  if (root['38']) {
    const tag38 = parseTLV(root['38']);
    serviceCode = tag38['02'] || null;
    if (tag38['01']) {
      const tag01 = parseTLV(tag38['01']);
      bankBin = tag01['00'] || null;
      accountNo = tag01['01'] || null;
    }
  }

  return {
    version: root['00'] || null,
    initiationMethod: root['01'] || null,
    bankBin,
    accountNo,
    serviceCode,
    currency: root['53'] || null,
    amount: root['54'] ? Number(root['54']) : null,
    countryCode: root['58'] || null,
    merchantName: root['59'] || null,
    reference: root['62'] ? (parseTLV(root['62'])['08'] || root['62']) : null,
    crc: root['63'] || null,
    rawTags: root,
  };
}

/**
 * Tạo dữ liệu VietQR tổng hợp: EMVCo string, Data URL và Fallback URL
 */
async function generateVietQRData({ bankBin, accountNo, accountName, amount, description }) {
  const emvcoPayload = generateVietQREMVCo({
    bin: bankBin,
    accountNumber: accountNo,
    amount,
    transferContent: description,
    accountHolder: accountName,
  });

  const qrDataUrl = await generateVietQRDataUrl(emvcoPayload);
  const fallbackUrl = generateVietQRImageUrl({
    bin: bankBin,
    accountNumber: accountNo,
    amount,
    transferContent: description,
    accountHolder: accountName,
  });

  return {
    emvcoPayload,
    qrDataUrl,
    fallbackUrl,
    qrImageUrl: fallbackUrl,
  };
}

module.exports = {
  VIETNAMESE_BANKS,
  removeVietnameseDiacritics,
  crc16CCITT,
  formatTLV,
  parseTLV,
  parseEMVCoPayload,
  generateVietQREMVCo,
  generateVietQRImageUrl,
  generateVietQRDataUrl,
  generateVietQRData,
  extractOrderNumberFromContent,
  extractOrderCode: extractOrderNumberFromContent,
};
