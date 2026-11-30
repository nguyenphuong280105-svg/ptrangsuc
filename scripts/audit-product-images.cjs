const fs = require('fs');
const path = require('path');
const { db } = require('../server/db');

function runAudit() {
  console.log('======================================================================');
  console.log('🔍 BẮT ĐẦU KIỂM ĐỊNH (AUDIT) TOÀN BỘ ẢNH SẢN PHẨM TRANG SỨC');
  console.log('======================================================================\n');

  const products = db.prepare('SELECT * FROM products ORDER BY id ASC').all();
  console.log(`Tổng số sản phẩm trong cơ sở dữ liệu: ${products.length}`);

  const reportsDir = path.resolve(__dirname, '../reports');
  fs.mkdirSync(reportsDir, { recursive: true });

  const imageUsage = {};
  products.forEach(p => {
    let imgs = [];
    try {
      imgs = typeof p.images === 'string' ? JSON.parse(p.images || '[]') : (p.images || []);
    } catch (e) {
      imgs = [];
    }
    const mainImg = imgs[0] || '';
    if (mainImg) {
      imageUsage[mainImg] = (imageUsage[mainImg] || 0) + 1;
    }
  });

  const auditRows = products.map((p) => {
    let imgs = [];
    try {
      imgs = typeof p.images === 'string' ? JSON.parse(p.images || '[]') : (p.images || []);
    } catch (e) {
      imgs = [];
    }
    const mainImg = imgs[0] || '';
    const isDuplicate = (imageUsage[mainImg] || 0) > 1;
    
    let status = 'Khớp';
    let issueDetail = '';
    let imgType = 'Unknown';

    if (!mainImg || mainImg.includes('placeholder-jewelry.svg')) {
      status = 'Thiếu ảnh';
      issueDetail = 'Đang dùng tệp placeholder SVG chung (placeholder-jewelry.svg), chưa có ảnh chụp sản phẩm thực tế.';
      imgType = 'SVG Placeholder';
    } else if (mainImg.includes('yAoFwoCE')) {
      imgType = 'Vòng chuỗi hạt hắc diện thạch & thạch anh đen (img1)';
      if (p.category === 'vongtay' && p.slug.includes('hac-dieu-thach')) {
        status = 'Trùng ảnh với sản phẩm khác';
        issueDetail = 'Ảnh khớp chất liệu vòng tay hạt đen nhưng đang bị tái sử dụng trùng lặp cho 4 sản phẩm khác.';
      } else {
        status = 'Sai loại';
        issueDetail = `Sản phẩm là ${p.category} ("${p.name}") nhưng ảnh lại hiển thị vòng tay chuỗi hạt đá đen (trùng lặp với 5 sản phẩm).`;
      }
    } else if (mainImg.includes('xJ0Sc_W8')) {
      imgType = 'Vòng tay hạt ngọc xanh & hạt gỗ charm vàng cầm trên tay (img2)';
      status = 'Sai loại';
      issueDetail = `Sản phẩm là ${p.category} ("${p.name}") nhưng ảnh lại hiển thị vòng tay hạt gỗ và ngọc xanh có charm vàng (trùng lặp với 4 sản phẩm).`;
    } else if (mainImg.includes('QCm74Kbr')) {
      imgType = 'Vòng tay hạt đá đa sắc đính hạt vàng trên túi nhung (img3)';
      status = 'Sai loại';
      issueDetail = `Sản phẩm là ${p.category} ("${p.name}") nhưng ảnh lại hiển thị vòng tay hạt đá đa sắc (trùng lặp với 5 sản phẩm).`;
    } else if (mainImg.includes('AFibXt1B')) {
      imgType = 'Vòng tay hạt đa sắc aventurine, thạch anh tím, thạch anh hồng (img4)';
      status = 'Sai loại';
      issueDetail = `Sản phẩm là ${p.category} ("${p.name}") nhưng ảnh lại hiển thị vòng tay hạt 3 màu (trùng lặp với 5 sản phẩm).`;
    } else if (mainImg.includes('photo-1617038220319')) {
      imgType = 'Bông tai khoen tròn xoắn vàng 18K trên đá trắng (img5)';
      status = 'Sai loại';
      issueDetail = `Sản phẩm là nhẫn ("${p.name}") nhưng ảnh lại là đôi bông tai khoen xoắn vàng 18K.`;
    } else {
      imgType = 'Ảnh khác';
      issueDetail = 'Cần kiểm tra sự phù hợp chất liệu và kiểu dáng.';
    }

    return {
      id: p.id,
      name: p.name,
      slug: p.slug,
      category: p.category,
      material: p.material,
      element: p.element,
      collection: p.collection || 'none',
      current_image_url: mainImg,
      image_type: imgType,
      status: status,
      is_duplicate: isDuplicate ? 'Có' : 'Không',
      duplicate_count: imageUsage[mainImg] || 0,
      issue_detail: issueDetail
    };
  });

  // Xuất file CSV
  const header = [
    'ID',
    'Tên sản phẩm',
    'Slug',
    'Danh mục',
    'Chất liệu',
    'Bản mệnh',
    'Bộ sưu tập',
    'Trạng thái kiểm định',
    'Trùng lặp ảnh',
    'Số lần trùng',
    'Loại ảnh hiện tại',
    'Chi tiết lỗi',
    'Đường dẫn ảnh hiện tại'
  ];
  
  const csvLines = [header.join(',')];

  auditRows.forEach(r => {
    const row = [
      r.id,
      `"${r.name.replace(/"/g, '""')}"`,
      r.slug,
      r.category,
      `"${(r.material || '').replace(/"/g, '""')}"`,
      r.element,
      r.collection,
      `"${r.status}"`,
      r.is_duplicate,
      r.duplicate_count,
      `"${r.image_type.replace(/"/g, '""')}"`,
      `"${r.issue_detail.replace(/"/g, '""')}"`,
      `"${r.current_image_url.replace(/"/g, '""')}"`
    ];
    csvLines.push(row.join(','));
  });

  const csvPath = path.join(reportsDir, 'product-images-audit.csv');
  fs.writeFileSync(csvPath, '\uFEFF' + csvLines.join('\n'), 'utf8');
  console.log(`\n📁 Đã xuất tệp kiểm định CSV tại:\n   ${csvPath}\n`);

  // Bảng thống kê tổng hợp
  const summary = {};
  auditRows.forEach(r => { summary[r.status] = (summary[r.status] || 0) + 1; });
  console.log('----------------------------------------------------------------------');
  console.log('📊 TỔNG HỢP KẾT QUẢ KIỂM ĐỊNH HIỆN TRẠNG ẢNH SẢN PHẨM:');
  console.log('----------------------------------------------------------------------');
  Object.entries(summary).forEach(([st, cnt]) => {
    console.log(`  ● ${st.padEnd(30)}: ${cnt} sản phẩm (${Math.round(cnt / products.length * 100)}%)`);
  });
  console.log('----------------------------------------------------------------------\n');

  return { auditRows, summary };
}

if (require.main === module) {
  runAudit();
}

module.exports = { runAudit };
