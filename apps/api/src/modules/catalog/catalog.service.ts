import { Injectable, NotFoundException } from '@nestjs/common';
import * as fs from 'fs';
import * as path from 'path';
import { PrismaService } from '../prisma/prisma.service';
import { FengShuiElement, ProductStatus } from '@ptrangsuc/shared-types';

@Injectable()
export class CatalogService {
  constructor(private prisma: PrismaService) {}

  private readonly fallbackCategories = [
    { id: 'cat-01', name: 'Vòng Tay Ngũ Hành', slug: 'vong-tay-ngu-hanh', description: 'Vòng tay đá phong thủy chuẩn ngũ hành' },
    { id: 'cat-02', name: 'Vòng Tay Thiền & Tịnh Tâm', slug: 'vong-tay-thien-tinh-tam', description: 'Vòng kết hợp gỗ đàn hương thơm dịu' },
    { id: 'cat-03', name: 'Vòng Tay Chiêu Tài & May Mắn', slug: 'vong-tay-chieu-tai-may-man', description: 'Thạch anh tóc vàng, ngọc bích' },
    { id: 'cat-04', name: 'Vòng Tay Tùy Biến 3D', slug: 'vong-tay-custom-3d', description: 'Studio tự thiết kế vòng tay' },
  ];

  private getDataDirectory(): string {
    const candidates = [
      path.resolve(process.cwd(), 'apps/storefront/public/data'),
      path.resolve(process.cwd(), '../storefront/public/data'),
      path.resolve(process.cwd(), '../../storefront/public/data'),
      path.resolve(__dirname, '../../../storefront/public/data'),
      path.resolve(__dirname, '../../apps/storefront/public/data'),
    ];

    return candidates.find((entry) => fs.existsSync(entry)) || path.resolve(process.cwd(), 'apps/storefront/public/data');
  }

  private readJsonFile<T>(fileName: string): T | null {
    try {
      const fullPath = path.join(this.getDataDirectory(), fileName);
      const content = fs.readFileSync(fullPath, 'utf8');
      return JSON.parse(content) as T;
    } catch {
      return null;
    }
  }

