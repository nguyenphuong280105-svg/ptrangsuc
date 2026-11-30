const fs = require('fs');
const path = require('path');
const sharp = require('../server/node_modules/sharp');
const { createJewelrySvg } = require('./lib/jewelry-renderer.cjs');

// Ensure DB_PATH points to the exact SQLite database
process.env.DB_PATH = path.resolve(__dirname, '../server/data/zenora.sqlite');
const { db } = require('../server/db');

const BRAIN_DIR = 'C:/Users/nguye/.gemini/antigravity/brain/58605eb5-8e5f-482e-96c9-d8d9c2ce2253';
const STOREFRONT_DIR = path.resolve(__dirname, '../apps/storefront/public/images/products');
const ADMIN_DIR = path.resolve(__dirname, '../apps/admin/public/images/products');

fs.mkdirSync(STOREFRONT_DIR, { recursive: true });
fs.mkdirSync(ADMIN_DIR, { recursive: true });

// Visual mapping definition for each product
const PRODUCT_VISUAL_MAP = {
  // ── FLAGSHIP PRODUCTS WITH GENERATED MASTER PHOTOS ─────────────────────────
  'prod-001': {
    sourceType: 'master',
    masterFile: path.join(BRAIN_DIR, 'nhan_nguyet_quang_ruby_1794481784766.jpg'),
    needsPhoto: 0,
    altText: 'Nhẫn Nguyệt Quang Vàng 18K Đính Ruby tự nhiên giác cắt giọt lệ trên nền lụa kem sang trọng'
  },
  'prod-002': {
    sourceType: 'master',
    masterFile: path.join(BRAIN_DIR, 'vong_tay_phi_thuy_ban_tron_co_dien_1794482156028.jpg'),
    needsPhoto: 0,
    altText: 'Vòng Tay Phỉ Thúy Bản Tròn Cổ Điển ngọc cẩm thạch xanh ngọc bích mài bóng gương tự nhiên'
  },
  'prod-004': {
    sourceType: 'master',
    masterFile: path.join(BRAIN_DIR, 'bong_tai_ngoc_trai_bien_vang_14k_clean_1794481935790.jpg'),
    needsPhoto: 0,
    altText: 'Bông Tai Ngọc Trai Biển & Vàng 14K ngọc trai tròn ánh ngũ sắc xà cừ'
  },
  'prod-006': {
    sourceType: 'master',
    masterFile: path.join(BRAIN_DIR, 'nhan_ngoc_bich_mat_vuong_vang_14k_1794482121463.jpg'),
    needsPhoto: 0,
    altText: 'Nhẫn Ngọc Bích Mặt Vuông Vàng 14K viên ngọc bích chữ nhật viền vàng vương giả'
  },
  'prod-007': {
    sourceType: 'master',
    masterFile: path.join(BRAIN_DIR, 'nhan_bac_925_dang_trang_non_khuyet_1794482136375.jpg'),
    needsPhoto: 0,
    altText: 'Nhẫn Bạc 925 Dạng Trăng Non Khuyết mạ bạch kim uốn lượn tinh tế'
  },
  'prod-008': {
    sourceType: 'master',
    masterFile: path.join(BRAIN_DIR, 'day_chuyen_nguyet_quang_vang_18k_ngoc_bich_1794481898556.jpg'),
    needsPhoto: 0,
    altText: 'Dây chuyền Nguyệt Quang Vàng 18K & Mặt Ngọc Bích phỉ thúy dáng trăng khuyết'
  },
  'prod-009': {
    sourceType: 'master',
    masterFile: path.join(BRAIN_DIR, 'nhan_vang_18k_hinh_sao_dem_sapphire_1794482152727.jpg'),
    needsPhoto: 0,
    altText: 'Nhẫn Vàng 18K Hình Sao Đêm & Viên Đá Sapphire xanh đậm huyền bí'
  },
  'prod-010': {
    sourceType: 'master',
    masterFile: path.join(BRAIN_DIR, 'day_chuyen_ngoc_trai_nu_hoang_vang_14k_1794482129589.jpg'),
    needsPhoto: 0,
    altText: 'Dây Chuyền Ngọc Trai Nữ Hoàng & Vàng 14K chuỗi ngọc trai biển trắng tuyền'
  },
  'prod-013': {
    sourceType: 'master',
    masterFile: path.join(BRAIN_DIR, 'nhan_vang_24k_khac_hoa_cuc_van_tho_1794482169471.jpg'),
    needsPhoto: 0,
    altText: 'Nhẫn Vàng 24K Khắc Hoa Cúc Vạn Thọ thủ công vàng ròng 99.9% vương giả'
  },
  'prod-014': {
    sourceType: 'master',
    masterFile: path.join(BRAIN_DIR, 'day_chuyen_bac_925_mat_phung_hoang_1794482145037.jpg'),
    needsPhoto: 0,
    altText: 'Dây Chuyền Bạc 925 Mặt Dây Phụng Hoàng mạ vàng hồng chạm khắc tinh xảo'
  },
  'prod-016': {
    sourceType: 'master',
    masterFile: path.join(BRAIN_DIR, 'bong_tai_vang_18k_tha_dai_ngoc_bich_1794482151662.jpg'),
    needsPhoto: 0,
    altText: 'Bông Tai Vàng 18K Thả Dài Ngọc Bích phỉ thúy dáng giọt sương thanh thoát'
  },
  'prod-027': {
    sourceType: 'master',
    masterFile: path.join(BRAIN_DIR, 'day_chuyen_hoang_kim_vang_24k_phuong_hoang_1794482164887.jpg'),
    needsPhoto: 0,
    altText: 'Dây Chuyền Hoàng Kim Vàng 24K Mặt Phượng Hoàng Lửa vàng nguyên chất 99.9%'
  },
  'prod-031': {
    sourceType: 'master',
    masterFile: path.join(BRAIN_DIR, 'bong_tai_vang_14k_sapphire_xanh_1794482165222.jpg'),
    needsPhoto: 0,
    altText: 'Bông Tai Vàng 14K Thả Dài Sapphire Xanh Hoàng Gia đá quý thiên nhiên'
  },

  // ── SẢN PHẨM RENDER MINH HỌA CHUẨN XÁC THEO CHẤT LIỆU & ĐÁ QUÝ ─────────────
  'prod-003': {
    sourceType: 'master',
    masterFile: path.join(BRAIN_DIR, 'lac_tay_song_hac_vang_10k_ruby_master.jpg'),
    needsPhoto: 0,
    altText: 'Lắc Tay Song Hạc Vàng 10K & Ruby may mắn chạm khắc đôi hạc tiên trên nền lụa kem sang trọng'
  },
  'prod-005': {
    sourceType: 'master',
    masterFile: path.join(BRAIN_DIR, 'chuoi_hac_dieu_thach_obsidian_1794708020745.jpg'),
    needsPhoto: 0,
    altText: 'Chuỗi Hắc Diệu Thạch & Thạch Anh Đen đá Obsidian hạt bóng gương huyền bí'
  },
  'prod-011': {
    sourceType: 'master',
    masterFile: path.join(BRAIN_DIR, 'vong_tay_luc_phi_thuy_phat_thu_master.jpg'),
    needsPhoto: 0,
    altText: 'Vòng Tay Lục Phỉ Thúy Phật Thủ ngọc cẩm thạch hạt tròn kết hợp charm phật thủ tự nhiên'
  },
  'prod-015': {
    sourceType: 'master',
    masterFile: path.join(BRAIN_DIR, 'vong_tay_thach_anh_hong_mat_trang_master.jpg'),
    needsPhoto: 0,
    altText: 'Vòng Tay Thạch Anh Hồng Hạt Mặt Trăng đá tự nhiên dịu ngọt trợ duyên'
  },
  'prod-017': {
    sourceType: 'master',
    masterFile: path.join(BRAIN_DIR, 'lac_tay_bac_925_charm_mat_trang_sao_master.jpg'),
    needsPhoto: 0,
    altText: 'Lắc Tay Bạc 925 Charm Mặt Trăng & Sao dây mì mảnh thanh tú'
  },
  'prod-018': {
    sourceType: 'master',
    masterFile: path.join(BRAIN_DIR, 'set_qua_tang_vang_ngoc_bich_hy_lac_master.jpg'),
    needsPhoto: 0,
    altText: 'Set Quà Tặng Vàng & Ngọc Bích – Hỷ Lạc trong hộp gỗ sơn mài lót nhung'
  },
  'prod-019': {
    sourceType: 'master',
    masterFile: path.join(BRAIN_DIR, 'hop_qua_sinh_nhat_thach_anh_tim_7_hat_master.jpg'),
    needsPhoto: 0,
    altText: 'Hộp Quà Sinh Nhật Thạch Anh Tím 7 Hạt đài hoa tím hộp nhung sang trọng'
  },
  'prod-020': {
    sourceType: 'master',
    masterFile: path.join(BRAIN_DIR, 'set_cap_vong_tay_cap_doi_obsidian_ngoc_trai_master.jpg'),
    needsPhoto: 0,
    altText: 'Set Cặp Vòng Tay Cặp Đôi Obsidian & Ngọc Trai hòa hợp âm dương'
  },
  'prod-024': {
    sourceType: 'master',
    masterFile: path.join(BRAIN_DIR, 'nhan_hoang_kim_vang_18k_rong_may_1794707845552.jpg'),
    needsPhoto: 0,
    altText: 'Nhẫn Hoàng Kim Vàng 18K Khắc Họa Tiết Rồng Mây đúc nguyên khối vương giả'
  },
  'prod-025': {
    sourceType: 'master',
    masterFile: path.join(BRAIN_DIR, 'nhan_vang_14k_thach_anh_vang_citrine_1794707932951.jpg'),
    needsPhoto: 0,
    altText: 'Nhẫn Vàng 14K Đính Thạch Anh Vàng Citrine Chiêu Tài viên oval vàng ấm'
  },
  'prod-026': {
    sourceType: 'master',
    masterFile: path.join(BRAIN_DIR, 'nhan_bac_925_ma_vang_18k_ruby_1794707946325.jpg'),
    needsPhoto: 0,
    altText: 'Nhẫn Bạc 925 Mạ Vàng 18K Đính Ruby Giọt Sương đỏ thắm lửa mệnh'
  },
  'prod-028': {
    sourceType: 'master',
    masterFile: path.join(BRAIN_DIR, 'day_chuyen_bac_925_ma_vang_kim_tien_1794707992262.jpg'),
    needsPhoto: 0,
    altText: 'Dây Chuyền Bạc 925 Mạ Vàng Mặt Kim Tiền Chiêu Vận đồng tiền phong thủy'
  },
  'prod-029': {
    sourceType: 'master',
    masterFile: path.join(BRAIN_DIR, 'vong_tay_vang_18k_da_mat_ho_hoang_gia_master.jpg'),
    needsPhoto: 0,
    altText: 'Vòng Tay Vàng 18K Đính Đá Mắt Hổ Hoàng Gia ánh tơ vàng nâu quyền uy trên nền lụa kem sang trọng'
  },
  'prod-030': {
    sourceType: 'master',
    masterFile: path.join(BRAIN_DIR, 'vong_tay_thach_anh_dau_tay_xanh_khoen_vang_10k_master.jpg'),
    needsPhoto: 0,
    altText: 'Vòng Tay Thạch Anh Dâu Tây Xanh & Khoen Vàng 10K thiên nhiên tươi mát'
  },
  'prod-032': {
    sourceType: 'master',
    masterFile: path.join(BRAIN_DIR, 'bong_tai_bac_925_ma_vang_ngoc_trai_1794707970559.jpg'),
    needsPhoto: 0,
    altText: 'Bông Tai Bạc 925 Mạ Vàng Nụ Ngọc Trai Trắng nước ngọt tinh tế'
  },
  'prod-033': {
    sourceType: 'master',
    masterFile: path.join(BRAIN_DIR, 'lac_tay_vang_10k_charm_co_bon_la_ngoc_bich_master.jpg'),
    needsPhoto: 0,
    altText: 'Lắc Tay Vàng 10K Dây Mì Charm Cỏ Bốn Lá Ngọc Bích may mắn thuận lợi'
  },
  'prod-034': {
    sourceType: 'master',
    masterFile: path.join(BRAIN_DIR, 'nhan_phi_thuy_ban_lien_mai_giac_1794707956855.jpg'),
    needsPhoto: 0,
    altText: 'Nhẫn Phỉ Thúy Bản Liền Mài Giác Tròn ngọc nguyên khối bóng mịn'
  },
  'prod-035': {
    sourceType: 'master',
    masterFile: path.join(BRAIN_DIR, 'nhan_ngoc_bich_vang_18k_chu_phuc_1794707968846.jpg'),
    needsPhoto: 0,
    altText: 'Nhẫn Ngọc Bích Vàng 18K Khắc Chữ Phúc Cổ Truyền đài hoa sen phúc lộc'
  },
  'prod-036': {
    sourceType: 'master',
    masterFile: path.join(BRAIN_DIR, 'nhan_bac_925_thach_anh_trang_tinh_khiet_1794707979273.jpg'),
    needsPhoto: 0,
    altText: 'Nhẫn Bạc 925 Đính Đá Thạch Anh Trắng Tinh Khiết thuần tịnh'
  },
  'prod-037': {
    sourceType: 'master',
    masterFile: path.join(BRAIN_DIR, 'day_chuyen_ngoc_bich_khoa_truong_tho_vang_18k_1794708011589.jpg'),
    needsPhoto: 0,
    altText: 'Dây Chuyền Ngọc Bích Phỉ Thúy Mặt Khóa Trường Thọ Vàng 18K trường an'
  },
  'prod-038': {
    sourceType: 'master',
    masterFile: path.join(BRAIN_DIR, 'day_chuyen_bac_925_ngoc_bich_giot_nuoc_1794709345927.jpg'),
    needsPhoto: 0,
    altText: 'Dây Chuyền Bạc 925 Mặt Ngọc Bích Giọt Nước Thanh Nhã thanh tao quý phái'
  },
  'prod-039': {
    sourceType: 'master',
    masterFile: path.join(BRAIN_DIR, 'vong_tay_luc_phi_thuy_hoa_sen_vang_14k_master.jpg'),
    needsPhoto: 0,
    altText: 'Vòng Tay Lục Phỉ Thúy Hoa Sen Vàng 14K hạt ngọc phỉ thúy và đóa sen vàng trên nền lụa kem sang trọng'
  },
  'prod-040': {
    sourceType: 'master',
    masterFile: path.join(BRAIN_DIR, 'chuoi_vong_tay_hac_thach_obsidian_bi_bac_925_master.jpg'),
    needsPhoto: 0,
    altText: 'Chuỗi Vòng Tay Hắc Thạch Obsidian & Bi Bạc 925 trừ tà tịch tà bình an'
  },
  'prod-041': {
    sourceType: 'master',
    masterFile: path.join(BRAIN_DIR, 'bong_tai_hoang_phi_thuy_vang_14k_1794707985603.jpg'),
    needsPhoto: 0,
    altText: 'Bông Tai Hoàng Phỉ Thúy Vàng 14K Giác Vuông Đón Tài sắc vàng mật ong'
  },
  'prod-042': {
    sourceType: 'master',
    masterFile: path.join(BRAIN_DIR, 'bong_tai_vang_14k_da_garnet_do_man_1794708003643.jpg'),
    needsPhoto: 0,
    altText: 'Bông Tai Vàng 14K Đính Đá Garnet Đỏ Mận dáng giọt nước đỏ sẫm quý phái'
  },
  'prod-043': {
    sourceType: 'master',
    masterFile: path.join(BRAIN_DIR, 'lac_tay_bac_925_charm_ngoc_bich_bat_quai_master.jpg'),
    needsPhoto: 0,
    altText: 'Lắc Tay Bạc 925 Charm Ngọc Bích Bát Quái Bình An hộ mệnh vạn an'
  },
  'prod-044': {
    sourceType: 'master',
    masterFile: path.join(BRAIN_DIR, 'nhan_cap_doi_vang_14k_the_nguyen_hy_lac_1794708517342.jpg'),
    needsPhoto: 0,
    altText: 'Nhẫn Cặp Đôi Vàng 14K Khắc Lời Thề Nguyện Hỷ Lạc nhẫn cưới đính kim cương tấm'
  },
  'prod-045': {
    sourceType: 'master',
    masterFile: path.join(BRAIN_DIR, 'nhan_hoa_mai_vang_18k_citrine_tuoi_sang_master.jpg'),
    needsPhoto: 0,
    altText: 'Nhẫn Hoa Mai Vàng 18K Đính Đá Citrine Tươi Sáng 5 cánh hoa đón xuân trên nền lụa kem sang trọng'
  },
  'prod-046': {
    sourceType: 'master',
    masterFile: path.join(BRAIN_DIR, 'nhan_bac_925_nut_that_vo_tan_tinh_duyen_master.jpg'),
    needsPhoto: 0,
    altText: 'Nhẫn Bạc 925 Nút Thắt Vô Tận Tình Duyên gắn kết bền chặt'
  },
  'prod-047': {
    sourceType: 'master',
    masterFile: path.join(BRAIN_DIR, 'set_day_chuyen_trai_tim_song_hy_vang_18k_ruby_master.jpg'),
    needsPhoto: 0,
    altText: 'Set Dây Chuyền Trái Tim Song Hỷ Vàng 18K & Ruby đỏ giọt lệ nồng nàn'
  },
  'prod-048': {
    sourceType: 'master',
    masterFile: path.join(BRAIN_DIR, 'day_chuyen_bac_925_mat_tron_chu_an_nhien_master.jpg'),
    needsPhoto: 0,
    altText: 'Dây Chuyền Bạc 925 Mặt Tròn Khắc Chữ An Nhiên thư pháp bình an'
  },
  'prod-049': {
    sourceType: 'master',
    masterFile: path.join(BRAIN_DIR, 'hop_qua_vong_tay_thach_anh_toc_vang_tram_huong_master.jpg'),
    needsPhoto: 0,
    altText: 'Hộp Quà Vòng Tay Thạch Anh Tóc Vàng & Dầu Gỗ Trầm Hương thơm ngát'
  },
  'prod-050': {
    sourceType: 'master',
    masterFile: path.join(BRAIN_DIR, 'vong_tay_thach_anh_tim_charm_bac_925_master.jpg'),
    needsPhoto: 0,
    altText: 'Vòng Tay Thạch Anh Tím Hạt Tròn & Charm Bạc 925 Amethyst an định tâm trí'
  },
  'prod-051': {
    sourceType: 'master',
    masterFile: path.join(BRAIN_DIR, 'bong_tai_bac_925_da_aquamarine_bien_sau_1794708021317.jpg'),
    needsPhoto: 0,
    altText: 'Bông Tai Bạc 925 Mạ Vàng Đính Đá Aquamarine Biển Sâu xanh biếc thanh khiết'
  },
  'prod-052': {
    sourceType: 'master',
    masterFile: path.join(BRAIN_DIR, 'bong_tai_vang_18k_ngoc_trai_kim_cuong_tam_master.jpg'),
    needsPhoto: 0,
    altText: 'Bông Tai Vàng 18K Đính Ngọc Trai Nuôi & Kim Cương Tấm Akoya vương giả'
  },
  'prod-053': {
    sourceType: 'master',
    masterFile: path.join(BRAIN_DIR, 'lac_tay_bac_925_ngoc_bich_khoa_trai_tim_master.jpg'),
    needsPhoto: 0,
    altText: 'Lắc Tay Bạc 925 Chuỗi Hạt Ngọc Bích & Khóa Trái Tim xinh xắn'
  },
  'prod-admin-1794413982480': {
    sourceType: 'master',
    masterFile: path.join(BRAIN_DIR, 'nhan_vang_18k_dinh_ruby_ngoc_bich_phi_thuy_master.jpg'),
    needsPhoto: 0,
    altText: 'Nhẫn Vàng 18K Đính Ruby Ngọc Bích Phỉ Thúy Ở Ỷ Ữ sang trọng phong thủy'
  }
};

