import {
  Briefcase,
  Coins,
  Heart,
  ShieldCheck,
  Sun,
  Users,
  type LucideIcon,
} from 'lucide-react';

export type WishOption = 'career' | 'wealth' | 'love' | 'peace' | 'patron' | 'confidence';
export type RecipientOption = 'self' | 'mother' | 'lover' | 'friend';

export const WISHES: {
  id: WishOption;
  label: string;
  desc: string;
  icon: LucideIcon;
}[] = [
  {
    id: 'career',
    label: 'Sự nghiệp & thăng tiến',
    desc: 'Hanh thông công danh, bứt phá sự nghiệp',
    icon: Briefcase,
  },
  {
    id: 'wealth',
    label: 'Tài lộc & may mắn',
    desc: 'Chiêu tài đắc lộc, tài chính vững bền',
    icon: Coins,
  },
  {
    id: 'love',
    label: 'Tình duyên & hạnh phúc',
    desc: 'Gắn kết lứa đôi, gia đạo êm ấm',
    icon: Heart,
  },
  {
    id: 'peace',
    label: 'Bình an & sức khỏe',
    desc: 'Thân tâm an lạc, hộ thân trừ tà',
    icon: ShieldCheck,
  },
  {
    id: 'patron',
    label: 'Quý nhân phù trợ',
    desc: 'Mở rộng nhân duyên, gặp người giúp đỡ',
    icon: Users,
  },
  {
    id: 'confidence',
    label: 'Tự tin tỏa sáng',
    desc: 'Khơi mở khí chất, khẳng định vị thế',
    icon: Sun,
  },
];

export const RECIPIENTS: {
  id: RecipientOption;
  label: string;
  desc: string;
}[] = [
  { id: 'self', label: 'Cho chính mình', desc: 'Tìm hiểu và bồi đắp nội lực' },
  { id: 'mother', label: 'Tặng mẹ', desc: 'Món quà gửi gắm sự quan tâm' },
  { id: 'lover', label: 'Tặng người thương', desc: 'Gắn kết và sẻ chia yêu thương' },
  { id: 'friend', label: 'Tặng bạn bè', desc: 'Lời chúc tốt lành, ý nghĩa' },
];