  private readonly fallbackProducts = [
    {
      id: 'prod-001',
      name: 'Vòng Thạch Anh Dâu Tây Xanh & Đàn Hương – Vượng Sự Nghiệp',
      slug: 'vong-thach-anh-dau-tay-xanh-dan-huong',
      sku: 'ZEN-WOOD-001',
      basePrice: 680000,
      element: FengShuiElement.WOOD,
      isFeatured: true,
      description: 'Vòng tay handmade phối hợp Thạch Anh Dâu Tây Xanh tự nhiên cùng gỗ đàn hương Ấn Độ thơm dịu. Giúp giải tỏa căng thẳng công việc, kích hoạt năng lượng sáng tạo và thăng tiến sự nghiệp.',
      story: 'Màu xanh lục của dâu tây rừng hòa cùng mùi gỗ đàn hương cổ kính tượng trưng cho mầm sống vươn lên giữa thiên nhiên, mang sinh khí bền bỉ.',
      images: [
        'https://images.openai.com/static-rsc-4/xJ0Sc_W8tOqA0rG9FqOZptwxTLhJpgRNgVypQBdslM81oHdF0rrmuIFwajN31cDjkxEYGnpGK43NgUrW6SOm49GFp-D5K8kNE0MF0cmHWVs_pM8pRgCA_bqWscchLqLGPULKyxa4j39zPw8l0uhETQwgXoQqLUpTnQ8FFta-3Rw?purpose=inline'
      ],
      variants: [
        { id: 'var-1', sku: 'ZEN-WOOD-001-8M-15', wristSizeMm: 150, beadSizeMm: 8.0, price: 680000, stockQuantity: 25 },
        { id: 'var-2', sku: 'ZEN-WOOD-001-8M-16', wristSizeMm: 160, beadSizeMm: 8.0, price: 680000, stockQuantity: 30 },
      ],
    },
    {
      id: 'prod-002',
      name: 'Vòng Mã Não Vân Ren – An Nhiên Tự Tại',
      slug: 'vong-ma-nao-van-ren-an-nhien',
      sku: 'ZEN-WATER-002',
      basePrice: 590000,
      element: FengShuiElement.WATER,
      isFeatured: true,
      description: 'Đá mã não vân ren thiên nhiên với các vân uốn lượn như mây trời. Kết nối với luân xa họng và tim, giúp lời nói thấu suốt và tâm trí luôn thanh tịnh.',
      story: 'Vân đá hình sóng nước tượng trưng cho dòng suối mát xua tan phiền muộn, đưa người đeo trở về với sự điềm tĩnh và an lạc.',
      images: [
        'https://images.openai.com/static-rsc-4/QCm74KbrnKLd5JxqDAXhwNTgUowPkwhUe6yuhnAPGV1EQYz19bMx8EQn2IB9LuuYhjxSJwOZr3TtjwH7flLQfcx9BcYzq5pgubuWc1aK5TlfLKzYspq0C22UlWihoU8nkC5SVK0wb1aTGOMR98SK3IEK4pdEaTabOVbyU2fkCWhT6xYNdeD9WxKD0o0s09Jt?purpose=inline'
      ],
      variants: [
        { id: 'var-3', sku: 'ZEN-WATER-002-8M-15', wristSizeMm: 150, beadSizeMm: 8.0, price: 590000, stockQuantity: 20 },
        { id: 'var-4', sku: 'ZEN-WATER-002-8M-16', wristSizeMm: 160, beadSizeMm: 8.0, price: 590000, stockQuantity: 25 },
      ],
    },
    {
      id: 'prod-003',
      name: 'Vòng Hắc Diệu Thạch & Thạch Anh Đen – Bản Lĩnh Trừ Tà',
      slug: 'vong-hac-dieu-thach-onyx-ban-linh',
      sku: 'ZEN-WATER-003',
      basePrice: 750000,
      element: FengShuiElement.WATER,
      isFeatured: true,
      description: 'Sự kết hợp quyền lực giữa Hắc Diệu Thạch Onyx và đá thạch anh tự nhiên. Giúp người đeo vững vàng tâm lý, bản lĩnh trước thử thách và che chắn khỏi năng lượng xấu.',
      story: 'Sắc đen sâu thẳm như màn đêm bảo hộ sự bình yên của tâm trí, tôn lên vẻ đẹp huyền bí và sang trọng tối giản.',
      images: [
        'https://images.openai.com/static-rsc-4/yAoFwoCETd8lh6tj6FiuCE5iQzwVA8zfwC17mr5rWoyluf-jUl8b4a-k1AgPWGPjzDBt0zIPrKCJThojwbStdOWjN_2MDlALxprX46C-3FogypdxONSgfJVGYUOH1L0FUWPeHqGaXtmBvHtBbx6diMnLnSdXDApgeK50Bmk59Ak?purpose=inline'
      ],
      variants: [
        { id: 'var-5', sku: 'ZEN-WATER-003-10M-16', wristSizeMm: 160, beadSizeMm: 10.0, price: 750000, stockQuantity: 18 },
      ],
    },
    {
      id: 'prod-004',
      name: 'Vòng Thạch Anh Tóc Vàng – Chiêu Tài Hoàng Kim',
      slug: 'vong-thach-anh-toc-vang-chieu-tai',
      sku: 'ZEN-METAL-004',
      basePrice: 1250000,
      element: FengShuiElement.METAL,
      isFeatured: true,
      description: 'Chuỗi thạch anh tóc vàng loại tuyển chọn, mật độ sợi rutin dày đặc sáng rực dưới ánh nắng. Hỗ trợ đắc lực cho người làm kinh doanh, buôn bán và đầu tư.',
      story: 'Ánh vàng kim đại diện cho vượng khí đất trời, mang lại sự tự tin quyết đoán và hanh thông tài vận.',
      images: [
        'https://images.openai.com/static-rsc-4/AFibXt1BdGiQIvLkO3i77FX6opCKjvy4ijWffhdJzXc9qN3NsudckoE379LJCeeE3I93PTJNVweRWD_b77LZSouvnfWFVmV2YJj4iCgnDbhPvGi3MrPn9BDDZtENWZOe7b37-3GvMN-UokHtECAlt7rdZyFARYi3azqmoPedQ_w?purpose=inline'
      ],
      variants: [
        { id: 'var-6', sku: 'ZEN-METAL-004-8M-15', wristSizeMm: 150, beadSizeMm: 8.0, price: 1250000, stockQuantity: 10 },
      ],
    },
  ];

