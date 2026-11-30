const path = require('path');
const sharp = require('../server/node_modules/sharp');
const BRAIN_DIR = 'C:/Users/nguye/.gemini/antigravity/brain/58605eb5-8e5f-482e-96c9-d8d9c2ce2253';

async function checkBackground() {
  const file = path.join(BRAIN_DIR, 'chuoi_hac_dieu_thach_obsidian_1794708020745.jpg');
  const { data, info } = await sharp(file).raw().toBuffer({ resolveWithObject: true });
  const corners = [
    [10, 10], [512, 10], [1014, 10],
    [10, 512], [1014, 512],
    [10, 1014], [512, 1014], [1014, 1014]
  ];
  for (const [x, y] of corners) {
    const idx = (y * info.width + x) * info.channels;
    console.log(`Pos (${x},${y}): R=${data[idx]}, G=${data[idx+1]}, B=${data[idx+2]}`);
  }
}
checkBackground();
