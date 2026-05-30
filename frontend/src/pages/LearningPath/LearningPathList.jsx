import { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import {
  Loader2,
  Plus,
  Trash2,
  BookOpen,
  Clock,
  GraduationCap,
  ChevronRight,
  FileText,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { toast } from "sonner";
import { motion } from "framer-motion";
import { getLearningPaths, deleteLearningPath } from "@/api/learningPaths";
import { getDocuments } from "@/api/documents";

export default function LearningPathList() {
  const navigate = useNavigate();
  const location = useLocation();
  const [paths, setPaths] = useState([]);
  const [loading, setLoading] = useState(true);
  const [createOpen, setCreateOpen] = useState(false);
  const [courseName, setCourseName] = useState("");
  const [courseDesc, setCourseDesc] = useState("");
  const [selectedDoc, setSelectedDoc] = useState(null);
  const [documents, setDocuments] = useState([]);
  const [loadingDocs, setLoadingDocs] = useState(false);
  const [docPickerOpen, setDocPickerOpen] = useState(false);

  const load = async () => {
    try {
      setPaths(await getLearningPaths());
    } catch {
      toast.error("Không tải được danh sách");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  // Handle pre-selected document from navigation state
  useEffect(() => {
    if (location.state?.openCreateWithDoc) {
      const { id, title } = location.state.openCreateWithDoc;
      setSelectedDoc({ id, title });
      setCreateOpen(true);
      // Clear the state to avoid re-opening on refresh
      navigate(location.pathname, { replace: true, state: {} });
    }
  }, [location.state, navigate, location.pathname]);

  const openCreate = () => {
    setCourseName("");
    setCourseDesc("");
    setSelectedDoc(null);
    setCreateOpen(true);
  };

  const loadDocs = async () => {
    setDocPickerOpen(true);
    setLoadingDocs(true);
    try {
      const docs = await getDocuments();
      setDocuments(docs.filter((d) => d.status === "ready"));
    } catch {
      toast.error("Không tải được tài liệu");
    } finally {
      setLoadingDocs(false);
    }
  };

  const handleCreate = () => {
    if (!courseName.trim()) {
      toast.error("Nhập tên khóa học");
      return;
    }
    if (!courseDesc.trim()) {
      toast.error("Nhập mô tả khóa học");
      return;
    }
    setCreateOpen(false);
    navigate("/learning-paths/create", {
      state: {
        name: courseName.trim(),
        description: courseDesc.trim(),
        document_id: selectedDoc?.id || null,
      },
    });
  };

  const handleDelete = async (id) => {
    try {
      await deleteLearningPath(id);
      setPaths((prev) => prev.filter((p) => p.id !== id));
      toast.success("Đã xóa lộ trình");
    } catch {
      toast.error("Xóa thất bại");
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
        <h2 className="text-lg font-semibold">Lộ trình học tập</h2>
        <Button onClick={openCreate}>
          <Plus className="h-4 w-4 mr-2" />
          Tạo mới
        </Button>
      </div>

      {paths.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center py-12">
            <GraduationCap className="h-12 w-12 text-primary/40 mb-4" />
            <h3 className="text-base font-medium mb-1">Chưa có lộ trình</h3>
            <p className="text-sm text-muted-foreground mb-4">
              Tạo lộ trình học từ tài liệu để bắt đầu học có hệ thống
            </p>
            <Button onClick={openCreate}>
              <Plus className="h-4 w-4 mr-2" />
              Tạo lộ trình
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {paths.map((path, idx) => (
            <motion.div
              key={path.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.05 }}
            >
              <Card className="group hover:shadow-md transition-shadow cursor-pointer">
                <CardHeader
                  className="p-4 pb-2"
                  onClick={() => navigate(`/learning-paths/${path.id}`)}
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1 min-w-0">
                      <CardTitle className="text-sm font-medium line-clamp-2">
                        {path.title}
                      </CardTitle>
                      <div className="flex gap-2 mt-1.5 flex-wrap">
                        <Badge variant="outline" className="text-[10px]">
                          <BookOpen className="h-2.5 w-2.5 mr-0.5" />
                          {path.phase_count} giai đoạn
                        </Badge>
                        <Badge variant="secondary" className="text-[10px]">
                          {path.lesson_count} bài học
                        </Badge>
                      </div>
                    </div>
                    <ChevronRight className="h-4 w-4 text-muted-foreground shrink-0 mt-0.5 opacity-0 group-hover:opacity-100 transition-opacity" />
                  </div>
                </CardHeader>
                <CardContent className="p-4 pt-2 space-y-2">
                  <div className="flex items-center justify-between text-xs text-muted-foreground">
                    <span>Tiến độ</span>
                    <span className="font-medium">
                      {path.progress_percent.toFixed(0)}%
                    </span>
                  </div>
                  <Progress value={path.progress_percent} className="h-1.5" />
                  <div className="flex items-center justify-between">
                    {path.last_studied_at ? (
                      <span className="text-[10px] text-muted-foreground flex items-center gap-0.5">
                        <Clock className="h-2.5 w-2.5" />
                        {new Date(path.last_studied_at).toLocaleDateString("vi-VN")}
                      </span>
                    ) : (
                      <span className="text-[10px] text-muted-foreground">
                        Chưa bắt đầu
                      </span>
                    )}
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-6 w-6 text-muted-foreground hover:text-destructive"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDelete(path.id);
                      }}
                    >
                      <Trash2 className="h-3 w-3" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>
      )}

      {/* Create course dialog */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Tạo khóa học mới</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-sm font-medium">
                Tên khóa học <span className="text-destructive">*</span>
              </label>
              <Input
                value={courseName}
                onChange={(e) => setCourseName(e.target.value)}
                placeholder="VD: Giải tích 1, Lập trình Python..."
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-sm font-medium">
                Mô tả khóa học <span className="text-destructive">*</span>
              </label>
              <textarea
                value={courseDesc}
                onChange={(e) => setCourseDesc(e.target.value)}
                rows={3}
                placeholder="Mô tả nội dung, mục tiêu, phạm vi khóa học..."
                className="w-full rounded-lg border p-3 text-sm resize-y focus:outline-none focus:ring-2 focus:ring-primary bg-background"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-sm font-medium">
                Tài liệu tham khảo{" "}
                <span className="text-muted-foreground font-normal">(tùy chọn)</span>
              </label>
              {selectedDoc ? (
                <div className="flex items-center gap-2">
                  <Badge variant="outline">
                    <FileText className="h-3 w-3 mr-1" />
                    {selectedDoc.title}
                  </Badge>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setSelectedDoc(null)}
                  >
                    Bỏ chọn
                  </Button>
                </div>
              ) : (
                <Button variant="outline" size="sm" onClick={loadDocs}>
                  <FileText className="h-4 w-4 mr-1" />
                  Chọn tài liệu
                </Button>
              )}
            </div>
            <Button onClick={handleCreate} className="w-full">
              <GraduationCap className="h-4 w-4 mr-2" />
              Tạo khóa học
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Document picker sub-dialog */}
      <Dialog open={docPickerOpen} onOpenChange={setDocPickerOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Chọn tài liệu</DialogTitle>
          </DialogHeader>
          {loadingDocs ? (
            <div className="flex justify-center py-8">
              <Loader2 className="h-6 w-6 animate-spin" />
            </div>
          ) : documents.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-8">
              Chưa có tài liệu sẵn sàng
            </p>
          ) : (
            <div className="space-y-2 max-h-80 overflow-y-auto">
              {documents.map((doc) => (
                <button
                  key={doc.id}
                  onClick={() => {
                    setSelectedDoc(doc);
                    setDocPickerOpen(false);
                  }}
                  className="w-full text-left p-3 rounded-lg border hover:bg-muted transition-colors cursor-pointer"
                >
                  <p className="text-sm font-medium">{doc.title}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    {doc.file_type?.toUpperCase()} •{" "}
                    {new Date(doc.created_at).toLocaleDateString("vi-VN")}
                  </p>
                </button>
              ))}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
