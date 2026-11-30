import type { FengShuiElement } from '../../lib/lunar-fengshui.ts';

export type QuizQuestionId =
  | 'q1'
  | 'q2'
  | 'q3'
  | 'q4'
  | 'q5'
  | 'q6'
  | 'q7'
  | 'q8'
  | 'q9';

export interface QuizChoice {
  id: string;
  label: string;
  icon: string;
  element: FengShuiElement;
}

export interface QuizQuestion {
  id: QuizQuestionId;
  prompt: string;
  choices: QuizChoice[];
}

export const PERSONALITY_QUESTIONS: QuizQuestion[] = [
  {
    id: 'q1',
    prompt: 'Bạn bắt đầu một dự định mới như thế nào?',
    choices: [
      { id: 'plan', label: 'Lên kế hoạch rõ ràng, làm đúng từng bước', icon: '📋', element: 'METAL' },
      { id: 'develop', label: 'Thử ngay, vừa làm vừa phát triển thêm ý tưởng', icon: '🌱', element: 'WOOD' },
      { id: 'observe', label: 'Quan sát, tìm hiểu kỹ rồi mới chọn hướng đi', icon: '🌊', element: 'WATER' },
      { id: 'enthusiastic', label: 'Hào hứng lao vào làm, kéo mọi người cùng tham gia', icon: '🔥', element: 'FIRE' },
      { id: 'steady', label: 'Chuẩn bị chắc chắn, đi chậm nhưng bền', icon: '⛰️', element: 'EARTH' },
    ],
  },
  {
    id: 'q2',
    prompt: 'Khi nhóm bạn có bất đồng, bạn thường là người...',
    choices: [
      { id: 'decide', label: 'Nói thẳng vấn đề và đưa ra quyết định', icon: '⚖️', element: 'METAL' },
      { id: 'new-way', label: 'Đề xuất hướng mới để mọi người cùng phát triển', icon: '🌿', element: 'WOOD' },
      { id: 'listen', label: 'Lắng nghe và tìm cách dung hòa', icon: '💧', element: 'WATER' },
      { id: 'encourage', label: 'Truyền năng lượng để mọi người vui vẻ trở lại', icon: '☀️', element: 'FIRE' },
      { id: 'fair', label: 'Giữ cho mọi thứ ổn định và công bằng', icon: '🪨', element: 'EARTH' },
    ],
  },
  {
    id: 'q3',
    prompt: 'Không gian nào khiến bạn thấy thoải mái nhất?',
    choices: [
      { id: 'minimal', label: 'Gọn gàng, tối giản, ít đồ vật', icon: '◻️', element: 'METAL' },
      { id: 'green', label: 'Nhiều cây xanh, ánh sáng tự nhiên', icon: '🌳', element: 'WOOD' },
      { id: 'quiet-water', label: 'Yên tĩnh, gần nước, tông màu dịu', icon: '🌊', element: 'WATER' },
      { id: 'bright', label: 'Ấm áp, nhiều ánh sáng, đông vui', icon: '🕯️', element: 'FIRE' },
      { id: 'rustic', label: 'Mộc mạc, ấm cúng, chất liệu gỗ và đất', icon: '🏡', element: 'EARTH' },
    ],
  },
  {
    id: 'q4',
    prompt: 'Bạn muốn người khác nhớ đến bạn như thế nào?',
    choices: [
      { id: 'expert', label: 'Chuẩn mực, đáng tin về chuyên môn', icon: '💠', element: 'METAL' },
      { id: 'ideas', label: 'Giàu ý tưởng, luôn tiến lên', icon: '🌱', element: 'WOOD' },
      { id: 'understanding', label: 'Sâu sắc, thấu hiểu', icon: '🌙', element: 'WATER' },
      { id: 'inspiring', label: 'Rạng rỡ, truyền cảm hứng', icon: '✨', element: 'FIRE' },
      { id: 'reliable', label: 'Đáng tin cậy, luôn ở bên khi cần', icon: '🤝', element: 'EARTH' },
    ],
  },
  {
    id: 'q5',
    prompt: 'Điều gì làm bạn mệt mỏi nhất?',
    choices: [
      { id: 'careless', label: 'Sự cẩu thả, thiếu quy tắc', icon: '📏', element: 'METAL' },
      { id: 'restricted', label: 'Bị gò bó, không có chỗ để phát triển', icon: '🌿', element: 'WOOD' },
      { id: 'noise', label: 'Ồn ào, ép buộc phải phản ứng nhanh', icon: '🌧️', element: 'WATER' },
      { id: 'dull', label: 'Sự nhạt nhẽo, thiếu cảm hứng', icon: '🎨', element: 'FIRE' },
      { id: 'unstable', label: 'Thay đổi liên tục, thiếu ổn định', icon: '🪨', element: 'EARTH' },
    ],
  },
  {
    id: 'q6',
    prompt: 'Mùa nào bạn yêu nhất?',
    choices: [
      { id: 'autumn', label: 'Thu, se lạnh và trong trẻo', icon: '🍂', element: 'METAL' },
      { id: 'spring', label: 'Xuân, cây cối đâm chồi', icon: '🌷', element: 'WOOD' },
      { id: 'winter', label: 'Đông, tĩnh lặng và sâu lắng', icon: '❄️', element: 'WATER' },
      { id: 'summer', label: 'Hè, rực rỡ và tràn năng lượng', icon: '🌞', element: 'FIRE' },
      { id: 'transition', label: 'Giao mùa, dịu êm và cân bằng', icon: '🍃', element: 'EARTH' },
    ],
  },
  {
    id: 'q7',
    prompt: 'Tông màu bạn hay chọn nhất cho trang phục?',
    choices: [
      { id: 'metal-colors', label: 'Trắng, ghi, xám ánh kim', icon: '🤍', element: 'METAL' },
      { id: 'wood-colors', label: 'Xanh lá, xanh rêu', icon: '💚', element: 'WOOD' },
      { id: 'water-colors', label: 'Xanh dương đậm, đen', icon: '💙', element: 'WATER' },
      { id: 'fire-colors', label: 'Đỏ, cam, hồng, tím', icon: '❤️', element: 'FIRE' },
      { id: 'earth-colors', label: 'Vàng, nâu, be', icon: '💛', element: 'EARTH' },
    ],
  },
  {
    id: 'q8',
    prompt: 'Bạn thích món trang sức mang cảm giác nào?',
    choices: [
      { id: 'refined', label: 'Tinh xảo, sắc nét, thanh lịch', icon: '💍', element: 'METAL' },
      { id: 'natural', label: 'Tự nhiên, có đá xanh, gần gũi thiên nhiên', icon: '🟢', element: 'WOOD' },
      { id: 'soft-shimmer', label: 'Mềm mại, lấp lánh dịu như ánh nước', icon: '🌊', element: 'WATER' },
      { id: 'striking', label: 'Nổi bật, rực rỡ, thu hút ánh nhìn', icon: '✨', element: 'FIRE' },
      { id: 'lasting', label: 'Ấm áp, trầm, có giá trị lâu dài', icon: '🟤', element: 'EARTH' },
    ],
  },
  {
    id: 'q9',
    prompt: 'Điều bạn đang mong nhất ở giai đoạn này?',
    choices: [
      { id: 'recognition', label: 'Thăng tiến, được ghi nhận', icon: '🏆', element: 'METAL' },
      { id: 'opportunities', label: 'Phát triển bản thân, cơ hội mới', icon: '🌱', element: 'WOOD' },
      { id: 'peace', label: 'Bình an, tâm trí nhẹ nhõm', icon: '🕊️', element: 'WATER' },
      { id: 'joy', label: 'Tình cảm, niềm vui, sự tự tin', icon: '💖', element: 'FIRE' },
      { id: 'stability', label: 'Ổn định tài chính, nền tảng vững', icon: '🏠', element: 'EARTH' },
    ],
  },
];
