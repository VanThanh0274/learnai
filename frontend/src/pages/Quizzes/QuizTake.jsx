import { useState, useEffect, useRef, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  Clock,
  Loader2,
  Send,
  CheckCircle2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { toast } from "sonner";
import { getQuiz, submitQuiz } from "@/api/quizzes";
import AnimatedPage from "@/components/shared/AnimatedPage";
import MathText from "@/components/shared/MathText";

export default function QuizTake() {
  const { quizId } = useParams();
  const navigate = useNavigate();

  const [quiz, setQuiz] = useState(null);
  const [loading, setLoading] = useState(true);
  const [current, setCurrent] = useState(0);
  const [answers, setAnswers] = useState({});
  const [elapsed, setElapsed] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const timerRef = useRef(null);

  useEffect(() => {
    getQuiz(quizId)
      .then((data) => {
        setQuiz(data);
        setLoading(false);
      })
      .catch(() => {
        toast.error("Không thể tải đề");
        navigate("/quizzes");
      });
  }, [quizId, navigate]);

  useEffect(() => {
    timerRef.current = setInterval(() => setElapsed((e) => e + 1), 1000);
    return () => clearInterval(timerRef.current);
  }, []);

  const formatTime = (s) => {
    const m = Math.floor(s / 60);
    const sec = s % 60;
    return `${m.toString().padStart(2, "0")}:${sec.toString().padStart(2, "0")}`;
  };

  const setAnswer = useCallback((qid, value) => {
    setAnswers((prev) => ({ ...prev, [qid]: value }));
  }, []);

  const answeredCount = Object.keys(answers).filter(
    (k) => answers[k] && answers[k].trim()
  ).length;

  const handleSubmit = async () => {
    setConfirmOpen(false);
    setSubmitting(true);
    try {
      const payload = quiz.questions.map((q) => ({
        question_id: q.question_id,
        answer: answers[q.question_id] || "",
      }));
      const result = await submitQuiz(quizId, payload, elapsed);
      clearInterval(timerRef.current);
      navigate(`/quizzes/${quizId}/result/${result.id}`);
    } catch (err) {
      toast.error(err.response?.data?.detail || "Nộp bài thất bại");
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center py-20">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!quiz || !quiz.questions?.length) {
    return (
      <div className="text-center py-20 text-muted-foreground">
        Đề chưa có câu hỏi.
      </div>
    );
  }

  const q = quiz.questions[current];
  const total = quiz.questions.length;

  return (
    <AnimatedPage className="flex flex-col md:flex-row gap-4 max-w-5xl pb-28 md:pb-0">
      {/* Sidebar — desktop only */}
      <Card className="w-56 shrink-0 hidden md:block">
        <CardHeader className="p-3">
          <div className="flex items-center justify-between">
            <Badge variant="outline" className="font-mono">
              <Clock className="h-3 w-3 mr-1" />
              {formatTime(elapsed)}
            </Badge>
            <span className="text-xs text-muted-foreground">
              {answeredCount}/{total}
            </span>
          </div>
        </CardHeader>
        <Separator />
        <ScrollArea className="h-64 p-2">
          <div className="grid grid-cols-5 gap-1.5">
            {quiz.questions.map((item, idx) => {
              const answered =
                answers[item.question_id] &&
                answers[item.question_id].trim();
              return (
                <button
                  key={item.question_id}
                  onClick={() => setCurrent(idx)}
                  className={`h-8 w-8 text-xs rounded-md border transition-colors cursor-pointer
                    ${idx === current ? "ring-2 ring-primary" : ""}
                    ${answered ? "bg-primary text-primary-foreground" : "bg-muted"}`}
                >
                  {idx + 1}
                </button>
              );
            })}
          </div>
        </ScrollArea>
        <Separator />
        <div className="p-3">
          <Button
            className="w-full"
            onClick={() => setConfirmOpen(true)}
            disabled={submitting}
          >
            <Send className="h-4 w-4 mr-2" />
            Nộp bài
          </Button>
        </div>
      </Card>

      {/* Question area */}
      <Card className="flex-1 min-w-0">
        <CardHeader className="flex flex-row items-center justify-between p-4 sm:p-6">
          <CardTitle className="text-sm font-medium">
            Câu {current + 1}/{total}
          </CardTitle>
          <div className="flex gap-1.5">
            <Badge variant="outline" className="text-xs">
              {q.type === "multiple_choice"
                ? "Trắc nghiệm"
                : q.type === "short_answer"
                ? "Trả lời ngắn"
                : "Tự luận"}
            </Badge>
            <Badge variant="secondary" className="text-xs">
              {q.points} đ
            </Badge>
            <Badge variant="outline" className="font-mono md:hidden">
              <Clock className="h-3 w-3 mr-1" />
              {formatTime(elapsed)}
            </Badge>
          </div>
        </CardHeader>
        <Separator />
        <CardContent className="p-4 sm:pt-4 sm:p-6 space-y-4">
          <p className="text-sm sm:text-base leading-relaxed whitespace-pre-line">
            <MathText text={q.text} />
          </p>

          {q.type === "multiple_choice" && (
            <div className="space-y-2">
              {q.options.map((opt, oi) => {
                const selected = answers[q.question_id] === opt;
                return (
                  <button
                    key={oi}
                    onClick={() => setAnswer(q.question_id, opt)}
                    className={`w-full text-left p-3 sm:p-3.5 rounded-xl border text-sm transition-colors cursor-pointer min-h-[48px] flex items-center
                      ${selected ? "border-primary bg-primary/10 font-medium" : "hover:bg-muted active:bg-muted"}`}
                  >
                    <span className="font-medium mr-2 shrink-0">
                      {String.fromCharCode(65 + oi)}.
                    </span>
                    <span className="flex-1"><MathText text={opt} /></span>
                    {selected && (
                      <CheckCircle2 className="h-4 w-4 ml-2 text-primary shrink-0" />
                    )}
                  </button>
                );
              })}
            </div>
          )}

          {q.type === "short_answer" && (
            <textarea
              value={answers[q.question_id] || ""}
              onChange={(e) => setAnswer(q.question_id, e.target.value)}
              placeholder="Nhập câu trả lời..."
              rows={3}
              className="w-full rounded-xl border p-3 text-sm resize-y focus:outline-none focus:ring-2 focus:ring-primary/30"
            />
          )}

          {q.type === "essay" && (
            <textarea
              value={answers[q.question_id] || ""}
              onChange={(e) => setAnswer(q.question_id, e.target.value)}
              placeholder="Viết câu trả lời chi tiết..."
              rows={8}
              className="w-full rounded-xl border p-3 text-sm resize-y focus:outline-none focus:ring-2 focus:ring-primary/30"
            />
          )}

          {/* Desktop navigation */}
          <div className="hidden md:flex items-center justify-between pt-2">
            <Button
              variant="outline"
              size="sm"
              disabled={current === 0}
              onClick={() => setCurrent((c) => c - 1)}
            >
              <ArrowLeft className="h-4 w-4 mr-1" />
              Trước
            </Button>
            {current < total - 1 ? (
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCurrent((c) => c + 1)}
              >
                Sau
                <ArrowRight className="h-4 w-4 ml-1" />
              </Button>
            ) : (
              <Button
                size="sm"
                onClick={() => setConfirmOpen(true)}
                disabled={submitting}
              >
                <Send className="h-4 w-4 mr-1" />
                Nộp bài
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      {/* ── Mobile bottom action bar ── */}
      <div className="fixed bottom-0 left-0 right-0 z-30 md:hidden bg-card/95 backdrop-blur-lg border-t border-border">
        {/* Horizontal scrollable question navigator */}
        <div className="flex gap-1.5 px-3 pt-2 pb-1.5 overflow-x-auto scrollbar-hide">
          {quiz.questions.map((item, idx) => {
            const answered = answers[item.question_id] && answers[item.question_id].trim();
            return (
              <button
                key={item.question_id}
                onClick={() => setCurrent(idx)}
                className={`h-8 w-8 text-xs rounded-lg border transition-colors cursor-pointer shrink-0
                  ${idx === current ? "ring-2 ring-primary ring-offset-1" : ""}
                  ${answered ? "bg-primary text-primary-foreground border-primary" : "bg-muted"}`}
              >
                {idx + 1}
              </button>
            );
          })}
        </div>
        {/* Action buttons */}
        <div className="flex items-center gap-2 px-3 pb-[calc(0.5rem+env(safe-area-inset-bottom))]">
          <Button
            variant="outline"
            size="sm"
            className="h-10"
            disabled={current === 0}
            onClick={() => setCurrent((c) => c - 1)}
          >
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div className="flex-1 text-center">
            <span className="text-xs text-muted-foreground">
              {answeredCount}/{total} đã trả lời
            </span>
          </div>
          {current < total - 1 ? (
            <Button
              variant="outline"
              size="sm"
              className="h-10"
              onClick={() => setCurrent((c) => c + 1)}
            >
              <ArrowRight className="h-4 w-4" />
            </Button>
          ) : (
            <Button
              size="sm"
              className="h-10"
              onClick={() => setConfirmOpen(true)}
              disabled={submitting}
            >
              <Send className="h-4 w-4 mr-1" />
              Nộp
            </Button>
          )}
        </div>
      </div>

      {/* Confirm dialog */}
      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Nộp bài?</DialogTitle>
            <DialogDescription>
              Bạn đã trả lời {answeredCount}/{total} câu. Thời gian:{" "}
              {formatTime(elapsed)}.
              {answeredCount < total && (
                <span className="text-destructive block mt-1">
                  Còn {total - answeredCount} câu chưa trả lời!
                </span>
              )}
            </DialogDescription>
          </DialogHeader>
          <div className="flex gap-2 justify-end">
            <Button variant="outline" onClick={() => setConfirmOpen(false)}>
              Tiếp tục làm
            </Button>
            <Button onClick={handleSubmit} disabled={submitting}>
              {submitting ? (
                <Loader2 className="h-4 w-4 animate-spin mr-2" />
              ) : (
                <Send className="h-4 w-4 mr-2" />
              )}
              Nộp bài
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </AnimatedPage>
  );
}