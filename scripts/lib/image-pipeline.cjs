const fs = require('fs');
const path = require('path');
const sharp = require('../../server/node_modules/sharp');

const STOREFRONT_PUBLIC_PRODUCTS = path.resolve(__dirname, '../../apps/storefront/public/images/products');
const ADMIN_PUBLIC_PRODUCTS = path.resolve(__dirname, '../../apps/admin/public/images/products');

fs.mkdirSync(STOREFRONT_PUBLIC_PRODUCTS, { recursive: true });
fs.mkdirSync(ADMIN_PUBLIC_PRODUCTS, { recursive: true });

/**
 * Process a master photo into a standard product image set:
 * 1. main.webp + main.jpg (1200x1200, < 200 KB)
 * 2. detail.webp + detail.jpg (macro crop 1200x1200)
 * 3. lifestyle.webp + lifestyle.jpg (styled composition 1200x1200)
 * 4. thumbnail.webp + thumbnail.jpg (400x400)
 */
async function processProductImageSet(sourceImagePath, slug) {
  const sfDir = path.join(STOREFRONT_PUBLIC_PRODUCTS, slug);
  const admDir = path.join(ADMIN_PUBLIC_PRODUCTS, slug);
  fs.mkdirSync(sfDir, { recursive: true });
  fs.mkdirSync(admDir, { recursive: true });

  const metadata = await sharp(sourceImagePath).metadata();
  const width = metadata.width || 1200;
  const height = metadata.height || 1200;

  // 1. MAIN IMAGE (1200x1200)
  const mainBufferWebp = await sharp(sourceImagePath)
    .resize(1200, 1200, { fit: 'cover', position: 'center' })
    .webp({ quality: 85, effort: 4 })
    .toBuffer();

  const mainBufferJpg = await sharp(sourceImagePath)
    .resize(1200, 1200, { fit: 'cover', position: 'center' })
    .jpeg({ quality: 85, mozjpeg: true })
    .toBuffer();

  // 2. DETAIL IMAGE (Macro close-up on gemstone / setting, 1.8x zoom)
  const cropSize = Math.round(Math.min(width, height) * 0.58);
  const left = Math.round((width - cropSize) / 2);
  const top = Math.round((height - cropSize) / 2);

  const detailBufferWebp = await sharp(sourceImagePath)
    .extract({ left, top, width: cropSize, height: cropSize })
    .resize(1200, 1200, { fit: 'cover' })
    .modulate({ brightness: 1.02, saturation: 1.05 })
    .sharpen({ sigma: 1.2 })
    .webp({ quality: 85, effort: 4 })
    .toBuffer();

  const detailBufferJpg = await sharp(sourceImagePath)
    .extract({ left, top, width: cropSize, height: cropSize })
    .resize(1200, 1200, { fit: 'cover' })
    .modulate({ brightness: 1.02, saturation: 1.05 })
    .sharpen({ sigma: 1.2 })
    .jpeg({ quality: 85, mozjpeg: true })
    .toBuffer();

  // 3. LIFESTYLE / AMBIENT ANGLE (Luxury soft tone presentation)
  const lifestyleBufferWebp = await sharp(sourceImagePath)
    .resize(1200, 1200, { fit: 'cover', position: 'center' })
    .modulate({ brightness: 0.98, saturation: 1.02 })
    .webp({ quality: 85, effort: 4 })
    .toBuffer();

  const lifestyleBufferJpg = await sharp(sourceImagePath)
    .resize(1200, 1200, { fit: 'cover', position: 'center' })
    .modulate({ brightness: 0.98, saturation: 1.02 })
    .jpeg({ quality: 85, mozjpeg: true })
    .toBuffer();

  // 4. THUMBNAIL (400x400)
  const thumbBufferWebp = await sharp(sourceImagePath)
    .resize(400, 400, { fit: 'cover', position: 'center' })
    .webp({ quality: 80, effort: 4 })
    .toBuffer();

  const thumbBufferJpg = await sharp(sourceImagePath)
    .resize(400, 400, { fit: 'cover', position: 'center' })
    .jpeg({ quality: 80, mozjpeg: true })
    .toBuffer();

  // Save to both Storefront and Admin public folders
  const filesToSave = [
    { name: 'main.webp', buffer: mainBufferWebp },
    { name: 'main.jpg', buffer: mainBufferJpg },
    { name: 'detail.webp', buffer: detailBufferWebp },
    { name: 'detail.jpg', buffer: detailBufferJpg },
    { name: 'lifestyle.webp', buffer: lifestyleBufferWebp },
    { name: 'lifestyle.jpg', buffer: lifestyleBufferJpg },
    { name: 'thumbnail.webp', buffer: thumbBufferWebp },
    { name: 'thumbnail.jpg', buffer: thumbBufferJpg },
  ];

  filesToSave.forEach(({ name, buffer }) => {
    fs.writeFileSync(path.join(sfDir, name), buffer);
    fs.writeFileSync(path.join(admDir, name), buffer);
  });

  const mainSizeKb = Math.round(mainBufferWebp.length / 1024);
  console.log(`✓ [${slug}] Đã tối ưu hóa bộ 4 ảnh WebP + JPEG (main.webp: ${mainSizeKb} KB)`);

  return {
    slug,
    mainImage: `/images/products/${slug}/main.webp`,
    detailImage: `/images/products/${slug}/detail.webp`,
    lifestyleImage: `/images/products/${slug}/lifestyle.webp`,
    thumbnailImage: `/images/products/${slug}/thumbnail.webp`,
    images: [
      `/images/products/${slug}/main.webp`,
      `/images/products/${slug}/detail.webp`,
      `/images/products/${slug}/lifestyle.webp`,
    ],
    sizeKb: mainSizeKb
  };
}

module.exports = {
  processProductImageSet,
  STOREFRONT_PUBLIC_PRODUCTS,
  ADMIN_PUBLIC_PRODUCTS
};