  async getCategories() {
    try {
      const cats = await this.prisma.category.findMany({
        where: { isActive: true },
        orderBy: { sortOrder: 'asc' },
      });
      if (cats.length > 0) return cats;
    } catch (e) {}

    const jsonCategories = this.readJsonFile<any[]>('categories.json');
    if (Array.isArray(jsonCategories) && jsonCategories.length > 0) {
      return jsonCategories;
    }

    return this.fallbackCategories;
  }

  async getCategoryById(id: string) {
    const categories = await this.getCategories();
    const key = String(id).trim().toLowerCase();
    const category = categories.find((item) => item.id?.toLowerCase() === key || item.slug?.toLowerCase() === key || item.name?.toLowerCase() === key);
    if (!category) {
      throw new NotFoundException(`Không tìm thấy danh mục: ${id}`);
    }
    return category;
  }

  async getCollections() {
    const jsonCollections = this.readJsonFile<any[]>('collections.json');
    return Array.isArray(jsonCollections) ? jsonCollections : [];
  }

  async getCollectionById(id: string) {
    const collections = await this.getCollections();
    const key = String(id).trim().toLowerCase();
    const collection = collections.find((item) => item.id?.toLowerCase() === key || item.slug?.toLowerCase() === key || item.name?.toLowerCase() === key);
    if (!collection) {
      throw new NotFoundException(`Không tìm thấy bộ sưu tập: ${id}`);
    }
    return collection;
  }

  async getGiftConfig() {
    const jsonValue = this.readJsonFile<any>('gifts.json');
    return jsonValue || { recipients: [], budgetRanges: [], steps: [], faq: [] };
  }

  async getSupportTopics() {
    const jsonValue = this.readJsonFile<any[]>('support.json');
    return Array.isArray(jsonValue) ? jsonValue : [];
  }

  async getSite() {
    const jsonValue = this.readJsonFile<any>('site.json');
    return jsonValue || {
      shopName: 'PTrangSuc',
      tagline: 'Kim hoàn thủ công',
      shippingRules: [],
      promoCodes: [],
      contact: { email: 'hello@sample.local', phone: '0900 000 000', address: 'Địa chỉ mẫu' },
    };
  }

