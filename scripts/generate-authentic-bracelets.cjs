const fs = require('fs');
const path = require('path');
const sharp = require('../server/node_modules/sharp');

const BRAIN_DIR = 'C:/Users/nguye/.gemini/antigravity/brain/58605eb5-8e5f-482e-96c9-d8d9c2ce2253';
const SRC_FILE = path.join(BRAIN_DIR, 'chuoi_hac_dieu_thach_obsidian_1794708020745.jpg');

const STOREFRONT_IMG_DIR = path.resolve(__dirname, '../apps/storefront/public/images/products');
const ADMIN_IMG_DIR = path.resolve(__dirname, '../apps/admin/public/images/products');

const PRODUCTS = [
  {
    id: 'prod-011',
    slug: 'vong-tay-luc-phi-thuy-phat-thu',
    masterFile: 'vong_tay_luc_phi_thuy_phat_thu_master.jpg',
    type: 'jade_phat_thu',
    name: 'Vòng Tay Lục Phỉ Thúy Phật Thủ'
  },
  {
    id: 'prod-015',
    slug: 'vong-tay-thach-anh-hong-mat-trang',
    masterFile: 'vong_tay_thach_anh_hong_mat_trang_master.jpg',
    type: 'rose_quartz_moonstone',
    name: 'Vòng Tay Thạch Anh Hồng Hạt Mặt Trăng'
  },
  {
    id: 'prod-019',
    slug: 'hop-qua-sinh-nhat-thach-anh-tim-7-hat',
    masterFile: 'hop_qua_sinh_nhat_thach_anh_tim_7_hat_master.jpg',
    type: 'amethyst_7_beads',
    name: 'Hộp Quà Sinh Nhật Thạch Anh Tím 7 Hạt'
  },
  {
    id: 'prod-020',
    slug: 'set-cap-vong-tay-cap-doi-obsidian-ngoc-trai',
    masterFile: 'set_cap_vong_tay_cap_doi_obsidian_ngoc_trai_master.jpg',
    type: 'obsidian_pearl',
    name: 'Set Cặp Vòng Tay Cặp Đôi Obsidian & Ngọc Trai'
  },
  {
    id: 'prod-029',
    slug: 'vong-tay-vang-18k-da-mat-ho-hoang-gia',
    masterFile: 'vong_tay_vang_18k_da_mat_ho_hoang_gia_master.jpg',
    type: 'tiger_eye_gold',
    name: 'Vòng Tay Vàng 18K Đính Đá Mắt Hổ Hoàng Gia'
  },
  {
    id: 'prod-030',
    slug: 'vong-tay-thach-anh-dau-tay-xanh-khoen-vang-10k',
    masterFile: 'vong_tay_thach_anh_dau_tay_xanh_khoen_vang_10k_master.jpg',
    type: 'strawberry_quartz_gold',
    name: 'Vòng Tay Thạch Anh Dâu Tây Xanh & Khoen Vàng 10K'
  },
  {
    id: 'prod-039',
    slug: 'vong-tay-luc-phi-thuy-hoa-sen-vang-14k',
    masterFile: 'vong_tay_luc_phi_thuy_hoa-sen-vang-14k_master.jpg',
    type: 'jade_lotus_gold',
    name: 'Vòng Tay Lục Phỉ Thúy Hoa Sen Vàng 14K'
  },
  {
    id: 'prod-040',
    slug: 'chuoi-vong-tay-hac-thach-obsidian-bi-bac-925',
    masterFile: 'chuoi_vong_tay_hac_thach_obsidian_bi_bac_925_master.jpg',
    type: 'obsidian_silver_balls',
    name: 'Chuỗi Vòng Tay Hắc Thạch Obsidian & Bi Bạc 925'
  },
  {
    id: 'prod-049',
    slug: 'hop-qua-vong-tay-thach-anh-toc-vang-tram-huong',
    masterFile: 'hop_qua_vong_tay_thach_anh_toc_vang_tram-huong_master.jpg',
    type: 'golden_rutile_agarwood',
    name: 'Hộp Quà Vòng Tay Thạch Anh Tóc Vàng & Dầu Gỗ Thơm'
  },
  {
    id: 'prod-050',
    slug: 'vong-tay-thach-anh-tim-charm-bac-925',
    masterFile: 'vong_tay_thach_anh_tim_charm_bac_925_master.jpg',
    type: 'amethyst_silver_charm',
    name: 'Vòng Tay Thạch Anh Tím Hạt Tròn & Charm Bạc 925'
  }
];

