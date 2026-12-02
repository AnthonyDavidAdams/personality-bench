/**
 * Lab and model-family marks, used only to identify whose model a row is about.
 * Files in public/logos come from @lobehub/icons-static-svg 1.107.0 (MIT); the marks themselves
 * belong to their owners.
 */
const FAMILY: [RegExp, string, string][] = [
  [/^anthropic\//, "claude-color", "Claude"],
  [/^openai\//, "openai", "OpenAI"],
  [/^google\//, "gemini-color", "Gemini"],
  [/^x-ai\//, "grok", "Grok"],
  [/^deepseek\//, "deepseek-color", "DeepSeek"],
  [/^meta-llama\//, "meta-color", "Meta"],
  [/^mistralai\//, "mistral-color", "Mistral"],
];
const LAB: Record<string, [string, string]> = {
  anthropic: ["anthropic", "Anthropic"],
  openai: ["openai", "OpenAI"],
  google: ["google-color", "Google"],
  xai: ["xai", "xAI"],
  deepseek: ["deepseek-color", "DeepSeek"],
  meta: ["meta-color", "Meta"],
  mistral: ["mistral-color", "Mistral"],
};

function Mark({ file, label, size, className }: { file: string; label: string; size: number; className: string }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={`/logos/${file}.svg`} alt={`${label} logo`} width={size} height={size} className={`inline-block flex-shrink-0 ${className}`} style={{ width: size, height: size }} />;
}

/** The model family's mark (Claude, Gemini, Grok…) for an OpenRouter model id. Nothing if unknown. */
export function ModelLogo({ modelId, size = 16, className = "" }: { modelId: string; size?: number; className?: string }) {
  const hit = FAMILY.find(([re]) => re.test(modelId));
  return hit ? <Mark file={hit[1]} label={hit[2]} size={size} className={className} /> : null;
}

/** The lab's own mark (Anthropic, Google, xAI…) for a vendor key from the models table. */
export function LabLogo({ vendor, size = 16, className = "" }: { vendor: string; size?: number; className?: string }) {
  const hit = LAB[vendor?.toLowerCase()];
  return hit ? <Mark file={hit[0]} label={hit[1]} size={size} className={className} /> : null;
}
