import { useState, useRef, useCallback, useEffect, lazy, Suspense } from "react";
import { MessageCircle, X, Send, Loader2, Bot, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import ReactMarkdown from "react-markdown";
import remarkMath from "remark-math";
import remarkGfm from "remark-gfm";
import rehypeKatex from "rehype-katex";
import rehypeRaw from "rehype-raw";
import { preprocessMath } from "@/utils/mathPreprocess";

const MermaidDiagram = lazy(() => import("./MermaidDiagram"));
import {
  createConversation,
  getConversation,
  getSendMessageURL,
} from "@/api/chat";

export default function ChatBubbleWidget({ documentIds = [], contextTitle = "", lessonContent = "" }) {
  const [open, setOpen] = useState(false);
  const [convId, setConvId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [streaming, setStreaming] = useState("");
  const [initializing, setInitializing] = useState(false);

  const messagesEndRef = useRef(null);
  const scrollAreaRef = useRef(null);
  const inputRef = useRef(null);
  const abortRef = useRef(null);

  const scrollToBottom = useCallback(() => {
    const el = scrollAreaRef.current;
    if (el) {
      requestAnimationFrame(() => {
        el.scrollTop = el.scrollHeight;
      });
    }
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages, streaming, scrollToBottom]);

  useEffect(() => {
    if (open && inputRef.current) {
      inputRef.current.focus();
    }
  }, [open]);

  const ensureConversation = async () => {
    if (convId) return convId;
    setInitializing(true);
    try {
      const conv = await createConversation(
        documentIds,
        contextTitle ? `Chat: ${contextTitle}` : undefined
      );
      setConvId(conv.id);
      return conv.id;
    } catch {
      return null;
    } finally {
      setInitializing(false);
    }
  };

  const handleSend = async () => {
    const q = input.trim();
    if (!q || sending) return;

    setInput("");
    setSending(true);
    setStreaming("");

    const userMsg = { role: "user", content: q, sources: [] };
    setMessages((prev) => [...prev, userMsg]);

    const cid = await ensureConversation();
    if (!cid) {
      setSending(false);
      return;
    }

    const controller = new AbortController();
    abortRef.current = controller;
    const token = localStorage.getItem("token");
    const url = getSendMessageURL(cid);

    try {
      const response = await fetch(url, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
          Accept: "text/event-stream",
        },
        body: JSON.stringify({
          content: q,
          lesson_context: lessonContent || undefined,
        }),
        signal: controller.signal,
      });

      if (!response.ok) throw new Error(`HTTP ${response.status}`);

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
            if (parsed.content) {
              collected += parsed.content;
              setStreaming(collected);
            }
          } catch { /* ignore */ }
        }
      }

      setStreaming("");
      const updated = await getConversation(cid);
      setMessages(updated.messages);
    } catch (err) {
      if (err.name !== "AbortError") {
        setMessages((prev) => prev.slice(0, -1));
      }
    } finally {
      setSending(false);
      setStreaming("");
      abortRef.current = null;
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <>
      {/* Floating button */}
      <button
        onClick={() => setOpen(!open)}
        className="fixed bottom-6 right-6 z-50 w-14 h-14 rounded-full bg-primary text-primary-foreground shadow-lg
          hover:scale-105 active:scale-95 transition-all flex items-center justify-center"
      >
        {open ? <X className="h-6 w-6" /> : <MessageCircle className="h-6 w-6" />}
        {!open && messages.length > 0 && (
          <span className="absolute -top-1 -right-1 w-5 h-5 bg-destructive text-destructive-foreground rounded-full text-[10px] flex items-center justify-center font-bold">
            {messages.length}
          </span>
        )}
      </button>

      {/* Chat panel */}
      {open && (
        <div className="fixed bottom-24 right-6 z-50 w-[360px] max-w-[calc(100vw-3rem)] h-[500px] max-h-[calc(100vh-8rem)]
          bg-background border rounded-2xl shadow-2xl flex flex-col animate-in slide-in-from-bottom-4 fade-in duration-200">
          {/* Header */}
          <div className="flex items-center gap-2 px-4 py-3 border-b shrink-0">
            <div className="w-7 h-7 rounded-lg bg-primary/10 flex items-center justify-center">
              <Bot className="h-4 w-4 text-primary" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold truncate">Chat AI</p>
              <p className="text-[10px] text-muted-foreground truncate">
                {contextTitle || "Hỏi đáp"}
              </p>
            </div>
            <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setOpen(false)}>
              <X className="h-4 w-4" />
            </Button>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto px-3" ref={scrollAreaRef}>
            <div className="space-y-3 py-3">
              {messages.length === 0 && !streaming && (
                <div className="text-center py-8">
                  <Bot className="h-8 w-8 text-muted-foreground/20 mx-auto mb-2" />
                  <p className="text-xs text-muted-foreground">Hãy đặt câu hỏi về bài học</p>
                </div>
              )}
              {messages.map((msg, i) => (
                <div key={i} className={`flex gap-2 ${msg.role === "user" ? "justify-end" : "justify-start"}`}>
                  {msg.role !== "user" && (
                    <div className="w-6 h-6 rounded-full bg-primary/10 flex items-center justify-center shrink-0 mt-0.5">
                      <Bot className="h-3 w-3 text-primary" />
                    </div>
                  )}
                  <div className={`max-w-[80%] rounded-xl px-3 py-2 text-sm ${
                    msg.role === "user"
                      ? "bg-primary text-primary-foreground rounded-br-sm"
                      : "bg-muted/60 rounded-bl-sm"
                  }`}>
                    {msg.role === "user" ? (
                      <p className="whitespace-pre-wrap text-xs leading-relaxed">{msg.content}</p>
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
                                  <Suspense fallback={<div className="h-16 bg-muted rounded animate-pulse" />}>
                                    <MermaidDiagram chart={String(children).replace(/\n$/, "")} />
                                  </Suspense>
                                );
                              }
                              return <code className={className} {...props}>{children}</code>;
                            },
                          }}
                        >
                          {preprocessMath(msg.content)}
                        </ReactMarkdown>
                      </div>
                    )}
                  </div>
                  {msg.role === "user" && (
                    <div className="w-6 h-6 rounded-full bg-primary/10 flex items-center justify-center shrink-0 mt-0.5">
                      <User className="h-3 w-3 text-primary" />
                    </div>
                  )}
                </div>
              ))}
              {streaming && (
                <div className="flex gap-2 justify-start">
                  <div className="w-6 h-6 rounded-full bg-primary/10 flex items-center justify-center shrink-0 mt-0.5">
                    <Bot className="h-3 w-3 text-primary" />
                  </div>
                  <div className="max-w-[80%] rounded-xl px-3 py-2 text-sm bg-muted/60 rounded-bl-sm">
                    <div className="markdown-body markdown-body-compact max-w-none">
                      <ReactMarkdown
                        remarkPlugins={[remarkMath, remarkGfm]}
                        rehypePlugins={[rehypeKatex, rehypeRaw]}
                        components={{
                          code({ className, children, ...props }) {
                            const lang = /language-(\w+)/.exec(className || "")?.[1];
                            if (lang === "mermaid") {
                              return (
                                <Suspense fallback={<div className="h-16 bg-muted rounded animate-pulse" />}>
                                  <MermaidDiagram chart={String(children).replace(/\n$/, "")} />
                                </Suspense>
                              );
                            }
                            return <code className={className} {...props}>{children}</code>;
                          },
                        }}
                      >
                        {preprocessMath(streaming)}
                      </ReactMarkdown>
                      <span className="inline-block w-1.5 h-4 bg-primary animate-pulse ml-0.5 rounded-sm" />
                    </div>
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>
          </div>

          {/* Input */}
          <div className="px-3 py-2 border-t shrink-0">
            <div className="flex gap-2 items-end">
              <textarea
                ref={inputRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Hỏi về bài học..."
                disabled={sending || initializing}
                rows={1}
                className="flex-1 resize-none rounded-lg border bg-background px-3 py-2 text-xs
                  focus:outline-none focus:ring-1 focus:ring-primary/30 disabled:opacity-50"
                style={{ minHeight: "36px", maxHeight: "80px" }}
                onInput={(e) => {
                  e.target.style.height = "36px";
                  e.target.style.height = e.target.scrollHeight + "px";
                }}
              />
              <Button
                size="icon"
                className="h-9 w-9 shrink-0 rounded-lg"
                onClick={handleSend}
                disabled={!input.trim() || sending || initializing}
              >
                {sending || initializing ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Send className="h-3.5 w-3.5" />
                )}
              </Button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
