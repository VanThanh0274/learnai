import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  ClipboardList,
  Trash2,
  Loader2,
  Plus,
  Trophy,
  FileText,
  GraduationCap,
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
import { getQuizzes, deleteQuiz } from "@/api/quizzes";
import { getDocuments } from "@/api/documents";
import { getLearningPaths } from "@/api/learningPaths";

export default function QuizList() {
  const navigate = useNavigate();
  const [quizzes, setQuizzes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showNewDialog, setShowNewDialog] = useState(false);
  const [documents, setDocuments] = useState([]);
  const [docsLoading, setDocsLoading] = useState(false);
  const [deleting, setDeleting] = useState(null);

  const loadQuizzes = async () => {
    try {
      const data = await getQuizzes();
      setQuizzes(data);
    } catch {
      toast.error("Tải danh sách đề thất bại");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadQuizzes();
  }, []);

  const handleNew = async () => {
    setShowNewDialog(true);
    setDocsLoading(true);
    try {
      const docs = await getDocuments();
      setDocuments(docs.filter((d) => d.status === "ready"));
    } catch {
      toast.error("Tải tài liệu thất bại");
    } finally {
      setDocsLoading(false);
    }
  };

  const handleSelectDoc = (docId) => {
    setShowNewDialog(false);
    navigate(`/quizzes/create/${docId}`);
  };

  const handleDelete = async (e, quizId) => {
    e.stopPropagation();
    if (!confirm("Xóa đề ôn tập này?")) return;
    setDeleting(quizId);
    try {
      await deleteQuiz(quizId);
      setQuizzes((prev) => prev.filter((q) => q.id !== quizId));
      toast.success("Đã xóa đề");
    } catch {
      toast.error("Xóa thất bại");
    } finally {
      setDeleting(null);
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
        <h1 className="text-xl font-bold">Đề ôn tập</h1>
        <Button onClick={handleNew}>
          <Plus className="h-4 w-4 mr-2" />
          Tạo đề
        </Button>
      </div>

      {quizzes.filter((q) => q.total_questions > 0).length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-muted-foreground">
            <ClipboardList className="h-12 w-12 mx-auto mb-3 opacity-40" />
            <p>Chưa có đề ôn tập nào.</p>
            <Button
              variant="outline"
              className="mt-4"
              onClick={handleNew}
            >
              <Plus className="h-4 w-4 mr-2" />
              Tạo đề đầu tiên
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {quizzes.filter((q) => q.total_questions > 0).map((q, i) => (
            <motion.div
              key={q.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
            >
              <Card className="hover:shadow-md transition-shadow">
                <CardHeader className="p-4 pb-2">
                  <div className="flex items-start justify-between gap-2">
                    <CardTitle className="text-sm line-clamp-2">
                      {q.title}
                    </CardTitle>
                    <Badge variant="outline" className="shrink-0 text-[10px]">
                      {q.source_type === "learning_path" ? (
                        <GraduationCap className="h-3 w-3 mr-1" />
                      ) : (
                        <FileText className="h-3 w-3 mr-1" />
                      )}
                      {q.source_type === "learning_path" ? "Khóa học" : "Tài liệu"}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className="p-4 pt-2 space-y-3">
                  <div className="flex items-center gap-3 text-xs text-muted-foreground">
                    <span>{q.total_questions} câu</span>
                    {q.attempt_count > 0 && (
                      <span>{q.attempt_count} lần làm</span>
                    )}
                    {q.best_score !== null && q.best_score !== undefined && (
                      <Badge
                        variant="secondary"
                        className="text-[10px] px-1.5"
                      >
                        <Trophy className="h-3 w-3 mr-0.5" />
                        {q.best_score.toFixed(0)}%
                      </Badge>
                    )}
                  </div>

                  <div className="flex gap-1.5">
                    {q.total_questions > 0 && (
                      <Button
                        size="sm"
                        variant="default"
                        className="flex-1"
                        onClick={(e) => {
                          e.stopPropagation();
                          navigate(`/quizzes/${q.id}/take`);
                        }}
                      >
                        Làm bài
                      </Button>
                    )}
                    {q.total_questions === 0 && (
                      <Button
                        size="sm"
                        variant="outline"
                        className="flex-1"
                        onClick={() => navigate(`/quizzes/${q.id}`)}
                      >
                        Xem
                      </Button>
                    )}
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={(e) => handleDelete(e, q.id)}
                      disabled={deleting === q.id}
                    >
                      {deleting === q.id ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Trash2 className="h-3.5 w-3.5 text-destructive" />
                      )}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>
      )}

      <Dialog open={showNewDialog} onOpenChange={setShowNewDialog}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Chọn tài liệu</DialogTitle>
          </DialogHeader>
          {docsLoading ? (
            <div className="flex justify-center py-8">
              <Loader2 className="h-6 w-6 animate-spin text-primary" />
            </div>
          ) : documents.length === 0 ? (
            <p className="text-sm text-center text-muted-foreground py-4">
              Chưa có tài liệu nào sẵn sàng.
            </p>
          ) : (
            <div className="space-y-2 max-h-80 overflow-y-auto">
              {documents.map((doc) => (
                <Card
                  key={doc.id}
                  className="cursor-pointer hover:bg-muted/50 transition-colors"
                  onClick={() => handleSelectDoc(doc.id)}
                >
                  <CardContent className="p-3 flex items-center gap-3">
                    <ClipboardList className="h-5 w-5 text-primary shrink-0" />
                    <div className="min-w-0">
                      <p className="text-sm font-medium truncate">
                        {doc.title}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {doc.file_name}
                      </p>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
