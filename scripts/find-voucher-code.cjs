const fs = require('fs');
const path = require('path');

function searchDir(dir, pattern, results = []) {
  if (!fs.existsSync(dir)) return results;
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (!['node_modules', '.next', '.git'].includes(entry.name)) {
        searchDir(fullPath, pattern, results);
      }
    } else if (entry.isFile() && /\.(js|ts|tsx|jsx|cjs|mjs|json)$/.test(entry.name)) {
      try {
        const content = fs.readFileSync(fullPath, 'utf8');
        if (pattern.test(content)) {
          results.push(fullPath);
        }
      } catch (e) {}
    }
  }
  return results;
}

const root = path.resolve(__dirname, '..');
console.log('Matches for PTS10:');
console.log(searchDir(root, /PTS10/));

console.log('Matches for FREESHIP:');
console.log(searchDir(root, /FREESHIP/));