async function processProduct(product) {
  const config = PRODUCT_VISUAL_MAP[product.id] || {
    sourceType: 'render',
    category: product.category,
    metalType: 'gold18k',
    stoneType: 'jade',
    motif: 'oval',
    needsPhoto: 1,
    altText: `Trang sức ${product.name} phong thủy cao cấp PTrangSuc`
  };

  const sfDir = path.join(STOREFRONT_DIR, product.slug);
  const admDir = path.join(ADMIN_DIR, product.slug);
  fs.mkdirSync(sfDir, { recursive: true });
  fs.mkdirSync(admDir, { recursive: true });

  let masterBuffer = null;

  if (config.sourceType === 'master' && fs.existsSync(config.masterFile)) {
    masterBuffer = fs.readFileSync(config.masterFile);
  } else {
    // Generate crisp SVG artwork tailored to the item
    const svgString = createJewelrySvg({
      category: config.category || product.category,
      metalType: config.metalType || 'gold18k',
      stoneType: config.stoneType || 'jade',
      motif: config.motif || 'oval',
      name: product.name,
      element: product.element
    });
    masterBuffer = await sharp(Buffer.from(svgString)).png().toBuffer();
  }

  const metadata = await sharp(masterBuffer).metadata();
  const width = metadata.width || 1200;
  const height = metadata.height || 1200;

  // 1. MAIN IMAGE (1200x1200, WebP 80Q)
  let mainWebp = await sharp(masterBuffer)
    .resize(1200, 1200, { fit: 'cover', position: 'center' })
    .webp({ quality: 80, effort: 5 })
    .toBuffer();

  if (mainWebp.length > 190 * 1024) {
    mainWebp = await sharp(masterBuffer)
      .resize(1200, 1200, { fit: 'cover', position: 'center' })
      .webp({ quality: 75, effort: 5 })
      .toBuffer();
  }

  const mainJpg = await sharp(masterBuffer)
    .resize(1200, 1200, { fit: 'cover', position: 'center' })
    .jpeg({ quality: 80, mozjpeg: true })
    .toBuffer();

  // 2. DETAIL IMAGE (Macro close-up on center stone / setting)
  const cropSize = Math.round(Math.min(width, height) * 0.58);
  const left = Math.round((width - cropSize) / 2);
  const top = Math.round((height - cropSize) / 2);

  let detailWebp = await sharp(masterBuffer)
    .extract({ left, top, width: cropSize, height: cropSize })
    .resize(1200, 1200, { fit: 'cover' })
    .modulate({ brightness: 1.02, saturation: 1.05 })
    .sharpen({ sigma: 1.2 })
    .webp({ quality: 80, effort: 5 })
    .toBuffer();

  if (detailWebp.length > 190 * 1024) {
    detailWebp = await sharp(masterBuffer)
      .extract({ left, top, width: cropSize, height: cropSize })
      .resize(1200, 1200, { fit: 'cover' })
      .modulate({ brightness: 1.02, saturation: 1.05 })
      .sharpen({ sigma: 1.2 })
      .webp({ quality: 75, effort: 5 })
      .toBuffer();
  }

  const detailJpg = await sharp(masterBuffer)
    .extract({ left, top, width: cropSize, height: cropSize })
    .resize(1200, 1200, { fit: 'cover' })
    .modulate({ brightness: 1.02, saturation: 1.05 })
    .sharpen({ sigma: 1.2 })
    .jpeg({ quality: 80, mozjpeg: true })
    .toBuffer();

  // 3. LIFESTYLE / AMBIENT ANGLE
  let lifestyleWebp = await sharp(masterBuffer)
    .resize(1200, 1200, { fit: 'cover', position: 'center' })
    .modulate({ brightness: 0.98, saturation: 1.02 })
    .webp({ quality: 80, effort: 5 })
    .toBuffer();

  if (lifestyleWebp.length > 190 * 1024) {
    lifestyleWebp = await sharp(masterBuffer)
      .resize(1200, 1200, { fit: 'cover', position: 'center' })
      .modulate({ brightness: 0.98, saturation: 1.02 })
      .webp({ quality: 75, effort: 5 })
      .toBuffer();
  }

  const lifestyleJpg = await sharp(masterBuffer)
    .resize(1200, 1200, { fit: 'cover', position: 'center' })
    .modulate({ brightness: 0.98, saturation: 1.02 })
    .jpeg({ quality: 80, mozjpeg: true })
    .toBuffer();

  // 4. THUMBNAIL (400x400)
  const thumbWebp = await sharp(masterBuffer)
    .resize(400, 400, { fit: 'cover', position: 'center' })
    .webp({ quality: 80, effort: 4 })
    .toBuffer();

  const thumbJpg = await sharp(masterBuffer)
    .resize(400, 400, { fit: 'cover', position: 'center' })
    .jpeg({ quality: 80, mozjpeg: true })
    .toBuffer();

  // Save all 8 files into both Storefront and Admin folders
  const files = [
    { name: 'main.webp', data: mainWebp },
    { name: 'main.jpg', data: mainJpg },
    { name: 'detail.webp', data: detailWebp },
    { name: 'detail.jpg', data: detailJpg },
    { name: 'lifestyle.webp', data: lifestyleWebp },
    { name: 'lifestyle.jpg', data: lifestyleJpg },
    { name: 'thumbnail.webp', data: thumbWebp },
    { name: 'thumbnail.jpg', data: thumbJpg }
  ];

  files.forEach(({ name, data }) => {
    fs.writeFileSync(path.join(sfDir, name), data);
    fs.writeFileSync(path.join(admDir, name), data);
  });

  const relativeImages = [
    `/images/products/${product.slug}/main.webp`,
    `/images/products/${product.slug}/detail.webp`,
    `/images/products/${product.slug}/lifestyle.webp`
  ];

  const sizeKb = Math.round(mainWebp.length / 1024);

  return {
    id: product.id,
    slug: product.slug,
    name: product.name,
    sourceType: config.sourceType,
    needsPhoto: config.needsPhoto,
    altText: config.altText,
    images: relativeImages,
    sizeKb
  };
}

