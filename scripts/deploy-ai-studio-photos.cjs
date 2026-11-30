const fs = require('fs');
const path = require('path');
const sharp = require('../server/node_modules/sharp');

const BRAIN_DIR = 'C:/Users/nguye/.gemini/antigravity/brain/58605eb5-8e5f-482e-96c9-d8d9c2ce2253';
const STOREFRONT_IMG_DIR = path.resolve(__dirname, '../apps/storefront/public/images/products');
const ADMIN_IMG_DIR = path.resolve(__dirname, '../apps/admin/public/images/products');

const PRODUCT_MAPPING = [
  {
    id: 'prod-011',
    slug: 'vong-tay-luc-phi-thuy-phat-thu',
    prefix: 'burmese_jadeite_bracelet',
    name: 'Vòng Tay Lục Phỉ Thúy Phật Thủ'
  },
  {
    id: 'prod-015',
    slug: 'vong-tay-thach-anh-hong-mat-trang',
    prefix: 'rose_quartz_moonstone_bracelet',
    name: 'Vòng Tay Thạch Anh Hồng Hạt Mặt Trăng'
  },
  {
    id: 'prod-019',
    slug: 'hop-qua-sinh-nhat-thach-anh-tim-7-hat',
    prefix: 'amethyst_gift_box_bracelet',
    name: 'Hộp Quà Sinh Nhật Thạch Anh Tím 7 Hạt'
  },
  {
    id: 'prod-020',
    slug: 'set-cap-vong-tay-cap-doi-obsidian-ngoc-trai',
    prefix: 'couple_obsidian_pearl_bracelets',
    name: 'Set Cặp Vòng Tay Cặp Đôi Obsidian & Ngọc Trai'
  },
  {
    id: 'prod-029',
    slug: 'vong-tay-vang-18k-da-mat-ho-hoang-gia',
    prefix: 'tiger_eye_gold_bracelet',
    name: 'Vòng Tay Vàng 18K Đính Đá Mắt Hổ Hoàng Gia'
  },
  {
    id: 'prod-030',
    slug: 'vong-tay-thach-anh-dau-tay-xanh-khoen-vang-10k',
    prefix: 'green_strawberry_quartz_gold_bracelet',
    name: 'Vòng Tay Thạch Anh Dâu Tây Xanh & Khoen Vàng 10K'
  },
  {
    id: 'prod-039',
    slug: 'vong-tay-luc-phi-thuy-hoa-sen-vang-14k',
    prefix: 'jade_gold_lotus_bracelet',
    name: 'Vòng Tay Lục Phỉ Thúy Hoa Sen Vàng 14K'
  },
  {
    id: 'prod-040',
    slug: 'chuoi-vong-tay-hac-thach-obsidian-bi-bac-925',
    prefix: 'obsidian_silver_bracelet',
    name: 'Chuỗi Vòng Tay Hắc Thạch Obsidian & Bi Bạc 925'
  },
  {
    id: 'prod-049',
    slug: 'hop-qua-vong-tay-thach-anh-toc-vang-tram-huong',
    prefix: 'golden_rutile_agarwood_gift_set',
    name: 'Hộp Quà Vòng Tay Thạch Anh Tóc Vàng & Dầu Gỗ Thơm'
  },
  {
    id: 'prod-050',
    slug: 'vong-tay-thach-anh-tim-charm-bac-925',
    prefix: 'amethyst_silver_charm_bracelet',
    name: 'Vòng Tay Thạch Anh Tím Hạt Tròn & Charm Bạc 925'
  }
];

function findLatestFile(prefix) {
  const files = fs.readdirSync(BRAIN_DIR)
    .filter(f => f.startsWith(prefix) && f.endsWith('.jpg'))
    .map(f => ({
      name: f,
      time: fs.statSync(path.join(BRAIN_DIR, f)).mtimeMs
    }))
    .sort((a, b) => b.time - a.time);

  return files.length > 0 ? path.join(BRAIN_DIR, files[0].name) : null;
}

