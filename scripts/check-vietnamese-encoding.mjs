import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const scanRoots = ['apps', 'packages', 'prisma', 'scripts', 'server'];
const textExtensions = new Set([
  '.cjs', '.css', '.csv', '.html', '.js', '.json', '.jsx', '.md',
  '.mjs', '.prisma', '.sql', '.svg', '.ts', '.tsx', '.txt', '.xml',
  '.yaml', '.yml',
]);
const ignoredDirectories = new Set(['.next', '.turbo', 'coverage', 'dist', 'node_modules']);
const replacementPlaceholder = String.fromCharCode(63);
const corruptedVietnameseMarkers = [
  'Qu~n l~', 'S~n ph~m', 'Bi~n th~', 'Danh m~c', 'T~n s~n ph~m',
  '~~n gi~', '~~c t~nh', 'Tr~ng th~i', 'Thao t~c', 'N~i b~t',
  '~ang b~n', 'S~a', 'X~a', 'Th~m s~n ph~m', 'Kh~ng th~', 'H~y',
  'C~p nh~t', 'L~u s~n ph~m', 'Ng~c t~ nhi~n', 'Ng~ h~nh',
  'B~ng tai', 'D~y chuy~n', 'Nh~n', 'V~ng tay', 'Ch~t li~u',
  'M~ t~', '~~t l~m', 'y~u c~u', 'M~C', 'TH~Y', 'H~A', 'option value="TH~"',
].map((marker) => marker.replace(/~/g, replacementPlaceholder).toLocaleLowerCase('vi'));

const failures = [];

async function scanDirectory(directory) {
  let entries;
  try {
    entries = await readdir(directory, { withFileTypes: true });
  } catch (error) {
    failures.push(`${path.relative(root, directory)}: không thể đọc tệp (${error.message})`);
    return;
  }

  await Promise.all(entries.map(async (entry) => {
    const filePath = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      if (!ignoredDirectories.has(entry.name)) await scanDirectory(filePath);
      return;
    }

    if (!entry.isFile() || !textExtensions.has(path.extname(entry.name).toLowerCase())) return;

    const relativePath = path.relative(root, filePath);
    const bytes = await readFile(filePath);
    let content;
    try {
      content = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
    } catch {
      failures.push(`${relativePath}: không phải UTF-8 hợp lệ`);
      return;
    }

    if (content.includes('\uFFFD')) failures.push(`${relativePath}: chứa ký tự thay thế U+FFFD`);
    const normalizedContent = content.toLocaleLowerCase('vi');
    const matchedMarker = corruptedVietnameseMarkers.find((marker) => normalizedContent.includes(marker));
    if (matchedMarker) {
      failures.push(`${relativePath}: có dấu hiệu dấu tiếng Việt bị thay bằng '?' (${matchedMarker})`);
    }
  }));
}

for (const directory of scanRoots) {
  await scanDirectory(path.join(root, directory));
}

if (failures.length) {
  console.error('Kiểm tra mã hóa và dấu tiếng Việt thất bại:');
  for (const failure of failures) console.error(`- ${failure}`);
  process.exitCode = 1;
} else {
  console.log('Đã kiểm tra UTF-8 và dấu tiếng Việt trong mã nguồn, dữ liệu ứng dụng, seed và lược đồ.');
}
