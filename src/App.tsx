/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import ReactMarkdown from 'react-markdown';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import 'katex/dist/katex.min.css';
import React, { useState, useMemo, useEffect } from 'react';
import { 
  Search, 
  MessageSquare, 
  ThumbsUp, 
  Send, 
  User as UserIcon, 
  Bot, 
  GraduationCap, 
  Menu, 
  Plus, 
  ArrowRight,
  Filter,
  X,
  Loader2,
  LogIn,
  LogOut,
  CheckCircle2,
  Bell,
  Star,
  Award
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Question, Comment, User, Notification } from './types';
import { MOCK_USERS } from './mockData';
import { auth, db, googleProvider, handleFirestoreError, OperationType } from './lib/firebase';
import { signInWithPopup, signOut, onAuthStateChanged, User as FirebaseUser } from 'firebase/auth';
import { 
  collection, 
  addDoc, 
  onSnapshot, 
  query, 
  orderBy, 
  serverTimestamp, 
  doc, 
  updateDoc, 
  increment,
  setDoc,
  getDoc,
  where,
  limit
} from 'firebase/firestore';

// LaTeX Markdown Component
const MathMarkdown = ({ content }: { content: string }) => {
  return (
    <div className="prose prose-sm max-w-none prose-slate">
      <ReactMarkdown 
        remarkPlugins={[remarkMath]} 
        rehypePlugins={[rehypeKatex]}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
};

export default function App() {
  const [currentUser, setCurrentUser] = useState<FirebaseUser | null>(null);
  const [userData, setUserData] = useState<User | null>(null);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [showNotifications, setShowNotifications] = useState(false);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [isPosting, setIsPosting] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newContent, setNewContent] = useState('');
  const [newSubject, setNewSubject] = useState<'Math' | 'Physics'>('Math');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // User Data & Auth Listener
  useEffect(() => {
    return onAuthStateChanged(auth, async (user) => {
      setCurrentUser(user);
      if (user) {
        const userRef = doc(db, 'users', user.uid);
        
        // Listen for user data (points, titles)
        const unsubscribeUser = onSnapshot(userRef, (doc) => {
          if (doc.exists()) {
            setUserData(doc.data() as User);
          }
        });

        // Sync basic info if not exists
        try {
          const docSnap = await getDoc(userRef);
          if (!docSnap.exists()) {
            await setDoc(userRef, {
              id: user.uid,
              name: user.displayName || 'Học sinh',
              avatar: user.photoURL || `https://api.dicebear.com/7.x/avataaars/svg?seed=${user.uid}`,
              role: 'student', // Default role
              points: 10,
              titleName: 'Tân thủ'
            });
          }
        } catch (error) {
          console.error("Error syncing user:", error);
        }

        // Listen for notifications
        const notifQuery = query(
          collection(db, 'notifications'), 
          where('userId', '==', user.uid),
          orderBy('createdAt', 'desc'),
          limit(5)
        );
        const unsubscribeNotif = onSnapshot(notifQuery, (snapshot) => {
          setNotifications(snapshot.docs.map(d => ({ ...d.data(), id: d.id, createdAt: d.data().createdAt?.toDate() || new Date() } as Notification)));
        });

        return () => {
          unsubscribeUser();
          unsubscribeNotif();
        };
      } else {
        setUserData(null);
        setNotifications([]);
      }
    });
  }, []);

  // Questions Listener
  useEffect(() => {
    const q = query(collection(db, 'questions'), orderBy('createdAt', 'desc'));
    return onSnapshot(q, (snapshot) => {
      const qs = snapshot.docs.map(doc => {
        const data = doc.data();
        return {
          id: doc.id,
          authorId: data.authorId,
          authorName: data.authorName,
          authorAvatar: data.authorAvatar,
          title: data.title,
          content: data.content,
          subject: data.subject,
          likes: data.likes || 0,
          createdAt: data.createdAt?.toDate() || new Date(),
        } as Question;
      });
      setQuestions(qs);
    }, (error) => {
      console.error("Firestore Listener Error:", error);
    });
  }, []);

  const handleLogin = async () => {
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      console.error("Login failed:", error);
      setErrorMsg("Đăng nhập thất bại. Vui lòng thử lại.");
    }
  };

  const handleLogout = () => signOut(auth);

  const filteredQuestions = useMemo(() => {
    return questions.filter(q => 
      q.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
      q.content.toLowerCase().includes(searchQuery.toLowerCase())
    );
  }, [questions, searchQuery]);

  const handlePostQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) {
      setErrorMsg("Vui lòng nhập tiêu đề câu hỏi.");
      return;
    }
    if (!newContent.trim()) {
      setErrorMsg("Vui lòng nhập nội dung câu hỏi.");
      return;
    }
    if (!currentUser) {
      setErrorMsg("Bạn cần đăng nhập để đặt câu hỏi.");
      return;
    }

    setIsSubmitting(true);
    setErrorMsg(null);

    try {
      const questionData = {
        authorId: currentUser.uid,
        authorName: currentUser.displayName || 'Học sinh',
        authorAvatar: currentUser.photoURL || `https://api.dicebear.com/7.x/avataaars/svg?seed=${currentUser.uid}`,
        title: newTitle,
        content: newContent,
        subject: newSubject,
        createdAt: serverTimestamp(),
        likes: 0,
      };

      const docRef = await addDoc(collection(db, 'questions'), questionData);
      
      setIsPosting(false);
      setNewTitle('');
      setNewContent('');
      setIsSubmitting(false);

    } catch (error) {
      setIsSubmitting(false);
      console.error("Post Error:", error);
      setErrorMsg("Lỗi khi đăng câu hỏi. Vui lòng thử lại.");
      handleFirestoreError(error, OperationType.CREATE, 'questions');
    }
  };

  const handleLike = async (questionId: string) => {
    if (!currentUser) return;
    try {
      const qRef = doc(db, 'questions', questionId);
      await updateDoc(qRef, {
        likes: increment(1)
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `questions/${questionId}`);
    }
  };

  const handleVerify = async (questionId: string, commentId: string, authorId: string) => {
    if (userData?.role !== 'teacher') return;
    try {
      const commentRef = doc(db, 'questions', questionId, 'comments', commentId);
      await updateDoc(commentRef, { isVerified: true });
      
      // Award points to author
      const authorRef = doc(db, 'users', authorId);
      await updateDoc(authorRef, { 
        points: increment(50),
        titleName: 'Chuyên gia'
      });

      // Create notification
      await addDoc(collection(db, 'notifications'), {
        userId: authorId,
        type: 'verify',
        message: 'Câu trả lời của bạn đã được giáo viên xác nhận! +50 điểm.',
        questionId,
        isRead: false,
        createdAt: serverTimestamp()
      });
    } catch (error) {
      console.error("Verify Error:", error);
    }
  };

  // Helper component for comments
  const QuestionComments = ({ questionId, authorId }: { questionId: string, authorId: string }) => {
    const [comments, setComments] = useState<Comment[]>([]);
    const [commentText, setCommentText] = useState('');
    const [isCommenting, setIsCommenting] = useState(false);

    useEffect(() => {
      const q = query(collection(db, 'questions', questionId, 'comments'), orderBy('createdAt', 'asc'));
      return onSnapshot(q, (snapshot) => {
        setComments(snapshot.docs.map(doc => {
          const data = doc.data();
          return {
            ...data,
            id: doc.id,
            createdAt: data.createdAt?.toDate() || new Date()
          } as Comment;
        }));
      }, (error) => {
        console.error("Comments Listener Error:", error);
      });
    }, [questionId]);

    const handleAddComment = async (e: React.FormEvent) => {
      e.preventDefault();
      if (!commentText.trim() || !currentUser || isCommenting) return;

      setIsCommenting(true);
      try {
        const commentData = {
          content: commentText,
          author: {
            id: currentUser.uid,
            name: currentUser.displayName || 'Học sinh',
            avatar: currentUser.photoURL || `https://api.dicebear.com/7.x/avataaars/svg?seed=${currentUser.uid}`,
            role: userData?.role || 'student'
          },
          createdAt: serverTimestamp(),
          isVerified: false
        };

        await addDoc(collection(db, 'questions', questionId, 'comments'), commentData);
        
        // Notify question author
        if (currentUser.uid !== authorId) {
          await addDoc(collection(db, 'notifications'), {
            userId: authorId,
            type: 'reply',
            message: `${currentUser.displayName} vừa trả lời câu hỏi của bạn.`,
            questionId,
            isRead: false,
            createdAt: serverTimestamp()
          });
        }

        setCommentText('');
      } catch (error) {
        console.error("Add Comment Error:", error);
      } finally {
        setIsCommenting(false);
      }
    };

    return (
      <div className="mt-4 space-y-4">
        {comments.length > 0 && (
          <div className="rounded-xl border border-slate-100 bg-slate-50/50 p-4 space-y-4">
            {comments.map((comment) => (
              <div key={comment.id} className="flex gap-3">
                <div className={`h-8 w-8 flex-shrink-0 overflow-hidden rounded-full ${comment.author.role === 'ai' ? 'bg-blue-600 flex items-center justify-center' : 'bg-slate-200'}`}>
                  {comment.author.role === 'ai' ? (
                    <Bot className="h-4 w-4 text-white" />
                  ) : (
                    <img src={comment.author.avatar} alt={comment.author.name} className="h-full w-full object-cover" />
                  )}
                </div>
                <div className="flex-1">
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <div className="flex items-center gap-2">
                      <span className={`text-[13px] font-bold ${comment.author.role === 'ai' ? 'text-blue-700' : 'text-slate-800'}`}>
                        {comment.author.name}
                      </span>
                      {comment.author.role === 'ai' && <span className="rounded bg-blue-600 px-1.5 py-0.5 text-[10px] font-bold text-white uppercase">AI Assistant</span>}
                      {comment.isVerified && (
                        <span className="flex items-center gap-1 rounded-full bg-green-500 px-2 py-0.5 text-[9px] font-black text-white uppercase ring-4 ring-green-50">
                          <CheckCircle2 className="h-3 w-3" /> Expert Verified
                        </span>
                      )}
                    </div>
                    {userData?.role === 'teacher' && !comment.isVerified && comment.author.role !== 'teacher' && (
                      <button 
                        onClick={() => handleVerify(questionId, comment.id, comment.author.id)}
                        className="text-[10px] font-bold text-blue-600 hover:underline"
                      >
                        Xác nhận kiến thức
                      </button>
                    )}
                  </div>
                  <div className={`text-[13.5px] leading-relaxed text-[#334155] ${comment.author.role === 'ai' ? 'italic font-medium' : ''}`}>
                    <MathMarkdown content={comment.content} />
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {currentUser && (
          <form onSubmit={handleAddComment} className="flex gap-2">
            <input 
              type="text" 
              placeholder="Tham gia thảo luận..." 
              className="flex-1 rounded-lg border border-slate-200 bg-white px-4 py-2 text-[13px] outline-none focus:border-blue-500"
              value={commentText}
              onChange={(e) => setCommentText(e.target.value)}
              disabled={isCommenting}
            />
            <button 
              type="submit"
              disabled={isCommenting || !commentText.trim()}
              className="rounded-lg bg-blue-600 px-4 py-2 text-[13px] font-bold text-white transition-colors hover:bg-blue-700 disabled:bg-slate-300"
            >
              {isCommenting ? <Loader2 className="h-4 w-4 animate-spin" /> : "Gửi"}
            </button>
          </form>
        )}
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] font-sans text-[#1E293B]">
      {/* Navigation */}
      <nav className="sticky top-0 z-50 border-b border-[#E2E8F0] bg-white">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-6">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-600 shadow-sm">
              <GraduationCap className="h-5 w-5 text-white" />
            </div>
            <span className="text-xl font-bold tracking-tight text-blue-600">
              EduLab AI
            </span>
          </div>

          <div className="relative flex-1 px-4 md:max-w-xl md:px-12">
            <div className="group relative">
              <Search className="absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400 opacity-60" />
              <input 
                type="text" 
                placeholder="Tìm kiếm câu hỏi, kiến thức..." 
                className="w-full rounded-full border border-[#E2E8F0] bg-[#F1F5F9] py-2 pr-4 pl-10 text-sm outline-none transition-all focus:border-blue-600 focus:bg-white"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
          </div>

          <div className="flex items-center gap-4">
            {currentUser ? (
              <div className="flex items-center gap-4">
                {/* Notifications */}
                <div className="relative">
                  <button 
                    onClick={() => setShowNotifications(!showNotifications)}
                    className="relative rounded-full p-2 text-slate-400 hover:bg-slate-100"
                  >
                    <Bell className="h-5 w-5" />
                    {notifications.some(n => !n.isRead) && (
                      <span className="absolute top-1 right-1 h-2 w-2 rounded-full bg-red-500"></span>
                    )}
                  </button>
                  <AnimatePresence>
                    {showNotifications && (
                      <motion.div 
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0 }}
                        className="absolute right-0 mt-2 w-72 rounded-xl border border-slate-200 bg-white p-3 shadow-xl"
                      >
                        <h5 className="mb-2 text-xs font-bold uppercase tracking-tight text-slate-400 px-1">Thông báo</h5>
                        <div className="space-y-2 max-h-[300px] overflow-y-auto pr-1">
                          {notifications.length === 0 ? (
                            <p className="py-2 text-center text-xs text-slate-400">Không có thông báo mới</p>
                          ) : notifications.map(notif => (
                            <button 
                              key={notif.id} 
                              onClick={async () => {
                                if (!notif.isRead) {
                                  await updateDoc(doc(db, 'notifications', notif.id), { isRead: true });
                                }
                              }}
                              className={`w-full text-left rounded-lg p-2.5 transition-all flex flex-col gap-1 ${notif.isRead ? 'opacity-60 bg-white' : 'bg-blue-50 border-l-4 border-blue-600 shadow-sm'}`}
                            >
                              <div className="text-[12px] font-medium text-slate-700">{notif.message}</div>
                              <span className="text-[10px] text-slate-400">
                                {notif.createdAt instanceof Date ? notif.createdAt.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }) : 'Vừa xong'}
                              </span>
                            </button>
                          ))}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                <div className="hidden flex-col items-end md:flex">
                  <div className="flex items-center gap-2">
                    <span className="text-[13px] font-bold text-slate-800">{currentUser.displayName}</span>
                    <div className="flex items-center gap-1 rounded bg-amber-50 px-1.5 py-0.5 text-[10px] font-bold text-amber-700">
                      <Star className="h-3 w-3 fill-amber-400" /> {userData?.points || 0}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-bold text-blue-500 uppercase tracking-wide">{userData?.titleName || 'Thành viên'}</span>
                    <button onClick={handleLogout} className="text-[10px] font-semibold text-slate-400 hover:text-red-500">
                      Đăng xuất
                    </button>
                  </div>
                </div>
                <div className="h-8 w-8 shrink-0 rounded-full bg-[#E2E8F0] ring-2 ring-blue-50 ring-offset-2">
                  <img src={currentUser.photoURL || `https://api.dicebear.com/7.x/avataaars/svg?seed=${currentUser.uid}`} alt="User" className="h-full w-full rounded-full" />
                </div>
              </div>
            ) : (
              <button 
                onClick={handleLogin}
                className="flex items-center gap-2 rounded-full bg-blue-600 px-5 py-1.5 text-[13px] font-bold text-white shadow-md shadow-blue-100 hover:bg-blue-700 transition-all"
              >
                <LogIn className="h-4 w-4" /> Đăng nhập
              </button>
            )}
          </div>
        </div>
      </nav>

      {/* Main Content Area */}
      <main className="mx-auto grid max-w-6xl grid-cols-1 gap-6 p-6 lg:grid-cols-[220px_1fr_240px]">
        
        {/* Sidebar Nav */}
        <aside className="hidden lg:block">
          <div className="sticky top-24 space-y-4">
            {userData?.role === 'teacher' && (
              <div className="rounded-xl bg-gradient-to-br from-blue-600 to-indigo-700 p-4 text-white shadow-lg shadow-blue-100">
                <div className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-widest opacity-80">
                  <Award className="h-4 w-4" /> Bảng điều khiển Giáo viên
                </div>
                <p className="text-[13px] font-medium leading-relaxed">Bạn có quyền xác nhận kiến thức cho các câu trả lời chính xác.</p>
              </div>
            )}
            
            <div className="space-y-1 text-sm font-medium">
              <button className="flex w-full items-center gap-3 rounded-lg bg-[#EFF6FF] px-3 py-2.5 text-blue-600">
                <MessageSquare className="h-4 w-4" /> Feed mới nhất
              </button>
            <button className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-slate-500 hover:bg-slate-100 transition-colors">
              <span className="text-sm font-bold opacity-70 italic">Toán</span> Toán học
            </button>
            <button className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-slate-500 hover:bg-slate-100 transition-colors">
              <span className="text-sm font-bold opacity-70 italic">Lý</span> Vật lý
            </button>
            <button className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-slate-500 hover:bg-slate-100 transition-colors">
              <span className="text-sm font-bold opacity-70 italic">Hóa</span> Hóa học
            </button>
            <button className="divider my-2 border-t border-slate-100"></button>
            <button className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-slate-500 hover:bg-slate-100 transition-colors">
              <span>📚</span> Đã lưu
            </button>
          </div>
          </div>
        </aside>

        {/* Feed Column */}
        <div className="flex flex-col gap-4">
          
          {/* Composer Card */}
          <div className="rounded-xl border border-[#E2E8F0] bg-white p-4 shadow-[0_1px_3px_rgba(0,0,0,0.05)]">
            {!currentUser ? (
              <div className="flex flex-col items-center justify-center py-6 text-center">
                <div className="mb-3 rounded-full bg-blue-50 p-3 text-blue-600">
                  <GraduationCap className="h-6 w-6" />
                </div>
                <p className="mb-4 text-sm font-medium text-slate-600">Vui lòng đăng nhập để tham gia cộng đồng</p>
                <button 
                  onClick={handleLogin}
                  className="rounded-full bg-blue-600 px-8 py-2 text-sm font-bold text-white shadow-lg shadow-blue-100 hover:bg-blue-700 transition-all"
                >
                  Đăng nhập ngay
                </button>
              </div>
            ) : !isPosting ? (
              <div 
                className="flex items-center gap-3 cursor-text"
                onClick={() => setIsPosting(true)}
              >
                <textarea 
                  readOnly
                  placeholder="Bạn có thắc mắc gì về bài học hôm nay?" 
                  className="h-10 w-full resize-none border-none bg-transparent py-2 text-[15px] outline-none"
                />
                <button className="rounded-xl bg-blue-600 px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-blue-700">
                  Đăng
                </button>
              </div>
            ) : (
              <motion.form 
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="flex flex-col gap-3"
                onSubmit={handlePostQuestion}
              >
                <input 
                  type="text" 
                  placeholder="Tiêu đề câu hỏi..." 
                  className="w-full border-none p-1 text-base font-semibold outline-none placeholder:text-slate-400"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  autoFocus
                />
                <textarea 
                  placeholder="Mô tả chi tiết câu hỏi (Hỗ trợ công thức Toán LaTeX: $x^2 + y^2 = r^2$)..."
                  className="h-24 w-full resize-none border-none p-1 text-[15px] outline-none placeholder:text-slate-400"
                  value={newContent}
                  onChange={(e) => setNewContent(e.target.value)}
                />
                
                {newContent.includes('$') && (
                  <div className="rounded-lg bg-orange-50 p-2 text-[10px] font-bold text-orange-700">
                    💡 Đã phát hiện công thức LaTeX. Hệ thống sẽ hiển thị đẹp mắt sau khi đăng!
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-50 pt-3">
                  <div className="flex gap-2">
                    <button 
                      type="button"
                      onClick={() => setNewSubject('Math')}
                      className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-all ${newSubject === 'Math' ? 'bg-blue-100 text-blue-700' : 'bg-[#F1F5F9] text-[#475569]'}`}
                    >
                      Toán học
                    </button>
                    <button 
                      type="button"
                      onClick={() => setNewSubject('Physics')}
                      className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-all ${newSubject === 'Physics' ? 'bg-blue-100 text-blue-700' : 'bg-[#F1F5F9] text-[#475569]'}`}
                    >
                      Vật lý
                    </button>
                  </div>
                  
                  {errorMsg && (
                    <span className="text-[11px] font-semibold text-red-500">{errorMsg}</span>
                  )}

                  <div className="flex gap-2">
                    <button 
                      type="button"
                      disabled={isSubmitting}
                      onClick={() => { setIsPosting(false); setErrorMsg(null); }}
                      className="rounded-lg px-4 py-2 text-xs font-semibold text-slate-500 hover:bg-slate-50 disabled:opacity-50"
                    >
                      Hủy
                    </button>
                    <button 
                      type="submit"
                      disabled={isSubmitting}
                      className="flex items-center gap-2 rounded-xl bg-blue-600 px-6 py-2 text-sm font-bold text-white shadow-sm transition-colors hover:bg-blue-700 disabled:bg-blue-300"
                    >
                      {isSubmitting ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" /> 
                          Đang đăng...
                        </>
                      ) : (
                        "Đăng câu hỏi"
                      )}
                    </button>
                  </div>
                </div>
              </motion.form>
            )}

          </div>

          {/* Question List */}
          <div className="flex flex-col gap-3">
            {filteredQuestions.map((q) => (
              <motion.article 
                key={q.id} 
                className="group rounded-xl border border-[#E2E8F0] bg-white p-4 transition-all hover:border-blue-600"
              >
                <div className="mb-2 flex items-center justify-between">
                  <span className="rounded-md bg-[#F1F5F9] px-2 py-0.5 text-[11px] font-bold text-[#475569] uppercase tracking-wide">
                    {q.subject === 'Math' ? 'Toán học' : 'Vật lý'}
                  </span>
                  <span className="text-[10px] text-slate-400">{q.createdAt.toLocaleDateString('vi-VN')}</span>
                </div>
                
                <h3 className="mb-2 text-base font-bold text-[#1E293B] leading-snug group-hover:text-blue-600 transition-colors">
                  {q.title}
                </h3>
                <div className="mb-4 text-[14px] text-slate-600 line-clamp-3 overflow-hidden">
                  <MathMarkdown content={q.content} />
                </div>
                
                <div className="flex items-center gap-4 text-[12px] text-[#94A3B8]">
                  <span className="flex items-center gap-1">👤 {q.authorName}</span>
                  <button 
                    onClick={() => handleLike(q.id)}
                    className={`flex items-center gap-1 transition-colors hover:text-blue-600 ${currentUser ? 'cursor-pointer' : 'cursor-default'}`}
                  >
                    🔥 {q.likes} yêu thích
                  </button>
                </div>

                <QuestionComments questionId={q.id} authorId={q.authorId} />
              </motion.article>
            ))}
          </div>
        </div>

        {/* Right Sidebar - Trending */}
        <aside className="hidden lg:block">
          <div className="sticky top-24 space-y-4">
            <div className="rounded-xl border border-[#E2E8F0] bg-white p-4 shadow-[0_1px_3px_rgba(0,0,0,0.05)]">
              <h4 className="mb-4 flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-[#94A3B8]">
                <Award className="h-4 w-4 text-amber-500" /> Bảng vinh danh
              </h4>
              <div className="space-y-4">
                {[
                  { name: 'Thầy Hưng', points: 2450, role: 'teacher', avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=teacher1' },
                  { name: 'Minh Anh', points: 1820, role: 'student', avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=student1' },
                  { name: 'Hoàng Lâm', points: 1540, role: 'student', avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=student2' }
                ].map((u, i) => (
                  <div key={u.name} className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="relative">
                        <img src={u.avatar} className="h-8 w-8 rounded-full bg-slate-100" />
                        <span className="absolute -bottom-1 -right-1 flex h-3.5 w-3.5 items-center justify-center rounded-full bg-white text-[8px] font-bold shadow-sm border border-slate-100">
                          {i + 1}
                        </span>
                      </div>
                      <div>
                        <div className="text-[12px] font-bold text-slate-800">{u.name}</div>
                        <div className="text-[10px] font-medium text-slate-400 capitalize">{u.role === 'teacher' ? 'Giáo viên' : 'Học sinh'}</div>
                      </div>
                    </div>
                    <div className="text-[12px] font-bold text-blue-600">{u.points}</div>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-xl bg-slate-900 p-5 text-white shadow-xl shadow-slate-200">
              <h4 className="mb-2 text-sm font-bold">EduLab Premium</h4>
              <p className="mb-4 text-[12px] leading-relaxed text-slate-400">Giao lưu 1-kèm-1 với các chuyên gia hàng đầu và trợ lý AI đặc biệt.</p>
              <button className="w-full rounded-lg bg-blue-600 py-2 text-xs font-bold transition-all hover:bg-blue-500">Nâng cấp ngay</button>
            </div>
          </div>
        </aside>
      </main>

      {/* Floating Action Button for Mobile */}
      <button 
        onClick={() => setIsPosting(true)}
        className="fixed right-6 bottom-6 flex h-14 w-14 items-center justify-center rounded-full bg-blue-600 text-white shadow-2xl hover:bg-blue-700 lg:hidden shadow-blue-400"
      >
        <Plus className="h-6 w-6" />
      </button>
    </div>
  );
}
