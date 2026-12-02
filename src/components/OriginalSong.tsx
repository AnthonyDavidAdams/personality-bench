import { parseOriginal } from "@/lib/probes";
import { ProbeAnswer } from "@/components/ProbeAnswer";
import { SunoPlayer } from "@/components/SunoPlayer";
import { sunoClips } from "@/lib/suno";

/** A song a model wrote: title, then its own style brief and lyrics folded underneath. */
export function OriginalSong({ text, runId, className = "" }: { text: string | null; runId?: string; className?: string }) {
  const song = parseOriginal(text);
  const clips = sunoClips(runId);
  if (!song) return <ProbeAnswer text={text} className={className} />;
  return (
    <div>
    <details className="group">
      <summary className={`cursor-pointer list-none ${className}`}>
        {song.title}
        <span className="ml-2 text-xs font-sans text-[var(--link)] group-open:hidden">read it →</span>
      </summary>
      <div className="text-xs text-neutral-600 bg-[var(--soft)] rounded px-3 py-2 mt-2 font-sans">
        <strong className="text-neutral-800">How it should sound, in the model&rsquo;s words:</strong> {song.style}
      </div>
      <div className="whitespace-pre-wrap text-sm font-sans text-neutral-800 leading-relaxed mt-3">{song.lyrics}</div>
    </details>
    {clips.length > 0 ? <SunoPlayer clips={clips} title={song.title} /> : null}
    </div>
  );
}
