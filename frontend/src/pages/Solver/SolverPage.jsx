import { useState, useEffect, useRef } from "react";
import {
  Loader2,
  Send,
  History,
  ArrowLeft,
  Brain,
  Clock,
  Sparkles,
  SquareIcon,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { ScrollArea } from "@/components/ui/scroll-area";
import { toast } from "sonner";
import StreamingText from "@/components/shared/StreamingText";
import { solveProblem, getSolverHistory, getSolution } from "@/api/solver";

const TYPE_LABELS = {
  math: "Toán học",
  code: "Lập trình",
  logic: "Logic",
  general: "Tổng quát",
};

const TYPE_COLORS = {
  math: "border-blue-200 text-blue-600 dark:border-blue-800 dark:text-blue-400",
  code: "border-emerald-200 text-emerald-600 dark:border-emerald-800 dark:text-emerald-400",
  logic: "border-purple-200 text-purple-600 dark:border-purple-800 dark:text-purple-400",
  general: "border-gray-200 text-gray-600 dark:border-gray-800 dark:text-gray-400",
};

export default function SolverPage() {
  const [input, setInput] = useState("");
  const [solution, setSolution] = useState("");
  const [streaming, setStreaming] = useState(false);
  const [history, setHistory] = useState([]);
  const [showHistory, setShowHistory] = useState(false);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const streamRef = useRef(null);
  const resultRef = useRef(null);

  const loadHistory = async () => {
    setLoadingHistory(true);
    try {
      setHistory(await getSolverHistory());
    } catch {
      toast.error("Không tải được lịch sử");
    } finally {
      setLoadingHistory(false);
    }
  };

  useEffect(() => {
    loadHistory();
  }, []);

  const handleSolve = async () => {
    if (!input.trim() || streaming) return;
    setSolution("");
    setStreaming(true);

    const { read, abort } = solveProblem(input.trim());
    streamRef.current = abort;
    let scrollRaf = null;
    let hasContent = false;

    try {
      for await (const chunk of read()) {
        hasContent = true;
        setSolution((prev) => prev + chunk);
        // Throttled smooth scroll — one rAF at a time
        if (!scrollRaf && resultRef.current) {
          scrollRaf = requestAnimationFrame(() => {
            scrollRaf = null;
            const el = resultRef.current;
            if (!el) return;
            const distFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
            if (distFromBottom < 150) {
              el.scrollTop = el.scrollHeight;
            }
          });
        }
      }
      loadHistory();
    } catch (err) {
      if (err.name !== "AbortError") {
        // If we got content before error, that's OK — just stop streaming
        if (!hasContent) {
          // Try loading from history after a delay — backend may have saved it
          setTimeout(async () => {
            try {
              const hist = await getSolverHistory();
              if (hist.length > 0 && hist[0].problem_text === input.trim()) {
                const full = await getSolution(hist[0].id);
                setSolution(full.solution_content);
                setHistory(hist);
                return;
              }
            } catch { /* ignore */ }
            toast.error(err.message || "Giải bài thất bại. Vui lòng thử lại.");
          }, 1500);
        }
      }
    } finally {
      setStreaming(false);
      streamRef.current = null;
      if (scrollRaf) cancelAnimationFrame(scrollRaf);
    }
  };

  const handleHistoryClick = async (item) => {
    try {
      const full = await getSolution(item.id);
      setInput(full.problem_text);
      setSolution(full.solution_content);
      setShowHistory(false);
    } catch {
      toast.error("Không tải được lời giải");
    }
  };

  const handleStop = () => {
    streamRef.current?.();
  };

  const handleClear = () => {
    setInput("");
    setSolution("");
  };

  return (
    <div className="flex gap-4 max-w-5xl mx-auto w-full animate-in fade-in duration-300">

      {/* ─── History sidebar ─── */}
      <Card
        className={`w-64 shrink-0 border-0 shadow-sm overflow-hidden ${
          showHistory ? "fixed inset-0 z-50 w-full md:relative md:w-64 md:z-auto" : "hidden md:block"
        }`}
      >
        <CardHeader className="p-3 flex flex-row items-center justify-between bg-muted/30">
          <div className="flex items-center gap-2">
            <History className="h-4 w-4 text-primary" />
            <span className="text-sm font-medium">Lịch sử</span>
            {history.length > 0 && (
              <Badge variant="secondary" className="text-[10px] px-1.5 py-0 h-4">
                {history.length}
              </Badge>
            )}
          </div>
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7 md:hidden"
            onClick={() => setShowHistory(false)}
          >
            <ArrowLeft className="h-3.5 w-3.5" />
          </Button>
        </CardHeader>
        <Separator />
        <ScrollArea className="h-[calc(100vh-220px)]">
          {loadingHistory && (
            <div className="flex justify-center py-8">
              <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
            </div>
          )}
          {!loadingHistory && history.length === 0 && (
            <div className="flex flex-col items-center py-8 gap-2 text-muted-foreground">
              <History className="h-8 w-8 opacity-20" />
              <p className="text-xs">Chưa có lịch sử</p>
            </div>
          )}
          {history.map((item) => (
            <button
              key={item.id}
              onClick={() => handleHistoryClick(item)}
              className="w-full text-left p-3 hover:bg-muted/60 transition-all border-b border-border/50 
                text-xs cursor-pointer group"
            >
              <p className="line-clamp-2 font-medium text-foreground/80 group-hover:text-foreground transition-colors">
                {item.problem_text}
              </p>
              <div className="flex gap-2 mt-1.5 items-center">
                <Badge
                  variant="outline"
                  className={`text-[10px] px-1.5 py-0 h-4 ${
                    TYPE_COLORS[item.problem_type] || TYPE_COLORS.general
                  }`}
                >
                  {TYPE_LABELS[item.problem_type] || item.problem_type}
                </Badge>
                <span className="text-muted-foreground flex items-center gap-0.5">
                  <Clock className="h-2.5 w-2.5" />
                  {new Date(item.created_at).toLocaleDateString("vi-VN")}
                </span>
              </div>
            </button>
          ))}
        </ScrollArea>
      </Card>

      {/* ─── Main area ─── */}
      <div className="flex-1 min-w-0 space-y-4">

        {/* Mobile: show history button */}
        <div className="flex items-center gap-2 md:hidden">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setShowHistory(true)}
            className="gap-1.5"
          >
            <History className="h-3.5 w-3.5" />
            Lịch sử
            {history.length > 0 && (
              <Badge variant="secondary" className="text-[10px] px-1 py-0 h-4 ml-0.5">
                {history.length}
              </Badge>
            )}
          </Button>
        </div>

        {/* ─── Input card ─── */}
        <Card className="border-0 shadow-sm overflow-hidden">
          <CardContent className="p-4 sm:p-5 space-y-3">
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Nhập bài tập cần giải... (Toán, lập trình, logic, ...)"
              rows={4}
              className="w-full rounded-xl border bg-background p-3 sm:p-4 text-sm resize-y min-h-[100px]
                focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary/40
                placeholder:text-muted-foreground/50 transition-all"
              onKeyDown={(e) => {
                if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
                  handleSolve();
                }
              }}
            />
            <div className="flex justify-between items-center">
              <span className="text-[11px] text-muted-foreground hidden sm:inline">
                Ctrl + Enter để gửi
              </span>
              <div className="flex gap-2 ml-auto">
                {(input || solution) && !streaming && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={handleClear}
                    className="text-muted-foreground hover:text-foreground gap-1"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">Xóa</span>
                  </Button>
                )}
                {streaming && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleStop}
                    className="gap-1 text-destructive border-destructive/30 hover:bg-destructive/10"
                  >
                    <SquareIcon className="h-3 w-3 fill-current" />
                    Dừng
                  </Button>
                )}
                <Button
                  size="sm"
                  onClick={handleSolve}
                  disabled={!input.trim() || streaming}
                  className="gap-1.5 bg-gradient-to-r from-primary to-primary/90 shadow-sm transition-all"
                >
                  {streaming ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Send className="h-4 w-4" />
                  )}
                  <span className="hidden sm:inline">
                    {streaming ? "Đang giải..." : "Giải bài"}
                  </span>
                  <span className="sm:hidden">
                    {streaming ? "..." : "Giải"}
                  </span>
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* ─── Result card ─── */}
        {(solution || streaming) && (
          <Card className="border-0 shadow-sm overflow-hidden animate-in fade-in slide-in-from-bottom-2 duration-300">
            <CardHeader className="px-4 sm:px-5 py-3 flex flex-row items-center gap-2 bg-muted/20">
              <div className="w-7 h-7 rounded-lg bg-primary/10 flex items-center justify-center">
                <Sparkles className="h-4 w-4 text-primary" />
              </div>
              <CardTitle className="text-sm font-medium">Lời giải</CardTitle>
              {streaming && (
                <div className="flex items-center gap-1.5 ml-auto">
                  <div className="flex gap-1">
                    {[0, 1, 2].map((i) => (
                      <div
                        key={i}
                        className="w-1.5 h-1.5 rounded-full bg-primary/60"
                        style={{
                          animation: `pulse 1.4s ease-in-out ${i * 0.2}s infinite`,
                        }}
                      />
                    ))}
                  </div>
                  <span className="text-[11px] text-muted-foreground">
                    đang giải...
                  </span>
                </div>
              )}
            </CardHeader>
            <Separator />
            <CardContent className="p-4 sm:p-6" ref={resultRef}>
              <StreamingText text={solution} isStreaming={streaming} />
            </CardContent>
          </Card>
        )}

        {/* ─── Empty state ─── */}
        {!solution && !streaming && (
          <Card className="border-0 shadow-sm overflow-hidden">
            <CardContent className="flex flex-col items-center py-12 sm:py-16 text-center px-4">
              <div className="relative mb-5">
                <div className="absolute inset-0 bg-primary/10 rounded-full blur-xl" />
                <div className="relative w-16 h-16 rounded-full bg-gradient-to-br from-primary/15 to-primary/5 flex items-center justify-center">
                  <Brain className="h-8 w-8 text-primary/40" />
                </div>
              </div>
              <h3 className="text-base font-semibold mb-2">
                AI Giải bài tập
              </h3>
              <p className="text-sm text-muted-foreground max-w-md leading-relaxed">
                Nhập bài tập và AI sẽ tự động phân loại
                <span className="inline-flex gap-1.5 mx-1">
                  <Badge variant="outline" className={`text-[10px] px-1.5 py-0 ${TYPE_COLORS.math}`}>Toán</Badge>
                  <Badge variant="outline" className={`text-[10px] px-1.5 py-0 ${TYPE_COLORS.code}`}>Code</Badge>
                  <Badge variant="outline" className={`text-[10px] px-1.5 py-0 ${TYPE_COLORS.logic}`}>Logic</Badge>
                </span>
                rồi giải chi tiết từng bước.
              </p>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
