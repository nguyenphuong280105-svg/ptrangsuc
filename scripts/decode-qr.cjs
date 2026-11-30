const fs = require('fs');
const path = require('path');
const sharp = require(path.join(__dirname, '../server/node_modules/sharp'));
const jsQR = require(path.join(__dirname, '../server/node_modules/jsqr'));

// List of known Vietnamese bank BINs
const VIETNAMESE_BANKS = {
  '970405': { name: 'Agribank', code: 'VBA', shortName: 'Agribank' },
  '970407': { name: 'Techcombank', code: 'TCB', shortName: 'Techcombank' },
  '970415': { name: 'VietinBank', code: 'CTG', shortName: 'VietinBank' },
  '970418': { name: 'BIDV', code: 'BIDV', shortName: 'BIDV' },
  '970422': { name: 'MBBank', code: 'MB', shortName: 'MB' },
  '970423': { name: 'TPBank', code: 'TPB', shortName: 'TPBank' },
  '970432': { name: 'VPBank', code: 'VPB', shortName: 'VPBank' },
  '970436': { name: 'Vietcombank', code: 'VCB', shortName: 'Vietcombank' },
  '970441': { name: 'VIB', code: 'VIB', shortName: 'VIB' },
  '970448': { name: 'OCB', code: 'OCB', shortName: 'OCB' },
  '970454': { name: 'VietCapitalBank', code: 'BVB', shortName: 'BVBank' },
  '970403': { name: 'Sacombank', code: 'STB', shortName: 'Sacombank' },
  '970416': { name: 'ACB', code: 'ACB', shortName: 'ACB' },
  '970428': { name: 'NamABank', code: 'NAB', shortName: 'NamABank' },
  '970429': { name: 'SCB', code: 'SCB', shortName: 'SCB' },
  '970437': { name: 'HDBank', code: 'HDB', shortName: 'HDBank' },
  '970443': { name: 'SHB', code: 'SHB', shortName: 'SHB' },
  '970449': { name: 'LienVietPostBank', code: 'LPB', shortName: 'LPBank' },
  '970425': { name: 'AnBinhBank', code: 'ABB', shortName: 'ABBANK' },
  '970431': { name: 'Eximbank', code: 'EIB', shortName: 'Eximbank' },
  '970426': { name: 'MSB', code: 'MSB', shortName: 'MSB' },
  '970452': { name: 'KienLongBank', code: 'KLB', shortName: 'KienLongBank' },
  '970433': { name: 'VietBank', code: 'VBB', shortName: 'VietBank' },
  '970438': { name: 'BaoVietBank', code: 'BVB', shortName: 'BaoVietBank' },
  '970412': { name: 'PVcomBank', code: 'PVCB', shortName: 'PVcomBank' },
  '970409': { name: 'BacABank', code: 'BAB', shortName: 'BacABank' },
  '970408': { name: 'GPBank', code: 'GPB', shortName: 'GPBank' },
  '970400': { name: 'SaigonBank', code: 'SGB', shortName: 'SaigonBank' },
  '970414': { name: 'OceanBank', code: 'OceanBank', shortName: 'OceanBank' },
  '970440': { name: 'SeABank', code: 'SEAB', shortName: 'SeABank' },
  '970457': { name: 'Woori Bank', code: 'WOO', shortName: 'Woori Bank' },
  '970455': { name: 'Shinhan Bank', code: 'SHBVN', shortName: 'Shinhan' }
};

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

function parseVietQR(qrString) {
  console.log('\n--- Parsing Raw QR String ---');
  console.log(qrString);
  const root = parseTLV(qrString);
  console.log('\nRoot TLV Tags:', Object.keys(root));

  let bankBin = null;
  let accountNumber = null;
  let serviceCode = null;
  let merchantName = root['59'] || null;
  let amount = root['54'] || null;
  let purpose = null;

  // Tag 38: Merchant Account Information
  if (root['38']) {
    const tag38 = parseTLV(root['38']);
    console.log('Tag 38 TLV:', tag38);
    // Subtag 00: GUID (should be A000000727 for VietQR)
    // Subtag 01: Beneficiary info
    if (tag38['01']) {
      const sub01 = parseTLV(tag38['01']);
      console.log('Subtag 38.01 TLV:', sub01);
      bankBin = sub01['00'] || null;
      accountNumber = sub01['01'] || null;
    }
    serviceCode = tag38['02'] || null;
  }

  // Tag 62: Additional Data Field Template
  if (root['62']) {
    const tag62 = parseTLV(root['62']);
    console.log('Tag 62 TLV:', tag62);
    purpose = tag62['08'] || null;
  }

  const bankInfo = bankBin && VIETNAMESE_BANKS[bankBin] ? VIETNAMESE_BANKS[bankBin] : null;

  return {
    raw: qrString,
    bankBin,
    bankName: bankInfo ? bankInfo.name : 'Chưa xác định (' + bankBin + ')',
    bankCode: bankInfo ? bankInfo.code : 'UNKNOWN',
    accountNumber,
    accountHolder: merchantName,
    amount,
    purpose,
    serviceCode,
    crc: root['63']
  };
}

async function decodeImage(filePath) {
  console.log(`\n========================================`);
  console.log(`Decoding: ${filePath}`);
  if (!fs.existsSync(filePath)) {
    console.log(`File does not exist: ${filePath}`);
    return null;
  }

  try {
    const { data, info } = await sharp(filePath)
      .ensureAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true });

    console.log(`Image dimensions: ${info.width}x${info.height}, channels: ${info.channels}`);
    const code = jsQR(new Uint8ClampedArray(data), info.width, info.height);

    if (code) {
      console.log('Found QR Code!');
      const parsed = parseVietQR(code.data);
      console.log('\n--- Decoded Result ---');
      console.log(JSON.stringify(parsed, null, 2));
      return parsed;
    } else {
      console.log('jsQR could not find QR code in original image. Trying with binarization / resize...');
      // Try contrast enhance / grayscale
      const { data: d2, info: i2 } = await sharp(filePath)
        .grayscale()
        .normalize()
        .ensureAlpha()
        .raw()
        .toBuffer({ resolveWithObject: true });
      const code2 = jsQR(new Uint8ClampedArray(d2), i2.width, i2.height);
      if (code2) {
        console.log('Found QR Code after preprocessing!');
        const parsed = parseVietQR(code2.data);
        console.log(JSON.stringify(parsed, null, 2));
        return parsed;
      }
      console.log('Still could not find QR code.');
      return null;
    }
  } catch (err) {
    console.error('Error decoding:', err);
    return null;
  }
}

async function main() {
  const images = [
    'C:/Users/nguye/.gemini/antigravity/brain/58605eb5-8e5f-482e-96c9-d8d9c2ce2253/.user_uploaded/media_1794698907180_fa563970.jpg',
    'C:/Users/nguye/.gemini/antigravity/brain/58605eb5-8e5f-482e-96c9-d8d9c2ce2253/.user_uploaded/media_1794304609172_7998c3b1.jpg'
  ];

  for (const img of images) {
    await decodeImage(img);
  }
}

main();
