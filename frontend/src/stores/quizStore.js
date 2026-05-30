/**
 * Quiz Store — lưu trạng thái làm bài vào sessionStorage
 * để tránh mất dữ liệu khi F5 hoặc chuyển tab.
 */
import { create } from "zustand";

const SESSION_KEY = "learnai_quiz_state";

const loadFromSession = () => {
  try {
    const raw = sessionStorage.getItem(SESSION_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

const useQuizStore = create((set, get) => ({
  // State được restore từ sessionStorage
  quizId: loadFromSession()?.quizId || null,
  answers: loadFromSession()?.answers || {},      // { question_id: answer }
  timeRemaining: loadFromSession()?.timeRemaining || null,
  startedAt: loadFromSession()?.startedAt || null,

  // Bắt đầu làm quiz mới
  startQuiz: (quizId, timeLimitSeconds = null) => {
    const state = {
      quizId,
      answers: {},
      timeRemaining: timeLimitSeconds,
      startedAt: Date.now(),
    };
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(state));
    set(state);
  },

  // Lưu câu trả lời
  setAnswer: (questionId, answer) => {
    const answers = { ...get().answers, [questionId]: answer };
    const state = { ...get(), answers };
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(state));
    set({ answers });
  },

  // Cập nhật thời gian còn lại
  setTimeRemaining: (seconds) => {
    const state = { ...get(), timeRemaining: seconds };
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(state));
    set({ timeRemaining: seconds });
  },

  // Tính số giây đã làm
  getElapsedSeconds: () => {
    const { startedAt } = get();
    if (!startedAt) return 0;
    return Math.floor((Date.now() - startedAt) / 1000);
  },

  // Xoá state sau khi submit
  clearQuiz: () => {
    sessionStorage.removeItem(SESSION_KEY);
    set({ quizId: null, answers: {}, timeRemaining: null, startedAt: null });
  },
}));

export default useQuizStore;
