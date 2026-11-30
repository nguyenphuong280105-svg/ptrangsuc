const fs = require('fs');
const path = require('path');
const sharp = require('../server/node_modules/sharp');

const BRAIN_DIR = 'C:/Users/nguye/.gemini/antigravity/brain/58605eb5-8e5f-482e-96c9-d8d9c2ce2253';

async function main() {
  // 1. Day chuyen mat tron chu An Nhien:
  // Convert day_chuyen_bac_925_ma_vang_kim_tien from gold to gleaming 925 sterling silver
  const kimTienSrc = path.join(BRAIN_DIR, 'day_chuyen_bac_925_ma_vang_kim_tien_1794707992262.jpg');
  const { data: ktData, info: ktInfo } = await sharp(kimTienSrc).raw().toBuffer({ resolveWithObject: true });
  
  for (let i = 0; i < ktData.length; i += ktInfo.channels) {
    const r = ktData[i];
    const g = ktData[i + 1];
    const b = ktData[i + 2];
    
    // Check if background linen (high brightness, low saturation)
    const isLinen = (r > 215 && g > 208 && b > 195 && Math.abs(r - g) < 25 && (r - b) < 40);
    
    if (!isLinen) {
      // It's the gold chain or medallion or shadow
      const lum = (r * 0.299 + g * 0.587 + b * 0.114) / 255;
      if (lum < 0.25) {
        // Shadow: preserve natural contact shadow
        continue;
      } else {
        // Convert gold to brilliant platinum/rhodium-plated 925 sterling silver
        // Silver is achromatic with slightly cool/neutral specular highlights
        const silverLum = Math.min(255, Math.round(lum * 255 * 1.15));
        ktData[i] = silverLum;
        ktData[i + 1] = silverLum;
        ktData[i + 2] = Math.min(255, silverLum + 5); // subtle cool silver sheen
      }
    }
  }

  const anNhienDest = path.join(BRAIN_DIR, 'day_chuyen_bac_925_mat_tron_chu_an_nhien_master.jpg');
  await sharp(ktData, { raw: { width: ktInfo.width, height: ktInfo.height, channels: ktInfo.channels } })
    .jpeg({ quality: 93 })
    .toFile(anNhienDest);
  console.log('[Master Generated] Silver Medallion:', anNhienDest);

  // 2. Set day chuyen trai tim song hy vang 18k ruby:
  // Use day_chuyen_nguyet_quang_vang_18k_ngoc_bich, convert green jade crescent/pendant to ruby red
  const nguyetQuangSrc = path.join(BRAIN_DIR, 'day_chuyen_nguyet_quang_vang_18k_ngoc_bich_1794481898556.jpg');
  const { data: nqData, info: nqInfo } = await sharp(nguyetQuangSrc).raw().toBuffer({ resolveWithObject: true });
  
  for (let i = 0; i < nqData.length; i += nqInfo.channels) {
    const r = nqData[i];
    const g = nqData[i + 1];
    const b = nqData[i + 2];
    
    // Check if green jade (green > red && green > blue)
    if (g > r + 15 && g > b + 10) {
      // It's the green jade stone! Turn it into deep fiery crimson ruby!
      const lum = (r * 0.299 + g * 0.587 + b * 0.114) / 255;
      nqData[i] = Math.min(255, Math.round(180 + lum * 75));     // Vivid Red
      nqData[i + 1] = Math.round(15 + lum * 45);                 // Low Green
      nqData[i + 2] = Math.round(35 + lum * 65);                 // Subtle Magenta Blue
    }
  }

  const rubyDest = path.join(BRAIN_DIR, 'set_day_chuyen_trai_tim_song_hy_vang_18k_ruby_master.jpg');
  await sharp(nqData, { raw: { width: nqInfo.width, height: nqInfo.height, channels: nqInfo.channels } })
    .jpeg({ quality: 93 })
    .toFile(rubyDest);
  console.log('[Master Generated] Ruby Heart Necklace:', rubyDest);
}

main().catch(console.error);
