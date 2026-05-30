/**
 * Convert LaTeX delimiters that remark-math doesn't recognize:
 *   \[ ... \]  →  $$ ... $$   (display math)
 *   \( ... \)  →  $ ... $     (inline math)
 *   [ ... ]    →  $$ ... $$   (when content looks like LaTeX)
 */
export function preprocessMath(text) {
  if (!text) return text;

  let result = text;

  // \[ ... \]  →  $$ ... $$  (display math — can be multiline)
  result = result.replace(/\\\[([\s\S]*?)\\\]/g, (_, inner) => {
    return `$$${inner.trim()}$$`;
  });

  // \( ... \)  →  $ ... $  (inline math)
  result = result.replace(/\\\(([\s\S]*?)\\\)/g, (_, inner) => {
    return `$${inner.trim()}$`;
  });

  // Standalone [ ... ] that contains LaTeX commands (e.g. \text, \boxed, \frac, \quad, ^, _)
  // Only match lines that start with [ and end with ] and contain LaTeX-like content
  result = result.replace(
    /^\[\s*((?:[^[\]]*(?:\\(?:text|boxed|frac|sqrt|sum|int|lim|quad|qquad|tag|begin|end|perp|cdot|times|div|pm|leq|geq|neq|approx|infty|alpha|beta|gamma|delta|theta|lambda|sigma|pi|phi|omega|mathbb|mathrm|mathbf|mathcal)\b|[\^_{}])[^[\]]*)+)\s*\]$/gm,
    (_, inner) => {
      return `$$${inner.trim()}$$`;
    }
  );

  return result;
}
