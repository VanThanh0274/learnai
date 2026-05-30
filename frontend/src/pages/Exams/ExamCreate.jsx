import { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import {
  ArrowLeft,
  FileText,
  PenLine,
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
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { toast } from "sonner";
import { motion } from "framer-motion";
import { getDocuments } from "@/api/documents";
import { getLearningPaths } from "@/api/learningPaths";
import {
  createBlueprint,
  updateBlueprint,
  generateExam,
} from "@/api/exams";

const BLOOM_LEVELS = ["remember", "understand", "apply", "analyze"];
const BLOOM_LABELS = {
  remember: "Nhớ",
  understand: "Hiểu",
  apply: "Áp dụng",
  analyze: "Phân tích",
};

export default function ExamCreate() {
  const navigate = useNavigate();
  const location = useLocation();

  // Step state: source → matrix → generating → done
  const [step, setStep] = useState("source"); // source, loading, matrix, generating, done
  const [sourceTab, setSourceTab] = useState("document"); // document | description | course

  // Source state
  const [documents, setDocuments] = useState([]);
  const [docsLoading, setDocsLoading] = useState(false);
  const [selectedDoc, setSelectedDoc] = useState(null);
  const [description, setDescription] = useState("");
  const [examTitle, setExamTitle] = useState("");
  const [docPickerOpen, setDocPickerOpen] = useState(false);
  const [courses, setCourses] = useState([]);
  const [coursesLoading, setCoursesLoading] = useState(false);
  const [selectedCourse, setSelectedCourse] = useState(null);
  const [coursePickerOpen, setCoursePickerOpen] = useState(false);

  // Exam state
  const [exam, setExam] = useState(null);
  const [topics, setTopics] = useState([]);
  const [matrix, setMatrix] = useState([]); // [{topic, bloom_level, count}]

  // Load documents for picker
  const loadDocs = async () => {
    setDocsLoading(true);
    try {
      const docs = await getDocuments();
      setDocuments(docs.filter((d) => d.status === "ready"));
    } catch {
      toast.error("Không tải được tài liệu");
    } finally {
      setDocsLoading(false);
    }
  };

  // Load courses for picker
  const loadCourses = async () => {
    setCoursesLoading(true);
    try {
      const paths = await getLearningPaths();
      setCourses(paths);
    } catch {
      toast.error("Không tải được khóa học");
    } finally {
      setCoursesLoading(false);
    }
  };

  // Auto-select course from navigation state
  useEffect(() => {
    const st = location.state;
    if (st?.learning_path_id) {
      setSourceTab("course");
      setSelectedCourse({ id: st.learning_path_id, title: st.course_title || "Khóa học" });
      if (st.course_title) setExamTitle(`Ôn tập: ${st.course_title}`);
    } else if (st?.preselectedDocId) {
      setSourceTab("document");
      // We need to fetch the document info - for now just set the ID
      // The document title will be shown once loadDocs completes
      setSelectedDoc({ id: st.preselectedDocId, title: "Đang tải..." });
      // Load docs and update selected doc with full info
      getDocuments().then((docs) => {
        const doc = docs.find((d) => d.id === st.preselectedDocId);
        if (doc) {
          setSelectedDoc({ id: doc.id, title: doc.title });
          setDocuments(docs.filter((d) => d.status === "ready"));
        }
      });
      // Clear state to avoid re-selecting on refresh
      navigate(location.pathname, { replace: true, state: {} });
    }
  }, [location.state, navigate, location.pathname]);

  // Create blueprint
  const handleCreateBlueprint = async () => {
    if (sourceTab === "document" && !selectedDoc) {
      toast.error("Chọn tài liệu trước");
      return;
    }
    if (sourceTab === "description" && !description.trim()) {
      toast.error("Nhập mô tả đề thi");
      return;
    }
    if (sourceTab === "course" && !selectedCourse) {
      toast.error("Chọn khóa học trước");
      return;
    }

    setStep("loading");
    try {
      let body = {};
      if (sourceTab === "document") body = { document_id: selectedDoc.id };
      else if (sourceTab === "description") body = { description: description.trim() };
      else body = { learning_path_id: selectedCourse.id };
      if (examTitle.trim()) body.title = examTitle.trim();
      const result = await createBlueprint(body);
      setExam(result);
      setTopics(result.blueprint.topics || []);
      setMatrix(result.blueprint.matrix || []);
      setStep("matrix");
    } catch (err) {
      toast.error(err.response?.data?.detail || "Tạo blueprint thất bại");
      setStep("source");
    }
  };

  // Matrix helpers
  const getCellCount = (topic, bloom) => {
    const cell = matrix.find(
      (m) => m.topic === topic && m.bloom_level === bloom
    );
    return cell ? cell.count : 0;
  };

  const setCellCount = (topic, bloom, count) => {
    const val = Math.max(0, parseInt(count) || 0);
    setMatrix((prev) => {
      const filtered = prev.filter(
        (m) => !(m.topic === topic && m.bloom_level === bloom)
      );
      if (val > 0) {
        filtered.push({ topic, bloom_level: bloom, count: val });
      }
      return filtered;
    });
  };

  const totalQuestions = matrix.reduce((sum, m) => sum + m.count, 0);

  const getTopicTotal = (topic) =>
    matrix.filter((m) => m.topic === topic).reduce((s, m) => s + m.count, 0);

  const getBloomTotal = (bloom) =>
    matrix.filter((m) => m.bloom_level === bloom).reduce((s, m) => s + m.count, 0);

  // Topic management
  const addTopic = () => {
    const name = `Chủ đề ${topics.length + 1}`;
    setTopics((prev) => [...prev, name]);
  };

  const removeTopic = (index) => {
    const topic = topics[index];
    setTopics((prev) => prev.filter((_, i) => i !== index));
    setMatrix((prev) => prev.filter((m) => m.topic !== topic));
  };

  const renameTopic = (index, name) => {
    const oldName = topics[index];
    setTopics((prev) => prev.map((t, i) => (i === index ? name : t)));
    setMatrix((prev) =>
      prev.map((m) => (m.topic === oldName ? { ...m, topic: name } : m))
    );
  };

  // Generate exam
  const handleGenerate = async () => {
    if (totalQuestions === 0) {
      toast.error("Thêm ít nhất 1 câu hỏi vào ma trận");
      return;
    }

    setStep("generating");
    try {
      // Update blueprint first
      await updateBlueprint(exam.id, topics, matrix);
      // Then generate questions
      const result = await generateExam(exam.id);
      setExam(result);
      setStep("done");
      toast.success(`Đã tạo ${result.total_questions} câu hỏi!`);
      navigate(`/exams/${result.id}`);
    } catch (err) {
      toast.error(err.response?.data?.detail || "Tạo đề thất bại");
      setStep("matrix");
    }
  };

  return (
    <div className="max-w-4xl space-y-6">
      <Button variant="ghost" onClick={() => navigate("/exams")}>
        <ArrowLeft className="h-4 w-4 mr-2" />
        Đề kiểm tra
      </Button>

      <h1 className="text-xl font-bold">Tạo đề kiểm tra</h1>

      {/* Step 1: Source */}
      {step === "source" && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-4"
        >
          {/* Tên đề thi */}
          <Card>
            <CardContent className="py-4 space-y-2">
              <label className="text-sm font-medium">Tên đề thi</label>
              <Input
                value={examTitle}
                onChange={(e) => setExamTitle(e.target.value)}
                placeholder="VD: Kiểm tra giữa kỳ Toán 12 (để trống sẽ tự đặt tên)"
              />
            </CardContent>
          </Card>

          {/* Source tabs */}
          <div className="flex gap-2">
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
              onClick={() => setSourceTab("course")}
            >
              <GraduationCap className="h-4 w-4 mr-1" />
              Khóa học
            </Button>
            <Button
              variant={sourceTab === "description" ? "default" : "outline"}
              size="sm"
              onClick={() => setSourceTab("description")}
            >
              <PenLine className="h-4 w-4 mr-1" />
              Mô tả
            </Button>
          </div>

          {sourceTab === "document" && (
            <Card>
              <CardContent className="py-4 space-y-3">
                <p className="text-sm text-muted-foreground">
                  Chọn tài liệu làm nguồn cho đề kiểm tra
                </p>
                {selectedDoc ? (
                  <div className="flex items-center gap-2">
                    <Badge variant="outline">
                      <FileText className="h-3 w-3 mr-1" />
                      {selectedDoc.title}
                    </Badge>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        loadDocs();
                        setDocPickerOpen(true);
                      }}
                    >
                      Đổi
                    </Button>
                  </div>
                ) : (
                  <Button
                    variant="outline"
                    onClick={() => {
                      loadDocs();
                      setDocPickerOpen(true);
                    }}
                  >
                    <FileText className="h-4 w-4 mr-2" />
                    Chọn tài liệu
                  </Button>
                )}
              </CardContent>
            </Card>
          )}

          {sourceTab === "course" && (
            <Card>
              <CardContent className="py-4 space-y-3">
                <p className="text-sm text-muted-foreground">
                  Chọn khóa học làm nguồn cho đề kiểm tra
                </p>
                {selectedCourse ? (
                  <div className="flex items-center gap-2">
                    <Badge variant="outline">
                      <GraduationCap className="h-3 w-3 mr-1" />
                      {selectedCourse.title}
                    </Badge>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        loadCourses();
                        setCoursePickerOpen(true);
                      }}
                    >
                      Đổi
                    </Button>
                  </div>
                ) : (
                  <Button
                    variant="outline"
                    onClick={() => {
                      loadCourses();
                      setCoursePickerOpen(true);
                    }}
                  >
                    <GraduationCap className="h-4 w-4 mr-2" />
                    Chọn khóa học
                  </Button>
                )}
              </CardContent>
            </Card>
          )}

          {sourceTab === "description" && (
            <Card>
              <CardContent className="py-4 space-y-3">
                <p className="text-sm text-muted-foreground">
                  Mô tả nội dung đề kiểm tra
                </p>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  rows={5}
                  placeholder="VD: Đề kiểm tra giữa kỳ môn Toán lớp 12, bao gồm: đạo hàm, tích phân, hàm số..."
                  className="w-full rounded-lg border p-3 text-sm resize-y focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </CardContent>
            </Card>
          )}

          <Button onClick={handleCreateBlueprint}>
            Tạo ma trận đề
          </Button>
        </motion.div>
      )}

      {/* Loading */}
      {step === "loading" && (
        <div className="flex flex-col items-center py-16 gap-3">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
          <p className="text-sm text-muted-foreground">
            Đang phân tích và tạo ma trận đề...
          </p>
        </div>
      )}

      {/* Step 2: Matrix editor */}
      {step === "matrix" && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-4"
        >
          <Card>
            <CardHeader className="p-4 pb-2">
              <CardTitle className="text-sm">Ma trận đề</CardTitle>
              <p className="text-xs text-muted-foreground">
                Nhập số câu hỏi cho mỗi ô (chủ đề × mức Bloom)
              </p>
            </CardHeader>
            <Separator />
            <CardContent className="p-4 overflow-x-auto">
              <table className="w-full text-sm border-collapse">
                <thead>
                  <tr>
                    <th className="text-left p-2 border-b font-medium w-48">
                      Chủ đề
                    </th>
                    {BLOOM_LEVELS.map((b) => (
                      <th
                        key={b}
                        className="text-center p-2 border-b font-medium w-20"
                      >
                        {BLOOM_LABELS[b]}
                      </th>
                    ))}
                    <th className="text-center p-2 border-b font-medium w-16">
                      Tổng
                    </th>
                    <th className="w-10" />
                  </tr>
                </thead>
                <tbody>
                  {topics.map((topic, ti) => (
                    <tr key={ti} className="hover:bg-muted/50">
                      <td className="p-1 border-b">
                        <Input
                          value={topic}
                          onChange={(e) => renameTopic(ti, e.target.value)}
                          className="h-8 text-sm"
                        />
                      </td>
                      {BLOOM_LEVELS.map((b) => (
                        <td key={b} className="p-1 border-b text-center">
                          <Input
                            type="number"
                            min={0}
                            max={20}
                            value={getCellCount(topic, b)}
                            onChange={(e) =>
                              setCellCount(topic, b, e.target.value)
                            }
                            className="h-8 w-14 text-center mx-auto text-sm"
                          />
                        </td>
                      ))}
                      <td className="p-1 border-b text-center font-medium">
                        {getTopicTotal(topic)}
                      </td>
                      <td className="p-1 border-b">
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-8 w-8 p-0"
                          onClick={() => removeTopic(ti)}
                          disabled={topics.length <= 1}
                        >
                          <Trash2 className="h-3.5 w-3.5 text-destructive" />
                        </Button>
                      </td>
                    </tr>
                  ))}
                  {/* Totals row */}
                  <tr className="bg-muted/30 font-medium">
                    <td className="p-2">Tổng</td>
                    {BLOOM_LEVELS.map((b) => (
                      <td key={b} className="p-2 text-center">
                        {getBloomTotal(b)}
                      </td>
                    ))}
                    <td className="p-2 text-center text-primary">
                      {totalQuestions}
                    </td>
                    <td />
                  </tr>
                </tbody>
              </table>
            </CardContent>
          </Card>

          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={addTopic}>
              <Plus className="h-3.5 w-3.5 mr-1" />
              Thêm chủ đề
            </Button>
          </div>

          <div className="flex items-center justify-between">
            <Button variant="ghost" onClick={() => setStep("source")}>
              <ArrowLeft className="h-4 w-4 mr-1" />
              Quay lại
            </Button>
            <Button onClick={handleGenerate} disabled={totalQuestions === 0}>
              <Check className="h-4 w-4 mr-1" />
              Tạo đề ({totalQuestions} câu)
            </Button>
          </div>
        </motion.div>
      )}

      {/* Generating */}
      {step === "generating" && (
        <div className="flex flex-col items-center py-16 gap-3">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
          <p className="text-sm text-muted-foreground">
            Đang tạo {totalQuestions} câu hỏi...
          </p>
        </div>
      )}

      {/* Document picker dialog */}
      <Dialog open={docPickerOpen} onOpenChange={setDocPickerOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Chọn tài liệu</DialogTitle>
          </DialogHeader>
          {docsLoading ? (
            <div className="flex justify-center py-8">
              <Loader2 className="h-6 w-6 animate-spin" />
            </div>
          ) : documents.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-8">
              Chưa có tài liệu nào.
            </p>
          ) : (
            <div className="space-y-1 max-h-64 overflow-y-auto">
              {documents.map((doc) => (
                <button
                  key={doc.id}
                  onClick={() => {
                    setSelectedDoc(doc);
                    setDocPickerOpen(false);
                  }}
                  className="w-full flex items-center gap-2 p-2.5 rounded-lg text-sm hover:bg-muted text-left transition-colors cursor-pointer"
                >
                  <FileText className="h-4 w-4 text-muted-foreground shrink-0" />
                  <span className="truncate">{doc.title}</span>
                </button>
              ))}
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Course picker dialog */}
      <Dialog open={coursePickerOpen} onOpenChange={setCoursePickerOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Chọn khóa học</DialogTitle>
          </DialogHeader>
          {coursesLoading ? (
            <div className="flex justify-center py-8">
              <Loader2 className="h-6 w-6 animate-spin" />
            </div>
          ) : courses.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-8">
              Chưa có khóa học nào.
            </p>
          ) : (
            <div className="space-y-1 max-h-64 overflow-y-auto">
              {courses.map((c) => (
                <button
                  key={c.id}
                  onClick={() => {
                    setSelectedCourse(c);
                    setCoursePickerOpen(false);
                  }}
                  className="w-full flex items-center gap-2 p-2.5 rounded-lg text-sm hover:bg-muted text-left transition-colors cursor-pointer"
                >
                  <GraduationCap className="h-4 w-4 text-muted-foreground shrink-0" />
                  <span className="truncate">{c.title}</span>
                </button>
              ))}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
