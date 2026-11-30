const fs = require('fs');
const path = require('path');

const productsTsPath = path.resolve(__dirname, '../apps/storefront/src/lib/products.ts');
let content = fs.readFileSync(productsTsPath, 'utf8');

const brokenTarget = `];


    return normalized.length > 0 ? normalized : ALL_PRODUCTS;
  } catch {
    return ALL_PRODUCTS;
  }
}`;

const fixReplacement = `];

const DATA_SOURCE = process.env.NEXT_PUBLIC_DATA_SOURCE || 'json';
const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4088/api/v1';

let catalogCache: Product[] | null = null;
let catalogPromise: Promise<Product[]> | null = null;

function normalizeApiProduct(p: any): Product | null {
  if (!p) return null;
  return {
    id: String(p.id),
    slug: String(p.slug || p.id),
    name: String(p.name || 'Sản phẩm'),
    category: String(p.category || 'nhan'),
    material: String(p.material || ''),
    element: (p.element || 'WOOD') as FengShuiElement,
    basePrice: Number(p.basePrice || p.price || 0),
    isFeatured: Boolean(p.isFeatured),
    description: String(p.description || ''),
    images: Array.isArray(p.images) ? p.images : [],
    collection: p.collection || undefined,
  };
}

async function loadJsonCatalog(): Promise<Product[]> {
  try {
    const res = await fetch('/data/products.json', { cache: 'no-store' });
    if (!res.ok) return ALL_PRODUCTS;
    const json = await res.json();
    const rows = Array.isArray(json) ? json : Array.isArray(json?.data) ? json.data : [];
    const normalized = rows.map(normalizeApiProduct).filter(Boolean) as Product[];
    return normalized.length > 0 ? normalized : ALL_PRODUCTS;
  } catch {
    return ALL_PRODUCTS;
  }
}`;

content = content.replace(brokenTarget.replace(/\r?\n/g, '\r\n'), fixReplacement.replace(/\r?\n/g, '\r\n'));
content = content.replace(brokenTarget.replace(/\r?\n/g, '\n'), fixReplacement.replace(/\r?\n/g, '\n'));

fs.writeFileSync(productsTsPath, content, 'utf8');
console.log('✓ Successfully repaired products.ts');
