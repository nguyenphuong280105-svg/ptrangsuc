const fs = require('fs');
const path = require('path');

// 1. Update ProductCard.tsx
const productCardPath = path.resolve(__dirname, '../apps/storefront/src/components/ProductCard.tsx');
let cardContent = fs.readFileSync(productCardPath, 'utf8');

// Replace fallback URL
const oldCardTarget = `src={
              product.images?.[0] ||
              'https://images.openai.com/static-rsc-4/xJ0Sc_W8tOqA0rG9FqOZptwxTLhJpgRNgVypQBdslM81oHdF0rrmuIFwajN31cDjkxEYGnpGK43NgUrW6SOm49GFp-D5K8kNE0MF0cmHWVs_pM8pRgCA_bqWscchLqLGPULKyxa4j39zPw8l0uhETQwgXoQqLUpTnQ8FFta-3Rw?purpose=inline'
            }`;

const newCardReplacement = `src={product.images?.[0] || '/images/products/placeholder-jewelry.svg'}
            width={1200}
            height={1200}
            loading="lazy"
            onError={(e) => {
              (e.target as HTMLImageElement).src = '/images/products/placeholder-jewelry.svg';
            }}`;

cardContent = cardContent.replace(oldCardTarget.replace(/\r?\n/g, '\r\n'), newCardReplacement.replace(/\r?\n/g, '\r\n'));
cardContent = cardContent.replace(oldCardTarget.replace(/\r?\n/g, '\n'), newCardReplacement.replace(/\r?\n/g, '\n'));
fs.writeFileSync(productCardPath, cardContent, 'utf8');
console.log('✓ ProductCard.tsx updated.');

// 2. Update ProductDetailModal.tsx
const modalPath = path.resolve(__dirname, '../apps/storefront/src/components/ProductDetailModal.tsx');
let modalContent = fs.readFileSync(modalPath, 'utf8');

const oldModalTarget = `src={
                product.images?.[0] ||
                'https://images.openai.com/static-rsc-4/xJ0Sc_W8tOqA0rG9FqOZptwxTLhJpgRNgVypQBdslM81oHdF0rrmuIFwajN31cDjkxEYGnpGK43NgUrW6SOm49GFp-D5K8kNE0MF0cmHWVs_pM8pRgCA_bqWscchLqLGPULKyxa4j39zPw8l0uhETQwgXoQqLUpTnQ8FFta-3Rw?purpose=inline'
              }`;

const newModalReplacement = `src={product.images?.[selectedImageIndex || 0] || product.images?.[0] || '/images/products/placeholder-jewelry.svg'}
              width={1200}
              height={1200}
              onError={(e) => {
                (e.target as HTMLImageElement).src = '/images/products/placeholder-jewelry.svg';
              }}`;

modalContent = modalContent.replace(oldModalTarget.replace(/\r?\n/g, '\r\n'), newModalReplacement.replace(/\r?\n/g, '\r\n'));
modalContent = modalContent.replace(oldModalTarget.replace(/\r?\n/g, '\n'), newModalReplacement.replace(/\r?\n/g, '\n'));

// Add thumbnail selector if product has multiple images
if (!modalContent.includes('selectedImageIndex')) {
  // Add state
  modalContent = modalContent.replace(
    'const [added, setAdded] = useState(false);',
    'const [added, setAdded] = useState(false);\n  const [selectedImageIndex, setSelectedImageIndex] = useState(0);'
  );

  // Add thumbnail buttons under the main image
  const galleryThumbnails = `
          {Array.isArray(product.images) && product.images.length > 1 && (
            <div className="w-full mt-3 flex gap-2 justify-center">
              {product.images.map((img: string, idx: number) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setSelectedImageIndex(idx)}
                  className={\`w-14 h-14 border p-0.5 bg-white transition-all \${
                    selectedImageIndex === idx ? 'border-[#8A6420] ring-2 ring-[#8A6420]/30' : 'border-[rgba(63,23,19,0.2)] opacity-70 hover:opacity-100'
                  }\`}
                >
                  <img src={img} alt={\`Thumbnail \${idx + 1}\`} className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
`;

  modalContent = modalContent.replace(
    '<div className="w-full mt-4 p-3 bg-[#F7EFDF]',
    `${galleryThumbnails}\n          <div className="w-full mt-4 p-3 bg-[#F7EFDF]`
  );
}

fs.writeFileSync(modalPath, modalContent, 'utf8');
console.log('✓ ProductDetailModal.tsx updated.');
