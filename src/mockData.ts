/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Question } from './types';

export const MOCK_USERS = {
  ai: {
    id: 'ai-bot',
    name: 'AI Assistant',
    avatar: 'https://api.dicebear.com/7.x/bottts/svg?seed=edulab',
    role: 'ai' as const,
  },
  student1: {
    id: 'u1',
    name: 'Nguyễn Văn A',
    avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=A',
    role: 'student' as const,
  },
  student2: {
    id: 'u2',
    name: 'Trần Thị B',
    avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=B',
    role: 'student' as const,
  },
  teacher1: {
    id: 't1',
    name: 'Thầy Hoàng',
    avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Hoang',
    role: 'teacher' as const,
  },
};

export const MOCK_QUESTIONS: Question[] = [
  {
    id: 'q1',
    authorId: MOCK_USERS.student1.id,
    authorName: MOCK_USERS.student1.name,
    authorAvatar: MOCK_USERS.student1.avatar,
    title: 'Cách tính tích phân hàm số phân thức hữu tỉ?',
    content: 'Mọi người cho em hỏi phương pháp chung để giải các bài toán tích phân dạng phân thức bậc tử thấp hơn bậc mẫu với ạ. Em cảm ơn!',
    subject: 'Math',
    createdAt: new Date('2024-05-20T10:00:00'),
    likes: 12,
  },
  {
    id: 'q2',
    authorId: MOCK_USERS.student2.id,
    authorName: MOCK_USERS.student2.name,
    authorAvatar: MOCK_USERS.student2.avatar,
    title: 'Định luật bảo toàn động lượng trong va chạm mềm',
    content: 'Tại sao trong va chạm mềm, động năng của hệ lại không được bảo toàn mặc dù động lượng vẫn bảo toàn ạ?',
    subject: 'Physics',
    createdAt: new Date('2024-05-21T09:15:00'),
    likes: 8,
  },
  {
    id: 'q3',
    authorId: MOCK_USERS.student1.id,
    authorName: MOCK_USERS.student1.name,
    authorAvatar: MOCK_USERS.student1.avatar,
    title: 'Giải phương trình lượng giác sinx + cosx = 1',
    content: 'Em đang bị kẹt câu này, có ai có mẹo giải nhanh không ạ?',
    subject: 'Math',
    createdAt: new Date('2024-05-22T14:20:00'),
    likes: 5,
  },
  {
    id: 'q4',
    authorId: MOCK_USERS.student2.id,
    authorName: MOCK_USERS.student2.name,
    authorAvatar: MOCK_USERS.student2.avatar,
    title: 'Tính điện trở tương đương mạch hỗn hợp',
    content: 'Có bài tập thực tế nào về mạch điện hỗn hợp hay để em ôn tập thi học kỳ không ạ?',
    subject: 'Physics',
    createdAt: new Date('2024-05-23T08:00:00'),
    likes: 15,
  },
  {
    id: 'q5',
    authorId: MOCK_USERS.student1.id,
    authorName: MOCK_USERS.student1.name,
    authorAvatar: MOCK_USERS.student1.avatar,
    title: 'Khoảng cách từ điểm đến mặt phẳng trong Oxyz',
    content: 'Công thức tính khoảng cách d(M, P) có cần lưu ý gì về dấu của kết quả không ạ?',
    subject: 'Math',
    createdAt: new Date('2024-05-23T16:45:00'),
    likes: 3,
  },
];
