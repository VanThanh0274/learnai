import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  Layers,
  Trash2,
  Loader2,
  BookOpen,
  BarChart3,
  Plus,
  GraduationCap,
  FileText,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { toast } from "sonner";
import { getFlashcardSets, deleteFlashcardSet } from "@/api/flashcards";
import { getDocuments } from "@/api/documents";
import { getLearningPaths } from "@/api/learningPaths";

function confidenceColor(avg) {
  if (avg >= 2.5) return "text-green-600";
  if (avg >= 1.5) return "text-amber-600";
  return "text-red-600";
}

export default function FlashcardList() {
  const navigate = useNavigate();
  const [sets, setSets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showNewDialog, setShowNewDialog] = useState(false);
  const [documents, setDocuments] = useState([]);
  const [docsLoading, setDocsLoading] = useState(false);
  const [deleting, setDeleting] = useState(null);
  const [sourceTab, setSourceTab] = useState("document");
  const [courses, setCourses] = useState([]);
  const [coursesLoading, setCoursesLoading] = useState(false);

  const loadSets = async () => {
    try {
      const data = await getFlashcardSets();
      setSets(data);
    } catch {
      toast.error("Tải danh sách flashcard thất bại");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSets();
  }, []);

  const handleNewFlashcard = async () => {
    setShowNewDialog(true);
    setSourceTab("document");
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

  const loadCourses = async () => {
    setCoursesLoading(true);
    try {
      const paths = await getLearningPaths();
      setCourses(paths);
    } catch {
      toast.error("Tải khóa học thất bại");
    } finally {
      setCoursesLoading(false);
    }
  };

  const handleSelectDoc = (docId) => {
    setShowNewDialog(false);
    navigate(`/flashcards/create/${docId}`);
  };

  const handleSelectCourse = (course) => {
    setShowNewDialog(false);
    navigate("/flashcards/create/from-course", {
      state: { learning_path_id: course.id },
    });
  };

  const handleDelete = async (e, setId) => {
    e.stopPropagation();
    if (!confirm("Xóa bộ flashcard này?")) return;
    setDeleting(setId);
    try {
      await deleteFlashcardSet(setId);
      setSets((prev) => prev.filter((s) => s.id !== setId));
      toast.success("Đã xóa bộ flashcard");
    } catch {
      toast.error("Xóa thất bại");
    } finally {
      setDeleting(null);
    }
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-48" />
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-44 rounded-xl" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Flashcards</h1>
          <p className="text-sm text-muted-foreground">
            Ôn tập kiến thức với thẻ ghi nhớ AI
          </p>
        </div>
        <Button onClick={handleNewFlashcard}>
          <Plus className="h-4 w-4 mr-2" />
          Tạo mới
        </Button>
      </div>

      {/* Empty state */}
      {sets.length === 0 && (
        <Card>
          <CardContent className="flex flex-col items-center py-12">
            <Layers className="h-12 w-12 text-muted-foreground mb-4" />
            <h3 className="text-lg font-semibold mb-2">Chưa có flashcard</h3>
            <p className="text-sm text-muted-foreground mb-4 text-center max-w-sm">
              Tạo bộ flashcard từ tài liệu để ôn tập hiệu quả
            </p>
            <Button onClick={handleNewFlashcard}>
              <Plus className="h-4 w-4 mr-2" />
              Tạo flashcard đầu tiên
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Sets grid */}
      {sets.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {sets.map((s) => (
            <Card
              key={s.id}
              className="cursor-pointer hover:shadow-md transition-shadow"
              onClick={() => navigate(`/flashcards/${s.id}`)}
            >
              <CardHeader className="pb-2">
                <div className="flex items-start justify-between">
                  <CardTitle className="text-base truncate pr-2">
                    {s.title}
                  </CardTitle>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7 shrink-0 text-muted-foreground hover:text-destructive"
                    onClick={(e) => handleDelete(e, s.id)}
                    disabled={deleting === s.id}
                  >
                    {deleting === s.id ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Trash2 className="h-3.5 w-3.5" />
                    )}
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                <div className="flex items-center gap-4 text-sm text-muted-foreground">
                  <div className="flex items-center gap-1">
                    <Layers className="h-4 w-4" />
                    <span>{s.total_cards} thẻ</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <BookOpen className="h-4 w-4" />
                    <span>{s.reviewed_count} đã ôn</span>
                  </div>
                  {s.avg_confidence > 0 && (
                    <div className="flex items-center gap-1">
                      <BarChart3
                        className={`h-4 w-4 ${confidenceColor(s.avg_confidence)}`}
                      />
                      <span className={confidenceColor(s.avg_confidence)}>
                        {s.avg_confidence}/3
                      </span>
                    </div>
                  )}
                </div>
                <div className="flex items-center gap-2 mt-3">
                  <Badge variant="outline">{s.total_cards} thẻ</Badge>
                  {s.total_cards > 0 && (
                    <Button
                      size="sm"
                      variant="outline"
                      className="ml-auto"
                      onClick={(e) => {
                        e.stopPropagation();
                        navigate(`/flashcards/${s.id}/study`);
                      }}
                    >
                      <BookOpen className="h-3.5 w-3.5 mr-1" />
                      Ôn tập
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* New flashcard dialog — source picker */}
      <Dialog open={showNewDialog} onOpenChange={setShowNewDialog}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Chọn nguồn tạo Flashcard</DialogTitle>
          </DialogHeader>
          <div className="flex gap-2 mb-3">
            <Button
              variant={sourceTab === "document" ? "default" : "outline"}
              size="sm"
              onClick={() => setSourceTab("document")}
            >
              <FileText className="h-4 w-4 mr-1" />
              Tài liệu
            </Button>
            <Button
              variant={sourceTab === "course" ? "default" : "outline"}
              size="sm"
              onClick={() => {
                setSourceTab("course");
                if (courses.length === 0) loadCourses();
              }}
            >
              <GraduationCap className="h-4 w-4 mr-1" />
              Khóa học
            </Button>
          </div>

          {sourceTab === "document" && (
            <>
              {docsLoading ? (
                <div className="flex justify-center py-8">
                  <Loader2 className="h-6 w-6 animate-spin text-primary" />
                </div>
              ) : documents.length === 0 ? (
                <p className="text-sm text-center text-muted-foreground py-4">
                  Chưa có tài liệu nào sẵn sàng.
                  <br />
                  Hãy tải lên tài liệu trước.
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
                        <FileText className="h-5 w-5 text-primary shrink-0" />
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
            </>
          )}

          {sourceTab === "course" && (
            <>
              {coursesLoading ? (
                <div className="flex justify-center py-8">
                  <Loader2 className="h-6 w-6 animate-spin text-primary" />
                </div>
              ) : courses.length === 0 ? (
                <p className="text-sm text-center text-muted-foreground py-4">
                  Chưa có khóa học nào.
                </p>
              ) : (
                <div className="space-y-2 max-h-80 overflow-y-auto">
                  {courses.map((c) => (
                    <Card
                      key={c.id}
                      className="cursor-pointer hover:bg-muted/50 transition-colors"
                      onClick={() => handleSelectCourse(c)}
                    >
                      <CardContent className="p-3 flex items-center gap-3">
                        <GraduationCap className="h-5 w-5 text-primary shrink-0" />
                        <div className="min-w-0">
                          <p className="text-sm font-medium truncate">
                            {c.title}
                          </p>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
