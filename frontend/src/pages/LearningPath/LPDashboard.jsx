import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Loader2,
  Play,
  CheckCircle2,
  Lock,
  Circle,
  Clock,
  Trophy,
  ClipboardList,
  Layers,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Progress } from "@/components/ui/progress";
import { toast } from "sonner";
import { motion } from "framer-motion";
import { getLearningPath } from "@/api/learningPaths";
import { getExams, createBlueprint, updateBlueprint, generateExam } from "@/api/exams";
import ProgressRing from "@/components/shared/ProgressRing";

export default function LPDashboard() {
  const { pathId } = useParams();
  const navigate = useNavigate();
  const [path, setPath] = useState(null);
  const [loading, setLoading] = useState(true);
  const [reviewExams, setReviewExams] = useState([]);
  const [reviewLoading, setReviewLoading] = useState(false);
  const [creatingReview, setCreatingReview] = useState(false);

  const loadReviewExams = async () => {
    setReviewLoading(true);
    try {
      const exams = await getExams({ learning_path_id: pathId });
      setReviewExams(exams);
    } catch { /* ignore */ }
    finally { setReviewLoading(false); }
  };

  useEffect(() => {
    getLearningPath(pathId)
      .then(setPath)
      .catch(() => {
        toast.error("Không tải được lộ trình");
        navigate("/learning-paths");
      })
      .finally(() => setLoading(false));
    loadReviewExams();
  }, [pathId, navigate]);

  if (loading) {
    return (
      <div className="flex justify-center py-20">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!path) return null;

  const { progress, phases } = path;
  const totalLessons = phases.reduce((a, p) => a + p.lessons.length, 0);

  // Find next uncompleted lesson
  let nextLesson = null;
  for (const phase of phases) {
    for (const lesson of phase.lessons) {
      if (!lesson.completed) {
        nextLesson = lesson;
        break;
      }
    }
    if (nextLesson) break;
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <Button variant="ghost" onClick={() => navigate("/learning-paths")}>
        <ArrowLeft className="h-4 w-4 mr-2" />
        Lộ trình học tập
      </Button>

      {/* Progress overview */}
      <Card>
        <CardContent className="py-6 flex flex-col md:flex-row items-center gap-6">
          <ProgressRing
            percent={progress.overall_percent}
            size={140}
            strokeWidth={10}
            fontSize="text-lg"
          />
          <div className="flex-1 space-y-2 text-center md:text-left">
            <h2 className="text-lg font-semibold">{path.title}</h2>
            <div className="flex flex-wrap gap-3 justify-center md:justify-start text-sm text-muted-foreground">
              <span className="flex items-center gap-1">
                <CheckCircle2 className="h-3.5 w-3.5 text-green-500" />
                {progress.completed_lessons}/{progress.total_lessons} bài
              </span>
              <span className="flex items-center gap-1">
                <Clock className="h-3.5 w-3.5" />
                {progress.total_study_time_minutes} phút
              </span>
              <span className="flex items-center gap-1">
                <Trophy className="h-3.5 w-3.5 text-yellow-500" />
                {progress.overall_percent.toFixed(0)}%
              </span>
            </div>
            {nextLesson && (
              <Button
                size="sm"
                className="mt-2"
                onClick={() =>
                  navigate(
                    `/learning-paths/${pathId}/study/${nextLesson.lesson_id}`
                  )
                }
              >
                <Play className="h-3.5 w-3.5 mr-1" />
                {progress.completed_lessons === 0
                  ? "Bắt đầu học"
                  : "Tiếp tục học"}
              </Button>
            )}
            {!nextLesson && progress.overall_percent >= 100 && (
              <Badge
                variant="outline"
                className="mt-2 text-green-600 border-green-300"
              >
                <Trophy className="h-3 w-3 mr-1" />
                Hoàn thành!
              </Badge>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Phase timeline */}
      {phases.map((phase, pi) => {
        const completedInPhase = phase.lessons.filter(
          (l) => l.completed
        ).length;
        const phasePercent =
          phase.lessons.length > 0
            ? (completedInPhase / phase.lessons.length) * 100
            : 0;

        return (
          <motion.div
            key={phase.phase_id}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: pi * 0.08 }}
          >
            <Card>
              <CardHeader className="p-4 pb-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Badge
                      variant={phasePercent >= 100 ? "default" : "outline"}
                    >
                      GĐ {pi + 1}
                    </Badge>
                    <CardTitle className="text-sm">{phase.title}</CardTitle>
                  </div>
                  <span className="text-xs text-muted-foreground">
                    {completedInPhase}/{phase.lessons.length}
                  </span>
                </div>
                <Progress value={phasePercent} className="h-1 mt-2" />
              </CardHeader>
              <Separator />
              <CardContent className="p-4 pt-2">
                <div className="space-y-1.5">
                  {phase.lessons.map((lesson, li) => {
                    // Determine if lesson is locked (previous lesson not done)
                    const prevLesson = li > 0 ? phase.lessons[li - 1] : null;
                    const prevPhaseLastLesson =
                      pi > 0 && li === 0
                        ? phases[pi - 1].lessons[
                            phases[pi - 1].lessons.length - 1
                          ]
                        : null;
                    const isLocked =
                      !lesson.completed &&
                      ((prevLesson && !prevLesson.completed) ||
                        (prevPhaseLastLesson &&
                          !prevPhaseLastLesson.completed));

                    return (
                      <button
                        key={lesson.lesson_id}
                        disabled={isLocked}
                        onClick={() =>
                          navigate(
                            `/learning-paths/${pathId}/study/${lesson.lesson_id}`
                          )
                        }
                        className={`w-full flex items-center gap-3 p-2.5 rounded-lg text-sm transition-colors text-left
                          ${
                            lesson.completed
                              ? "bg-green-50 dark:bg-green-950/30"
                              : isLocked
                              ? "opacity-50 cursor-not-allowed"
                              : "hover:bg-muted cursor-pointer"
                          }`}
                      >
                        {lesson.completed ? (
                          <CheckCircle2 className="h-4 w-4 text-green-500 shrink-0" />
                        ) : isLocked ? (
                          <Lock className="h-4 w-4 text-muted-foreground shrink-0" />
                        ) : (
                          <Circle className="h-4 w-4 text-primary shrink-0" />
                        )}

                        <span className="flex-1 min-w-0 truncate">
                          {lesson.title}
                        </span>

                        <div className="flex items-center gap-1.5 shrink-0">
                          {lesson.score !== null &&
                            lesson.score !== undefined && (
                              <Badge
                                variant="secondary"
                                className="text-[10px] px-1.5"
                              >
                                {lesson.score.toFixed(0)}%
                              </Badge>
                            )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </CardContent>
            </Card>
          </motion.div>
        );
      })}

      {/* ─── Ôn tập section ─── */}
      <Card className="border-dashed border-2 border-primary/30">
        <CardContent className="py-6 space-y-4">
          <div className="flex flex-col items-center text-center gap-2">
            <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center">
              <ClipboardList className="h-6 w-6 text-primary" />
            </div>
            <h3 className="text-sm font-semibold">Ôn tập khóa học</h3>
            <p className="text-xs text-muted-foreground">
              Tạo flashcard hoặc đề kiểm tra để ôn tập toàn bộ nội dung khóa học
            </p>
          </div>

          {/* Existing review exams */}
          {reviewLoading ? (
            <div className="flex justify-center py-2">
              <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
            </div>
          ) : reviewExams.length > 0 ? (
            <div className="space-y-2">
              {reviewExams.map((exam) => (
                <div
                  key={exam.id}
                  className="flex items-center justify-between p-3 rounded-lg border bg-muted/30 hover:bg-muted/50 transition-colors"
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium truncate">{exam.title}</p>
                    <div className="flex gap-2 mt-1">
                      <Badge variant="outline" className="text-[10px]">
                        {exam.total_questions} câu
                      </Badge>
                      {exam.best_score != null && (
                        <Badge variant="secondary" className="text-[10px]">
                          Điểm cao nhất: {exam.best_score.toFixed(0)}%
                        </Badge>
                      )}
                      {exam.attempt_count > 0 && (
                        <Badge variant="secondary" className="text-[10px]">
                          {exam.attempt_count} lần làm
                        </Badge>
                      )}
                    </div>
                  </div>
                  <div className="flex gap-2 shrink-0">
                    {exam.total_questions > 0 ? (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => navigate(`/exams/${exam.id}`)}
                      >
                        {exam.attempt_count > 0 ? "Làm lại" : "Làm bài"}
                      </Button>
                    ) : (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => navigate(`/exams/${exam.id}`)}
                      >
                        Tiếp tục tạo
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          ) : null}

          {/* Action buttons */}
          <div className="flex gap-3 justify-center">
            <Button
              size="sm"
              variant="outline"
              onClick={() =>
                navigate("/flashcards/create/from-course", {
                  state: { learning_path_id: pathId },
                })
              }
            >
              <Layers className="h-4 w-4 mr-1" />
              Tạo Flashcard
            </Button>
            <Button
              size="sm"
              variant="outline"
              disabled={creatingReview}
              onClick={async () => {
                setCreatingReview(true);
                try {
                  const exam = await createBlueprint({
                    learning_path_id: pathId,
                    title: `Ôn tập: ${path.title}`,
                  });
                  await generateExam(exam.id);
                  toast.success("Đã tạo đề ôn tập!");
                  loadReviewExams();
                } catch (err) {
                  toast.error(err.response?.data?.detail || "Tạo đề thất bại");
                } finally {
                  setCreatingReview(false);
                }
              }}
            >
              {creatingReview ? (
                <Loader2 className="h-4 w-4 mr-1 animate-spin" />
              ) : (
                <ClipboardList className="h-4 w-4 mr-1" />
              )}
              Tạo đề ôn tập
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}