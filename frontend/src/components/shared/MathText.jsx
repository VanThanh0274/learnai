import ReactMarkdown from "react-markdown";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";
import { useMemo } from "react";
import { preprocessMath } from "@/utils/mathPreprocess";

/**
 * MathText — renders text that may contain LaTeX formulas.
 * Lightweight alternative to StreamingText for quiz/exam question text.
 * Renders inline: no block-level markdown (headings, lists), just math + text.
 */
export default function MathText({ text, className = "" }) {
  const processed = useMemo(() => preprocessMath(text || ""), [text]);

  if (!text) return null;

  // If no math delimiters found, render as plain text (faster)
  if (!processed.includes("$")) {
    return <span className={className}>{text}</span>;
  }

  return (
    <span className={`math-text-inline ${className}`}>
      <ReactMarkdown
        remarkPlugins={[remarkMath]}
        rehypePlugins={[rehypeKatex]}
        components={{
          // Keep everything inline — no wrapping <p> tags
          p: ({ children }) => <>{children}</>,
        }}
      >
        {processed}
      </ReactMarkdown>
    </span>
  );
}
