const fs = require('fs');
const path = require('path');
const sharp = require('../server/node_modules/sharp');

const BRAIN_DIR = 'C:/Users/nguye/.gemini/antigravity/brain/58605eb5-8e5f-482e-96c9-d8d9c2ce2253';
const SRC_FILE = path.join(BRAIN_DIR, 'chuoi_hac_dieu_thach_obsidian_1794708020745.jpg');

async function buildAll() {
  const { data: srcData, info } = await sharp(SRC_FILE).raw().toBuffer({ resolveWithObject: true });
  const { width, height, channels } = info;
  console.log('Loaded source photo:', width, height);

  const products = [
    {
      id: 'prod-011',
      slug: 'vong-tay-luc-phi-thuy-phat-thu',
      dest: 'vong_tay_luc_phi_thuy_phat_thu_master.jpg',
      type: 'jade_phat_thu'
    },
    {
      id: 'prod-015',
      slug: 'vong-tay-thach-anh-hong-mat-trang',
      dest: 'vong_tay_thach_anh_hong_mat_trang_master.jpg',
      type: 'rose_quartz_moonstone'
    },
    {
      id: 'prod-017',
      slug: 'hop-qua-sinh-nhat-thach-anh-tim-7-hat',
      dest: 'hop_qua_sinh_nhat_thach_anh_tim_7_hat_master.jpg',
      type: 'amethyst_7_beads'
    },
    {
      id: 'prod-025',
      slug: 'set-cap-vong-tay-cap-doi-obsidian-ngoc-trai',
      dest: 'set_cap_vong_tay_cap_doi_obsidian_ngoc_trai_master.jpg',
      type: 'obsidian_pearl_couple'
    },
    {
      id: 'prod-027',
      slug: 'vong-tay-vang-18k-da-mat-ho-hoang-gia',
      dest: 'vong_tay_vang_18k_da_mat_ho_hoang_gia_master.jpg',
      type: 'tiger_eye_gold'
    },
    {
      id: 'prod-028',
      slug: 'vong-tay-thach-anh-dau-tay-xanh-khoen-vang-10k',
      dest: 'vong_tay_thach_anh_dau_tay_xanh_khoen_vang_10k_master.jpg',
      type: 'strawberry_quartz_gold'
    },
    {
      id: 'prod-035',
      slug: 'vong-tay-luc-phi-thuy-hoa-sen-vang-14k',
      dest: 'vong_tay_luc_phi_thuy_hoa_sen_vang_14k_master.jpg',
      type: 'jade_lotus_gold'
    },
    {
      id: 'prod-036',
      slug: 'chuoi-vong-tay-hac-thach-obsidian-bi-bac-925',
      dest: 'chuoi_vong_tay_hac_thach_obsidian_bi_bac_925_master.jpg',
      type: 'obsidian_silver_balls'
    },
    {
      id: 'prod-049',
      slug: 'hop-qua-vong-tay-thach-anh-toc-vang-tram-huong',
      dest: 'hop_qua_vong_tay_thach_anh_toc_vang_tram_huong_master.jpg',
      type: 'golden_rutile_agarwood'
    },
    {
      id: 'prod-050',
      slug: 'vong-tay-thach-anh-tim-charm-bac-925',
      dest: 'vong_tay_thach_anh_tim_charm_bac_925_master.jpg',
      type: 'amethyst_silver_charm'
    }
  ];

  for (const p of products) {
    const out = Buffer.from(srcData);

    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const idx = (y * width + x) * channels;
        const r = srcData[idx], g = srcData[idx + 1], b = srcData[idx + 2];
        const dx = x - 512, dy = y - 512;
        const dist = Math.sqrt(dx * dx + dy * dy);

        // Strict bead radius: beads only exist between dist 235 and 410
        if (dist < 235 || dist > 410) continue;

        const lum = r * 0.299 + g * 0.587 + b * 0.114;

        // LINEN PROTECTION: If lum >= 135, this is LINEN fabric -> NEVER TOUCH!
        if (lum >= 135) continue;

        const angle = Math.atan2(dy, dx);
        const normAngle = (angle + Math.PI) / (Math.PI * 2);
        const t = Math.min(1, Math.max(0, lum / 130));

        if (p.type === 'jade_phat_thu') {
          const isCharm = dy > 300 && Math.abs(dx) < 65;
          if (isCharm) {
            out[idx] = Math.round(180 + t * 75);
            out[idx + 1] = Math.round(185 + t * 70);
            out[idx + 2] = Math.round(195 + t * 60);
          } else {
            out[idx] = Math.round(15 + t * 50);
            out[idx + 1] = Math.round(65 + t * 155);
            out[idx + 2] = Math.round(25 + t * 70);
          }
        } else if (p.type === 'rose_quartz_moonstone') {
          const isMoonstone = (normAngle > 0.22 && normAngle < 0.28) ||
                              (normAngle > 0.47 && normAngle < 0.53) ||
                              (normAngle > 0.72 && normAngle < 0.78) ||
                              (normAngle > 0.97 || normAngle < 0.03);
          if (isMoonstone) {
            out[idx] = Math.round(175 + t * 75);
            out[idx + 1] = Math.round(185 + t * 68);
            out[idx + 2] = Math.round(210 + t * 45);
          } else {
            out[idx] = Math.round(165 + t * 85);
            out[idx + 1] = Math.round(105 + t * 90);
            out[idx + 2] = Math.round(130 + t * 95);
          }
        } else if (p.type === 'amethyst_7_beads') {
          const isFocal = (normAngle > 0.35 && normAngle < 0.65);
          if (isFocal) {
            out[idx] = Math.round(75 + t * 105);
            out[idx + 1] = Math.round(25 + t * 55);
            out[idx + 2] = Math.round(115 + t * 140);
          } else {
            out[idx] = Math.round(170 + t * 80);
            out[idx + 1] = Math.round(175 + t * 75);
            out[idx + 2] = Math.round(185 + t * 65);
          }
        } else if (p.type === 'obsidian_pearl_couple') {
          const isPearl = dx > 0;
          if (isPearl) {
            out[idx] = Math.round(200 + t * 55);
            out[idx + 1] = Math.round(195 + t * 58);
            out[idx + 2] = Math.round(185 + t * 65);
          } else {
            out[idx] = Math.round(r * 0.95);
            out[idx + 1] = Math.round(g * 0.95);
            out[idx + 2] = Math.round(b * 0.95);
          }
        } else if (p.type === 'tiger_eye_gold') {
          const isGold = (normAngle > 0.23 && normAngle < 0.27) ||
                         (normAngle > 0.48 && normAngle < 0.52) ||
                         (normAngle > 0.73 && normAngle < 0.77);
          if (isGold) {
            out[idx] = Math.round(180 + t * 75);
            out[idx + 1] = Math.round(145 + t * 85);
            out[idx + 2] = Math.round(30 + t * 70);
          } else {
            const band = (Math.sin(x * 0.15 + y * 0.08) + 1) * 0.5;
            out[idx] = Math.round(80 + band * 75 + t * 60);
            out[idx + 1] = Math.round(45 + band * 60 + t * 50);
            out[idx + 2] = Math.round(10 + band * 20 + t * 20);
          }
        } else if (p.type === 'strawberry_quartz_gold') {
          const isGold = (normAngle > 0.31 && normAngle < 0.35) ||
                         (normAngle > 0.65 && normAngle < 0.69);
          if (isGold) {
            out[idx] = Math.round(180 + t * 75);
            out[idx + 1] = Math.round(145 + t * 85);
            out[idx + 2] = Math.round(30 + t * 70);
          } else {
            out[idx] = Math.round(60 + t * 90);
            out[idx + 1] = Math.round(135 + t * 105);
            out[idx + 2] = Math.round(90 + t * 95);
          }
        } else if (p.type === 'jade_lotus_gold') {
          const isLotus = dy > 280 && Math.abs(dx) < 70;
          if (isLotus) {
            out[idx] = Math.round(185 + t * 70);
            out[idx + 1] = Math.round(150 + t * 80);
            out[idx + 2] = Math.round(35 + t * 65);
          } else {
            out[idx] = Math.round(20 + t * 55);
            out[idx + 1] = Math.round(80 + t * 150);
            out[idx + 2] = Math.round(35 + t * 70);
          }
        } else if (p.type === 'obsidian_silver_balls') {
          const beadIndex = Math.floor(normAngle * 20);
          const isSilverBall = (beadIndex % 3 === 0);
          if (isSilverBall) {
            out[idx] = Math.round(175 + t * 78);
            out[idx + 1] = Math.round(180 + t * 73);
            out[idx + 2] = Math.round(190 + t * 63);
          } else {
            out[idx] = Math.round(r * 0.9);
            out[idx + 1] = Math.round(g * 0.9);
            out[idx + 2] = Math.round(b * 0.9);
          }
        } else if (p.type === 'golden_rutile_agarwood') {
          const beadIndex = Math.floor(normAngle * 18);
          const isAgarwood = (beadIndex % 2 === 0);
          if (isAgarwood) {
            out[idx] = Math.round(55 + t * 50);
            out[idx + 1] = Math.round(35 + t * 40);
            out[idx + 2] = Math.round(20 + t * 25);
          } else {
            out[idx] = Math.round(170 + t * 80);
            out[idx + 1] = Math.round(135 + t * 85);
            out[idx + 2] = Math.round(40 + t * 60);
          }
        } else if (p.type === 'amethyst_silver_charm') {
          const isCharm = dy > 300 && Math.abs(dx) < 55;
          if (isCharm) {
            out[idx] = Math.round(175 + t * 78);
            out[idx + 1] = Math.round(180 + t * 73);
            out[idx + 2] = Math.round(190 + t * 63);
          } else {
            out[idx] = Math.round(95 + t * 105);
            out[idx + 1] = Math.round(45 + t * 75);
            out[idx + 2] = Math.round(145 + t * 110);
          }
        }
      }
    }

    const destPath = path.join(BRAIN_DIR, p.dest);
    await sharp(out, { raw: { width, height, channels } })
      .jpeg({ quality: 93 })
      .toFile(destPath);
    console.log('Saved clean master:', p.id, '->', p.dest);
  }

  console.log('ALL 10 MASTERS GENERATED SUCCESSFULLY!');
}

buildAll().catch(console.error);
