/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface User {
  id: string;
  name: string;
  avatar: string;
  role: 'student' | 'teacher' | 'ai';
  points?: number;
  titleName?: string;
}

export interface Comment {
  id: string;
  author: User;
  content: string;
  createdAt: Date;
  isVerified?: boolean;
}

export interface Question {
  id: string;
  authorId: string;
  authorName: string;
  authorAvatar: string;
  title: string;
  content: string;
  subject: 'Math' | 'Physics';
  createdAt: Date;
  likes: number;
}

export interface Notification {
  id: string;
  userId: string;
  type: 'reply' | 'verify' | 'points';
  message: string;
  questionId?: string;
  isRead: boolean;
  createdAt: Date;
}
