const path = require('path');
const sharp = require('../server/node_modules/sharp');

const BRAIN_DIR = 'C:/Users/nguye/.gemini/antigravity/brain/58605eb5-8e5f-482e-96c9-d8d9c2ce2253';

async function main() {
  const file = path.join(BRAIN_DIR, 'chuoi_hac_dieu_thach_obsidian_1794708020745.jpg');
  const meta = await sharp(file).metadata();
  console.log('Obsidian master metadata:', {
    format: meta.format,
    width: meta.width,
    height: meta.height,
    channels: meta.channels,
    space: meta.space
  });
}

main().catch(console.error);
