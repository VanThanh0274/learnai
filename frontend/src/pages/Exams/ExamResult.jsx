import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Loader2,
  RotateCcw,
  CheckCircle2,
  XCircle,
  Trophy,
  Download,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Progress } from "@/components/ui/progress";
import { getExamDetail, getAttempts, downloadExamPdf } from "@/api/exams";
import MathText from "@/components/shared/MathText";

const BLOOM_LABELS = {
  remember: "Nhớ",
  understand: "Hiểu",
  apply: "Áp dụng",
  analyze: "Phân tích",
};

export default function ExamResult() {
  const { examId, attemptId } = useParams();
  const navigate = useNavigate();

  const [exam, setExam] = useState(null);
  const [attempt, setAttempt] = useState(null);
  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    Promise.all([getExamDetail(examId), getAttempts(examId)])
      .then(([examData, attempts]) => {
        setExam(examData);
        const found = attempts.find((a) => a.id === attemptId);
        setAttempt(found || attempts[0]);
      })
      .catch(() => navigate("/exams"))
      .finally(() => setLoading(false));
  }, [examId, attemptId, navigate]);

  const handleDownloadPdf = async () => {
    setDownloading(true);
    try {
      const blob = await downloadExamPdf(examId, true);
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${exam.title || "exam"}_answers.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } finally {
      setDownloading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center py-20">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!exam || !attempt) {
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
      <Button variant="ghost" onClick={() => navigate("/exams")}>
        <ArrowLeft className="h-4 w-4 mr-2" />
        Đề thi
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
              onClick={() => navigate(`/exams/${examId}/take`)}
            >
              <RotateCcw className="h-3.5 w-3.5 mr-1" />
              Làm lại
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={handleDownloadPdf}
              disabled={downloading}
            >
              {downloading ? (
                <Loader2 className="h-3.5 w-3.5 mr-1 animate-spin" />
              ) : (
                <Download className="h-3.5 w-3.5 mr-1" />
              )}
              PDF đáp án
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Question review */}
      <h3 className="text-sm font-semibold text-muted-foreground">
        Chi tiết câu hỏi
      </h3>

      {exam.questions.map((q, idx) => {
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
              <div className="flex-1 min-w-0 flex flex-wrap items-center gap-1">
                <span className="text-xs font-medium text-muted-foreground">
                  Câu {idx + 1}
                </span>
                <Badge variant="outline" className="text-xs">
                  {q.type === "multiple_choice"
                    ? "Trắc nghiệm"
                    : q.type === "short_answer"
                    ? "Ngắn"
                    : "Tự luận"}
                </Badge>
                <Badge variant="secondary" className="text-xs">
                  {ans.score ?? 0}/{q.points} đ
                </Badge>
                {q.bloom_level && (
                  <Badge variant="outline" className="text-xs">
                    {BLOOM_LABELS[q.bloom_level] || q.bloom_level}
                  </Badge>
                )}
                {q.topic && (
                  <Badge variant="outline" className="text-xs bg-blue-50 dark:bg-blue-950">
                    {q.topic}
                  </Badge>
                )}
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