async function deploy() {
  console.log('Deploying luxury studio photographs to Storefront and Admin...\n');

  for (const item of PRODUCT_MAPPING) {
    const srcFile = findLatestFile(item.prefix);
    if (!srcFile) {
      console.warn(`[WAITING] No photo found yet for ${item.id} (${item.prefix})`);
      continue;
    }

    console.log(`[PROCESSING] [${item.id}] ${item.name}`);
    console.log(`   Source: ${path.basename(srcFile)}`);

    const sfDir = path.join(STOREFRONT_IMG_DIR, item.slug);
    const admDir = path.join(ADMIN_IMG_DIR, item.slug);
    fs.mkdirSync(sfDir, { recursive: true });
    fs.mkdirSync(admDir, { recursive: true });

    const meta = await sharp(srcFile).metadata();
    const { width, height } = meta;

    // 1. MAIN (1200x1200)
    const mainWebp = await sharp(srcFile)
      .resize(1200, 1200, { fit: 'cover', position: 'center' })
      .webp({ quality: 86, effort: 5 })
      .toBuffer();

    const mainJpg = await sharp(srcFile)
      .resize(1200, 1200, { fit: 'cover', position: 'center' })
      .jpeg({ quality: 86, mozjpeg: true })
      .toBuffer();

    // 2. DETAIL (Zoom 60% crop into focal center)
    const cropSize = Math.round(Math.min(width, height) * 0.60);
    const left = Math.round((width - cropSize) / 2);
    const top = Math.round((height - cropSize) / 2);

    const detailWebp = await sharp(srcFile)
      .extract({ left, top, width: cropSize, height: cropSize })
      .resize(1200, 1200, { fit: 'cover' })
      .modulate({ brightness: 1.02, saturation: 1.05 })
      .webp({ quality: 84, effort: 5 })
      .toBuffer();

    const detailJpg = await sharp(srcFile)
      .extract({ left, top, width: cropSize, height: cropSize })
      .resize(1200, 1200, { fit: 'cover' })
      .modulate({ brightness: 1.02, saturation: 1.05 })
      .jpeg({ quality: 84, mozjpeg: true })
      .toBuffer();

    // 3. LIFESTYLE (Subtle warm mood)
    const lifestyleWebp = await sharp(srcFile)
      .resize(1200, 1200, { fit: 'cover', position: 'center' })
      .modulate({ brightness: 0.99, saturation: 1.02 })
      .webp({ quality: 84, effort: 5 })
      .toBuffer();

    const lifestyleJpg = await sharp(srcFile)
      .resize(1200, 1200, { fit: 'cover', position: 'center' })
      .modulate({ brightness: 0.99, saturation: 1.02 })
      .jpeg({ quality: 84, mozjpeg: true })
      .toBuffer();

    // 4. THUMBNAIL (400x400)
    const thumbWebp = await sharp(srcFile)
      .resize(400, 400, { fit: 'cover', position: 'center' })
      .webp({ quality: 82, effort: 4 })
      .toBuffer();

    const thumbJpg = await sharp(srcFile)
      .resize(400, 400, { fit: 'cover', position: 'center' })
      .jpeg({ quality: 82, mozjpeg: true })
      .toBuffer();

    const assets = [
      { name: 'main.webp', buf: mainWebp },
      { name: 'main.jpg', buf: mainJpg },
      { name: 'detail.webp', buf: detailWebp },
      { name: 'detail.jpg', buf: detailJpg },
      { name: 'lifestyle.webp', buf: lifestyleWebp },
      { name: 'lifestyle.jpg', buf: lifestyleJpg },
      { name: 'thumbnail.webp', buf: thumbWebp },
      { name: 'thumbnail.jpg', buf: thumbJpg }
    ];

    for (const asset of assets) {
      fs.writeFileSync(path.join(sfDir, asset.name), asset.buf);
      fs.writeFileSync(path.join(admDir, asset.name), asset.buf);
    }

    console.log(`   -> Successfully deployed all 8 formats for ${item.slug}`);
  }

  console.log('\nDeployment process completed!');
}

deploy().catch(console.error);
