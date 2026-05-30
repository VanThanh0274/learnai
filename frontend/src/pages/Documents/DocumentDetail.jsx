import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  FileText,
  ArrowLeft,
  Trash2,
  Clock,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Hash,
  HardDrive,
  BookOpen,
  MessageSquare,
  Layers,
  ClipboardList,
  GraduationCap,
  FileCheck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";
import { getDocument, getDocumentStatus, deleteDocument } from "@/api/documents";
import { createConversation } from "@/api/chat";
import StreamingText from "@/components/shared/StreamingText";

const statusConfig = {
  processing: {
    label: "Đang xử lý",
    icon: Loader2,
    variant: "outline",
    className: "text-amber-600 border-amber-300",
    iconClass: "animate-spin",
  },
  ready: {
    label: "Sẵn sàng",
    icon: CheckCircle2,
    variant: "outline",
    className: "text-green-600 border-green-300",
  },
  error: {
    label: "Lỗi",
    icon: AlertCircle,
    variant: "destructive",
  },
};

function formatSize(bytes) {
  if (bytes < 1024) return bytes + " B";
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB";
  return (bytes / (1024 * 1024)).toFixed(1) + " MB";
}

function formatDate(dateStr) {
  return new Date(dateStr).toLocaleDateString("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function DocumentDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [doc, setDoc] = useState(null);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState(false);
  const [creatingChat, setCreatingChat] = useState(false);

  useEffect(() => {
    let cancelled = false;
    let pollTimer;

    async function load() {
      try {
        const data = await getDocument(id);
        if (!cancelled) setDoc(data);

        // Poll if still processing
        if (data.status === "processing") {
          pollTimer = setInterval(async () => {
            try {
              const status = await getDocumentStatus(id);
              if (!cancelled && status.status !== "processing") {
                clearInterval(pollTimer);
                const updated = await getDocument(id);
                setDoc(updated);
              }
            } catch {
              clearInterval(pollTimer);
            }
          }, 3000);
        }
      } catch {
        if (!cancelled) toast.error("Không tìm thấy tài liệu");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();

    return () => {
      cancelled = true;
      if (pollTimer) clearInterval(pollTimer);
    };
  }, [id]);

  const handleDelete = async () => {
    if (!confirm(`Xóa "${doc.title}"?`)) return;
    setDeleting(true);
    try {
      await deleteDocument(id);
      toast.success("Đã xóa tài liệu");
      navigate("/documents");
    } catch {
      toast.error("Xóa thất bại");
      setDeleting(false);
    }
  };

  const handleChat = async () => {
    setCreatingChat(true);
    try {
      const conv = await createConversation([id], doc.title);
      navigate(`/chat/${conv.id}`);
    } catch (err) {
      toast.error(err.response?.data?.detail || "Tạo hội thoại thất bại");
      setCreatingChat(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-4 max-w-4xl mx-auto">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-40 rounded-xl" />
        <Skeleton className="h-96 rounded-xl" />
      </div>
    );
  }

  if (!doc) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-center max-w-4xl mx-auto">
        <FileText className="h-12 w-12 text-muted-foreground mb-4" />
        <h3 className="text-lg font-semibold">Tài liệu không tồn tại</h3>
        <Button
          variant="ghost"
          className="mt-4"
          onClick={() => navigate("/documents")}
        >
          <ArrowLeft className="h-4 w-4 mr-2" />
          Quay lại
        </Button>
      </div>
    );
  }

  const sc = statusConfig[doc.status] || statusConfig.error;
  const StatusIcon = sc.icon;

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Back + Actions */}
      <div className="flex items-center justify-between">
        <Button
          variant="ghost"
          onClick={() => navigate("/documents")}
        >
          <ArrowLeft className="h-4 w-4 mr-2" />
          Tài liệu
        </Button>
        <div className="flex items-center gap-2">
          {doc.status === "ready" && (
            <>
              <Button
                size="sm"
                onClick={() => navigate(`/documents/${id}/summary`)}
              >
                <BookOpen className="h-4 w-4 mr-2" />
                Tóm tắt
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={handleChat}
                disabled={creatingChat}
              >
                {creatingChat ? (
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                ) : (
                  <MessageSquare className="h-4 w-4 mr-2" />
                )}
                Chat AI
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => navigate(`/flashcards/create/${id}`)}
              >
                <Layers className="h-4 w-4 mr-2" />
                Flashcard
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => navigate(`/quizzes/create/${id}`)}
              >
                <ClipboardList className="h-4 w-4 mr-2" />
                Đề ôn
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => navigate("/learning-paths", { state: { openCreateWithDoc: { id, title: doc.title } } })}
              >
                <GraduationCap className="h-4 w-4 mr-2" />
                Lộ trình
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => navigate("/exams/create", { state: { preselectedDocId: id } })}
              >
                <FileCheck className="h-4 w-4 mr-2" />
                Đề kiểm tra
              </Button>
            </>
          )}
          <Button
            variant="destructive"
            size="sm"
            onClick={handleDelete}
            disabled={deleting}
          >
            {deleting ? (
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
            ) : (
              <Trash2 className="h-4 w-4 mr-2" />
            )}
            Xóa
          </Button>
        </div>
      </div>

      {/* Meta card */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <FileText className="h-6 w-6 text-primary shrink-0" />
              <CardTitle className="truncate">{doc.title}</CardTitle>
            </div>
            <Badge variant={sc.variant} className={sc.className}>
              <StatusIcon
                className={`h-3 w-3 mr-1 ${sc.iconClass || ""}`}
              />
              {sc.label}
            </Badge>
          </div>
        </CardHeader>
        <Separator />
        <CardContent className="pt-4">
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 text-sm">
            <div className="flex items-center gap-2 text-muted-foreground">
              <FileText className="h-4 w-4" />
              <span>
                <span className="uppercase font-medium">{doc.file_type}</span>
                {" · "}{doc.file_name}
              </span>
            </div>
            <div className="flex items-center gap-2 text-muted-foreground">
              <HardDrive className="h-4 w-4" />
              <span>{formatSize(doc.file_size_bytes)}</span>
            </div>
            <div className="flex items-center gap-2 text-muted-foreground">
              <Hash className="h-4 w-4" />
              <span>{doc.chunk_count} chunks</span>
            </div>
            <div className="flex items-center gap-2 text-muted-foreground">
              <Clock className="h-4 w-4" />
              <span>{formatDate(doc.created_at)}</span>
            </div>
          </div>
          {doc.error_message && (
            <p className="mt-3 text-sm text-destructive">
              Lỗi: {doc.error_message}
            </p>
          )}
        </CardContent>
      </Card>

      {/* Content preview */}
      {doc.raw_text && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Nội dung tài liệu</CardTitle>
          </CardHeader>
          <Separator />
          <CardContent className="p-0">
            <ScrollArea className="h-[500px]">
              <div className="p-6">
                <StreamingText text={doc.raw_text} isStreaming={false} />
              </div>
            </ScrollArea>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
