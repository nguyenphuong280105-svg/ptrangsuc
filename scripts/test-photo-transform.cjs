const fs = require('fs');
const path = require('path');
const sharp = require('../server/node_modules/sharp');

const BRAIN_DIR = 'C:/Users/nguye/.gemini/antigravity/brain/58605eb5-8e5f-482e-96c9-d8d9c2ce2253';

async function testTransform() {
  const obsidianSrc = path.join(BRAIN_DIR, 'chuoi_hac_dieu_thach_obsidian_1794708020745.jpg');
  
  // Read raw pixels of obsidian
  const { data, info } = await sharp(obsidianSrc).raw().toBuffer({ resolveWithObject: true });
  const { width, height, channels } = info;
  console.log(`Dimensions: ${width}x${height}, channels: ${channels}`);

  // Let's create rose quartz:
  // For dark/bead pixels (luminance < 235), tint with warm translucent rose pink (R ~ 230, G ~ 160, B ~ 175)
  // while preserving the specular highlights (specular spots have high brightness) and contact shadows.
  const pinkData = Buffer.from(data);
  for (let i = 0; i < pinkData.length; i += channels) {
    const r = pinkData[i];
    const g = pinkData[i + 1];
    const b = pinkData[i + 2];

    // Background linen check: linen is warm cream (r > 220, g > 215, b > 200, low saturation)
    const isLinen = (r > 210 && g > 205 && b > 195 && Math.abs(r - g) < 25 && (r - b) < 40);
    
    if (!isLinen) {
      // It's a bead, highlight, or shadow
      const lum = (r * 0.299 + g * 0.587 + b * 0.114) / 255;
      
      if (lum > 0.85) {
        // Specular highlight: keep bright white gleam
        pinkData[i] = Math.min(255, Math.round(r * 1.05));
        pinkData[i + 1] = Math.min(255, Math.round(g * 1.02));
        pinkData[i + 2] = Math.min(255, Math.round(b * 1.05));
      } else if (lum < 0.15) {
        // Deep contact shadow under bead
        pinkData[i] = Math.round(r * 0.9);
        pinkData[i + 1] = Math.round(g * 0.85);
        pinkData[i + 2] = Math.round(b * 0.8);
      } else {
        // Body of rose quartz bead: translucent pastel rose pink with natural depth
        // lum ranges 0.15 to 0.85
        const norm = (lum - 0.15) / 0.7; // 0 to 1
        pinkData[i] = Math.min(255, Math.round(180 + norm * 70));     // Red
        pinkData[i + 1] = Math.min(255, Math.round(120 + norm * 80)); // Green
        pinkData[i + 2] = Math.min(255, Math.round(140 + norm * 85)); // Blue
      }
    }
  }

  const outTest = path.join(BRAIN_DIR, 'test_rose_quartz_photo.jpg');
  await sharp(pinkData, { raw: { width, height, channels } })
    .jpeg({ quality: 92 })
    .toFile(outTest);

  console.log('Saved test rose quartz photo:', outTest);
}

testTransform().catch(console.error);
