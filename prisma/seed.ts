import { PrismaClient, FengShuiElement, ProductStatus, UserStatus } from '@prisma/client';
import * as bcrypt from 'bcrypt';
import * as dotenv from 'dotenv';

dotenv.config();

const prisma = new PrismaClient();

async function main() {
  console.log('--- Khởi tạo CSDL ptrangsuc ---');

  // 1. Roles & Permissions
  const roles = [
    { code: 'SUPER_ADMIN', name: 'Super Administrator', description: 'Toàn quyền tối cao hệ thống' },
    { code: 'ADMIN', name: 'Store Administrator', description: 'Quản lý cửa hàng, nội dung và đơn hàng' },
    { code: 'STAFF', name: 'Staff', description: 'Nhân viên xử lý đơn hàng và kho' },
    { code: 'CUSTOMER', name: 'Customer', description: 'Khách hàng mua sắm' },
  ];

  for (const r of roles) {
    await prisma.role.upsert({
      where: { code: r.code },
      update: { name: r.name, description: r.description },
      create: r,
    });
  }

  const customerRole = await prisma.role.findUnique({ where: { code: 'CUSTOMER' } });

  // 2. Demo Customer User
  const demoCustomerHash = await bcrypt.hash('KhachHang@2026', 10);
  const demoCustomer = await prisma.user.upsert({
    where: { email: 'khachhang@ptrangsuc.vn' },
    update: {},
    create: {
      email: 'khachhang@ptrangsuc.vn',
      passwordHash: demoCustomerHash,
      fullName: 'Nguyễn An Nhiên',
      phone: '0988776655',
      birthYear: 1996,
      element: FengShuiElement.WATER,
      status: UserStatus.ACTIVE,
      emailVerifiedAt: new Date(),
      roles: {
        create: [{ roleId: customerRole!.id }],
      },
    },
  });

  // 4. Categories (Danh mục trang sức thủ công)
  const categories = [
    { name: 'Vòng tay', slug: 'vong-tay', description: 'Vòng tay đá tự nhiên, chuỗi hạt phong thủy đan dây thủ công', sortOrder: 1 },
    { name: 'Dây chuyền & Mặt dây', slug: 'day-chuyen', description: 'Dây chuyền bạc 925, vàng và mặt ngọc chế tác tinh xảo', sortOrder: 2 },
    { name: 'Nhẫn', slug: 'nhan', description: 'Nhẫn đá quý tự nhiên, ngọc bích và nhẫn phong thủy', sortOrder: 3 },
    { name: 'Bông tai', slug: 'bong-tai', description: 'Bông tai đá thiên nhiên và ngọc trai thanh lịch', sortOrder: 4 },
    { name: 'Charm trang sức', slug: 'charm', description: 'Charm bạc 925, vàng 14K và phụ kiện mix vòng', sortOrder: 5 },
    { name: 'Đá quý tự nhiên', slug: 'da-quy', description: 'Viên đá chủ, đá thô và ngọc sưu tầm nguyên bản', sortOrder: 6 },
  ];

  for (const c of categories) {
    await prisma.category.upsert({
      where: { slug: c.slug },
      update: { name: c.name, description: c.description, sortOrder: c.sortOrder },
      create: c,
    });
  }

  // 5. Gemstones Catalog (Ý nghĩa văn hóa & đặc tính)
  const gemstones = [
    {
      name: 'Thạch Anh Dâu Tây Xanh',
      slug: 'thach-anh-dau-tay-xanh',
      color: 'Xanh lục dâu tây',
      hexColor: '#4A6B56',
      element: FengShuiElement.WOOD,
      origin: 'Madagascar',
      hardness: 7.0,
      meaning: 'Biểu trưng cho sự sinh sôi, gắn kết yêu thương và năng lượng ôn hòa của thiên nhiên.',
      description: 'Thạch anh dâu tây xanh tự nhiên mang các bao thể li ti lấp lánh như hạt dâu rừng.',
      pricePerBead: BigInt(28000),
      availableSizes: [6, 8, 10],
      texturePattern: 'strawberry',
    },
    {
      name: 'Mã Não Vân Ren (Lace Agate)',
      slug: 'ma-nao-van-ren',
      color: 'Xanh lam vân mây',
      hexColor: '#7895A2',
      element: FengShuiElement.WATER,
      origin: 'Namibia',
      hardness: 6.5,
      meaning: 'Tượng trưng cho sự tĩnh tại, an định tâm trí và dòng chảy mềm mại của cảm xúc.',
      description: 'Các dải vân sóng xếp tầng tự nhiên như áng mây trôi thanh thoát.',
      pricePerBead: BigInt(32000),
      availableSizes: [6, 8, 10, 12],
      texturePattern: 'banded',
    },
    {
      name: 'Thạch Anh Tóc Vàng',
      slug: 'thach-anh-toc-vang',
      color: 'Vàng ánh kim rực rỡ',
      hexColor: '#D4AF37',
      element: FengShuiElement.METAL,
      origin: 'Brazil',
      hardness: 7.0,
      meaning: 'Biểu trưng cho ánh sáng mặt trời, sự tự tin và ý chí kiên định.',
      description: 'Chứa các sợi rutilated ánh vàng kim óng ả phản chiếu ánh sáng lấp lánh.',
      pricePerBead: BigInt(65000),
      availableSizes: [7, 8, 9, 10],
      texturePattern: 'rutilated',
    },
    {
      name: 'Ngọc Bích Tự Nhiên (Nephrite Jade)',
      slug: 'ngoc-bich-nephrite',
      color: 'Xanh ngọc bích trầm ấm',
      hexColor: '#2D5A43',
      element: FengShuiElement.WOOD,
      origin: 'Canada / Nga',
      hardness: 6.5,
      meaning: 'Biểu tượng của đức hạnh, sự thuần khiết và thanh cao trong văn hóa phương Đông.',
      description: 'Ngọc bích nguyên khối được mài bóng satin mịn màng, càng đeo càng sáng bóng.',
      pricePerBead: BigInt(95000),
      availableSizes: [8, 10, 12],
      texturePattern: 'smooth',
    },
  ];

  for (const g of gemstones) {
    await prisma.gemstone.upsert({
      where: { slug: g.slug },
      update: {
        name: g.name,
        color: g.color,
        hexColor: g.hexColor,
        element: g.element,
        origin: g.origin,
        hardness: g.hardness,
        meaning: g.meaning,
        description: g.description,
        pricePerBead: g.pricePerBead,
        availableSizes: g.availableSizes,
        texturePattern: g.texturePattern,
      },
      create: g,
    });
  }

  // 6. Site Settings (Appearance & Shop metadata)
  const defaultSettings = [
    {
      key: 'general',
      value: {
        siteName: 'ptrangsuc',
        tagline: 'Trang sức đá tự nhiên thủ công — Ánh trăng rằm, đeo theo mỗi ngày',
        currency: 'VND',
        hotline: '1900 0000',
        email: 'cskh@ptrangsuc.vn',
        address: '12 Phố Mẫu, Quận Trung Tâm, Hà Nội',
        social: {
          facebook: 'https://facebook.com/ptrangsuc',
          instagram: 'https://instagram.com/ptrangsuc',
          tiktok: 'https://tiktok.com/@ptrangsuc',
        },
      },
    },
    {
      key: 'appearance',
      value: {
        primaryColor: '#4A5240',
        backgroundColor: '#F5F0E8',
        surfaceColor: '#FFFFFF',
        accentColor: '#B8965A',
        textColor: '#2A2820',
        headingFont: 'Cormorant Garamond',
        bodyFont: 'Inter',
        squareCorners: true,
      },
    },
    {
      key: 'shipping',
      value: {
        defaultFee: 30000,
        freeThreshold: 1000000,
        fastDeliveryAreas: ['Hà Nội', 'TP. Hồ Chí Minh'],
      },
    },
  ];

  for (const s of defaultSettings) {
    await prisma.siteSetting.upsert({
      where: { key: s.key },
      update: { value: s.value },
      create: s,
    });
  }

  // 7. Header & Footer Menus
  const headerMenu = await prisma.menu.upsert({
    where: { handle: 'header' },
    update: {},
    create: { handle: 'header', name: 'Menu Đầu Trang' },
  });

  const headerItems = [
    { label: 'Vòng tay', url: '/vong-tay', sortOrder: 1 },
    { label: 'Dây chuyền', url: '/day-chuyen', sortOrder: 2 },
    { label: 'Nhẫn', url: '/nhan', sortOrder: 3 },
    { label: 'Bông tai', url: '/bong-tai', sortOrder: 4 },
    { label: 'Charm', url: '/charm', sortOrder: 5 },
    { label: 'Bộ sưu tập', url: '/bo-suu-tap', sortOrder: 6 },
    { label: 'Quà tặng', url: '/qua-tang', sortOrder: 7 },
  ];

  for (const item of headerItems) {
    const existing = await prisma.menuItem.findFirst({
      where: { menuId: headerMenu.id, url: item.url },
    });
    if (!existing) {
      await prisma.menuItem.create({
        data: {
          menuId: headerMenu.id,
          label: item.label,
          url: item.url,
          sortOrder: item.sortOrder,
        },
      });
    }
  }

  // 8. Default Homepage with Page Blocks
  const homePage = await prisma.page.upsert({
    where: { slug: 'home' },
    update: {},
    create: {
      title: 'Trang chủ ptrangsuc',
      slug: 'home',
      status: 'PUBLISHED',
      publishedAt: new Date(),
      seoTitle: 'ptrangsuc — Trang sức đá tự nhiên handmade',
      seoDesc: 'Nhẫn, dây chuyền, vòng tay và bông tai chế tác từ vàng, bạc 925 và ngọc tự nhiên.',
    },
  });

  const initialBlocks = [
    {
      blockType: 'hero',
      sortOrder: 1,
      props: {
        heading: 'Ánh trăng rằm, đeo theo mỗi ngày',
        subheading: 'Nhẫn, dây chuyền, vòng tay và bông tai chế tác từ vàng, bạc 925 và ngọc tự nhiên. Chọn món vừa tay, tặng người thương hoặc giữ cho riêng mình.',
        primaryCtaText: 'Mua sắm ngay',
        primaryCtaLink: '/vong-tay',
        secondaryCtaText: 'Bộ sưu tập Nguyệt Quang',
        secondaryCtaLink: '/bo-suu-tap/nguyet-quang',
      },
    },
    {
      blockType: 'categories',
      sortOrder: 2,
      props: {
        title: 'Danh mục trang sức',
        showCount: true,
      },
    },
    {
      blockType: 'bestsellers',
      sortOrder: 3,
      props: {
        title: 'Mẫu trang sức được yêu thích nhất',
        limit: 8,
      },
    },
    {
      blockType: 'studio_cta',
      sortOrder: 4,
      props: {
        heading: 'Tự tay thiết kế vòng đá theo kích thước cổ tay',
        subheading: 'Lựa chọn từng viên đá tự nhiên và charm bạc theo sở thích và ý niệm riêng của bạn.',
        buttonText: 'Mở xưởng chế tác 3D',
        buttonLink: '/thiet-ke-3d',
      },
    },
  ];

  for (const b of initialBlocks) {
    const existing = await prisma.pageBlock.findFirst({
      where: { pageId: homePage.id, blockType: b.blockType },
    });
    if (!existing) {
      await prisma.pageBlock.create({
        data: {
          pageId: homePage.id,
          blockType: b.blockType,
          sortOrder: b.sortOrder,
          props: b.props,
          isVisible: true,
        },
      });
    }
  }

  console.log('✅ Hoàn tất khởi tạo dữ liệu mẫu ptrangsuc!');
}

main()
  .catch((e) => {
    console.error('Lỗi seed dữ liệu:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
