import { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import {
  FileText,
  Trash2,
  Search,
  Loader2,
  Clock,
  CheckCircle2,
  AlertCircle,
  Plus,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";
import { getDocuments, deleteDocument } from "@/api/documents";
import FileUpload from "@/components/documents/FileUpload";
import AnimatedPage from "@/components/shared/AnimatedPage";
import { StaggerContainer, StaggerItem } from "@/components/shared/StaggerContainer";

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

export default function DocumentList() {
  const [docs, setDocs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [uploadOpen, setUploadOpen] = useState(false);
  const [deleting, setDeleting] = useState(null);
  const navigate = useNavigate();

  const fetchDocs = useCallback(async () => {
    try {
      const data = await getDocuments();
      setDocs(data);
    } catch {
      toast.error("Không thể tải danh sách tài liệu");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDocs();
  }, [fetchDocs]);

  const handleDelete = async (e, doc) => {
    e.stopPropagation();
    if (!confirm(`Xóa "${doc.title}"?`)) return;
    setDeleting(doc.id);
    try {
      await deleteDocument(doc.id);
      setDocs((prev) => prev.filter((d) => d.id !== doc.id));
      toast.success("Đã xóa tài liệu");
    } catch {
      toast.error("Xóa thất bại");
    } finally {
      setDeleting(null);
    }
  };

  const handleUploaded = () => {
    fetchDocs();
    setUploadOpen(false);
  };

  const filtered = docs.filter((d) =>
    d.title.toLowerCase().includes(search.toLowerCase())
  );

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-10 w-full max-w-sm" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-36 rounded-xl" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <AnimatedPage className="space-y-5 sm:space-y-6">
      {/* Header actions */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative max-w-sm flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Tìm kiếm tài liệu..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 h-11"
          />
        </div>
        <Dialog open={uploadOpen} onOpenChange={setUploadOpen}>
          <DialogTrigger render={<Button />}>
            <Plus className="h-4 w-4 mr-2" />
            Tải lên
          </DialogTrigger>
          <DialogContent className="sm:max-w-lg">
            <DialogHeader>
              <DialogTitle>Tải tài liệu lên</DialogTitle>
            </DialogHeader>
            <FileUpload onUploaded={handleUploaded} />
          </DialogContent>
        </Dialog>
      </div>

      {/* Empty state */}
      {filtered.length === 0 && (
        <div className="flex flex-col items-center justify-center py-16 text-center">
          <FileText className="h-12 w-12 text-muted-foreground/40 mb-4" />
          <h3 className="text-lg font-semibold text-foreground">
            {search ? "Không tìm thấy tài liệu" : "Chưa có tài liệu"}
          </h3>
          <p className="text-sm text-muted-foreground mt-1">
            {search
              ? "Thử tìm kiếm với từ khóa khác"
              : "Tải tài liệu lên để bắt đầu học"}
          </p>
        </div>
      )}

      {/* Document grid */}
      <StaggerContainer className="grid gap-3 sm:gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
        {filtered.map((doc) => {
          const sc = statusConfig[doc.status] || statusConfig.error;
          const StatusIcon = sc.icon;
          return (
            <StaggerItem key={doc.id}>
              <Card
                className="cursor-pointer transition-all hover:shadow-md hover:-translate-y-0.5"
                onClick={() => navigate(`/documents/${doc.id}`)}
              >
                <CardContent className="p-4 sm:p-5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <FileText className="h-5 w-5 text-primary shrink-0" />
                      <h3 className="font-medium truncate text-sm sm:text-base">{doc.title}</h3>
                    </div>
                    <Badge variant={sc.variant} className={sc.className}>
                      <StatusIcon
                        className={`h-3 w-3 mr-1 ${sc.iconClass || ""}`}
                      />
                      {sc.label}
                    </Badge>
                  </div>

                  <div className="mt-3 sm:mt-4 flex items-center gap-3 sm:gap-4 text-xs text-muted-foreground">
                    <span className="uppercase font-medium">
                      {doc.file_type}
                    </span>
                    <span>{formatSize(doc.file_size_bytes)}</span>
                    {doc.chunk_count > 0 && (
                      <span>{doc.chunk_count} chunks</span>
                    )}
                  </div>

                  <div className="mt-3 flex items-center justify-between">
                    <span className="flex items-center gap-1 text-xs text-muted-foreground">
                      <Clock className="h-3 w-3" />
                      {formatDate(doc.created_at)}
                    </span>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-muted-foreground hover:text-destructive"
                      onClick={(e) => handleDelete(e, doc)}
                      disabled={deleting === doc.id}
                    >
                      {deleting === doc.id ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Trash2 className="h-3.5 w-3.5" />
                      )}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </StaggerItem>
          );
        })}
      </StaggerContainer>
    </AnimatedPage>
  );
}
