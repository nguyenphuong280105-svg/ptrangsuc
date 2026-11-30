import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getCatalogProducts } from '@/lib/products';
import { CollectionDetailClient, CollectionConfig } from '@/components/CollectionDetailClient';

const COLLECTION_CONFIGS: Record<string, CollectionConfig> = {
  'hoang-kim': {
    slug: 'hoang-kim',
    name: 'Bộ sưu tập Hoàng Kim',
    tagline: 'Vàng 18K & 24K Quý Tộc · Phú Quý Trường Cửu',
    badge: '10 tác phẩm · Vàng 18K & 24K',
    description:
      'Tôn vinh khí chất vương giả và sự thịnh vượng bền lâu qua chất vàng 18K và 24K chạm khắc hoa văn rồng mây, phụng hoàng tinh xảo bởi các nghệ nhân kim hoàn bậc thầy.',
    accent: '#D4AF37',
    storySubtitle: 'Di Sản Kim Hoàn Cung Đình',
    storyTitle: 'Câu chuyện Bộ sưu tập Hoàng Kim',
    storyParagraphs: [
      'Lấy cảm hứng từ sắc vàng rực rỡ của bình minh và nghệ thuật kim hoàn cung đình Huế, Bộ sưu tập Hoàng Kim tôn vinh quyền uy, sự hưng thịnh và vị thế đỉnh cao của chủ nhân.',
      'Từng đường nét hoa văn rồng cuộn mây, hoa cúc đại đóa và phụng hoàng được các nghệ nhân chạm lộng thủ công trên nền vàng 18K và vàng 24K rực rỡ. Mỗi chi tiết đều đạt đến độ hoàn mỹ quang học, phản chiếu ánh sáng lộng lẫy ở mọi góc nhìn.',
      'Hoàng Kim không chỉ là biểu tượng thịnh vượng mà còn là bảo vật gia truyền, lưu giữ giá trị tài chính và tinh thần bền vững cho nhiều thế hệ mai sau.',
    ],
    badges: [
      { icon: 'Award', text: 'Vàng 18K & 24K Chuẩn Tuổi' },
      { icon: 'ShieldCheck', text: 'Bảo Hành & Đổi Mới Toàn Diện' },
      { icon: 'Sparkles', text: 'Chế Tác Thủ Công Độc Bản' },
    ],
    heroArtType: 'gold',
  },
  'bich-ngoc': {
    slug: 'bich-ngoc',
    name: 'Bộ sưu tập Bích Ngọc Phỉ Thúy',
    tagline: 'Ngọc Bích & Phỉ Thúy Tự Nhiên · Linh Khí Đất Trời',
    badge: '10 tác phẩm · Ngọc Bích Tự Nhiên',
    description:
      'Hòa quyện linh khí đất trời và nét thanh tịnh nguyên bản qua từng phiến ngọc phỉ thúy và ngọc bích thiên nhiên thuần khiết. Năng lượng an lành cho tâm hồn tĩnh tại.',
    accent: '#2C6350',
    storySubtitle: 'Linh Khí Thiên Nhiên Thuần Khiết',
    storyTitle: 'Câu chuyện Bộ sưu tập Bích Ngọc Phỉ Thúy',
    storyParagraphs: [
      'Ngọc phỉ thúy từ ngàn xưa đã được mệnh danh là vua của các loại ngọc, hội tụ tinh hoa đất trời qua hàng triệu năm kiến tạo. Bộ sưu tập Bích Ngọc Phỉ Thúy mang sắc xanh biếc mướt như sương sớm, đem lại sự an lạc và thông tuệ.',
      'Mỗi phiến ngọc trong bộ sưu tập được khai thác từ những vỉa đá quý tự nhiên chất lượng cao nhất, không xử lý hóa chất (chuẩn Ngọc Loại A). Bề mặt được đánh bóng gương tinh xảo, vân ngọc độc bản không bao giờ trùng lặp.',
      'Đeo ngọc dưỡng người, người dưỡng ngọc. Bích Ngọc Phỉ Thúy là người bạn đồng hành hộ mệnh thầm lặng, cân bằng cảm xúc và mang lại cát khí hanh thông trên mọi nẻo đường.',
    ],
    badges: [
      { icon: 'Award', text: 'Ngọc Thiên Nhiên Loại A' },
      { icon: 'ShieldCheck', text: 'Giấy Giám Định Đá Quý' },
      { icon: 'Sparkles', text: 'Vân Ngọc Độc Bản Tự Nhiên' },
    ],
    heroArtType: 'jade',
  },
  'hy-lac': {
    slug: 'hy-lac',
    name: 'Bộ sưu tập Hỷ Lạc & Quà Tặng',
    tagline: 'Bộ Quà Tặng & Trang Sức Đôi · Phúc Lộc Viên Mãn',
    badge: '10 tác phẩm · Quà Tặng Ý Nghĩa',
    description:
      'Trao gửi trọn vẹn chân tình, bình an và hạnh phúc viên mãn qua những tuyệt tác kim hoàn đong đầy ý nghĩa dành tặng người thương quý trong các dịp trọng đại.',
    accent: '#9E2626',
    storySubtitle: 'Gắn Kết Yêu Thương & Lời Chúc Viên Mãn',
    storyTitle: 'Câu chuyện Bộ sưu tập Hỷ Lạc',
    storyParagraphs: [
      'Hỷ Lạc khởi sinh từ mong ước gắn kết yêu thương và nhân đôi niềm vui trong những cột mốc thiêng liêng của cuộc đời: ngày đính ước, kỷ niệm ngày cưới, sinh nhật, hay ngày tri ân đấng sinh thành.',
      'Mỗi chế tác trong bộ sưu tập là sự hòa quyện giữa biểu tượng cát tường như nút thắt vô tận, hoa như ý, giọt ngọc sum vầy và kim cương tấm lấp lánh. Sản phẩm được bọc gói trong hộp nhung đỏ mận cao cấp kèm thiệp chúc mừng viết tay trang nhã.',
      'Tặng một món trang sức Hỷ Lạc là trao gửi cả một tấm lòng chân thành và lời chúc phúc trường thọ, bình an, viên mãn mãi về sau.',
    ],
    badges: [
      { icon: 'Award', text: 'Hộp Nhung Đỏ & Thiệp Trang Trọng' },
      { icon: 'ShieldCheck', text: 'Miễn Phí Gói Quà Tinh Xảo' },
      { icon: 'Sparkles', text: 'Thiết Kế Biểu Tượng Cát Tường' },
    ],
    heroArtType: 'gift',
  },
  'nguyet-quang': {
    slug: 'nguyet-quang',
    name: 'Bộ sưu tập Nguyệt Quang',
    tagline: 'Chủ Đề Tiêu Biểu · Tuyệt Tác Kim Hoàn',
    badge: 'Nổi bật nhất · 10 tác phẩm',
    description:
      'Lấy cảm hứng từ vầng trăng rằm thanh tịnh và bích ngọc tròn lỗ vuông. Dáng gọn, từng chi tiết vàng 18K được bo tròn mượt mà, sẵn sàng đồng hành từ công sở thường nhật đến tiệc tối trang trọng.',
    accent: '#D9B672',
    storySubtitle: 'Di Sản & Cảm Hứng Nghệ Thuật',
    storyTitle: 'Câu chuyện bộ sưu tập',
    storyParagraphs: [
      'Khởi nguồn từ vẻ đẹp vĩnh cửu của ánh trăng rằm cổ điển, bộ sưu tập Nguyệt Quang tái hiện sự hòa quyện giữa sắc vàng 18K ấm áp và độ bóng mượt của ngọc bích thiên nhiên. Mỗi chế tác là một nốt trầm lắng đọng giữa nhịp sống đương đại, lưu giữ trọn vẹn nét quý phái và cốt cách thanh tao của người phụ nữ Á Đông.',
      'Từng viên ngọc bích phỉ thúy và ruby giọt lệ được các nghệ nhân kim hoàn Hà Đông tỉ mỉ tuyển chọn qua 12 tiêu chí nghiêm ngặt về độ trong, sắc diện và vân ngọc. Đường viền và vành trong của trang sức được mài vát thủ công đạt chuẩn công thái học, đem lại cảm giác êm ái, vừa vặn tuyệt đối khi đeo suốt ngày dài.',
      'Dù là chiếc nhẫn ruby điểm xuyết nơi bàn tay ký kết hợp đồng, hay chuỗi dây chuyền ngọc bích tỏa sáng trong buổi dạ tiệc thượng lưu, Nguyệt Quang không đơn thuần là trang sức — đó là tuyên ngôn thầm lặng về khí chất, sự tự tin và nguồn năng lượng bình an tròn đầy.',
    ],
    badges: [
      { icon: 'Award', text: 'Vàng 18K & Ngọc phỉ thúy' },
      { icon: 'ShieldCheck', text: 'Bảo hành 12 tháng toàn diện' },
      { icon: 'Sparkles', text: 'Chế tác thủ công giới hạn' },
    ],
    heroArtType: 'moon',
  },
};

interface Props {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const config = COLLECTION_CONFIGS[slug];
  if (!config) {
    return {
      title: 'Bộ Sưu Tập | PTrangSuc',
    };
  }

  return {
    title: `${config.name} | PTrangSuc – Kim Hoàn Thủ Công`,
    description: config.description,
    openGraph: {
      title: `${config.name} | PTrangSuc`,
      description: config.description,
      type: 'website',
      locale: 'vi_VN',
    },
  };
}

export default async function DynamicCollectionPage({ params }: Props) {
  const { slug } = await params;
  const config = COLLECTION_CONFIGS[slug];

  if (!config) {
    notFound();
  }

  const all = await getCatalogProducts();
  const tagged = all.filter((p) => p.collection === slug);

  let collectionProducts = tagged;
  if (collectionProducts.length === 0) {
    collectionProducts = all.filter((p) => p.collection === slug);
  }

  return <CollectionDetailClient collection={config} initialProducts={collectionProducts} />;
}
