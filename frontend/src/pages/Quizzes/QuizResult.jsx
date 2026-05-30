import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Loader2,
  RotateCcw,
  CheckCircle2,
  XCircle,
  Trophy,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Progress } from "@/components/ui/progress";
import { getQuizDetail, getAttempts } from "@/api/quizzes";
import MathText from "@/components/shared/MathText";

export default function QuizResult() {
  const { quizId, attemptId } = useParams();
  const navigate = useNavigate();

  const [quiz, setQuiz] = useState(null);
  const [attempt, setAttempt] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([getQuizDetail(quizId), getAttempts(quizId)])
      .then(([quizData, attempts]) => {
        setQuiz(quizData);
        const found = attempts.find((a) => a.id === attemptId);
        setAttempt(found || attempts[0]);
      })
      .catch(() => navigate("/quizzes"))
      .finally(() => setLoading(false));
  }, [quizId, attemptId, navigate]);

  if (loading) {
    return (
      <div className="flex justify-center py-20">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!quiz || !attempt) {
    return (
      <div className="text-center py-20 text-muted-foreground">
        Không tìm thấy kết quả.
      </div>
    );
  }

  const pct = attempt.percentage;
  const minutes = Math.floor(attempt.time_taken_seconds / 60);
  const seconds = attempt.time_taken_seconds % 60;

  const answerMap = {};
  attempt.answers.forEach((a) => {
    answerMap[a.question_id] = a;
  });

  const getScoreColor = () => {
    if (pct >= 80) return "text-green-600";
    if (pct >= 50) return "text-yellow-600";
    return "text-red-600";
  };

  return (
    <div className="max-w-3xl space-y-4">
      <Button variant="ghost" onClick={() => navigate("/quizzes")}>
        <ArrowLeft className="h-4 w-4 mr-2" />
        Đề ôn tập
      </Button>

      {/* Score card */}
      <Card>
        <CardContent className="py-6 flex flex-col items-center gap-3">
          <Trophy className={`h-10 w-10 ${getScoreColor()}`} />
          <p className={`text-3xl font-bold ${getScoreColor()}`}>
            {pct.toFixed(0)}%
          </p>
          <Progress value={pct} className="h-2 w-64" />
          <div className="flex gap-3 text-xs text-muted-foreground">
            <span>
              {attempt.total_score}/{attempt.max_score} điểm
            </span>
            <span>•</span>
            <span>
              {minutes}:{seconds.toString().padStart(2, "0")}
            </span>
          </div>
          <div className="flex gap-2 pt-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => navigate(`/quizzes/${quizId}/take`)}
            >
              <RotateCcw className="h-3.5 w-3.5 mr-1" />
              Làm lại
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Question review */}
      <h3 className="text-sm font-semibold text-muted-foreground">
        Chi tiết câu hỏi
      </h3>

      {quiz.questions.map((q, idx) => {
        const ans = answerMap[q.question_id] || {};
        const correct = ans.is_correct;
        const Icon = correct ? CheckCircle2 : XCircle;

        return (
          <Card
            key={q.question_id}
            className={`border-l-4 ${
              correct
                ? "border-l-green-500"
                : correct === false
                ? "border-l-red-500"
                : "border-l-muted"
            }`}
          >
            <CardHeader className="p-4 pb-2 flex flex-row items-start gap-2">
              <Icon
                className={`h-5 w-5 mt-0.5 shrink-0 ${
                  correct ? "text-green-500" : "text-red-500"
                }`}
              />
              <div className="flex-1 min-w-0">
                <span className="text-xs font-medium text-muted-foreground">
                  Câu {idx + 1}
                </span>
                <Badge variant="outline" className="ml-2 text-xs">
                  {q.type === "multiple_choice"
                    ? "Trắc nghiệm"
                    : q.type === "short_answer"
                    ? "Ngắn"
                    : "Tự luận"}
                </Badge>
                <Badge variant="secondary" className="ml-1 text-xs">
                  {ans.score ?? 0}/{q.points} đ
                </Badge>
              </div>
            </CardHeader>
            <Separator />
            <CardContent className="p-4 pt-3 space-y-2 text-sm">
              <p className="whitespace-pre-line"><MathText text={q.text} /></p>

              {q.type === "multiple_choice" && (
                <div className="space-y-1">
                  {q.options.map((opt, oi) => {
                    const isCorrectOpt = opt === q.correct_answer;
                    const isChosen = opt === ans.answer;
                    return (
                      <div
                        key={oi}
                        className={`p-2 rounded-md text-sm flex items-center gap-2
                          ${isCorrectOpt ? "bg-green-50 dark:bg-green-950 border border-green-200" : ""}
                          ${isChosen && !isCorrectOpt ? "bg-red-50 dark:bg-red-950 border border-red-200" : ""}`}
                      >
                        <span className="font-medium w-5">
                          {String.fromCharCode(65 + oi)}.
                        </span>
                        <MathText text={opt} />
                        {isCorrectOpt && (
                          <CheckCircle2 className="h-3.5 w-3.5 text-green-600 ml-auto shrink-0" />
                        )}
                        {isChosen && !isCorrectOpt && (
                          <XCircle className="h-3.5 w-3.5 text-red-500 ml-auto shrink-0" />
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              {q.type !== "multiple_choice" && (
                <div className="space-y-1.5">
                  <div className="bg-muted p-2 rounded text-xs">
                    <span className="font-medium">Bạn trả lời: </span>
                    <MathText text={ans.answer || "(Bỏ trống)"} />
                  </div>
                  {q.correct_answer && (
                    <div className="bg-green-50 dark:bg-green-950 p-2 rounded text-xs border border-green-200">
                      <span className="font-medium">Đáp án: </span>
                      <MathText text={q.correct_answer} />
                    </div>
                  )}
                </div>
              )}

              {ans.feedback && (
                <div className="bg-blue-50 dark:bg-blue-950 p-2 rounded text-xs border border-blue-200">
                  <span className="font-medium">Nhận xét: </span>
                  <MathText text={ans.feedback} />
                </div>
              )}

              {q.explanation && (
                <div className="text-xs text-muted-foreground italic flex items-start gap-1">
                  <span>💡</span>
                  <MathText text={q.explanation} />
                </div>
              )}
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}