const fs = require('fs');
const path = require('path');

const rootDir = path.resolve(__dirname, '..');
const productsTsPath = path.join(rootDir, 'apps', 'storefront', 'src', 'lib', 'products.ts');
const new30JsonPath = path.join(rootDir, 'server', 'data', 'new-30-products.json');

const new30 = JSON.parse(fs.readFileSync(new30JsonPath, 'utf8'));
let content = fs.readFileSync(productsTsPath, 'utf8');

// Ensure needsPhoto in Product interface
if (!content.includes('needsPhoto?: boolean;')) {
  content = content.replace(
    'isHypoallergenic?: boolean;',
    'isHypoallergenic?: boolean;\n  needsPhoto?: boolean;\n  wristSizeMm?: number;'
  );
}

// Convert new30 objects to typescript code
const formattedProducts = new30.map((p) => {
  return `  {
    id: ${JSON.stringify(p.id)},
    category: ${JSON.stringify(p.category)},
    collection: ${JSON.stringify(p.collection)},
    name: ${JSON.stringify(p.name)},
    slug: ${JSON.stringify(p.slug)},
    basePrice: ${p.basePrice},
    element: ${JSON.stringify(p.element)},
    material: ${JSON.stringify(p.material)},
    stoneType: ${JSON.stringify(p.stoneType)},
    primaryColor: ${JSON.stringify(p.primaryColor)},
    isFeatured: ${p.isFeatured ? 'true' : 'false'},
    needsPhoto: ${p.needsPhoto ? 'true' : 'false'},
    description: ${JSON.stringify(p.description)},
    images: ${JSON.stringify(p.images)},
    targetGenders: ${JSON.stringify(p.targetGenders)},
    styles: ${JSON.stringify(p.styles)},
    suitableOccasions: ${JSON.stringify(p.suitableOccasions)},
    isHypoallergenic: ${p.isHypoallergenic ? 'true' : 'false'}${p.wristSizeMm ? `,\n    wristSizeMm: ${p.wristSizeMm}` : ''}
  },`;
}).join('\n');

const targetStr = `  {\n    id: 'prod-020', category: 'qua-tang',`;
if (!content.includes('prod-024')) {
  content = content.replace(
    /(\n\s*\{\s*id:\s*'prod-020'[\s\S]*?\n\s*\},\n)(\s*\];\s*\n\s*export type DataSource)/,
    `$1\n  // ── 30 SẢN PHẨM MỚI (HOÀNG KIM, BÍCH NGỌC, HỶ LẠC) ──────────────────\n${formattedProducts}\n$2`
  );
  fs.writeFileSync(productsTsPath, content, 'utf8');
  console.log('Successfully updated apps/storefront/src/lib/products.ts with 30 new products.');
} else {
  console.log('apps/storefront/src/lib/products.ts already contains prod-024.');
}
