import { useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Loader2,
  Plus,
  Trash2,
  Check,
  ClipboardList,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { toast } from "sonner";
import { motion, AnimatePresence } from "framer-motion";
import {
  generateQuizOutline,
  updateQuizOutline,
  generateQuizQuestions,
} from "@/api/quizzes";

const STATES = {
  INITIAL: "initial",
  OUTLINE_LOADING: "outline_loading",
  OUTLINE_REVIEW: "outline_review",
  GENERATING: "generating",
  DONE: "done",
};

export default function QuizCreate() {
  const { docId } = useParams();
  const navigate = useNavigate();
  const [state, setState] = useState(STATES.INITIAL);
  const [quiz, setQuiz] = useState(null);
  const [outline, setOutline] = useState([]);

  const handleGenerateOutline = async () => {
    setState(STATES.OUTLINE_LOADING);
    try {
      const result = await generateQuizOutline(docId);
      setQuiz(result);
      setOutline(result.outline_data || []);
      setState(STATES.OUTLINE_REVIEW);
    } catch (err) {
      toast.error(err.response?.data?.detail || "Tạo dàn ý thất bại");
      setState(STATES.INITIAL);
    }
  };

  const updateSection = (idx, updates) => {
    setOutline((prev) =>
      prev.map((s, i) => (i === idx ? { ...s, ...updates } : s))
    );
  };

  const removeSection = (idx) => {
    setOutline((prev) => prev.filter((_, i) => i !== idx));
  };

  const addSection = () => {
    setOutline((prev) => [
      ...prev,
      { topic: "Chủ đề mới", mc_count: 3, short_count: 1, essay_count: 0, confirmed: false },
    ]);
  };

  const totalQuestions = outline.reduce(
    (a, s) => a + (s.mc_count || 0) + (s.short_count || 0) + (s.essay_count || 0),
    0
  );

  const handleConfirmAndGenerate = async () => {
    setState(STATES.GENERATING);
    try {
      const confirmed = outline.map((s) => ({ ...s, confirmed: true }));
      await updateQuizOutline(quiz.id, confirmed);
      const result = await generateQuizQuestions(quiz.id);
      setQuiz(result);
      setState(STATES.DONE);
      toast.success(`Đã tạo ${result.total_questions} câu hỏi!`);
    } catch (err) {
      toast.error(err.response?.data?.detail || "Tạo đề thất bại");
      setState(STATES.OUTLINE_REVIEW);
    }
  };

  return (
    <div className="max-w-3xl space-y-6">
      <div className="flex items-center justify-between">
        <Button variant="ghost" onClick={() => navigate("/quizzes")}>
          <ArrowLeft className="h-4 w-4 mr-2" />
          Đề ôn tập
        </Button>
      </div>

      {state === STATES.INITIAL && (
        <Card>
          <CardContent className="flex flex-col items-center py-12">
            <ClipboardList className="h-12 w-12 text-primary mb-4" />
            <h3 className="text-lg font-semibold mb-2">Tạo đề ôn tập</h3>
            <p className="text-sm text-muted-foreground mb-6 text-center max-w-md">
              AI sẽ phân tích tài liệu và đề xuất các chủ đề với số lượng câu
              hỏi cho mỗi loại. Bạn có thể chỉnh sửa trước khi tạo đề.
            </p>
            <Button onClick={handleGenerateOutline}>
              <ClipboardList className="h-4 w-4 mr-2" />
              Phân tích tài liệu
            </Button>
          </CardContent>
        </Card>
      )}

      {state === STATES.OUTLINE_LOADING && (
        <Card>
          <CardContent className="flex flex-col items-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-primary mb-4" />
            <p className="text-sm text-muted-foreground">
              Đang phân tích tài liệu...
            </p>
          </CardContent>
        </Card>
      )}

      {state === STATES.OUTLINE_REVIEW && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">
              Cấu hình đề — Chỉnh sửa & xác nhận
            </CardTitle>
          </CardHeader>
          <Separator />
          <CardContent className="pt-4 space-y-3">
            <AnimatePresence mode="popLayout">
              {outline.map((section, idx) => (
                <motion.div
                  key={idx}
                  layout
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                >
                  <Card>
                    <CardContent className="p-4 space-y-3">
                      <div className="flex items-center gap-3">
                        <Badge variant="outline" className="shrink-0">
                          {idx + 1}
                        </Badge>
                        <Input
                          value={section.topic}
                          onChange={(e) =>
                            updateSection(idx, { topic: e.target.value })
                          }
                          className="font-medium flex-1"
                          placeholder="Tên chủ đề"
                        />
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7 text-muted-foreground hover:text-destructive shrink-0"
                          onClick={() => removeSection(idx)}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                      <div className="flex items-center gap-4 text-sm">
                        <div className="flex items-center gap-1.5">
                          <span className="text-muted-foreground">Trắc nghiệm:</span>
                          <Input
                            type="number"
                            min={0}
                            max={20}
                            value={section.mc_count}
                            onChange={(e) =>
                              updateSection(idx, { mc_count: parseInt(e.target.value) || 0 })
                            }
                            className="w-14 h-8 text-center"
                          />
                        </div>
                        <div className="flex items-center gap-1.5">
                          <span className="text-muted-foreground">Ngắn:</span>
                          <Input
                            type="number"
                            min={0}
                            max={10}
                            value={section.short_count}
                            onChange={(e) =>
                              updateSection(idx, { short_count: parseInt(e.target.value) || 0 })
                            }
                            className="w-14 h-8 text-center"
                          />
                        </div>
                        <div className="flex items-center gap-1.5">
                          <span className="text-muted-foreground">Tự luận:</span>
                          <Input
                            type="number"
                            min={0}
                            max={5}
                            value={section.essay_count}
                            onChange={(e) =>
                              updateSection(idx, { essay_count: parseInt(e.target.value) || 0 })
                            }
                            className="w-14 h-8 text-center"
                          />
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              ))}
            </AnimatePresence>

            <div className="flex gap-3 pt-2">
              <Button variant="outline" onClick={addSection} className="flex-1">
                <Plus className="h-4 w-4 mr-2" />
                Thêm chủ đề
              </Button>
              <Button onClick={handleConfirmAndGenerate} className="flex-1">
                <Check className="h-4 w-4 mr-2" />
                Tạo {totalQuestions} câu hỏi
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {state === STATES.GENERATING && (
        <Card>
          <CardContent className="flex flex-col items-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-primary mb-4" />
            <p className="text-sm text-muted-foreground">
              Đang tạo câu hỏi...
            </p>
          </CardContent>
        </Card>
      )}

      {state === STATES.DONE && quiz && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">
              ✓ Đã tạo {quiz.total_questions} câu hỏi
            </CardTitle>
          </CardHeader>
          <Separator />
          <CardContent className="pt-4">
            <div className="flex gap-2 mb-4 flex-wrap">
              {(() => {
                const mc = quiz.questions.filter(
                  (q) => q.type === "multiple_choice"
                ).length;
                const short = quiz.questions.filter(
                  (q) => q.type === "short_answer"
                ).length;
                const essay = quiz.questions.filter(
                  (q) => q.type === "essay"
                ).length;
                return (
                  <>
                    {mc > 0 && <Badge variant="outline">{mc} trắc nghiệm</Badge>}
                    {short > 0 && <Badge variant="outline">{short} trả lời ngắn</Badge>}
                    {essay > 0 && <Badge variant="outline">{essay} tự luận</Badge>}
                  </>
                );
              })()}
            </div>
            <div className="flex gap-3">
              <Button
                variant="outline"
                onClick={() => navigate("/quizzes")}
                className="flex-1"
              >
                Về danh sách
              </Button>
              <Button
                onClick={() => navigate(`/quizzes/${quiz.id}/take`)}
                className="flex-1"
              >
                Làm bài ngay
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}