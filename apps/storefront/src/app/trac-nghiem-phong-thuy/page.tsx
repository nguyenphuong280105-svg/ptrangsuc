import type { Metadata } from 'next';
import { PersonalityQuiz } from '@/components/personality-quiz/PersonalityQuiz';

export const metadata: Metadata = {
  title: 'Trắc nghiệm phong thủy | PTrangSuc',
  description:
    'Khám phá phong cách trang sức và nguồn năng lượng bạn muốn vun đắp qua những câu hỏi về nhịp sống, tâm trạng và sở thích.',
  openGraph: {
    title: 'Trắc nghiệm phong thủy | PTrangSuc',
    description: 'Khám phá phong cách trang sức qua những lựa chọn gần gũi với nhịp sống của bạn.',
    type: 'website',
    locale: 'vi_VN',
  },
};

export default function PersonalityQuizPage() {
  return <PersonalityQuiz />;
}
