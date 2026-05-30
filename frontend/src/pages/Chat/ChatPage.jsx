import { useState, useEffect, useRef, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  MessageSquarePlus,
  Send,
  Trash2,
  Loader2,
  FileText,
  ChevronDown,
  BookOpen,
  User,
  Bot,
  PanelLeftClose,
  PanelLeft,
  Sparkles,
  Pencil,
  Check,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { toast } from "sonner";
import ReactMarkdown from "react-markdown";
import remarkMath from "remark-math";
import remarkGfm from "remark-gfm";
import rehypeKatex from "rehype-katex";
import rehypeRaw from "rehype-raw";
import { lazy, Suspense } from "react";

const MermaidDiagram = lazy(() => import("@/components/shared/MermaidDiagram"));
import {
  createConversation,
  getConversations,
  getConversation,
  deleteConversation,
  renameConversation,
  getSendMessageURL,
} from "@/api/chat";
import { getDocuments } from "@/api/documents";
import { preprocessMath } from "@/utils/mathPreprocess";

function SourceCitation({ sources }) {
  const [open, setOpen] = useState(false);
  if (!sources || sources.length === 0) return null;

  return (
    <div className="mt-2">
      <button
        onClick={() => setOpen(!open)}
        className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-colors"
      >
        <BookOpen className="h-3 w-3" />
        <span>Nguồn ({sources.length})</span>
        <ChevronDown
          className={`h-3 w-3 transition-transform duration-200 ${open ? "rotate-180" : ""}`}
        />
      </button>
      {open && (
        <div className="mt-2 space-y-2 animate-in fade-in slide-in-from-top-1 duration-200">
          {sources.map((s, i) => (
            <div
              key={i}
              className="rounded-lg border bg-background/50 p-2.5 text-xs text-muted-foreground"
            >
              <Badge variant="outline" className="mb-1.5 text-[10px] px-1.5 py-0 h-4">
                Chunk #{s.chunk_index}
              </Badge>
              <p className="italic leading-relaxed">&ldquo;{s.chunk_text}&rdquo;</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function MessageBubble({ message, isStreaming }) {
  const isUser = message.role === "user";
  const processedContent = isUser ? message.content : preprocessMath(message.content);

  return (
    <div
      className={`flex gap-2.5 sm:gap-3 animate-in fade-in slide-in-from-bottom-1 duration-200 ${
        isUser ? "justify-end" : "justify-start"
      }`}
    >
      {!isUser && (
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-primary/15 to-primary/5 text-primary mt-1">
          <Bot className="h-4 w-4" />
        </div>
      )}
      <div
        className={`max-w-[85%] sm:max-w-[75%] rounded-2xl px-4 py-3 ${
          isUser
            ? "bg-primary text-primary-foreground rounded-br-md"
            : "bg-muted/60 rounded-bl-md"
        }`}
      >
        {isUser ? (
          <p className="text-sm whitespace-pre-wrap leading-relaxed">{message.content}</p>
        ) : (
          <div className="markdown-body markdown-body-compact max-w-none">
            <ReactMarkdown
              remarkPlugins={[remarkMath, remarkGfm]}
              rehypePlugins={[rehypeKatex, rehypeRaw]}
              components={{
                code({ className, children, ...props }) {
                  const lang = /language-(\w+)/.exec(className || "")?.[1];
                  if (lang === "mermaid") {
                    return (
                      <Suspense fallback={<div className="h-20 bg-muted rounded animate-pulse" />}>
                        <MermaidDiagram chart={String(children).replace(/\n$/, "")} />
                      </Suspense>
                    );
                  }
                  return <code className={className} {...props}>{children}</code>;
                },
              }}
            >
              {processedContent}
            </ReactMarkdown>
            {isStreaming && (
              <span className="inline-block w-2 h-5 bg-primary animate-pulse ml-0.5 rounded-sm" />
            )}
          </div>
        )}
        {!isUser && <SourceCitation sources={message.sources} />}
      </div>
      {isUser && (
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary mt-1">
          <User className="h-4 w-4" />
        </div>
      )}
    </div>
  );
}

export default function ChatPage() {
  const { id: convId } = useParams();
  const navigate = useNavigate();

  const [conversations, setConversations] = useState([]);
  const [currentConv, setCurrentConv] = useState(null);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [streamingContent, setStreamingContent] = useState("");
  const [showNewDialog, setShowNewDialog] = useState(false);
  const [documents, setDocuments] = useState([]);
  const [docsLoading, setDocsLoading] = useState(false);
  const [selectedDocIds, setSelectedDocIds] = useState([]);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [editingId, setEditingId] = useState(null);
  const [editTitle, setEditTitle] = useState("");

  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);
  const abortRef = useRef(null);
  const scrollRafRef = useRef(null);

  const scrollToBottom = useCallback(() => {
    if (scrollRafRef.current) return;
    scrollRafRef.current = requestAnimationFrame(() => {
      scrollRafRef.current = null;
      const el = messagesEndRef.current;
      if (!el) return;
      // Find scrollable parent
      let scrollParent = el.parentElement;
      while (scrollParent && scrollParent !== document.body) {
        const { overflow, overflowY } = getComputedStyle(scrollParent);
        if (overflow === "auto" || overflow === "scroll" ||
            overflowY === "auto" || overflowY === "scroll") break;
        scrollParent = scrollParent.parentElement;
      }
      if (scrollParent && scrollParent !== document.body) {
        const distFromBottom = scrollParent.scrollHeight - scrollParent.scrollTop - scrollParent.clientHeight;
        if (distFromBottom < 150) {
          scrollParent.scrollTop = scrollParent.scrollHeight;
        }
      } else {
        el.scrollIntoView({ behavior: "instant", block: "end" });
      }
    });
  }, []);

  // Load conversation list
  useEffect(() => {
    async function loadList() {
      try {
        const list = await getConversations();
        setConversations(list);
      } catch {
        // silent
      } finally {
        setLoading(false);
      }
    }
    loadList();
  }, []);

  // Load selected conversation
  useEffect(() => {
    if (!convId) {
      setCurrentConv(null);
      setMessages([]);
      return;
    }

    let cancelled = false;
    async function loadConv() {
      try {
        const conv = await getConversation(convId);
        if (!cancelled) {
          setCurrentConv(conv);
          setMessages(conv.messages);
        }
      } catch {
        if (!cancelled) {
          toast.error("Không tìm thấy hội thoại");
          navigate("/chat");
        }
      }
    }
    loadConv();
    return () => { cancelled = true; };
  }, [convId, navigate]);

  // Auto-scroll on new messages
  useEffect(() => {
    scrollToBottom();
  }, [messages, streamingContent, scrollToBottom]);

  // Hide sidebar on mobile when selecting a conversation
  useEffect(() => {
    if (convId && window.innerWidth < 768) {
      setSidebarOpen(false);
    }
  }, [convId]);

  // Open new conversation dialog
  const handleNewConversation = async () => {
    setShowNewDialog(true);
    setSelectedDocIds([]);
    setDocsLoading(true);
    try {
      const docs = await getDocuments();
      setDocuments(docs.filter((d) => d.status === "ready"));
    } catch {
      toast.error("Không tải được danh sách tài liệu");
    } finally {
      setDocsLoading(false);
    }
  };

  const toggleDocSelection = (docId) => {
    setSelectedDocIds((prev) => {
      if (prev.includes(docId)) return prev.filter((id) => id !== docId);
      if (prev.length >= 3) {
        toast.error("Tối đa 3 tài liệu");
        return prev;
      }
      return [...prev, docId];
    });
  };

  const handleCreateChat = async () => {
    if (selectedDocIds.length === 0) {
      toast.error("Chọn ít nhất 1 tài liệu");
      return;
    }
    setShowNewDialog(false);
    try {
      const conv = await createConversation(selectedDocIds);
      setConversations((prev) => [
        {
          id: conv.id,
          document_ids: conv.document_ids,
          title: conv.title,
          message_count: 0,
          created_at: conv.created_at,
          updated_at: conv.updated_at,
        },
        ...prev,
      ]);
      navigate(`/chat/${conv.id}`);
    } catch (err) {
      toast.error(err.response?.data?.detail || "Tạo hội thoại thất bại");
    }
  };

  const handleRename = async (id) => {
    const trimmed = editTitle.trim();
    if (!trimmed) {
      setEditingId(null);
      return;
    }
    try {
      await renameConversation(id, trimmed);
      setConversations((prev) =>
        prev.map((c) => (c.id === id ? { ...c, title: trimmed } : c))
      );
      if (currentConv?.id === id) {
        setCurrentConv((prev) => ({ ...prev, title: trimmed }));
      }
    } catch {
      toast.error("Đổi tên thất bại");
    }
    setEditingId(null);
  };

  // Send message with SSE streaming
  const handleSend = async () => {
    const question = input.trim();
    if (!question || sending || !convId) return;

    setInput("");
    setSending(true);
    setStreamingContent("");

    // Add user message immediately
    const userMsg = { role: "user", content: question, sources: [] };
    setMessages((prev) => [...prev, userMsg]);

    const controller = new AbortController();
    abortRef.current = controller;
    const token = localStorage.getItem("token");
    const url = getSendMessageURL(convId);

    try {
      const response = await fetch(url, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
          Accept: "text/event-stream",
        },
        body: JSON.stringify({ content: question }),
        signal: controller.signal,
      });

      if (!response.ok) {
        const errData = await response.json().catch(() => null);
        throw new Error(errData?.detail || `HTTP ${response.status}`);
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let collected = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() || "";

        for (const line of lines) {
          if (!line.startsWith("data: ")) continue;
          const payload = line.slice(6).trim();
          if (payload === "[DONE]") continue;

          try {
            const parsed = JSON.parse(payload);
            if (parsed.error) {
              toast.error(parsed.error);
            } else if (parsed.content) {
              collected += parsed.content;
              setStreamingContent(collected);
            }
          } catch {
            // ignore malformed
          }
        }
      }

      // Replace streaming with final message — reload to get sources
      setStreamingContent("");
      const updatedConv = await getConversation(convId);
      setMessages(updatedConv.messages);
      setCurrentConv(updatedConv);

      // Update list sidebar
      setConversations((prev) =>
        prev.map((c) =>
          c.id === convId
            ? {
                ...c,
                message_count: updatedConv.messages.length,
                updated_at: updatedConv.updated_at,
              }
            : c
        )
      );
    } catch (err) {
      if (err.name !== "AbortError") {
        toast.error(err.message || "Gửi tin nhắn thất bại");
        // Remove the optimistic user message on error
        setMessages((prev) => prev.slice(0, -1));
      }
    } finally {
      setSending(false);
      setStreamingContent("");
      abortRef.current = null;
      inputRef.current?.focus();
    }
  };

  // Delete conversation
  const handleDelete = async (id, e) => {
    e.stopPropagation();
    if (!confirm("Xóa hội thoại này?")) return;
    try {
      await deleteConversation(id);
      setConversations((prev) => prev.filter((c) => c.id !== id));
      if (convId === id) {
        navigate("/chat");
      }
      toast.success("Đã xóa hội thoại");
    } catch {
      toast.error("Xóa thất bại");
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  if (loading) {
    return (
      <div className="flex gap-4 h-[calc(100vh-8rem)] animate-in fade-in duration-300">
        <div className="w-72 space-y-2 hidden md:block">
          {[...Array(5)].map((_, i) => (
            <Skeleton key={i} className="h-16 rounded-xl" />
          ))}
        </div>
        <Skeleton className="flex-1 rounded-xl" />
      </div>
    );
  }

  return (
    <div className="flex gap-0 md:gap-4 h-[calc(100vh-8rem)] animate-in fade-in duration-300">

      {/* ─── Sidebar ─── */}
      <div
        className={`
          ${sidebarOpen ? "fixed inset-0 z-50 bg-background md:relative md:z-auto" : "hidden"}
          md:block w-full md:w-72 shrink-0 flex flex-col
        `}
      >
        {/* Sidebar header */}
        <div className="flex items-center gap-2 mb-3">
          <Button
            className="flex-1 gap-2 shadow-sm"
            onClick={handleNewConversation}
          >
            <MessageSquarePlus className="h-4 w-4" />
            Hội thoại mới
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="shrink-0 md:hidden"
            onClick={() => setSidebarOpen(false)}
          >
            <PanelLeftClose className="h-4 w-4" />
          </Button>
        </div>

        {/* Conversation list */}
        <ScrollArea className="flex-1">
          <div className="space-y-1 pr-1">
            {conversations.length === 0 ? (
              <div className="flex flex-col items-center py-8 gap-2 text-muted-foreground">
                <Bot className="h-8 w-8 opacity-20" />
                <p className="text-xs">Chưa có hội thoại nào</p>
              </div>
            ) : (
              conversations.map((c) => (
                <div
                  key={c.id}
                  onClick={() => navigate(`/chat/${c.id}`)}
                  className={`group flex items-start justify-between gap-2 rounded-xl p-3 cursor-pointer transition-all ${
                    convId === c.id
                      ? "bg-primary/10 border border-primary/20 shadow-sm"
                      : "hover:bg-muted/50"
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    {editingId === c.id ? (
                      <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                        <input
                          autoFocus
                          value={editTitle}
                          onChange={(e) => setEditTitle(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") handleRename(c.id);
                            if (e.key === "Escape") setEditingId(null);
                          }}
                          className="text-sm font-medium bg-background border rounded px-1.5 py-0.5 w-full"
                        />
                        <Button variant="ghost" size="icon" className="h-5 w-5 shrink-0" onClick={() => handleRename(c.id)}>
                          <Check className="h-3 w-3" />
                        </Button>
                        <Button variant="ghost" size="icon" className="h-5 w-5 shrink-0" onClick={() => setEditingId(null)}>
                          <X className="h-3 w-3" />
                        </Button>
                      </div>
                    ) : (
                      <p
                        className={`text-sm font-medium truncate ${convId === c.id ? "text-primary" : ""}`}
                        onDoubleClick={(e) => {
                          e.stopPropagation();
                          setEditingId(c.id);
                          setEditTitle(c.title);
                        }}
                      >
                        {c.title}
                      </p>
                    )}
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {c.message_count} tin nhắn
                    </p>
                  </div>
                  <div className="flex flex-col gap-0.5 shrink-0">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-6 w-6 opacity-0 group-hover:opacity-100 transition-opacity"
                      onClick={(e) => {
                        e.stopPropagation();
                        setEditingId(c.id);
                        setEditTitle(c.title);
                      }}
                    >
                      <Pencil className="h-3 w-3" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-6 w-6 opacity-0 group-hover:opacity-100 transition-opacity"
                      onClick={(e) => handleDelete(c.id, e)}
                    >
                      <Trash2 className="h-3 w-3" />
                    </Button>
                  </div>
                </div>
              ))
            )}
          </div>
        </ScrollArea>
      </div>

      <Separator orientation="vertical" className="hidden md:block" />

      {/* ─── Main chat area ─── */}
      <div className="flex-1 flex flex-col min-w-0">
        {!convId ? (
          /* Empty state — no conversation selected */
          <div className="flex-1 flex flex-col items-center justify-center text-center px-4">
            <div className="relative mb-5">
              <div className="absolute inset-0 bg-primary/10 rounded-full blur-xl" />
              <div className="relative w-16 h-16 rounded-full bg-gradient-to-br from-primary/15 to-primary/5 flex items-center justify-center">
                <Bot className="h-8 w-8 text-primary/40" />
              </div>
            </div>
            <h3 className="text-lg font-semibold">Chat AI</h3>
            <p className="text-muted-foreground text-sm mt-1.5 max-w-md leading-relaxed">
              Chọn một hội thoại hoặc tạo hội thoại mới để bắt đầu hỏi đáp
              dựa trên tài liệu của bạn.
            </p>
            <div className="flex gap-2 mt-5">
              {/* Mobile: toggle sidebar */}
              <Button
                variant="outline"
                className="md:hidden gap-2"
                onClick={() => setSidebarOpen(true)}
              >
                <PanelLeft className="h-4 w-4" />
                Danh sách
              </Button>
              <Button className="gap-2 shadow-sm" onClick={handleNewConversation}>
                <MessageSquarePlus className="h-4 w-4" />
                Tạo hội thoại mới
              </Button>
            </div>
          </div>
        ) : (
          <>
            {/* Chat header */}
            {currentConv && (
              <div className="flex items-center gap-3 pb-3 border-b mb-3">
                {/* Mobile: back to sidebar */}
                <Button
                  variant="ghost"
                  size="icon"
                  className="shrink-0 md:hidden h-8 w-8"
                  onClick={() => setSidebarOpen(true)}
                >
                  <PanelLeft className="h-4 w-4" />
                </Button>
                <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                  <Sparkles className="h-4 w-4 text-primary" />
                </div>
                <div className="min-w-0 flex-1">
                  <h3 className="text-sm font-semibold truncate">
                    {currentConv.title}
                  </h3>
                  <p className="text-xs text-muted-foreground">
                    {messages.length} tin nhắn
                  </p>
                </div>
              </div>
            )}

            {/* Messages area */}
            <ScrollArea className="flex-1 pr-2 sm:pr-4">
              <div className="space-y-4 sm:space-y-5 py-2">
                {messages.length === 0 && !streamingContent && (
                  <div className="text-center py-12">
                    <Bot className="h-12 w-12 text-muted-foreground/20 mx-auto mb-3" />
                    <p className="text-sm text-muted-foreground">
                      Hãy gửi câu hỏi để bắt đầu trò chuyện
                    </p>
                  </div>
                )}
                {messages.map((msg, i) => (
                  <MessageBubble key={i} message={msg} />
                ))}
                {streamingContent && (
                  <MessageBubble
                    message={{
                      role: "assistant",
                      content: streamingContent,
                      sources: [],
                    }}
                    isStreaming
                  />
                )}
                <div ref={messagesEndRef} />
              </div>
            </ScrollArea>

            {/* Input area */}
            <div className="pt-3 border-t mt-auto">
              <div className="flex gap-2 items-end">
                <textarea
                  ref={inputRef}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder="Nhập câu hỏi..."
                  disabled={sending}
                  rows={1}
                  className="flex-1 resize-none rounded-xl border bg-background px-4 py-3 text-sm
                    focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary/30
                    disabled:opacity-50 transition-all placeholder:text-muted-foreground/50"
                  style={{ minHeight: "44px", maxHeight: "120px" }}
                  onInput={(e) => {
                    e.target.style.height = "44px";
                    e.target.style.height = e.target.scrollHeight + "px";
                  }}
                />
                <Button
                  size="icon"
                  className="h-11 w-11 shrink-0 rounded-xl shadow-sm transition-all bg-gradient-to-br from-primary to-primary/90"
                  onClick={handleSend}
                  disabled={!input.trim() || sending}
                >
                  {sending ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Send className="h-4 w-4" />
                  )}
                </Button>
              </div>
              <p className="text-[11px] text-muted-foreground mt-1.5 text-center hidden sm:block">
                Enter để gửi · Shift+Enter xuống dòng
              </p>
            </div>
          </>
        )}
      </div>

      {/* New conversation dialog — multi-doc select */}
      <Dialog open={showNewDialog} onOpenChange={setShowNewDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <FileText className="h-5 w-5 text-primary" />
              Chọn tài liệu để chat (tối đa 3)
            </DialogTitle>
          </DialogHeader>
          {docsLoading ? (
            <div className="space-y-2">
              {[...Array(3)].map((_, i) => (
                <Skeleton key={i} className="h-14 rounded-xl" />
              ))}
            </div>
          ) : documents.length === 0 ? (
            <div className="text-center py-8">
              <FileText className="h-10 w-10 text-muted-foreground/30 mx-auto mb-2" />
              <p className="text-sm text-muted-foreground">
                Chưa có tài liệu nào sẵn sàng.
                <br />
                Hãy upload tài liệu trước.
              </p>
            </div>
          ) : (
            <>
              <ScrollArea className="max-h-72">
                <div className="space-y-1.5">
                  {documents.map((doc) => {
                    const selected = selectedDocIds.includes(doc.id);
                    return (
                      <button
                        key={doc.id}
                        onClick={() => toggleDocSelection(doc.id)}
                        className={`w-full flex items-center gap-3 rounded-xl p-3 text-left transition-all border ${
                          selected
                            ? "border-primary bg-primary/5"
                            : "border-transparent hover:bg-muted/60 hover:border-border"
                        }`}
                      >
                        <div className={`w-5 h-5 rounded border-2 flex items-center justify-center shrink-0 transition-colors ${
                          selected ? "bg-primary border-primary" : "border-muted-foreground/30"
                        }`}>
                          {selected && <Check className="h-3 w-3 text-primary-foreground" />}
                        </div>
                        <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                          <FileText className="h-4 w-4 text-primary" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-medium truncate">{doc.title}</p>
                          <p className="text-xs text-muted-foreground">
                            {doc.chunk_count} chunks · {doc.file_type?.toUpperCase()}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </ScrollArea>
              {selectedDocIds.length > 0 && (
                <Button onClick={handleCreateChat} className="w-full mt-2">
                  <MessageSquarePlus className="h-4 w-4 mr-2" />
                  Tạo hội thoại ({selectedDocIds.length} tài liệu)
                </Button>
              )}
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
