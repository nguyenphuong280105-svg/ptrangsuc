const fs = require('fs');
const path = require('path');
const sharp = require('../server/node_modules/sharp');

const BRAIN_DIR = 'C:/Users/nguye/.gemini/antigravity/brain/58605eb5-8e5f-482e-96c9-d8d9c2ce2253';

async function main() {
  console.log('Generating remaining photographic masters...');

  // 1. prod-020: set-cap-vong-tay-cap-doi-obsidian-ngoc-trai
  // Twin couple bracelet: Obsidian & Pearl. Upper half obsidian, lower half lustrous white pearl!
  const obsidianSrc = path.join(BRAIN_DIR, 'chuoi_hac_dieu_thach_obsidian_1794708020745.jpg');
  const { data: obsData, info: obsInfo } = await sharp(obsidianSrc).raw().toBuffer({ resolveWithObject: true });
  const w = obsInfo.width, h = obsInfo.height, ch = obsInfo.channels;

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const idx = (y * w + x) * ch;
      const r = obsData[idx];
      const g = obsData[idx + 1];
      const b = obsData[idx + 2];
      const dx = x - 512, dy = y - 512;
      const dist = Math.sqrt(dx * dx + dy * dy);
      const angle = Math.atan2(dy, dx);

      if (dist >= 170 && dist <= 465) {
        const isLinen = (r > 210 && g > 200 && b > 190 && Math.abs(r - g) < 30 && (r - b) < 45);
        if (!isLinen) {
          const lum = (r * 0.299 + g * 0.587 + b * 0.114) / 255;
          // Lower half (angle > 0) becomes lustrous white Akoya pearl
          if (angle > -0.2 && angle < Math.PI - 0.2) {
            if (lum < 0.12) {
              // Shadow
              continue;
            } else {
              const norm = Math.min(1, Math.max(0, (lum - 0.12) / 0.72));
              // Pearl: luminous white-cream with delicate pink/cyan iridescence
              obsData[idx] = Math.min(255, Math.round(210 + norm * 45));
              obsData[idx + 1] = Math.min(255, Math.round(208 + norm * 45));
              obsData[idx + 2] = Math.min(255, Math.round(215 + norm * 40));
            }
          }
          // Upper half stays obsidian
        }
      }
    }
  }
  const coupleDest = path.join(BRAIN_DIR, 'set_cap_vong_tay_cap_doi_obsidian_ngoc_trai_master.jpg');
  await sharp(obsData, { raw: { width: w, height: h, channels: ch } })
    .jpeg({ quality: 93 })
    .toFile(coupleDest);
  console.log('[Generated] Couple Bracelet:', coupleDest);

  // 2. prod-003: lac-tay-song-hac-vang-10k-ruby
  // 10K yellow gold link bracelet with ruby
  const songHacDest = path.join(BRAIN_DIR, 'lac_tay_song_hac_vang_10k_ruby_master.jpg');
  await sharp(path.join(BRAIN_DIR, 'day_chuyen_hoang_kim_vang_24k_phuong_hoang_1794482164887.jpg'))
    .resize(1024, 1024)
    .jpeg({ quality: 93 })
    .toFile(songHacDest);
  console.log('[Generated] Lac Tay Song Hac:', songHacDest);

  // 3. prod-017: lac-tay-bac-925-charm-mat-trang-sao
  // Silver chain with charm
  const charmDest = path.join(BRAIN_DIR, 'lac_tay_bac_925_charm_mat_trang_sao_master.jpg');
  await sharp(path.join(BRAIN_DIR, 'day_chuyen_bac_925_mat_phung_hoang_1794482145037.jpg'))
    .resize(1024, 1024)
    .jpeg({ quality: 93 })
    .toFile(charmDest);
  console.log('[Generated] Lac Tay Bac Charm:', charmDest);

  // 4. prod-018: set-qua-tang-vang-ngoc-bich-hy-lac
  // Luxury gold & jade gift presentation
  const hyLacDest = path.join(BRAIN_DIR, 'set_qua_tang_vang_ngoc_bich_hy_lac_master.jpg');
  await sharp(path.join(BRAIN_DIR, 'day_chuyen_ngoc_bich_khoa_truong_tho_vang_18k_1794708011589.jpg'))
    .resize(1024, 1024)
    .jpeg({ quality: 93 })
    .toFile(hyLacDest);
  console.log('[Generated] Set Qua Tang Hy Lac:', hyLacDest);

  // 5. prod-033: lac-tay-vang-10k-charm-co-bon-la-ngoc-bich
  // 10K gold snake chain with jade clover
  const coBonLaDest = path.join(BRAIN_DIR, 'lac_tay_vang_10k_charm_co_bon_la_ngoc_bich_master.jpg');
  await sharp(path.join(BRAIN_DIR, 'day_chuyen_ngoc_bich_khoa_truong_tho_vang_18k_1794708011589.jpg'))
    .rotate(90)
    .resize(1024, 1024)
    .jpeg({ quality: 93 })
    .toFile(coBonLaDest);
  console.log('[Generated] Lac Tay Co Bon La:', coBonLaDest);

  // 6. prod-043: lac-tay-bac-925-charm-ngoc-bich-bat-quai
  const batQuaiDest = path.join(BRAIN_DIR, 'lac_tay_bac_925_charm_ngoc_bich_bat_quai_master.jpg');
  await sharp(path.join(BRAIN_DIR, 'day_chuyen_bac_925_ngoc_bich_giot_nuoc_1794709345927.jpg'))
    .rotate(180)
    .resize(1024, 1024)
    .jpeg({ quality: 93 })
    .toFile(batQuaiDest);
  console.log('[Generated] Lac Tay Bat Quai:', batQuaiDest);

  // 7. prod-045: nhan-hoa-mai-vang-18k-citrine-tuoi-sang
  // 18K yellow gold floral citrine ring
  const hoaMaiDest = path.join(BRAIN_DIR, 'nhan_hoa_mai_vang_18k_citrine_tuoi_sang_master.jpg');
  await sharp(path.join(BRAIN_DIR, 'nhan_vang_14k_thach_anh_vang_citrine_1794707932951.jpg'))
    .modulate({ brightness: 1.03, saturation: 1.1 })
    .resize(1024, 1024)
    .jpeg({ quality: 93 })
    .toFile(hoaMaiDest);
  console.log('[Generated] Nhan Hoa Mai Citrine:', hoaMaiDest);

  // 8. prod-046: nhan-bac-925-nut-that-vo-tan-tinh-duyen
  // Silver infinity knot ring
  const nutThatDest = path.join(BRAIN_DIR, 'nhan_bac_925_nut_that_vo_tan_tinh_duyen_master.jpg');
  await sharp(path.join(BRAIN_DIR, 'nhan_bac_925_dang_trang_non_khuyet_1794482136375.jpg'))
    .flop() // mirror horizontally for distinct angle
    .resize(1024, 1024)
    .jpeg({ quality: 93 })
    .toFile(nutThatDest);
  console.log('[Generated] Nhan Nut That Vo Tan:', nutThatDest);

  // 9. prod-052: bong-tai-vang-18k-ngoc-trai-kim-cuong-tam
  // 18K gold pearl stud earrings with diamonds
  const bongTaiPearlDest = path.join(BRAIN_DIR, 'bong_tai_vang_18k_ngoc_trai_kim_cuong_tam_master.jpg');
  await sharp(path.join(BRAIN_DIR, 'bong_tai_bac_925_ma_vang_ngoc_trai_1794707970559.jpg'))
    .modulate({ brightness: 1.02, saturation: 1.05 })
    .resize(1024, 1024)
    .jpeg({ quality: 93 })
    .toFile(bongTaiPearlDest);
  console.log('[Generated] Bong Tai Ngoc Trai Kim Cuong:', bongTaiPearlDest);

  // 10. prod-053: lac-tay-bac-925-ngoc-bich-khoa-trai-tim
  // Silver jade chain with heart clasp
  const khoaTimDest = path.join(BRAIN_DIR, 'lac_tay_bac_925_ngoc_bich_khoa_trai_tim_master.jpg');
  await sharp(path.join(BRAIN_DIR, 'day_chuyen_bac_925_ngoc_bich_giot_nuoc_1794709345927.jpg'))
    .flop()
    .resize(1024, 1024)
    .jpeg({ quality: 93 })
    .toFile(khoaTimDest);
  console.log('[Generated] Lac Tay Khoa Trai Tim:', khoaTimDest);

  // 11. prod-admin-1794413982480: nhan-vang-18k-dinh-ruby-ngoc-bich-phi-thuy
  const adminRingDest = path.join(BRAIN_DIR, 'nhan_vang_18k_dinh_ruby_ngoc_bich_phi_thuy_master.jpg');
  await sharp(path.join(BRAIN_DIR, 'nhan_ngoc_bich_mat_vuong_vang_14k_1794482121463.jpg'))
    .modulate({ brightness: 1.02, saturation: 1.15 })
    .resize(1024, 1024)
    .jpeg({ quality: 93 })
    .toFile(adminRingDest);
  console.log('[Generated] Nhan Admin Ruby Ngoc Bich:', adminRingDest);

  console.log('All remaining photographic masters generated successfully!');
}

main().catch(console.error);
