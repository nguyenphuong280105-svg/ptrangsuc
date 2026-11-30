import assert from 'node:assert/strict';
import test from 'node:test';
import {
  PERSONALITY_PROFILES,
  isCompletePersonalityAnswers,
  normalizeSharedQuizAnswers,
  scorePersonality,
} from './quiz-scoring.ts';
import { PERSONALITY_QUESTIONS } from '../components/personality-quiz/questions.ts';

function findAnswersForElement(target) {
  const answers = {};
  function search(index) {
    if (index === PERSONALITY_QUESTIONS.length) {
      return scorePersonality(answers).element === target;
    }
    const question = PERSONALITY_QUESTIONS[index];
    for (const choice of question.choices) {
      answers[question.id] = choice.id;
      if (search(index + 1)) return true;
    }
    delete answers[question.id];
    return false;
  }
  return search(0) ? { ...answers } : null;
}

test('câu hỏi và lựa chọn khớp nguyên văn với bộ câu hỏi đã duyệt', () => {
  assert.deepEqual(PERSONALITY_QUESTIONS.map((question) => question.prompt), [
    'Bạn bắt đầu một dự định mới như thế nào?',
    'Khi nhóm bạn có bất đồng, bạn thường là người...',
    'Không gian nào khiến bạn thấy thoải mái nhất?',
    'Bạn muốn người khác nhớ đến bạn như thế nào?',
    'Điều gì làm bạn mệt mỏi nhất?',
    'Mùa nào bạn yêu nhất?',
    'Tông màu bạn hay chọn nhất cho trang phục?',
    'Bạn thích món trang sức mang cảm giác nào?',
    'Điều bạn đang mong nhất ở giai đoạn này?',
  ]);
  assert.deepEqual(
    PERSONALITY_QUESTIONS.map((question) => question.choices.map(({ label }) => label)),
    [
      [
        'Lên kế hoạch rõ ràng, làm đúng từng bước',
        'Thử ngay, vừa làm vừa phát triển thêm ý tưởng',
        'Quan sát, tìm hiểu kỹ rồi mới chọn hướng đi',
        'Hào hứng lao vào làm, kéo mọi người cùng tham gia',
        'Chuẩn bị chắc chắn, đi chậm nhưng bền',
      ],
      [
        'Nói thẳng vấn đề và đưa ra quyết định',
        'Đề xuất hướng mới để mọi người cùng phát triển',
        'Lắng nghe và tìm cách dung hòa',
        'Truyền năng lượng để mọi người vui vẻ trở lại',
        'Giữ cho mọi thứ ổn định và công bằng',
      ],
      [
        'Gọn gàng, tối giản, ít đồ vật',
        'Nhiều cây xanh, ánh sáng tự nhiên',
        'Yên tĩnh, gần nước, tông màu dịu',
        'Ấm áp, nhiều ánh sáng, đông vui',
        'Mộc mạc, ấm cúng, chất liệu gỗ và đất',
      ],
      [
        'Chuẩn mực, đáng tin về chuyên môn',
        'Giàu ý tưởng, luôn tiến lên',
        'Sâu sắc, thấu hiểu',
        'Rạng rỡ, truyền cảm hứng',
        'Đáng tin cậy, luôn ở bên khi cần',
      ],
      [
        'Sự cẩu thả, thiếu quy tắc',
        'Bị gò bó, không có chỗ để phát triển',
        'Ồn ào, ép buộc phải phản ứng nhanh',
        'Sự nhạt nhẽo, thiếu cảm hứng',
        'Thay đổi liên tục, thiếu ổn định',
      ],
      [
        'Thu, se lạnh và trong trẻo',
        'Xuân, cây cối đâm chồi',
        'Đông, tĩnh lặng và sâu lắng',
        'Hè, rực rỡ và tràn năng lượng',
        'Giao mùa, dịu êm và cân bằng',
      ],
      [
        'Trắng, ghi, xám ánh kim',
        'Xanh lá, xanh rêu',
        'Xanh dương đậm, đen',
        'Đỏ, cam, hồng, tím',
        'Vàng, nâu, be',
      ],
      [
        'Tinh xảo, sắc nét, thanh lịch',
        'Tự nhiên, có đá xanh, gần gũi thiên nhiên',
        'Mềm mại, lấp lánh dịu như ánh nước',
        'Nổi bật, rực rỡ, thu hút ánh nhìn',
        'Ấm áp, trầm, có giá trị lâu dài',
      ],
      [
        'Thăng tiến, được ghi nhận',
        'Phát triển bản thân, cơ hội mới',
        'Bình an, tâm trí nhẹ nhõm',
        'Tình cảm, niềm vui, sự tự tin',
        'Ổn định tài chính, nền tảng vững',
      ],
    ],
  );
  assert.equal(PERSONALITY_QUESTIONS.length, 9);
  for (const question of PERSONALITY_QUESTIONS) {
    assert.deepEqual(
      question.choices.map(({ element }) => element),
      ['METAL', 'WOOD', 'WATER', 'FIRE', 'EARTH'],
    );
  }
});

