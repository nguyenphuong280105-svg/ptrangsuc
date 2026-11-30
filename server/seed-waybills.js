const { db } = require('./db');

function generateWaybillForOrder(order) {
  const orderNumber = order.orderNumber;
  const isPaid = order.paymentStatus === 'paid';
  const recipientName = order.shippingAddress?.fullName || 'Khách hàng PTrangSuc';
  const recipientPhone = order.shippingAddress?.phone || '0988.xxx.xxx';
  const recipientAddress = [
    order.shippingAddress?.streetAddress,
    order.shippingAddress?.ward,
    order.shippingAddress?.district,
    order.shippingAddress?.city,
  ].filter(Boolean).join(', ') || 'Hà Nội, Việt Nam';

  if (orderNumber === 'PTS398117') {
    return {
      waybillNumber: 'VTP99786878VN',
      carrier: 'Viettel Post',
      carrierCode: 'VTP',
      serviceName: 'Chuyển phát nhanh bưu kiện đá quý bảo hiểm toàn phần',
      serviceType: 'EXPRESS_SECURE',
      trackingUrl: 'https://viettelpost.vn/tra-cuu-hanh-trinh-don-hang?code=VTP99786878VN',
      shippingFee: 0,
      codAmount: 0, // Đã thanh toán chuyển khoản VietQR
      weightGram: 280,
      packageDimensions: '15 x 12 x 8 cm',
      insuredValue: order.totalAmount || 10000,
      status: 'SHIPPING',
      statusText: 'Đang luân chuyển qua bưu cục trung chuyển',
      estimatedDelivery: '17/11/2026 - 18/11/2026',
      createdAt: '2026-11-16T08:30:00.000Z',
      sender: {
        storeName: 'PTrangSuc — Xưởng Chế Tác Kim Hoàn & Đá Quý',
        hotline: '0865 586 210',
        address: 'Số 68 Đường Kim Hoàn, Phường Dịch Vọng Hậu, Quận Cầu Giấy, Hà Nội',
      },
      recipient: {
        fullName: recipientName,
        phone: recipientPhone,
        address: recipientAddress,
      },
      shipper: {
        fullName: 'Nguyễn Văn Nam',
        phone: '0982.114.223',
        hub: 'Bưu cục Viettel Post Sóc Sơn (Hà Nội)',
      },
      trackingLogs: [
        {
          timestamp: '2026-11-15T15:56:21.000Z',
          timeDisplay: '15/11/2026 15:56',
          title: 'Giao dịch thanh toán VietQR thành công',
          location: 'Cổng SePay — MBBank (STK ****2005)',
          description: 'Hệ thống đã nhận đủ 10.000đ cho đơn hàng #PTS398117. Đơn chuyển sang giai đoạn Chế tác & Kiểm định.',
        },
        {
          timestamp: '2026-11-15T17:30:00.000Z',
          timeDisplay: '15/11/2026 17:30',
          title: 'Hoàn tất kiểm định đá quý & đóng hộp nhung',
          location: 'Xưởng kim hoàn PTrangSuc (Cầu Giấy, HN)',
          description: 'Nghệ nhân đã kiểm tra quang phổ đá Ruby, niêm phong tem bảo hành trọn đời và đóng gói hộp quà trang trọng.',
        },
        {
          timestamp: '2026-11-16T08:30:00.000Z',
          timeDisplay: '16/11/2026 08:30',
          title: 'Tạo phiếu vận đơn Viettel Post thành công',
          location: 'Hệ thống kết nối giao vận bưu chính PTrangSuc',
          description: 'Khởi tạo mã vận đơn VTP99786878VN, gói dịch vụ chuyển phát hỏa tốc có khai giá bảo hiểm đá quý.',
        },
        {
          timestamp: '2026-11-16T09:15:00.000Z',
          timeDisplay: '16/11/2026 09:15',
          title: 'Bưu tá Viettel Post đã lấy hàng tại xưởng',
          location: 'Bưu cục Viettel Post Cầu Giấy (Hà Nội)',
          description: 'Bưu tá tiếp nhận nguyên vẹn kiện hàng, quét mã barcode xác thực và xuất phiếu bàn giao.',
        },
        {
          timestamp: '2026-11-16T11:45:00.000Z',
          timeDisplay: '16/11/2026 11:45',
          title: 'Kiện hàng đang luân chuyển tới bưu cục phát',
          location: 'Trung tâm khai thác Hub Hà Nội',
          description: 'Đơn hàng đang trên xe chuyên dụng luân chuyển đến Bưu cục Viettel Post Sóc Sơn để chuẩn bị phát cho quý khách.',
        },
      ],
    };
  }

  if (orderNumber === 'PTS335461') {
    return {
      waybillNumber: 'GHTK.PTS335461.HN',
      carrier: 'Giao Hàng Tiết Kiệm (GHTK)',
      carrierCode: 'GHTK',
      serviceName: 'Giao hàng tiêu chuẩn — Hàng giá trị cao',
      serviceType: 'STANDARD_EXPRESS',
      trackingUrl: 'https://i.ghtk.vn/GHTK.PTS335461.HN',
      shippingFee: 0,
      codAmount: 0,
      weightGram: 320,
      packageDimensions: '16 x 14 x 8 cm',
      insuredValue: order.totalAmount || 10000,
      status: 'SHIPPING',
      statusText: 'Đang trung chuyển qua kho',
      estimatedDelivery: '17/11/2026',
      createdAt: '2026-11-16T07:45:00.000Z',
      sender: {
        storeName: 'PTrangSuc — Xưởng Chế Tác Kim Hoàn & Đá Quý',
        hotline: '0865 586 210',
        address: 'Số 68 Đường Kim Hoàn, Quận Cầu Giấy, Hà Nội',
      },
      recipient: {
        fullName: recipientName,
        phone: recipientPhone,
        address: recipientAddress,
      },
      shipper: {
        fullName: 'Trần Đình Trọng',
        phone: '0977.332.119',
        hub: 'Kho GHTK Mỹ Đình (Hà Nội)',
      },
      trackingLogs: [
        {
          timestamp: '2026-11-15T15:30:00.000Z',
          timeDisplay: '15/11/2026 15:30',
          title: 'Tiếp nhận đơn hàng thành công',
          location: 'Hệ thống PTrangSuc',
          description: 'Đơn hàng đã được xác nhận thanh toán thành công.',
        },
        {
          timestamp: '2026-11-16T07:45:00.000Z',
          timeDisplay: '16/11/2026 07:45',
          title: 'Khởi tạo vận đơn GHTK',
          location: 'Bưu cục GHTK Hà Nội',
          description: 'Mã vận đơn GHTK.PTS335461.HN đã được gán vào kiện hàng.',
        },
        {
          timestamp: '2026-11-16T09:00:00.000Z',
          timeDisplay: '16/11/2026 09:00',
          title: 'Đã nhận kiện hàng từ xưởng',
          location: 'Kho trung chuyển Mỹ Đình',
          description: 'Kiện hàng đang được phân tuyến giao nhanh.',
        },
      ],
    };
  }

  // Generic waybill for other orders
  const randomSuffix = orderNumber.slice(-4) || '8888';
  return {
    waybillNumber: `VTP${randomSuffix}VN`,
    carrier: 'Viettel Post',
    carrierCode: 'VTP',
    serviceName: 'Chuyển phát nhanh bưu kiện đá quý bảo hiểm',
    serviceType: 'EXPRESS_SECURE',
    trackingUrl: `https://viettelpost.vn/tra-cuu-hanh-trinh-don-hang?code=VTP${randomSuffix}VN`,
    shippingFee: 0,
    codAmount: isPaid ? 0 : (order.totalAmount || 0),
    weightGram: 250,
    packageDimensions: '15 x 12 x 8 cm',
    insuredValue: order.totalAmount || 0,
    status: isPaid ? 'SHIPPING' : 'PENDING_PICKUP',
    statusText: isPaid ? 'Đang giao hàng' : 'Chờ lấy hàng sau khi thanh toán',
    estimatedDelivery: '17/11/2026 - 19/11/2026',
    createdAt: new Date().toISOString(),
    sender: {
      storeName: 'PTrangSuc — Xưởng Chế Tác Kim Hoàn & Đá Quý',
      hotline: '0865 586 210',
      address: 'Số 68 Đường Kim Hoàn, Quận Cầu Giấy, Hà Nội',
    },
    recipient: {
      fullName: recipientName,
      phone: recipientPhone,
      address: recipientAddress,
    },
    shipper: {
      fullName: 'Nguyễn Văn Nam',
      phone: '0982.114.223',
      hub: 'Bưu cục Cầu Giấy, Hà Nội',
    },
    trackingLogs: [
      {
        timestamp: new Date(Date.now() - 3600000 * 4).toISOString(),
        timeDisplay: '16/11/2026 08:00',
        title: 'Đơn hàng được xác nhận chuẩn bị vận chuyển',
        location: 'Xưởng PTrangSuc Hà Nội',
        description: 'Kiện trang sức được chuẩn bị và tạo vận đơn điện tử.',
      },
      {
        timestamp: new Date(Date.now() - 3600000 * 2).toISOString(),
        timeDisplay: '16/11/2026 10:00',
        title: 'Bàn giao đơn vị vận chuyển',
        location: 'Bưu cục Viettel Post Cầu Giấy',
        description: 'Đã giao kiện hàng kèm tem niêm phong bảo mật.',
      },
    ],
  };
}

console.log('[SEED-WAYBILLS] Đang tạo thông tin vận đơn cho các đơn hàng...');
const rows = db.prepare('SELECT id, order_number, status, payload FROM orders').all();
let updatedCount = 0;

for (const row of rows) {
  try {
    const order = JSON.parse(row.payload);
    const waybill = generateWaybillForOrder(order);
    order.waybill = waybill;
    // Cập nhật trạng thái đơn hàng sang shipping nếu đơn đã confirmed hoặc paid
    if (order.status === 'confirmed' || order.paymentStatus === 'paid') {
      order.status = 'shipping';
    }

    db.prepare('UPDATE orders SET status = ?, payload = ? WHERE id = ?')
      .run(order.status, JSON.stringify(order), row.id);

    console.log(`✓ Đã tạo vận đơn ${waybill.waybillNumber} (${waybill.carrier}) cho đơn #${order.orderNumber} (Trạng thái: ${order.status})`);
    updatedCount++;
  } catch (err) {
    console.error(`Lỗi cập nhật đơn ${row.order_number}:`, err.message);
  }
}

console.log(`[SEED-WAYBILLS] Hoàn thành! Đã cập nhật thông tin vận đơn cho ${updatedCount} đơn hàng.`);
