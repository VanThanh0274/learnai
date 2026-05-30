import { useState, useEffect, useRef, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Loader2,
  CheckCircle2,
  BookOpenText,
  Dumbbell,
  ChevronLeft,
  ChevronRight,
  Clock,
  Send,
  Sparkles,
  GraduationCap,
  RefreshCw,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import StreamingText from "@/components/shared/StreamingText";
import ProgressRing from "@/components/shared/ProgressRing";
import ChatBubbleWidget from "@/components/shared/ChatBubbleWidget";
import {
  getLearningPath,
  completeLesson,
  endSession,
} from "@/api/learningPaths";

import client from "@/api/client";

export default function StudyMode() {
  const { pathId, lessonId: initialLessonId } = useParams();
  const navigate = useNavigate();

  const [path, setPath] = useState(null);
  const [loading, setLoading] = useState(true);
  const [currentLessonId, setCurrentLessonId] = useState(initialLessonId);

  // Theory state
  const [theoryText, setTheoryText] = useState("");
  const [isStreaming, setIsStreaming] = useState(false);

  // Exercise state
  const [questions, setQuestions] = useState([]);
  const [answers, setAnswers] = useState({});
  const [exerciseResults, setExerciseResults] = useState(null);
  const [isRetrying, setIsRetrying] = useState(false);

  // Common
  const [lessonLoading, setLessonLoading] = useState(false);
  const [lessonDone, setLessonDone] = useState(false);
  const [completing, setCompleting] = useState(false);
  const [startTime] = useState(Date.now());
  const abortRef = useRef(null);

  // Load path data
  useEffect(() => {
    getLearningPath(pathId)
      .then(setPath)
      .catch(() => {
        toast.error("Không tải được lộ trình");
        navigate("/learning-paths");
      })
      .finally(() => setLoading(false));
  }, [pathId, navigate]);

  // Find current lesson info
  const allLessons = path
    ? path.phases.flatMap((p) => p.lessons)
    : [];
  const currentIndex = allLessons.findIndex(
    (l) => l.lesson_id === currentLessonId
  );
  const currentLesson = currentIndex >= 0 ? allLessons[currentIndex] : null;
  const prevLesson = currentIndex > 0 ? allLessons[currentIndex - 1] : null;
  const nextLesson =
    currentIndex < allLessons.length - 1
      ? allLessons[currentIndex + 1]
      : null;

  // Reset state when lesson changes
  useEffect(() => {
    setTheoryText("");
    setIsStreaming(false);
    setQuestions([]);
    setAnswers({});
    setExerciseResults(null);
    setIsRetrying(false);
    setLessonDone(false);
    setCompleting(false);
    setLessonLoading(false);
  }, [currentLessonId]);

  // Generate lesson content when lesson changes
  const generateContent = useCallback(async () => {
    if (!currentLesson) return;

    // Already completed — fetch cached content
    if (currentLesson.has_content && currentLesson.completed) {
      setLessonDone(true);
    }

    setLessonLoading(true);
    const token = localStorage.getItem("token");
    const url = `${client.defaults.baseURL}/learning-paths/${pathId}/lessons/${currentLessonId}/generate`;
    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const response = await fetch(url, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: "text/event-stream, application/json",
          "Content-Type": "application/json",
        },
        signal: controller.signal,
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      const contentType = response.headers.get("content-type") || "";

      if (contentType.includes("text/event-stream")) {
        // Theory — stream SSE
        setIsStreaming(true);
        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let buffer = "";

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split("\n");
          buffer = lines.pop() || "";

          for (const line of lines) {
            if (!line.startsWith("data: ")) continue;
            const payload = line.slice(6).trim();
            if (payload === "[DONE]") continue;
            try {
              const parsed = JSON.parse(payload);
              if (parsed.content) {
                setTheoryText((prev) => prev + parsed.content);
              }
              if (parsed.error) {
                toast.error("Lỗi AI: " + parsed.error);
              }
            } catch {
              // skip
            }
          }
        }
        setIsStreaming(false);
      } else {
        // Exercise or cached — JSON response
        const data = await response.json();
        if (data.type === "exercise") {
          try {
            const parsed = JSON.parse(data.content);
            setQuestions(parsed.questions || parsed);
            // Load saved results if completed
            if (data.completed && data.last_results) {
              setExerciseResults(data.last_results);
              setLessonDone(true);
            }
          } catch {
            setQuestions([]);
          }
        } else {
          // Cached theory
          setTheoryText(data.content || "");
        }
      }
    } catch (err) {
      if (err.name !== "AbortError") {
        toast.error("Không tải được nội dung bài học");
      }
    } finally {
      setLessonLoading(false);
    }
  }, [currentLessonId, currentLesson, pathId]);

  useEffect(() => {
    if (currentLesson) generateContent();
    return () => abortRef.current?.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentLessonId, path]);

  // Handle completing a lesson
  const handleComplete = async () => {
    setCompleting(true);
    try {
      const body = {
        time_spent_minutes: Math.round((Date.now() - startTime) / 60000) || 1,
      };
      if (currentLesson.type === "exercise") {
        body.answers = Object.entries(answers).map(([qid, ans]) => ({
          question_id: qid,
          answer: ans,
        }));
      }
      const result = await completeLesson(pathId, currentLessonId, body);
      if (result.results) {
        setExerciseResults(result.results);
        setIsRetrying(false); // Reset retrying state after submit
      }
      
      // For exercises: only mark done if all answers are correct
      const allCorrect = currentLesson.type !== "exercise" || 
        !result.results || 
        result.results.every((r) => r.is_correct);
      
      if (allCorrect) {
        setLessonDone(true);
        if (result.progress) {
          setPath((prev) => ({
            ...prev,
            progress: {
              ...prev.progress,
              completed_lessons: result.progress.completed_lessons,
              total_lessons: result.progress.total_lessons,
              overall_percent: result.progress.overall_percent,
            },
          }));
          setPath((prev) => {
            const phases = prev.phases.map((p) => ({
              ...p,
              lessons: p.lessons.map((l) =>
                l.lesson_id === currentLessonId
                  ? { ...l, completed: true, score: result.score }
                  : l
              ),
            }));
            return { ...prev, phases };
          });
        }
        toast.success("Hoàn thành bài học!");
      } else {
        toast.error("Chưa đúng hết! Xem lại đáp án và thử lại nhé.");
      }
    } catch {
      toast.error("Lỗi khi hoàn thành bài học");
    } finally {
      setCompleting(false);
    }
  };

  // End session
  const handleEndSession = async () => {
    const elapsed = Math.round((Date.now() - startTime) / 60000);
    try {
      const result = await endSession(pathId, elapsed || 1);
      toast.success(
        `Phiên học kết thúc! ${result.lessons_completed} bài • ${result.progress_percent.toFixed(0)}%`
      );
    } catch {
      // ignore
    }
    navigate(`/learning-paths/${pathId}`);
  };

  // Navigation
  const goToLesson = (lesson) => {
    abortRef.current?.abort();
    setCurrentLessonId(lesson.lesson_id);
    navigate(`/learning-paths/${pathId}/study/${lesson.lesson_id}`, {
      replace: true,
    });
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-20 gap-3">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
        <p className="text-sm text-muted-foreground animate-pulse">
          Đang tải lộ trình học...
        </p>
      </div>
    );
  }

  if (!path || !currentLesson) return null;

  const progress = path.progress;
  const progressPercent = allLessons.length
    ? Math.round(((currentIndex + 1) / allLessons.length) * 100)
    : 0;

  return (
    <div className="w-full max-w-4xl mx-auto space-y-4 sm:space-y-5 px-2 sm:px-0 pb-8 animate-in fade-in duration-300">

      {/* ─── Top navigation bar ─── */}
      <div className="flex items-center justify-between gap-2 sm:gap-4">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => navigate(`/learning-paths/${pathId}`)}
          className="text-muted-foreground hover:text-foreground transition-colors"
        >
          <ArrowLeft className="h-4 w-4 mr-1" />
          <span className="hidden sm:inline">Lộ trình</span>
        </Button>

        <div className="flex items-center gap-2 sm:gap-3 text-xs sm:text-sm text-muted-foreground">
          <ProgressRing
            percent={progress.overall_percent}
            size={40}
            strokeWidth={3}
            fontSize="text-[10px]"
          />
          <span className="font-medium">
            {progress.completed_lessons}/{progress.total_lessons}
          </span>
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={handleEndSession}
          className="text-muted-foreground hover:text-foreground transition-colors"
        >
          <Clock className="h-3.5 w-3.5 mr-1" />
          <span className="hidden sm:inline">Kết thúc</span>
        </Button>
      </div>

      {/* ─── Progress bar (lesson position) ─── */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-[11px] text-muted-foreground px-0.5">
          <span>Bài {currentIndex + 1} / {allLessons.length}</span>
          <span>{progressPercent}%</span>
        </div>
        <div className="h-1.5 bg-muted rounded-full overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-primary/80 to-primary rounded-full transition-all duration-500 ease-out"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </div>

      {/* ─── Lesson header card ─── */}
      <Card className="overflow-hidden border-0 shadow-sm bg-gradient-to-r from-card to-card/80">
        <CardContent className="py-4 sm:py-5 flex items-center gap-3 sm:gap-4">
          {/* Icon */}
          <div
            className={`flex-shrink-0 w-10 h-10 sm:w-12 sm:h-12 rounded-xl flex items-center justify-center transition-all
              ${currentLesson.type === "theory"
                ? "bg-blue-500/10 text-blue-500"
                : "bg-orange-500/10 text-orange-500"
              }`}
          >
            {currentLesson.type === "theory" ? (
              <BookOpenText className="h-5 w-5 sm:h-6 sm:w-6" />
            ) : (
              <Dumbbell className="h-5 w-5 sm:h-6 sm:w-6" />
            )}
          </div>

          {/* Title & meta */}
          <div className="flex-1 min-w-0">
            <h2 className="text-sm sm:text-base font-semibold truncate leading-tight">
              {currentLesson.title}
            </h2>
            <div className="flex flex-wrap gap-1.5 sm:gap-2 mt-1.5 items-center">
              <Badge
                variant="outline"
                className={`text-[10px] px-1.5 py-0 h-5 font-medium ${
                  currentLesson.type === "theory"
                    ? "border-blue-200 text-blue-600 dark:border-blue-800 dark:text-blue-400"
                    : "border-orange-200 text-orange-600 dark:border-orange-800 dark:text-orange-400"
                }`}
              >
                {currentLesson.type === "theory" ? "Lý thuyết" : "Bài tập"}
              </Badge>
              <span className="text-[11px] text-muted-foreground flex items-center gap-0.5">
                <Clock className="h-3 w-3" />
                {currentLesson.estimated_minutes} phút
              </span>
              {currentLesson.completed && (
                <Badge className="text-[10px] px-1.5 py-0 h-5 bg-green-500/10 text-green-600 border-green-200 dark:border-green-800 dark:text-green-400">
                  <CheckCircle2 className="h-3 w-3 mr-0.5" /> Đã hoàn thành
                </Badge>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* ─── Lesson content ─── */}
      <Card className="min-h-[320px] sm:min-h-[400px] border-0 shadow-sm overflow-hidden">
        <CardContent className="py-5 sm:py-8 px-4 sm:px-6">

          {/* Loading state */}
          {!theoryText && !questions.length && (lessonLoading || isStreaming) ? (
            <div className="flex flex-col items-center justify-center py-16 sm:py-20 gap-5 animate-in fade-in duration-500">
              <div className="relative">
                <div className="absolute inset-0 bg-primary/20 rounded-full blur-xl animate-pulse" />
                <div className="relative w-16 h-16 rounded-full bg-gradient-to-br from-primary/20 to-primary/5 flex items-center justify-center">
                  <Sparkles className="h-7 w-7 text-primary animate-pulse" />
                </div>
              </div>
              <div className="text-center space-y-2">
                <p className="text-sm font-medium text-foreground">
                  AI đang tạo nội dung bài học...
                </p>
                <p className="text-xs text-muted-foreground max-w-xs">
                  Quá trình này có thể mất 30 giây đến 2 phút tùy thuộc vào độ dài bài học
                </p>
              </div>
              {/* Animated dots */}
              <div className="flex gap-1.5">
                {[0, 1, 2].map((i) => (
                  <div
                    key={i}
                    className="w-2 h-2 rounded-full bg-primary/60"
                    style={{
                      animation: `pulse 1.4s ease-in-out ${i * 0.2}s infinite`,
                    }}
                  />
                ))}
              </div>
            </div>

          ) : theoryText || (currentLesson.type === "theory" && isStreaming) ? (
            /* Theory content */
            <div className="animate-in fade-in slide-in-from-bottom-2 duration-300">
              <StreamingText text={theoryText} isStreaming={isStreaming} />
            </div>

          ) : questions.length ? (
            /* Exercise content */
            <div className="animate-in fade-in slide-in-from-bottom-2 duration-300">
              <ExerciseView
                questions={questions}
                answers={answers}
                setAnswers={setAnswers}
                results={exerciseResults}
                disabled={!!exerciseResults}
                completed={lessonDone}
                isRetrying={isRetrying}
              />
            </div>

          ) : !lessonLoading ? (
            /* Empty state */
            <div className="flex flex-col items-center justify-center py-16 gap-3 text-muted-foreground">
              <GraduationCap className="h-10 w-10 opacity-30" />
              <p className="text-sm">Chưa có nội dung cho bài học này</p>
              <Button
                variant="outline"
                size="sm"
                onClick={generateContent}
                className="mt-2"
              >
                <Sparkles className="h-3.5 w-3.5 mr-1" />
                Tạo nội dung
              </Button>
            </div>
          ) : null}
        </CardContent>
      </Card>

      {/* ─── Bottom action bar ─── */}
      <div className="flex items-center justify-between gap-2 py-2">
        {/* Previous */}
        <Button
          variant="outline"
          size="sm"
          disabled={!prevLesson}
          onClick={() => prevLesson && goToLesson(prevLesson)}
          className="gap-1 transition-all hover:gap-2"
        >
          <ChevronLeft className="h-4 w-4" />
          <span className="hidden sm:inline">Trước</span>
        </Button>

        {/* Center actions */}
        <div className="flex items-center gap-2">
          {/* Complete/Submit button - show if not submitted yet OR if retrying after completion */}
          {!isStreaming && (theoryText || questions.length > 0) && !exerciseResults && !lessonDone && (
            <Button
              onClick={handleComplete}
              disabled={completing}
              size="sm"
              className={`gap-1.5 transition-all shadow-sm ${
                currentLesson.type === "exercise"
                  ? "bg-orange-500 hover:bg-orange-600 text-white"
                  : "bg-gradient-to-r from-primary to-primary/90"
              }`}
            >
              {completing ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : currentLesson.type === "exercise" ? (
                <Send className="h-4 w-4" />
              ) : (
                <CheckCircle2 className="h-4 w-4" />
              )}
              <span className="hidden sm:inline">
                {currentLesson.type === "exercise" ? "Nộp bài" : "Đã đọc xong"}
              </span>
              <span className="sm:hidden">
                {currentLesson.type === "exercise" ? "Nộp" : "Xong"}
              </span>
            </Button>
          )}

          {/* Submit button when retrying (already completed) */}
          {lessonDone && currentLesson.type === "exercise" && !exerciseResults && isRetrying && (
            <Button
              onClick={handleComplete}
              disabled={completing}
              size="sm"
              className="gap-1.5 bg-orange-500 hover:bg-orange-600 text-white"
            >
              {completing ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-4 w-4" />
              )}
              <span className="hidden sm:inline">Nộp bài</span>
              <span className="sm:hidden">Nộp</span>
            </Button>
          )}

          {/* Retry button - show for exercises when has results OR when completed but no results yet */}
          {currentLesson.type === "exercise" && (exerciseResults || (lessonDone && questions.length > 0 && !isRetrying)) && (
            <Button
              onClick={() => {
                setExerciseResults(null);
                setAnswers({});
                setIsRetrying(true);
              }}
              size="sm"
              variant="outline"
              className="gap-1.5 border-orange-300 text-orange-600 hover:bg-orange-50 dark:border-orange-700 dark:text-orange-400 dark:hover:bg-orange-950/30"
            >
              <RefreshCw className="h-4 w-4" />
              <span className="hidden sm:inline">Làm lại</span>
              <span className="sm:hidden">Lại</span>
            </Button>
          )}

          {/* Completed badge */}
          {lessonDone && (
            <Badge className="bg-green-500/10 text-green-600 border border-green-200 dark:border-green-800 dark:text-green-400 gap-1 py-1 px-2.5 animate-in zoom-in duration-300">
              <CheckCircle2 className="h-3.5 w-3.5" />
              Hoàn thành
            </Badge>
          )}
        </div>

        {/* Next */}
        <Button
          variant="outline"
          size="sm"
          disabled={!nextLesson}
          onClick={() => nextLesson && goToLesson(nextLesson)}
          className="gap-1 transition-all hover:gap-2"
        >
          <span className="hidden sm:inline">Sau</span>
          <ChevronRight className="h-4 w-4" />
        </Button>
      </div>

      {/* ─── Lesson navigation dots ─── */}
      <div className="flex justify-center gap-1 sm:gap-1.5 py-2 flex-wrap">
        {allLessons.map((lesson, i) => (
          <button
            key={lesson.lesson_id}
            onClick={() => goToLesson(lesson)}
            title={lesson.title}
            className={`
              w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-full transition-all duration-300 border
              ${i === currentIndex
                ? "scale-125 bg-primary border-primary shadow-sm shadow-primary/30"
                : lesson.completed
                  ? "bg-green-500/60 border-green-500/60 hover:scale-110"
                  : "bg-muted border-muted-foreground/20 hover:bg-muted-foreground/30 hover:scale-110"
              }
            `}
          />
        ))}
      </div>

      {/* Chat AI bubble widget */}
      <ChatBubbleWidget
        documentIds={path.document_id ? [path.document_id] : []}
        contextTitle={currentLesson?.title || path.title}
        lessonContent={theoryText}
      />
    </div>
  );
}

