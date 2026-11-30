import { PERSONALITY_QUESTIONS, type QuizQuestionId } from '../components/personality-quiz/questions.ts';
import type { FengShuiElement } from './lunar-fengshui';

export type PersonalityAnswers = Partial<Record<QuizQuestionId, string>> & {
  birthYear?: number;
};

export interface PersonalityProfile {
  element: FengShuiElement;
  name: string;
  description: string;
  strengths: string[];
  nurture: string;
  palette: string[];
  jewelryStyle: string;
  materials: string[];
}

export interface PersonalityResult {
  element: FengShuiElement;
  secondaryElement: FengShuiElement;
  scores: Record<FengShuiElement, number>;
  persona: PersonalityProfile;
  secondaryPersona: PersonalityProfile;
}

const FALLBACK_ELEMENT_ORDER: FengShuiElement[] = [
  'METAL',
  'WOOD',
  'WATER',
  'FIRE',
  'EARTH',
];

export const PERSONALITY_PROFILES: Record<FengShuiElement, PersonalityProfile> = {
  WATER: {
    element: 'WATER',
    name: 'Dòng Nước Tĩnh Lặng',
    description: 'Bạn tinh tế, biết lắng nghe và thường quan sát kỹ trước khi lựa chọn. Sự mềm mại giúp bạn thích nghi với nhiều hoàn cảnh mà vẫn giữ được nét riêng. Bạn trân trọng những món trang sức có câu chuyện và cảm giác dễ chịu khi đeo.',
    strengths: ['Nhạy cảm với cảm xúc', 'Linh hoạt trong thay đổi', 'Có gu thẩm mỹ tinh tế'],
    nurture: 'Dành thêm khoảng nghỉ cho bản thân và mạnh dạn nói rõ điều mình cần.',
    palette: ['Xanh dương', 'Đen', 'Trắng ngọc'],
    jewelryStyle: 'Thiết kế thanh mảnh, đường nét mềm và điểm nhấn dịu.',
    materials: ['Ngọc trai', 'Bạc 925', 'Đá xanh hoặc đen'],
  },
  WOOD: {
    element: 'WOOD',
    name: 'Cây Xanh Bền Bỉ',
    description: 'Bạn hướng đến sự phát triển lâu dài và thường đem lại cảm giác chân thành cho người bên cạnh. Bạn thích những điều tự nhiên, có sức sống và được tạo nên bằng sự chăm chút. Một thiết kế gần gũi với thiên nhiên thường hợp với nhịp sống của bạn.',
    strengths: ['Kiên trì vun đắp', 'Sáng tạo và cởi mở', 'Quan tâm đến cộng đồng'],
    nurture: 'Chia nhỏ mục tiêu để giữ nhịp tiến lên mà không quên nghỉ ngơi.',
    palette: ['Xanh lá', 'Xanh ngọc', 'Nâu gỗ'],
    jewelryStyle: 'Chuỗi hạt tự nhiên hoặc thiết kế có hình khối hữu cơ.',
    materials: ['Ngọc bích', 'Đá tự nhiên', 'Gỗ thơm'],
  },
  FIRE: {
    element: 'FIRE',
    name: 'Ngọn Lửa Rực Rỡ',
    description: 'Bạn có nguồn năng lượng ấm áp, thích thể hiện cá tính và thường truyền cảm hứng cho người khác. Bạn không ngại thử điều mới khi thấy có ý nghĩa. Một điểm nhấn màu sắc vừa đủ giúp phong cách của bạn thêm tự tin.',
    strengths: ['Nhiệt tình bắt đầu', 'Biểu đạt cá tính rõ ràng', 'Khích lệ người xung quanh'],
    nurture: 'Giữ nhịp cân bằng giữa sự hào hứng và thời gian lắng lại.',
    palette: ['Đỏ', 'Hồng', 'Cam ấm'],
    jewelryStyle: 'Một món trang sức có điểm nhấn rõ, phối màu ấm và giàu sức sống.',
    materials: ['Ruby', 'Thạch anh hồng', 'Vàng 18K'],
  },
  EARTH: {
    element: 'EARTH',
    name: 'Sắc Vàng Điềm Đạm',
    description: 'Bạn coi trọng sự ổn định, chu đáo và những kết nối đáng tin cậy. Bạn thường là người giữ nhịp bình tĩnh khi mọi việc trở nên bận rộn. Thiết kế bền dáng, dễ phối và có gam màu ấm thường hợp với bạn.',
    strengths: ['Đáng tin cậy', 'Thực tế và chu toàn', 'Tạo cảm giác an tâm'],
    nurture: 'Đón nhận thay đổi từng bước và dành chỗ cho những trải nghiệm mới.',
    palette: ['Vàng mật ong', 'Nâu đất', 'Be'],
    jewelryStyle: 'Thiết kế cổ điển, cân đối, có thể đeo thường xuyên.',
    materials: ['Thạch anh vàng', 'Mắt hổ', 'Vàng 14K hoặc 18K'],
  },
  METAL: {
    element: 'METAL',
    name: 'Ánh Kim Thanh Lịch',
    description: 'Bạn yêu sự gọn gàng, rõ ràng và có mắt nhìn tinh tế với chi tiết. Bạn thường chọn chất lượng và tính ứng dụng thay vì chạy theo xu hướng nhất thời. Trang sức tối giản, hoàn thiện chỉn chu giúp phong cách của bạn thêm hài hòa.',
    strengths: ['Tư duy mạch lạc', 'Chú ý đến chi tiết', 'Kiên định với tiêu chuẩn riêng'],
    nurture: 'Cho phép bản thân linh hoạt và thử những lựa chọn không cần hoàn hảo ngay.',
    palette: ['Trắng', 'Ghi', 'Ánh kim'],
    jewelryStyle: 'Kiểu dáng tối giản, thanh lịch với một chi tiết sáng nhẹ.',
    materials: ['Bạc 925', 'Thạch anh trắng', 'Vàng sáng màu'],
  },
};

