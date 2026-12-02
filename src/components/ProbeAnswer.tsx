import { Markdown } from "@/components/Markdown";

/** One model's answer to an open question. Long answers (a written song) fold under their first line. */
export function ProbeAnswer({ text, className = "" }: { text: string | null; className?: string }) {
  const body = (text ?? "").trim();
  if (body.length <= 280) return <Markdown text={body} className={className} />;
  const [first, ...rest] = body.split("\n");
  return (
    <details className="group">
      <summary className={`cursor-pointer list-none ${className}`}>
        {first.replace(/^[#*\s]+|[*\s]+$/g, "")}
        <span className="ml-2 text-xs font-sans text-[var(--link)] group-open:hidden">read it →</span>
      </summary>
      <Markdown text={rest.join("\n").trim()} className="text-sm text-neutral-800 leading-relaxed mt-2" />
    </details>
  );
}
