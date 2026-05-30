import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  Plus,
  Loader2,
  FileText,
  PenLine,
  ClipboardList,
  Trash2,
  Download,
  Trophy,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { toast } from "sonner";
import { motion } from "framer-motion";
import { getExams, deleteExam, downloadExamPdf } from "@/api/exams";
import { GraduationCap } from "lucide-react";

export default function ExamList() {
  const navigate = useNavigate();
  const [exams, setExams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const load = () => {
    setLoading(true);
    getExams()
      .then(setExams)
      .catch(() => toast.error("Không tải được danh sách đề"))
      .finally(() => setLoading(false));
  };

  useEffect(load, []);

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteExam(deleteTarget);
      setExams((prev) => prev.filter((e) => e.id !== deleteTarget));
      toast.success("Đã xóa đề");
    } catch {
      toast.error("Xóa thất bại");
    } finally {
      setDeleting(false);
      setDeleteTarget(null);
    }
  };

  const handleDownloadPdf = async (examId, title) => {
    try {
      const blob = await downloadExamPdf(examId, false);
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${title}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      toast.error("Tải PDF thất bại");
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center py-20">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold">Đề kiểm tra</h1>
        <Button onClick={() => navigate("/exams/create")}>
          <Plus className="h-4 w-4 mr-2" />
          Tạo đề
        </Button>
      </div>

      {exams.filter((e) => e.total_questions > 0).length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-muted-foreground">
            <ClipboardList className="h-12 w-12 mx-auto mb-3 opacity-40" />
            <p>Chưa có đề kiểm tra nào.</p>
            <Button
              variant="outline"
              className="mt-4"
              onClick={() => navigate("/exams/create")}
            >
              <Plus className="h-4 w-4 mr-2" />
              Tạo đề đầu tiên
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {exams.filter((e) => e.total_questions > 0).map((exam, i) => (
            <motion.div
              key={exam.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
            >
              <Card className="hover:shadow-md transition-shadow">
                <CardHeader className="p-4 pb-2">
                  <div className="flex items-start justify-between gap-2">
                    <CardTitle className="text-sm line-clamp-2">
                      {exam.title}
                    </CardTitle>
                    <Badge variant="outline" className="shrink-0 text-[10px]">
                      {exam.source_type === "document" ? (
                        <FileText className="h-3 w-3 mr-1" />
                      ) : exam.source_type === "learning_path" ? (
                        <GraduationCap className="h-3 w-3 mr-1" />
                      ) : (
                        <PenLine className="h-3 w-3 mr-1" />
                      )}
                      {exam.source_type === "document"
                        ? "Tài liệu"
                        : exam.source_type === "learning_path"
                        ? "Khóa học"
                        : "Mô tả"}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className="p-4 pt-2 space-y-3">
                  <div className="flex items-center gap-3 text-xs text-muted-foreground">
                    <span>{exam.total_questions} câu</span>
                    {exam.attempt_count > 0 && (
                      <span>{exam.attempt_count} lần làm</span>
                    )}
                    {exam.best_score !== null && exam.best_score !== undefined && (
                      <Badge
                        variant="secondary"
                        className="text-[10px] px-1.5"
                      >
                        <Trophy className="h-3 w-3 mr-0.5" />
                        {exam.best_score.toFixed(0)}%
                      </Badge>
                    )}
                  </div>

                  <div className="flex gap-1.5">
                    {exam.total_questions > 0 && (
                      <>
                        <Button
                          size="sm"
                          variant="default"
                          className="flex-1"
                          onClick={() => navigate(`/exams/${exam.id}/take`)}
                        >
                          Làm bài
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() =>
                            handleDownloadPdf(exam.id, exam.title)
                          }
                        >
                          <Download className="h-3.5 w-3.5" />
                        </Button>
                      </>
                    )}
                    {exam.total_questions === 0 && (
                      <Button
                        size="sm"
                        variant="outline"
                        className="flex-1"
                        onClick={() => navigate(`/exams/${exam.id}`)}
                      >
                        Xem
                      </Button>
                    )}
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => setDeleteTarget(exam.id)}
                    >
                      <Trash2 className="h-3.5 w-3.5 text-destructive" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>
      )}

      {/* Delete confirm */}
      <Dialog
        open={!!deleteTarget}
        onOpenChange={() => setDeleteTarget(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Xóa đề kiểm tra?</DialogTitle>
            <DialogDescription>
              Đề kiểm tra và tất cả bài làm sẽ bị xóa vĩnh viễn.
            </DialogDescription>
          </DialogHeader>
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setDeleteTarget(null)}>
              Hủy
            </Button>
            <Button
              variant="destructive"
              onClick={handleDelete}
              disabled={deleting}
            >
              {deleting && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              Xóa
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