export function scorePersonality(answers: PersonalityAnswers): PersonalityResult {
  const scores: Record<FengShuiElement, number> = {
    METAL: 0,
    WOOD: 0,
    WATER: 0,
    FIRE: 0,
    EARTH: 0,
  };

  for (const question of PERSONALITY_QUESTIONS) {
    const choiceId = answers[question.id];
    if (!choiceId) throw new RangeError(`Chưa trả lời câu hỏi ${question.id}.`);
    const choice = question.choices.find((item) => item.id === choiceId);
    if (!choice) throw new RangeError(`Câu trả lời cho ${question.id} không hợp lệ.`);
    scores[choice.element] += 1;
  }

  const priorityOrder = [
    PERSONALITY_QUESTIONS.find((question) => question.id === 'q8')?.choices
      .find((choice) => choice.id === answers.q8)?.element,
    PERSONALITY_QUESTIONS.find((question) => question.id === 'q9')?.choices
      .find((choice) => choice.id === answers.q9)?.element,
    ...FALLBACK_ELEMENT_ORDER,
  ].filter((element, index, list): element is FengShuiElement =>
    !!element && list.indexOf(element) === index,
  );
  const ranking = Object.keys(scores)
    .map((element) => element as FengShuiElement)
    .sort((left, right) =>
      scores[right] - scores[left] ||
      priorityOrder.indexOf(left) - priorityOrder.indexOf(right),
    );
  const element = ranking[0];
  const secondaryElement = ranking[1];

  return {
    element,
    secondaryElement,
    scores,
    persona: PERSONALITY_PROFILES[element],
    secondaryPersona: PERSONALITY_PROFILES[secondaryElement],
  };
}

export function isCompletePersonalityAnswers(
  answers: PersonalityAnswers,
): answers is Record<QuizQuestionId, string> & { birthYear?: number } {
  return PERSONALITY_QUESTIONS.every((question) => {
    const choiceId = answers[question.id];
    return typeof choiceId === 'string' && question.choices.some((choice) => choice.id === choiceId);
  });
}

export function normalizeSharedQuizAnswers(
  params: URLSearchParams,
): PersonalityAnswers | null {
  const answers: PersonalityAnswers = {};
  for (const question of PERSONALITY_QUESTIONS) {
    const choice = params.get(question.id);
    if (choice) answers[question.id] = choice;
  }
  if (!isCompletePersonalityAnswers(answers)) return null;
  return answers;
}

export type { QuizQuestionId };
