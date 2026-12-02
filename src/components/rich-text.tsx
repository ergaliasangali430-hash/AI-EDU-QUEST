/** Tiny, safe markdown renderer for AI replies: code blocks, **bold**, `code`, bullet lists. */
import { Fragment } from "react";

function inline(text: string, key: string) {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return parts.map((p, i) => {
    if (p.startsWith("**") && p.endsWith("**")) return <strong key={`${key}-${i}`}>{p.slice(2, -2)}</strong>;
    if (p.startsWith("`") && p.endsWith("`"))
      return (
        <code key={`${key}-${i}`} className="rounded-md bg-brand-soft px-1.5 py-0.5 font-mono text-[0.9em] text-brand-dark">
          {p.slice(1, -1)}
        </code>
      );
    return <Fragment key={`${key}-${i}`}>{p}</Fragment>;
  });
}

export function RichText({ text }: { text: string }) {
  const blocks = text.split(/```(?:\w+)?\n?([\s\S]*?)```/g);
  return (
    <div className="space-y-2 leading-relaxed">
      {blocks.map((b, i) =>
        i % 2 === 1 ? (
          <pre key={i} className="code text-sm">
            {b.trimEnd()}
          </pre>
        ) : (
          b
            .split("\n")
            .filter((l, j, arr) => l.trim() || (j > 0 && j < arr.length - 1))
            .map((line, j) => {
              const li = line.match(/^\s*(?:[-•*]|\d+\.)\s+(.*)/);
              if (li)
                return (
                  <div key={`${i}-${j}`} className="flex gap-2 pl-1">
                    <span className="text-brand">•</span>
                    <span>{inline(li[1], `${i}-${j}`)}</span>
                  </div>
                );
              return line.trim() ? <p key={`${i}-${j}`}>{inline(line, `${i}-${j}`)}</p> : <div key={`${i}-${j}`} className="h-1" />;
            })
        ),
      )}
    </div>
  );
}
