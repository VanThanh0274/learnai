import { lazy, Suspense, useEffect } from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { Toaster } from "sonner";
import AppLayout from "@/components/layout/AppLayout";
import ProtectedRoute from "@/components/shared/ProtectedRoute";
import useAuthStore from "@/stores/authStore";

// Lazy-loaded pages
const Landing = lazy(() => import("@/pages/Landing"));
const Login = lazy(() => import("@/pages/Login"));
const Register = lazy(() => import("@/pages/Register"));
const Dashboard = lazy(() => import("@/pages/Dashboard"));
const DocumentList = lazy(() => import("@/pages/Documents/DocumentList"));
const DocumentDetail = lazy(() => import("@/pages/Documents/DocumentDetail"));
const SummaryPage = lazy(() => import("@/pages/Documents/SummaryPage"));
const ChatPage = lazy(() => import("@/pages/Chat/ChatPage"));
const SolverPage = lazy(() => import("@/pages/Solver/SolverPage"));
const FlashcardList = lazy(() => import("@/pages/Flashcards/FlashcardList"));
const FlashcardCreate = lazy(() => import("@/pages/Flashcards/FlashcardCreate"));
const FlashcardDetail = lazy(() => import("@/pages/Flashcards/FlashcardDetail"));
const FlashcardStudy = lazy(() => import("@/pages/Flashcards/FlashcardStudy"));
const QuizList = lazy(() => import("@/pages/Quizzes/QuizList"));
const QuizCreate = lazy(() => import("@/pages/Quizzes/QuizCreate"));
const QuizTake = lazy(() => import("@/pages/Quizzes/QuizTake"));
const QuizResult = lazy(() => import("@/pages/Quizzes/QuizResult"));
const ExamList = lazy(() => import("@/pages/Exams/ExamList"));
const ExamCreate = lazy(() => import("@/pages/Exams/ExamCreate"));
const ExamTake = lazy(() => import("@/pages/Exams/ExamTake"));
const ExamResult = lazy(() => import("@/pages/Exams/ExamResult"));
const LearningPathList = lazy(() => import("@/pages/LearningPath/LearningPathList"));
const LearningPathCreate = lazy(() => import("@/pages/LearningPath/LearningPathCreate"));
const LPDashboard = lazy(() => import("@/pages/LearningPath/LPDashboard"));
const StudyMode = lazy(() => import("@/pages/LearningPath/StudyMode"));
const Profile = lazy(() => import("@/pages/Profile/Profile"));
const SearchPage = lazy(() => import("@/pages/Search/SearchPage"));
const AdminDashboard = lazy(() => import("@/pages/Admin/AdminDashboard"));
const UserManagement = lazy(() => import("@/pages/Admin/UserManagement"));
const NotFound = lazy(() => import("@/pages/NotFound"));

function LoadingFallback() {
  return (
    <div className="flex items-center justify-center h-64">
      <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
    </div>
  );
}

function App() {
  const token = useAuthStore((s) => s.token);
  const loadUser = useAuthStore((s) => s.loadUser);

  useEffect(() => {
    if (token) {
      loadUser();
    }
  }, []);

  return (
    <BrowserRouter>
      <Suspense fallback={<LoadingFallback />}>
        <Routes>
          {/* Public routes */}
          <Route path="/" element={<Landing />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />

          {/* Protected routes */}
          <Route
            element={
              <ProtectedRoute>
                <AppLayout />
              </ProtectedRoute>
            }
          >
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/documents" element={<DocumentList />} />
            <Route path="/documents/:id" element={<DocumentDetail />} />
            <Route path="/documents/:docId/summary" element={<SummaryPage />} />
            <Route path="/learning-paths" element={<LearningPathList />} />
            <Route path="/learning-paths/create" element={<LearningPathCreate />} />
            <Route path="/learning-paths/:pathId" element={<LPDashboard />} />
            <Route path="/learning-paths/:pathId/study/:lessonId" element={<StudyMode />} />
            <Route path="/flashcards" element={<FlashcardList />} />
            <Route path="/flashcards/create/:docId" element={<FlashcardCreate />} />
            <Route path="/flashcards/:setId" element={<FlashcardDetail />} />
            <Route path="/flashcards/:setId/study" element={<FlashcardStudy />} />
            <Route path="/quizzes" element={<QuizList />} />
            <Route path="/quizzes/create/:docId" element={<QuizCreate />} />
            <Route path="/quizzes/:quizId" element={<QuizTake />} />
            <Route path="/quizzes/:quizId/take" element={<QuizTake />} />
            <Route path="/quizzes/:quizId/result/:attemptId" element={<QuizResult />} />
            <Route path="/exams" element={<ExamList />} />
            <Route path="/exams/create" element={<ExamCreate />} />
            <Route path="/exams/:examId" element={<ExamTake />} />
            <Route path="/exams/:examId/take" element={<ExamTake />} />
            <Route path="/exams/:examId/result/:attemptId" element={<ExamResult />} />
            <Route path="/chat" element={<ChatPage />} />
            <Route path="/chat/:id" element={<ChatPage />} />
            <Route path="/solver" element={<SolverPage />} />
            <Route path="/profile" element={<Profile />} />
            <Route path="/search" element={<SearchPage />} />
            <Route path="/admin" element={<AdminDashboard />} />
            <Route path="/admin/users" element={<UserManagement />} />
          </Route>

          {/* 404 catch-all */}
          <Route path="*" element={<NotFound />} />
        </Routes>
      </Suspense>
      <Toaster position="top-right" richColors />
    </BrowserRouter>
  );
}

export default App;
