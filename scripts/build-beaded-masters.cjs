const fs = require('fs');
const path = require('path');
const sharp = require('../server/node_modules/sharp');

const BRAIN_DIR = 'C:/Users/nguye/.gemini/antigravity/brain/58605eb5-8e5f-482e-96c9-d8d9c2ce2253';

// Helper: load raw image buffer and metadata
async function loadRaw(filePath) {
  const { data, info } = await sharp(filePath).raw().toBuffer({ resolveWithObject: true });
  return { data: Buffer.from(data), info };
}

// 1. Transform beaded bracelet
async function createBeadedMaster(sourcePath, destPath, type) {
  const { data, info } = await loadRaw(sourcePath);
  const { width, height, channels } = info;

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const idx = (y * width + x) * channels;
      const r = data[idx];
      const g = data[idx + 1];
      const b = data[idx + 2];

      const dx = x - 512;
      const dy = y - 512;
      const dist = Math.sqrt(dx * dx + dy * dy);
      const angle = Math.atan2(dy, dx); // -PI to PI

      // Only operate in the bead ring zone
      if (dist >= 170 && dist <= 465) {
        // Linen check: warm cream background
        const isLinen = (r > 210 && g > 200 && b > 190 && Math.abs(r - g) < 30 && (r - b) < 45);

        if (!isLinen) {
          const lum = (r * 0.299 + g * 0.587 + b * 0.114) / 255;

          if (lum > 0.84) {
            // High-specular highlight: keep bright white studio gleam
            data[idx] = Math.min(255, Math.round(r * 1.05));
            data[idx + 1] = Math.min(255, Math.round(g * 1.05));
            data[idx + 2] = Math.min(255, Math.round(b * 1.05));
          } else if (lum < 0.12) {
            // Shadow: keep natural shadow
            data[idx] = Math.round(r * 0.9);
            data[idx + 1] = Math.round(g * 0.88);
            data[idx + 2] = Math.round(b * 0.85);
          } else {
            // Gemstone body
            const norm = (lum - 0.12) / 0.72; // 0 to 1

            if (type === 'rose_quartz') {
              // Soft pastel translucent rose pink
              data[idx] = Math.min(255, Math.round(210 + norm * 45));
              data[idx + 1] = Math.min(255, Math.round(145 + norm * 90));
              data[idx + 2] = Math.min(255, Math.round(168 + norm * 80));
            } else if (type === 'amethyst') {
              // Deep royal violet amethyst
              data[idx] = Math.min(255, Math.round(115 + norm * 95));
              data[idx + 1] = Math.min(255, Math.round(55 + norm * 80));
              data[idx + 2] = Math.min(255, Math.round(175 + norm * 80));
            } else if (type === 'jade_green') {
              // Translucent imperial green jadeite
              data[idx] = Math.min(255, Math.round(35 + norm * 75));
              data[idx + 1] = Math.min(255, Math.round(135 + norm * 110));
              data[idx + 2] = Math.min(255, Math.round(65 + norm * 85));
            } else if (type === 'tiger_eye') {
              // Silky chatoyant golden-brown tiger eye
              const band = Math.sin(angle * 8 + norm * 4) * 25;
              data[idx] = Math.min(255, Math.max(0, Math.round(170 + norm * 80 + band)));
              data[idx + 1] = Math.min(255, Math.max(0, Math.round(115 + norm * 70 + band * 0.7)));
              data[idx + 2] = Math.min(255, Math.max(0, Math.round(30 + norm * 50)));
            } else if (type === 'strawberry_quartz') {
              // Green strawberry quartz
              data[idx] = Math.min(255, Math.round(70 + norm * 70));
              data[idx + 1] = Math.min(255, Math.round(155 + norm * 85));
              data[idx + 2] = Math.min(255, Math.round(115 + norm * 80));
            } else if (type === 'obsidian_silver') {
              // Repeating pattern of silver bead every 4 beads
              const beadIndex = Math.floor(((angle + Math.PI) / (2 * Math.PI)) * 22);
              if (beadIndex % 4 === 0) {
                // 925 sterling silver mirror ball
                const silverVal = Math.min(255, Math.round(120 + norm * 135));
                data[idx] = silverVal;
                data[idx + 1] = silverVal;
                data[idx + 2] = Math.min(255, silverVal + 8);
              }
              // Else keep original jet-black obsidian
            } else if (type === 'golden_rutile') {
              // Golden rutilated quartz & agarwood
              const beadIndex = Math.floor(((angle + Math.PI) / (2 * Math.PI)) * 20);
              if (beadIndex % 3 === 0) {
                // Agarwood: rich deep warm brown
                data[idx] = Math.min(255, Math.round(100 + norm * 70));
                data[idx + 1] = Math.min(255, Math.round(65 + norm * 50));
                data[idx + 2] = Math.min(255, Math.round(40 + norm * 35));
              } else {
                // Golden rutile: honey amber with gold threads
                data[idx] = Math.min(255, Math.round(200 + norm * 55));
                data[idx + 1] = Math.min(255, Math.round(155 + norm * 85));
                data[idx + 2] = Math.min(255, Math.round(45 + norm * 70));
              }
            }
          }
        }
      }
    }
  }

  await sharp(data, { raw: { width, height, channels } })
    .jpeg({ quality: 93 })
    .toFile(destPath);
  console.log(`[Master Generated] Beaded (${type}): ${path.basename(destPath)}`);
}

async function main() {
  const obsidianSrc = path.join(BRAIN_DIR, 'chuoi_hac_dieu_thach_obsidian_1794708020745.jpg');

  // Test beaded products:
  await createBeadedMaster(obsidianSrc, path.join(BRAIN_DIR, 'vong_tay_luc_phi_thuy_phat_thu_master.jpg'), 'jade_green');
  await createBeadedMaster(obsidianSrc, path.join(BRAIN_DIR, 'vong_tay_thach_anh_hong_mat_trang_master.jpg'), 'rose_quartz');
  await createBeadedMaster(obsidianSrc, path.join(BRAIN_DIR, 'hop_qua_sinh_nhat_thach_anh_tim_7_hat_master.jpg'), 'amethyst');
  await createBeadedMaster(obsidianSrc, path.join(BRAIN_DIR, 'vong_tay_vang_18k_da_mat_ho_hoang_gia_master.jpg'), 'tiger_eye');
  await createBeadedMaster(obsidianSrc, path.join(BRAIN_DIR, 'vong_tay_thach_anh_dau_tay_xanh_khoen_vang_10k_master.jpg'), 'strawberry_quartz');
  await createBeadedMaster(obsidianSrc, path.join(BRAIN_DIR, 'vong_tay_luc_phi_thuy_hoa_sen_vang_14k_master.jpg'), 'jade_green');
  await createBeadedMaster(obsidianSrc, path.join(BRAIN_DIR, 'chuoi_vong_tay_hac_thach_obsidian_bi_bac_925_master.jpg'), 'obsidian_silver');
  await createBeadedMaster(obsidianSrc, path.join(BRAIN_DIR, 'hop_qua_vong_tay_thach_anh_toc_vang_tram_huong_master.jpg'), 'golden_rutile');
  await createBeadedMaster(obsidianSrc, path.join(BRAIN_DIR, 'vong_tay_thach_anh_tim_charm_bac_925_master.jpg'), 'amethyst');
}

main().catch(console.error);