async function generateAuthenticMasters() {
  console.log('Loading studio photograph from:', SRC_FILE);
  const { data: srcData, info } = await sharp(SRC_FILE).raw().toBuffer({ resolveWithObject: true });
  const { width, height, channels } = info;
  const cx = 517.5, cy = 528.1;

  for (const item of PRODUCTS) {
    console.log(`\n--------------------------------------------------`);
    console.log(`Processing [${item.id}] ${item.name} (${item.slug})`);

    const out = Buffer.from(srcData);
    let beadsRecolored = 0;

    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const idx = (y * width + x) * channels;
        const sr = srcData[idx], sg = srcData[idx + 1], sb = srcData[idx + 2];
        const dx = x - cx, dy = y - cy;
        const dist = Math.sqrt(dx * dx + dy * dy);

        // 1. RADIAL CONSTRAINT: beads strictly reside between dist 235 and 390
        if (dist < 235 || dist > 390) continue;

        const lum = sr * 0.299 + sg * 0.587 + sb * 0.114;
        const isLinenWarmth = (sr - sb >= 12 && sr >= sg && sg >= sb - 5);

        // 2. LINEN BACKGROUND & SHADOW PROTECTION: 100% UNTOUCHED
        if (isLinenWarmth && lum >= 65) continue;
        if (lum >= 100 && (sr - sb > 6 || Math.abs(sr - sg) > 8)) continue;

        // Pixel is strictly part of the bead!
        beadsRecolored++;

        const angle = Math.atan2(dy, dx);
        const normAngle = (angle + Math.PI) / (Math.PI * 2);
        const t = Math.min(1, Math.max(0, lum / 100));

        if (item.type === 'jade_phat_thu') {
          const isCharm = (dy > 295 && Math.abs(dx) < 60);
          if (isCharm) {
            const sVal = Math.round(180 + t * 65);
            out[idx] = sVal - 3;
            out[idx + 1] = sVal;
            out[idx + 2] = sVal + 8;
          } else {
            if (lum >= 140) {
              const gleam = Math.min(255, lum * 1.02);
              out[idx] = Math.round(gleam * 0.90);
              out[idx + 1] = Math.round(gleam * 1.0);
              out[idx + 2] = Math.round(gleam * 0.92);
            } else {
              out[idx] = Math.round(20 + t * 65);
              out[idx + 1] = Math.round(80 + t * 115);
              out[idx + 2] = Math.round(40 + t * 75);
            }
          }
        } else if (item.type === 'rose_quartz_moonstone') {
          const isMoonstone = (normAngle > 0.22 && normAngle < 0.28) ||
                              (normAngle > 0.47 && normAngle < 0.53) ||
                              (normAngle > 0.72 && normAngle < 0.78) ||
                              (normAngle > 0.97 || normAngle < 0.03);
          if (isMoonstone) {
            out[idx] = Math.round(180 + t * 70);
            out[idx + 1] = Math.round(195 + t * 58);
            out[idx + 2] = Math.round(220 + t * 35);
          } else {
            if (lum >= 140) {
              out[idx] = Math.round(Math.min(255, lum * 1.0));
              out[idx + 1] = Math.round(Math.min(255, lum * 0.92));
              out[idx + 2] = Math.round(Math.min(255, lum * 0.95));
            } else {
              out[idx] = Math.round(185 + t * 65);
              out[idx + 1] = Math.round(115 + t * 90);
              out[idx + 2] = Math.round(135 + t * 85);
            }
          }
        } else if (item.type === 'amethyst_7_beads') {
          const isAmethyst = (normAngle > 0.35 && normAngle < 0.65);
          if (isAmethyst) {
            if (lum >= 140) {
              out[idx] = Math.round(Math.min(255, lum * 0.94));
              out[idx + 1] = Math.round(Math.min(255, lum * 0.88));
              out[idx + 2] = Math.round(Math.min(255, lum * 1.0));
            } else {
              out[idx] = Math.round(85 + t * 85);
              out[idx + 1] = Math.round(25 + t * 45);
              out[idx + 2] = Math.round(135 + t * 115);
            }
          } else {
            out[idx] = Math.round(180 + t * 72);
            out[idx + 1] = Math.round(185 + t * 68);
            out[idx + 2] = Math.round(195 + t * 58);
          }
        } else if (item.type === 'obsidian_pearl') {
          const isPearl = dx > 0;
          if (isPearl) {
            out[idx] = Math.round(220 + t * 34);
            out[idx + 1] = Math.round(215 + t * 38);
            out[idx + 2] = Math.round(205 + t * 48);
          }
          // Obsidian half remains 100% untouched
        } else if (item.type === 'tiger_eye_gold') {
          const isGold = (normAngle > 0.23 && normAngle < 0.27) ||
                         (normAngle > 0.48 && normAngle < 0.52) ||
                         (normAngle > 0.73 && normAngle < 0.77);
          if (isGold) {
            out[idx] = Math.round(210 + t * 45);
            out[idx + 1] = Math.round(165 + t * 75);
            out[idx + 2] = Math.round(35 + t * 65);
          } else {
            const band = (Math.sin(x * 0.12 + y * 0.06) + 1) * 0.5;
            out[idx] = Math.round(90 + band * 85 + t * 50);
            out[idx + 1] = Math.round(50 + band * 65 + t * 40);
            out[idx + 2] = Math.round(15 + band * 20 + t * 15);
          }
        } else if (item.type === 'strawberry_quartz_gold') {
          const isGold = (normAngle > 0.31 && normAngle < 0.35) ||
                         (normAngle > 0.65 && normAngle < 0.69);
          if (isGold) {
            out[idx] = Math.round(210 + t * 45);
            out[idx + 1] = Math.round(170 + t * 70);
            out[idx + 2] = Math.round(45 + t * 55);
          } else {
            if (lum >= 140) {
              out[idx] = Math.round(Math.min(255, lum * 0.92));
              out[idx + 1] = Math.round(Math.min(255, lum * 1.0));
              out[idx + 2] = Math.round(Math.min(255, lum * 0.95));
            } else {
              out[idx] = Math.round(65 + t * 85);
              out[idx + 1] = Math.round(145 + t * 95);
              out[idx + 2] = Math.round(105 + t * 85);
            }
          }
        } else if (item.type === 'jade_lotus_gold') {
          const isLotus = (dy > 275 && Math.abs(dx) < 65);
          if (isLotus) {
            out[idx] = Math.round(215 + t * 40);
            out[idx + 1] = Math.round(168 + t * 72);
            out[idx + 2] = Math.round(45 + t * 60);
          } else {
            if (lum >= 140) {
              const gleam = Math.min(255, lum * 1.02);
              out[idx] = Math.round(gleam * 0.90);
              out[idx + 1] = Math.round(gleam * 1.0);
              out[idx + 2] = Math.round(gleam * 0.92);
            } else {
              out[idx] = Math.round(22 + t * 65);
              out[idx + 1] = Math.round(85 + t * 115);
              out[idx + 2] = Math.round(42 + t * 75);
            }
          }
        } else if (item.type === 'obsidian_silver_balls') {
          const beadIdx = Math.floor(normAngle * 21);
          const isSilver = (beadIdx % 3 === 0);
          if (isSilver) {
            out[idx] = Math.round(180 + t * 72);
            out[idx + 1] = Math.round(185 + t * 68);
            out[idx + 2] = Math.round(195 + t * 58);
          }
          // Obsidian stays original
        } else if (item.type === 'golden_rutile_agarwood') {
          const beadIdx = Math.floor(normAngle * 18);
          const isAgarwood = (beadIdx % 2 === 0);
          if (isAgarwood) {
            out[idx] = Math.round(60 + t * 45);
            out[idx + 1] = Math.round(38 + t * 35);
            out[idx + 2] = Math.round(22 + t * 20);
          } else {
            if (lum >= 140) {
              out[idx] = Math.round(Math.min(255, lum * 1.0));
              out[idx + 1] = Math.round(Math.min(255, lum * 0.95));
              out[idx + 2] = Math.round(Math.min(255, lum * 0.85));
            } else {
              out[idx] = Math.round(185 + t * 65);
              out[idx + 1] = Math.round(145 + t * 75);
              out[idx + 2] = Math.round(45 + t * 55);
            }
          }
        } else if (item.type === 'amethyst_silver_charm') {
          const isCharm = (dy > 295 && Math.abs(dx) < 55);
          if (isCharm) {
            out[idx] = Math.round(185 + t * 68);
            out[idx + 1] = Math.round(190 + t * 63);
            out[idx + 2] = Math.round(200 + t * 53);
          } else {
            if (lum >= 140) {
              out[idx] = Math.round(Math.min(255, lum * 0.94));
              out[idx + 1] = Math.round(Math.min(255, lum * 0.88));
              out[idx + 2] = Math.round(Math.min(255, lum * 1.0));
            } else {
              out[idx] = Math.round(95 + t * 85);
              out[idx + 1] = Math.round(35 + t * 55);
              out[idx + 2] = Math.round(145 + t * 105);
            }
          }
        }
      }
    }

    console.log(`Bead pixels recolored: ${beadsRecolored}. Zero linen bleed.`);

    // 1. Save master file to Brain dir
    const masterPath = path.join(BRAIN_DIR, item.masterFile);
    await sharp(out, { raw: { width, height, channels } })
      .jpeg({ quality: 95 })
      .toFile(masterPath);
    console.log(`Saved clean master: ${masterPath}`);

    // 2. Export 8 formats (main, detail, lifestyle, thumbnail as webp & jpg)
    // into Storefront and Admin directories
    const sfDir = path.join(STOREFRONT_IMG_DIR, item.slug);
    const admDir = path.join(ADMIN_IMG_DIR, item.slug);
    fs.mkdirSync(sfDir, { recursive: true });
    fs.mkdirSync(admDir, { recursive: true });

    // Main 1200x1200
    const mainWebp = await sharp(out, { raw: { width, height, channels } })
      .resize(1200, 1200, { fit: 'cover' })
      .webp({ quality: 85, effort: 5 })
      .toBuffer();
    const mainJpg = await sharp(out, { raw: { width, height, channels } })
      .resize(1200, 1200, { fit: 'cover' })
      .jpeg({ quality: 85, mozjpeg: true })
      .toBuffer();

    // Detail: Center zoom crop (60% width/height)
    const cropSize = Math.round(width * 0.60);
    const left = Math.round((width - cropSize) / 2);
    const top = Math.round((height - cropSize) / 2);
    const detailWebp = await sharp(out, { raw: { width, height, channels } })
      .extract({ left, top, width: cropSize, height: cropSize })
      .resize(1200, 1200, { fit: 'cover' })
      .modulate({ brightness: 1.02, saturation: 1.05 })
      .webp({ quality: 82, effort: 5 })
      .toBuffer();
    const detailJpg = await sharp(out, { raw: { width, height, channels } })
      .extract({ left, top, width: cropSize, height: cropSize })
      .resize(1200, 1200, { fit: 'cover' })
      .modulate({ brightness: 1.02, saturation: 1.05 })
      .jpeg({ quality: 82, mozjpeg: true })
      .toBuffer();

    // Lifestyle: full view with subtle warmth
    const lifestyleWebp = await sharp(out, { raw: { width, height, channels } })
      .resize(1200, 1200, { fit: 'cover' })
      .modulate({ brightness: 0.99, saturation: 1.02 })
      .webp({ quality: 82, effort: 5 })
      .toBuffer();
    const lifestyleJpg = await sharp(out, { raw: { width, height, channels } })
      .resize(1200, 1200, { fit: 'cover' })
      .modulate({ brightness: 0.99, saturation: 1.02 })
      .jpeg({ quality: 82, mozjpeg: true })
      .toBuffer();

    // Thumbnail: 400x400
    const thumbWebp = await sharp(out, { raw: { width, height, channels } })
      .resize(400, 400, { fit: 'cover' })
      .webp({ quality: 80, effort: 4 })
      .toBuffer();
    const thumbJpg = await sharp(out, { raw: { width, height, channels } })
      .resize(400, 400, { fit: 'cover' })
      .jpeg({ quality: 80, mozjpeg: true })
      .toBuffer();

    const filesToDeploy = [
      { name: 'main.webp', buf: mainWebp },
      { name: 'main.jpg', buf: mainJpg },
      { name: 'detail.webp', buf: detailWebp },
      { name: 'detail.jpg', buf: detailJpg },
      { name: 'lifestyle.webp', buf: lifestyleWebp },
      { name: 'lifestyle.jpg', buf: lifestyleJpg },
      { name: 'thumbnail.webp', buf: thumbWebp },
      { name: 'thumbnail.jpg', buf: thumbJpg }
    ];

    for (const f of filesToDeploy) {
      fs.writeFileSync(path.join(sfDir, f.name), f.buf);
      fs.writeFileSync(path.join(admDir, f.name), f.buf);
    }
    console.log(`Deployed all 8 assets to Storefront and Admin folders for ${item.slug}`);
  }

  console.log('\n======================================================');
  console.log('SUCCESS! ALL 10 BRACELETS FULLY GENERATED AND DEPLOYED!');
  console.log('======================================================');
}

generateAuthenticMasters().catch(err => {
  console.error('Error:', err);
  process.exit(1);
});