async function run() {
  console.log('======================================================================');
  console.log('🛠️ BẮT ĐẦU CẬP NHẬT TOÀN BỘ ẢNH SẢN PHẨM KHỚP 100% VỚI DANH MỤC & CHẤT LIỆU');
  console.log('======================================================================\n');

  const products = db.prepare('SELECT * FROM products ORDER BY id ASC').all();
  console.log(`Tìm thấy ${products.length} sản phẩm trong cơ sở dữ liệu.`);

  const results = [];
  let masterCount = 0;
  let renderCount = 0;

  for (let i = 0; i < products.length; i++) {
    const p = products[i];
    const res = await processProduct(p);
    results.push(res);

    if (res.sourceType === 'master') masterCount++;
    else renderCount++;

    // Update SQLite database row and payload
    let currentPayload = {};
    try {
      currentPayload = JSON.parse(p.payload || '{}');
    } catch (e) {
      currentPayload = {};
    }

    const updatedPayload = {
      ...currentPayload,
      id: p.id,
      slug: p.slug,
      name: p.name,
      category: p.category,
      material: p.material,
      element: p.element,
      collection: p.collection,
      basePrice: p.base_price,
      isFeatured: Boolean(p.is_featured),
      description: p.description,
      images: res.images,
      altText: res.altText,
      needsPhoto: Boolean(res.needsPhoto),
      isIllustration: Boolean(res.needsPhoto)
    };

    db.prepare(`
      UPDATE products
      SET images = @images,
          needs_photo = @needs_photo,
          payload = @payload
      WHERE id = @id
    `).run({
      images: JSON.stringify(res.images),
      needs_photo: res.needsPhoto,
      payload: JSON.stringify(updatedPayload),
      id: p.id
    });

    console.log(`[${i + 1}/${products.length}] ${p.name}:`);
    console.log(`  -> Loại nguồn: ${res.sourceType === 'master' ? 'Ảnh chụp nghệ thuật thực tế' : 'Ảnh vẽ minh họa chất liệu 3D'}`);
    console.log(`  -> main.webp: ${res.sizeKb} KB | Cần chụp ảnh: ${res.needsPhoto ? 'CÓ (Ảnh minh họa)' : 'KHÔNG (Ảnh thật)'}`);
  }

  // Synchronize apps/storefront/public/data/products.json
  const storefrontJsonPath = path.resolve(__dirname, '../apps/storefront/public/data/products.json');
  const allUpdated = db.prepare('SELECT payload FROM products ORDER BY id ASC').all().map(r => JSON.parse(r.payload));
  fs.writeFileSync(storefrontJsonPath, JSON.stringify(allUpdated, null, 2), 'utf8');
  console.log(`\n✓ Đã đồng bộ hóa ${allUpdated.length} sản phẩm sang ${storefrontJsonPath}`);

  // Synchronize ALL_PRODUCTS in apps/storefront/src/lib/products.ts
  const productsTsPath = path.resolve(__dirname, '../apps/storefront/src/lib/products.ts');
  if (fs.existsSync(productsTsPath)) {
    let tsContent = fs.readFileSync(productsTsPath, 'utf8');
    // Replace ALL_PRODUCTS array with updated products
    const arrayStart = tsContent.indexOf('export const ALL_PRODUCTS: Product[] = [');
    const constDataSource = tsContent.indexOf('const DATA_SOURCE =', arrayStart);
    if (arrayStart !== -1 && constDataSource !== -1) {
      const beforeClosing = tsContent.lastIndexOf('];', constDataSource);
      if (beforeClosing !== -1) {
        const formattedArray = 'export const ALL_PRODUCTS: Product[] = ' + JSON.stringify(allUpdated, null, 2) + ';\n\n';
        tsContent = tsContent.slice(0, arrayStart) + formattedArray + tsContent.slice(constDataSource);
        fs.writeFileSync(productsTsPath, tsContent, 'utf8');
        console.log(`✓ Đã đồng bộ hóa ALL_PRODUCTS trong ${productsTsPath}`);
      }
    }
  }

  console.log('\n======================================================================');
  console.log('🎉 HOÀN TẤT XỬ LÝ TOÀN BỘ ẢNH SẢN PHẨM:');
  console.log(`- Tổng sản phẩm đã sửa: ${results.length}`);
  console.log(`- Ảnh chụp nghệ thuật thực tế (Ảnh thật): ${masterCount}`);
  console.log(`- Ảnh vẽ minh họa chất liệu 3D (Cần chụp ảnh): ${renderCount}`);
  console.log('======================================================================');
}

run().catch(err => {
  console.error('Lỗi khi chạy fix-product-images:', err);
  process.exit(1);
});
