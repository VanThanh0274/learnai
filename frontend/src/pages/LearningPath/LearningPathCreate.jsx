import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Loader2,
  Plus,
  Trash2,
  Check,
  GraduationCap,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { toast } from "sonner";
import { motion, AnimatePresence } from "framer-motion";
import {
  generatePathOutline,
  updatePathOutline,
  generatePath,
} from "@/api/learningPaths";

const STATES = {
  INITIAL: "initial",
  OUTLINE_LOADING: "outline_loading",
  OUTLINE_REVIEW: "outline_review",
  GENERATING: "generating",
  DONE: "done",
};

export default function LearningPathCreate() {
  const location = useLocation();
  const navigate = useNavigate();
  const { name, description, document_id } = location.state || {};
  const [state, setState] = useState(STATES.INITIAL);
  const [pathData, setPathData] = useState(null);
  const [outline, setOutline] = useState([]);

  const handleGenerateOutline = async () => {
    if (!name || !description) {
      toast.error("Thiếu thông tin khóa học");
      navigate("/learning-paths");
      return;
    }
    setState(STATES.OUTLINE_LOADING);
    try {
      const body = { name, description };
      if (document_id) body.document_id = document_id;
      const result = await generatePathOutline(body);
      setPathData(result);
      setOutline(result.outline_data || []);
      setState(STATES.OUTLINE_REVIEW);
    } catch (err) {
      toast.error(err.response?.data?.detail || "Tạo dàn ý thất bại");
      setState(STATES.INITIAL);
    }
  };

  const updatePhase = (pi, updates) => {
    setOutline((prev) =>
      prev.map((p, i) => (i === pi ? { ...p, ...updates } : p))
    );
  };

  const removePhase = (pi) => {
    setOutline((prev) => prev.filter((_, i) => i !== pi));
  };

  const addPhase = () => {
    setOutline((prev) => [
      ...prev,
      {
        title: "Giai đoạn mới",
        lessons: [
          { title: "Bài học lý thuyết", type: "theory" },
          { title: "Bài tập", type: "exercise" },
        ],
        confirmed: false,
      },
    ]);
  };

  const updateLesson = (pi, li, updates) => {
    setOutline((prev) =>
      prev.map((p, i) =>
        i === pi
          ? {
              ...p,
              lessons: p.lessons.map((l, j) =>
                j === li ? { ...l, ...updates } : l
              ),
            }
          : p
      )
    );
  };

  const removeLesson = (pi, li) => {
    setOutline((prev) =>
      prev.map((p, i) =>
        i === pi
          ? { ...p, lessons: p.lessons.filter((_, j) => j !== li) }
          : p
      )
    );
  };

  const addLesson = (pi) => {
    setOutline((prev) =>
      prev.map((p, i) =>
        i === pi
          ? {
              ...p,
              lessons: [
                ...p.lessons,
                { title: "Bài học mới", type: "theory" },
              ],
            }
          : p
      )
    );
  };

  const totalLessons = outline.reduce((a, p) => a + p.lessons.length, 0);

  const handleConfirmAndGenerate = async () => {
    setState(STATES.GENERATING);
    try {
      const confirmed = outline.map((p) => ({ ...p, confirmed: true }));
      await updatePathOutline(pathData.id, confirmed);
      const result = await generatePath(pathData.id);
      setPathData(result);
      setState(STATES.DONE);
      toast.success("Đã tạo lộ trình học tập!");
    } catch (err) {
      toast.error(err.response?.data?.detail || "Tạo lộ trình thất bại");
      setState(STATES.OUTLINE_REVIEW);
    }
  };

  return (
    <div className="max-w-3xl space-y-6">
      <Button variant="ghost" onClick={() => navigate("/learning-paths")}>
        <ArrowLeft className="h-4 w-4 mr-2" />
        Lộ trình học tập
      </Button>

      {state === STATES.INITIAL && (
        <Card>
          <CardContent className="flex flex-col items-center py-12">
            <GraduationCap className="h-12 w-12 text-primary mb-4" />
            <h3 className="text-lg font-semibold mb-2">Tạo lộ trình học</h3>
            <p className="text-sm text-muted-foreground mb-6 text-center max-w-md">
              AI sẽ phân tích thông tin khóa học và đề xuất các giai đoạn học
              với bài lý thuyết và bài tập. Bạn có thể chỉnh sửa trước khi tạo.
            </p>
            <Button onClick={handleGenerateOutline}>
              <GraduationCap className="h-4 w-4 mr-2" />
              Phân tích & Tạo dàn ý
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
        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">
                Cấu hình lộ trình — {outline.length} giai đoạn, {totalLessons} bài học
              </CardTitle>
            </CardHeader>
          </Card>

          <AnimatePresence mode="popLayout">
            {outline.map((phase, pi) => (
              <motion.div
                key={pi}
                layout
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
              >
                <Card>
                  <CardContent className="p-4 space-y-3">
                    {/* Phase header */}
                    <div className="flex items-center gap-3">
                      <Badge className="shrink-0">GĐ {pi + 1}</Badge>
                      <Input
                        value={phase.title}
                        onChange={(e) =>
                          updatePhase(pi, { title: e.target.value })
                        }
                        className="font-medium flex-1"
                        placeholder="Tên giai đoạn"
                      />
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7 text-muted-foreground hover:text-destructive shrink-0"
                        onClick={() => removePhase(pi)}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>

                    <Separator />

                    {/* Lessons */}
                    <div className="space-y-2 ml-4">
                      {phase.lessons.map((lesson, li) => (
                        <div
                          key={li}
                          className="flex items-center gap-2 text-sm"
                        >
                          <Input
                            value={lesson.title}
                            onChange={(e) =>
                              updateLesson(pi, li, { title: e.target.value })
                            }
                            className="h-8 text-sm flex-1"
                            placeholder="Tên bài học"
                          />
                          <select
                            value={lesson.type}
                            onChange={(e) =>
                              updateLesson(pi, li, { type: e.target.value })
                            }
                            className="h-8 rounded-md border px-2 text-xs bg-background"
                          >
                            <option value="theory">Lý thuyết</option>
                            <option value="exercise">Bài tập</option>
                          </select>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-6 w-6 shrink-0 text-muted-foreground hover:text-destructive"
                            onClick={() => removeLesson(pi, li)}
                          >
                            <Trash2 className="h-3 w-3" />
                          </Button>
                        </div>
                      ))}
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-xs"
                        onClick={() => addLesson(pi)}
                      >
                        <Plus className="h-3 w-3 mr-1" />
                        Thêm bài học
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </AnimatePresence>

          <div className="flex gap-3">
            <Button variant="outline" onClick={addPhase} className="flex-1">
              <Plus className="h-4 w-4 mr-2" />
              Thêm giai đoạn
            </Button>
            <Button onClick={handleConfirmAndGenerate} className="flex-1">
              <Check className="h-4 w-4 mr-2" />
              Tạo lộ trình ({totalLessons} bài)
            </Button>
          </div>
        </div>
      )}

      {state === STATES.GENERATING && (
        <Card>
          <CardContent className="flex flex-col items-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-primary mb-4" />
            <p className="text-sm text-muted-foreground">
              Đang tạo lộ trình...
            </p>
          </CardContent>
        </Card>
      )}

      {state === STATES.DONE && pathData && (
        <Card>
          <CardContent className="flex flex-col items-center py-8">
            <GraduationCap className="h-10 w-10 text-primary mb-3" />
            <h3 className="text-base font-semibold mb-1">
              Đã tạo lộ trình học tập!
            </h3>
            <p className="text-sm text-muted-foreground mb-4">
              {pathData.phases.length} giai đoạn •{" "}
              {pathData.phases.reduce((a, p) => a + p.lessons.length, 0)} bài học
            </p>
            <div className="flex gap-3">
              <Button
                variant="outline"
                onClick={() => navigate("/learning-paths")}
              >
                Về danh sách
              </Button>
              <Button
                onClick={() => navigate(`/learning-paths/${pathData.id}`)}
              >
                Bắt đầu học
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}