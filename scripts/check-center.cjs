const path = require('path');
const sharp = require('../server/node_modules/sharp');
const BRAIN_DIR = 'C:/Users/nguye/.gemini/antigravity/brain/58605eb5-8e5f-482e-96c9-d8d9c2ce2253';

async function checkCenter() {
  const file = path.join(BRAIN_DIR, 'chuoi_hac_dieu_thach_obsidian_1794708020745.jpg');
  const { data, info } = await sharp(file).raw().toBuffer({ resolveWithObject: true });
  for (let y = 480; y <= 540; y += 15) {
    for (let x = 480; x <= 540; x += 15) {
      const idx = (y * info.width + x) * info.channels;
      console.log(`Pos (${x},${y}): R=${data[idx]}, G=${data[idx+1]}, B=${data[idx+2]}`);
    }
  }
}
checkCenter();
