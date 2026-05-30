import ReactMarkdown from "react-markdown";
import remarkMath from "remark-math";
import remarkGfm from "remark-gfm";
import rehypeKatex from "rehype-katex";
import rehypeRaw from "rehype-raw";
import { useEffect, useRef, useMemo, useCallback, lazy, Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { preprocessMath } from "@/utils/mathPreprocess";

const MermaidDiagram = lazy(() => import("./MermaidDiagram"));

/**
 * StreamingText — renders AI-generated markdown with smooth auto-scroll.
 *
 * Key optimizations:
 * - Throttled scroll via requestAnimationFrame (no competing smooth scrolls)
 * - CSS scroll-behavior: smooth on the container
 * - Cursor blink animation for streaming indicator
 */
export default function StreamingText({ text, isStreaming }) {
  const containerRef = useRef(null);
  const rafRef = useRef(null);
  const lastScrollRef = useRef(0);

  // Custom renderers for code blocks (mermaid diagrams) - MUST be before any early returns
  const components = useMemo(() => ({
    code({ className, children, ...props }) {
      const match = /language-(\w+)/.exec(className || "");
      const lang = match ? match[1] : "";
      const codeStr = String(children).replace(/\n$/, "");

      if (lang === "mermaid") {
        return (
          <Suspense fallback={<Skeleton className="h-32 w-full rounded-lg" />}>
            <MermaidDiagram chart={codeStr} />
          </Suspense>
        );
      }

      // Regular code block (inside <pre>)
      return (
        <code className={className} {...props}>
          {children}
        </code>
      );
    },
  }), []);

  // Smooth auto-scroll: uses instant scrollTop assignment + CSS scroll-behavior
  // to avoid competing smooth-scroll animations (which cause jitter).
  const scrollToBottom = useCallback(() => {
    const now = Date.now();
    // Throttle to max once every 80ms to avoid excessive scroll updates
    if (now - lastScrollRef.current < 80) return;
    if (rafRef.current) return;
    lastScrollRef.current = now;
    rafRef.current = requestAnimationFrame(() => {
      rafRef.current = null;
      const el = containerRef.current;
      if (!el) return;

      // Find the nearest scrollable ancestor
      let scrollParent = el.parentElement;
      while (scrollParent && scrollParent !== document.body) {
        const { overflow, overflowY } = getComputedStyle(scrollParent);
        if (overflow === "auto" || overflow === "scroll" ||
            overflowY === "auto" || overflowY === "scroll") {
          break;
        }
        scrollParent = scrollParent.parentElement;
      }

      if (scrollParent && scrollParent !== document.body) {
        // Only auto-scroll if user is near the bottom (within 150px)
        const distFromBottom = scrollParent.scrollHeight - scrollParent.scrollTop - scrollParent.clientHeight;
        if (distFromBottom < 150) {
          scrollParent.scrollTop = scrollParent.scrollHeight;
        }
      } else {
        const distFromBottom = document.documentElement.scrollHeight - window.scrollY - window.innerHeight;
        if (distFromBottom < 150) {
          window.scrollTo({ top: document.documentElement.scrollHeight, behavior: "instant" });
        }
      }
    });
  }, []);

  // Auto-scroll during streaming
  useEffect(() => {
    if (isStreaming && text) {
      scrollToBottom();
    }
    return () => {
      if (rafRef.current) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [text, isStreaming, scrollToBottom]);

  // Preprocess math delimiters
  const processedText = useMemo(() => preprocessMath(text), [text]);

  if (!text && isStreaming) {
    return (
      <div className="space-y-3 animate-in fade-in duration-500">
        <div className="flex items-center gap-2.5 text-sm text-muted-foreground mb-4">
          <span className="flex gap-1">
            <span className="inline-block w-2 h-2 bg-primary rounded-full animate-bounce" style={{ animationDelay: "0ms" }} />
            <span className="inline-block w-2 h-2 bg-primary rounded-full animate-bounce" style={{ animationDelay: "150ms" }} />
            <span className="inline-block w-2 h-2 bg-primary rounded-full animate-bounce" style={{ animationDelay: "300ms" }} />
          </span>
          AI đang sinh nội dung...
        </div>
        <Skeleton className="h-5 w-3/4" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-5/6" />
        <Skeleton className="h-4 w-2/3" />
        <Skeleton className="h-4 w-4/5" />
      </div>
    );
  }

  if (!text && !isStreaming) {
    return null;
  }

  return (
    <div
      ref={containerRef}
      className="markdown-body streaming-content"
    >
      <ReactMarkdown
        remarkPlugins={[remarkMath, remarkGfm]}
        rehypePlugins={[rehypeKatex, rehypeRaw]}
        components={components}
      >
        {processedText}
      </ReactMarkdown>
      {isStreaming && (
        <span className="streaming-cursor" />
      )}
    </div>
  );
}