  async getProducts(params: {
    category?: string;
    categoryId?: string;
    collectionId?: string;
    element?: FengShuiElement;
    featured?: boolean;
    search?: string;
    q?: string;
    material?: string;
    materials?: string[];
    priceRange?: string;
    sort?: string;
    giftFor?: string;
    page?: number;
    limit?: number;
  }) {
    const {
      category,
      categoryId,
      collectionId,
      element,
      featured,
      search,
      q,
      material,
      materials,
      priceRange,
      sort,
      giftFor,
      page = 1,
      limit = 12,
    } = params;

    const jsonProducts = this.readJsonFile<any[]>('products.json');
    const source = Array.isArray(jsonProducts) && jsonProducts.length > 0 ? jsonProducts : this.fallbackProducts;

    let list = [...source];

    const normalizedCategory = category || categoryId;
    if (normalizedCategory) {
      list = list.filter((p) => String(p.category || p.categoryId || '').toLowerCase() === String(normalizedCategory).toLowerCase());
    }
    if (collectionId) {
      list = list.filter((p) => String(p.collectionId || '').toLowerCase() === String(collectionId).toLowerCase());
    }
    if (element) {
      list = list.filter((p) => String(p.element || 'WOOD').toUpperCase() === String(element).toUpperCase());
    }
    if (featured !== undefined) {
      list = list.filter((p) => Boolean(p.isFeatured) === featured);
    }

    const keyword = (search || q || '').trim().toLowerCase();
    if (keyword) {
      list = list.filter((p) => {
        const haystack = `${p.name || ''} ${p.material || p.materialLabel || ''} ${p.description || ''}`.toLowerCase();
        return haystack.includes(keyword) || haystack.normalize('NFD').replace(/[\u0300-\u036f]/g, '').includes(keyword.normalize('NFD').replace(/[\u0300-\u036f]/g, ''));
      });
    }

    const selectedMaterials = Array.isArray(materials) ? materials : material ? [material] : [];
    if (selectedMaterials.length > 0) {
      const normalizedSelected = selectedMaterials.map((value) => value.toLowerCase());
      list = list.filter((p) => {
        const materialText = `${p.material || p.materialLabel || ''}`.toLowerCase();
        return normalizedSelected.some((value) => materialText.includes(value));
      });
    }

    if (priceRange) {
      const [rawMin, rawMax] = String(priceRange).split('-');
      const min = rawMin ? Number(rawMin) : 0;
      const max = rawMax ? Number(rawMax) : Number.MAX_SAFE_INTEGER;
      list = list.filter((p) => {
        const price = Number(p.basePrice ?? p.price ?? 0);
        return price >= min && price <= max;
      });
    }

    if (giftFor) {
      const target = String(giftFor).toLowerCase();
      list = list.filter((p) => {
        const text = `${p.giftFor || ''} ${p.material || p.materialLabel || ''}`.toLowerCase();
        return text.includes(target);
      });
    }

    if (sort === 'price-asc') list = [...list].sort((a, b) => Number(a.basePrice ?? a.price ?? 0) - Number(b.basePrice ?? b.price ?? 0));
    if (sort === 'price-desc') list = [...list].sort((a, b) => Number(b.basePrice ?? b.price ?? 0) - Number(a.basePrice ?? a.price ?? 0));
    if (sort === 'featured') list = [...list].sort((a, b) => Number(Boolean(b.isFeatured)) - Number(Boolean(a.isFeatured)));

    const total = list.length;
    const paged = list.slice((page - 1) * limit, page * limit);

    return {
      data: paged,
      meta: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    };
  }

  async getProductByIdOrSlug(idOrSlug: string) {
    const jsonProducts = this.readJsonFile<any[]>('products.json');
    const source = Array.isArray(jsonProducts) && jsonProducts.length > 0 ? jsonProducts : this.fallbackProducts;
    const key = String(idOrSlug).trim().toLowerCase();

    const found = source.find((item) => String(item.id).toLowerCase() === key || String(item.slug).toLowerCase() === key || String(item.name).toLowerCase() === key);
    if (found) {
      return found;
    }

    const fallback = this.fallbackProducts.find((item) => String(item.id).toLowerCase() === key || String(item.slug).toLowerCase() === key);
    if (!fallback) {
      throw new NotFoundException(`Không tìm thấy sản phẩm: ${idOrSlug}`);
    }
    return fallback;
  }

  async getRelatedProducts(idOrSlug: string) {
    const product = await this.getProductByIdOrSlug(idOrSlug);
    const jsonProducts = this.readJsonFile<any[]>('products.json');
    const source = Array.isArray(jsonProducts) && jsonProducts.length > 0 ? jsonProducts : this.fallbackProducts;

    return source
      .filter((item) => String(item.id) !== String(product.id) && (String(item.category || item.categoryId || '') === String(product.category || product.categoryId || '') || String(item.element || 'WOOD').toUpperCase() === String(product.element || 'WOOD').toUpperCase()))
      .slice(0, 4);
  }
}