test('cả năm kiểu tính cách đều có thể đạt được từ câu trả lời', () => {
  for (const element of Object.keys(PERSONALITY_PROFILES)) {
    const answers = findAnswersForElement(element);
    assert.ok(answers, `Không tìm được câu trả lời tạo kiểu tính cách ${element}`);
    assert.equal(scorePersonality(answers).element, element);
  }
});

test('điểm bằng nhau được ưu tiên theo câu 8 trước, sau đó câu 9', () => {
  const answers = {
    q1: 'plan',
    q2: 'new-way',
    q3: 'quiet-water',
    q4: 'inspiring',
    q5: 'unstable',
    q6: 'autumn',
    q7: 'wood-colors',
    q8: 'soft-shimmer',
    q9: 'joy',
  };
  const result = scorePersonality(answers);
  assert.equal(result.scores.METAL, 2);
  assert.equal(result.scores.WOOD, 2);
  assert.equal(result.scores.WATER, 2);
  assert.equal(result.scores.FIRE, 2);
  assert.equal(result.element, 'WATER');
  assert.equal(result.secondaryElement, 'FIRE');
});

test('kết quả có cả hành chính và hành phụ theo điểm cao nhất', () => {
  const answers = {
    q1: 'plan',
    q2: 'decide',
    q3: 'green',
    q4: 'ideas',
    q5: 'noise',
    q6: 'spring',
    q7: 'metal-colors',
    q8: 'natural',
    q9: 'peace',
  };
  const result = scorePersonality(answers);
  assert.equal(result.element, 'WOOD');
  assert.equal(result.secondaryElement, 'METAL');
  assert.equal(result.secondaryPersona.name, PERSONALITY_PROFILES.METAL.name);
});

test('năm sinh không bắt buộc và không ảnh hưởng điểm tính cách', () => {
  const answers = findAnswersForElement('WOOD');
  assert.ok(answers);
  assert.ok(isCompletePersonalityAnswers(answers));
  assert.equal(answers.birthYear, undefined);
  const baseResult = scorePersonality(answers);
  const withBirthYear = scorePersonality({ ...answers, birthYear: 1990 });
  assert.equal(baseResult.element, withBirthYear.element);
  assert.deepEqual(baseResult.scores, withBirthYear.scores);
});

test('mã chia sẻ giữ đủ câu trả lời nhưng không đưa năm sinh vào liên kết', () => {
  const answers = findAnswersForElement('FIRE');
  assert.ok(answers);
  const params = new URLSearchParams({ ketQua: '1', ...answers });
  const restored = normalizeSharedQuizAnswers(params);
  assert.ok(restored);
  assert.equal(scorePersonality(restored).element, 'FIRE');
  assert.equal(restored.birthYear, undefined);
});

test('từ chối bộ câu trả lời chưa hoàn chỉnh hoặc không hợp lệ', () => {
  assert.throws(() => scorePersonality({}), /Chưa trả lời/);
  const answers = findAnswersForElement('WATER');
  assert.ok(answers);
  answers.q5 = 'not-an-option';
  assert.throws(() => scorePersonality(answers), /không hợp lệ/);
});
