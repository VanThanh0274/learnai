import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { ArrowLeft, Loader2, RefreshCw, Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";
import {
  generateOutline,
  updateOutline,
  getSummaryByDocument,
  getGenerateURL,
  exportSummaryPDF,
} from "@/api/summaries";
import OutlineEditor from "@/components/shared/OutlineEditor";
import StreamingText from "@/components/shared/StreamingText";
import useSSE from "@/hooks/useSSE";

const STATES = {
  LOADING: "loading",
  INITIAL: "initial",
  OUTLINE_LOADING: "outline_loading",
  OUTLINE_REVIEW: "outline_review",
  GENERATING: "generating",
  DONE: "done",
};

export default function SummaryPage() {
  const { docId } = useParams();
  const navigate = useNavigate();
  const [state, setState] = useState(STATES.LOADING);
  const [summary, setSummary] = useState(null);
  const [outline, setOutline] = useState([]);
  const { data: streamedText, isStreaming, error: sseError, start: startSSE } = useSSE();

  // Load existing summary
  useEffect(() => {
    async function load() {
      try {
        const existing = await getSummaryByDocument(docId);
        setSummary(existing);
        setOutline(existing.outline || []);
        setState(existing.content ? STATES.DONE : STATES.OUTLINE_REVIEW);
      } catch {
        setState(STATES.INITIAL);
      }
    }
    load();
  }, [docId]);

  // Handle outline generation
  const handleGenerateOutline = async () => {
    setState(STATES.OUTLINE_LOADING);
    try {
      const result = await generateOutline(docId);
      setSummary(result);
      setOutline(result.outline);
      setState(STATES.OUTLINE_REVIEW);
    } catch (err) {
      toast.error(err.response?.data?.detail || "Tạo dàn ý thất bại");
      setState(STATES.INITIAL);
    }
  };

  // Handle outline confirmation
  const handleConfirmOutline = async (confirmedOutline) => {
    try {
      const updated = await updateOutline(summary.id, confirmedOutline);
      setSummary(updated);

      // Start generating
      setState(STATES.GENERATING);
      const url = getGenerateURL(summary.id);
      startSSE(url);
    } catch (err) {
      toast.error("Cập nhật dàn ý thất bại");
    }
  };

  // When streaming finishes
  useEffect(() => {
    if (!isStreaming && streamedText && state === STATES.GENERATING) {
      setState(STATES.DONE);
    }
  }, [isStreaming, streamedText, state]);

  // SSE error handling
  useEffect(() => {
    if (sseError) {
      toast.error("Lỗi khi tạo tóm tắt: " + sseError);
    }
  }, [sseError]);

  // Handle regenerate
  const handleRegenerate = () => {
    setState(STATES.INITIAL);
    setSummary(null);
    setOutline([]);
  };

  const handleExportPDF = async () => {
    try {
      const blob = await exportSummaryPDF(summary.id);
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `summary_${summary.id}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
      toast.success("Đã tải xuống file PDF");
    } catch (err) {
      toast.error("Xuất PDF thất bại");
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <Button variant="ghost" onClick={() => navigate(`/documents/${docId}`)}>
          <ArrowLeft className="h-4 w-4 mr-2" />
          Tài liệu
        </Button>
        {state === STATES.DONE && (
          <div className="flex gap-2">
            <Button variant="outline" onClick={handleExportPDF}>
              <Download className="h-4 w-4 mr-2" />
              Xuất PDF
            </Button>
            <Button variant="outline" onClick={handleRegenerate}>
              <RefreshCw className="h-4 w-4 mr-2" />
              Tạo lại
            </Button>
          </div>
        )}
      </div>

      {/* Loading */}
      {state === STATES.LOADING && (
        <div className="space-y-4">
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-64 rounded-xl" />
        </div>
      )}

      {/* Initial — generate outline */}
      {state === STATES.INITIAL && (
        <Card>
          <CardContent className="flex flex-col items-center py-12">
            <h3 className="text-lg font-semibold mb-2">Tóm tắt tài liệu</h3>
            <p className="text-sm text-muted-foreground mb-6 text-center max-w-md">
              AI sẽ phân tích tài liệu và tạo dàn ý. Bạn có thể chỉnh sửa dàn ý
              trước khi tạo bản tóm tắt đầy đủ.
            </p>
            <Button onClick={handleGenerateOutline}>Tạo dàn ý</Button>
          </CardContent>
        </Card>
      )}

      {/* Outline loading */}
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

      {/* Outline review */}
      {state === STATES.OUTLINE_REVIEW && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">
              Dàn ý tóm tắt — Chỉnh sửa & xác nhận
            </CardTitle>
          </CardHeader>
          <Separator />
          <CardContent className="pt-4">
            <OutlineEditor
              outline={outline}
              onChange={setOutline}
              onConfirm={handleConfirmOutline}
            />
          </CardContent>
        </Card>
      )}

      {/* Generating (streaming) */}
      {(state === STATES.GENERATING || state === STATES.DONE) && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">
              {isStreaming ? "Đang tạo tóm tắt..." : "Tóm tắt"}
            </CardTitle>
          </CardHeader>
          <Separator />
          <CardContent className="pt-4">
            <StreamingText
              text={streamedText || summary?.content || ""}
              isStreaming={isStreaming}
            />
          </CardContent>
        </Card>
      )}
    </div>
  );
}
