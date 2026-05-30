/**
 * Exam Store — lưu trạng thái làm bài thi vào sessionStorage
 * để tránh mất dữ liệu khi F5 hoặc chuyển tab.
 */
import { create } from "zustand";

const SESSION_KEY = "learnai_exam_state";

const loadFromSession = () => {
  try {
    const raw = sessionStorage.getItem(SESSION_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

const useExamStore = create((set, get) => ({
  examId: loadFromSession()?.examId || null,
  answers: loadFromSession()?.answers || {},
  timeRemaining: loadFromSession()?.timeRemaining || null,
  startedAt: loadFromSession()?.startedAt || null,

  startExam: (examId, timeLimitSeconds = null) => {
    const state = {
      examId,
      answers: {},
      timeRemaining: timeLimitSeconds,
      startedAt: Date.now(),
    };
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(state));
    set(state);
  },

  setAnswer: (questionId, answer) => {
    const answers = { ...get().answers, [questionId]: answer };
    const state = { ...get(), answers };
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(state));
    set({ answers });
  },

  setTimeRemaining: (seconds) => {
    const state = { ...get(), timeRemaining: seconds };
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(state));
    set({ timeRemaining: seconds });
  },

  getElapsedSeconds: () => {
    const { startedAt } = get();
    if (!startedAt) return 0;
    return Math.floor((Date.now() - startedAt) / 1000);
  },

  clearExam: () => {
    sessionStorage.removeItem(SESSION_KEY);
    set({ examId: null, answers: {}, timeRemaining: null, startedAt: null });
  },
}));

export default useExamStore;