// ─── Exercise sub-component ───
function ExerciseView({ questions, answers, setAnswers, results, disabled, completed, isRetrying }) {
  if (!questions.length) return null;

  // Show answers when completed (even without results - for old lessons)
  // BUT not when retrying
  const showAnswers = !isRetrying && (disabled || (completed && !results));

  return (
    <div className="space-y-5 sm:space-y-6">
      {questions.map((q, qi) => {
        const qid = q.question_id || q.id || `q${qi}`;
        const result = results?.find((r) => r.question_id === qid);
        // For completed lessons without results, mark correct answer from question data
        const correctFromQuestion = q.correct_answer;

        return (
          <div
            key={qid}
            className="space-y-3 p-3 sm:p-4 rounded-xl bg-muted/30 border border-border/50 transition-all hover:border-border"
          >
            {/* Question */}
            <div className="flex gap-2">
              <span className="flex-shrink-0 w-6 h-6 rounded-full bg-primary/10 text-primary text-xs font-bold flex items-center justify-center">
                {qi + 1}
              </span>
              <p className="text-sm font-medium leading-relaxed pt-0.5">
                {q.question || q.text}
              </p>
            </div>

            {/* Options */}
            {q.type === "multiple_choice" && q.options ? (
              <div className="space-y-2 ml-8">
                {q.options.map((opt, oi) => {
                  const isSelected = answers[qid] === opt;
                  const isCorrectFromResult = result && result.correct_answer === opt;
                  const isCorrectFromQ = showAnswers && !result && correctFromQuestion === opt;
                  const isCorrect = isCorrectFromResult || isCorrectFromQ;
                  const isWrong = result && isSelected && !result.is_correct;

                  return (
                    <label
                      key={oi}
                      onClick={() => !showAnswers && setAnswers((prev) => ({ ...prev, [qid]: opt }))}
                      className={`
                        flex items-center gap-2.5 p-2.5 sm:p-3 rounded-lg text-sm cursor-pointer
                        transition-all duration-200 border
                        ${isSelected && !result
                          ? "bg-primary/5 border-primary/40 shadow-sm"
                          : "border-transparent hover:bg-muted/60 hover:border-border"
                        }
                        ${isCorrect
                          ? "bg-green-50 dark:bg-green-950/30 border-green-300 dark:border-green-700"
                          : ""
                        }
                        ${isWrong
                          ? "bg-red-50 dark:bg-red-950/30 border-red-300 dark:border-red-700"
                          : ""
                        }
                        ${showAnswers ? "pointer-events-none opacity-80" : ""}
                      `}
                    >
                      <div className={`
                        w-4 h-4 rounded-full border-2 flex items-center justify-center flex-shrink-0 transition-colors
                        ${isSelected ? "border-primary bg-primary" : "border-muted-foreground/30"}
                        ${isCorrect ? "border-green-500 bg-green-500" : ""}
                        ${isWrong ? "border-red-500 bg-red-500" : ""}
                      `}>
                        {(isSelected || isCorrect) && (
                          <div className="w-1.5 h-1.5 rounded-full bg-white" />
                        )}
                      </div>
                      <span className={isCorrect ? "text-green-700 dark:text-green-300 font-medium" : ""}>
                        {opt}
                      </span>
                    </label>
                  );
                })}
              </div>
            ) : (
              <div className="ml-8">
                <textarea
                  value={answers[qid] || ""}
                  onChange={(e) =>
                    setAnswers((prev) => ({ ...prev, [qid]: e.target.value }))
                  }
                  disabled={showAnswers}
                  rows={3}
                  placeholder="Nhập câu trả lời của bạn..."
                  className="w-full rounded-lg border bg-background p-3 text-sm resize-none
                    focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary/40
                    disabled:opacity-60 transition-all placeholder:text-muted-foreground/50"
                />
              </div>
            )}

            {/* Result feedback */}
            {result && (
              <div className="ml-8 space-y-2 animate-in fade-in slide-in-from-top-1 duration-300">
                <div
                  className={`text-xs p-2.5 rounded-lg flex items-start gap-1.5 ${
                    result.is_correct
                      ? "text-green-700 bg-green-50 dark:text-green-300 dark:bg-green-950/40"
                      : "text-red-700 bg-red-50 dark:text-red-300 dark:bg-red-950/40"
                  }`}
                >
                  <span className="mt-px">{result.is_correct ? "✓" : "✗"}</span>
                  <span>
                    {result.is_correct ? "Chính xác!" : "Chưa đúng."}
                    {result.feedback && ` ${result.feedback}`}
                  </span>
                </div>
                
                {/* Show correct answer for wrong answers */}
                {!result.is_correct && result.correct_answer && (
                  <div className="text-xs p-2.5 rounded-lg bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300">
                    <span className="font-medium">Đáp án đúng: </span>
                    <span className="whitespace-pre-wrap">{result.correct_answer}</span>
                  </div>
                )}
                
                {/* Show explanation */}
                {result.explanation && (
                  <div className="text-xs p-2.5 rounded-lg bg-muted/50 text-muted-foreground">
                    <span className="font-medium">Giải thích: </span>
                    <span>{result.explanation}</span>
                  </div>
                )}
              </div>
            )}

            {/* Show correct answer from question data when completed but no results (old lessons) */}
            {!result && showAnswers && q.correct_answer && (
              <div className="ml-8 space-y-2 animate-in fade-in duration-300">
                <div className="text-xs p-2.5 rounded-lg bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300">
                  <span className="font-medium">Đáp án đúng: </span>
                  <span className="whitespace-pre-wrap">{q.correct_answer}</span>
                </div>
                {q.explanation && (
                  <div className="text-xs p-2.5 rounded-lg bg-muted/50 text-muted-foreground">
                    <span className="font-medium">Giải thích: </span>
                    <span>{q.explanation}</span>
                  </div>
                )}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}