import { Fragment, useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { useSound } from '../context/SoundContext';

const TOKEN_REGEX =
  /(\/\/[^\n]*|#[^\n]*|`[^`]*`|'[^'\n]*'|"[^"\n]*"|\b(?:import|from|export|function|async|await|return|const|let|type|interface|def|while|for|if|else|try|except|in|not|and|or|true|false|null|None|True|False)\b|\b\d+(?:\.\d+)?\b)/g;

function highlightLine(line: string) {
  const parts = line.split(TOKEN_REGEX);
  return parts.map((part, idx) => {
    if (!part) return null;
    if (part.startsWith('//') || part.startsWith('#')) {
      return (
        <span key={idx} className="text-zinc-500 italic">
          {part}
        </span>
      );
    }
    if (
      part.startsWith("'") ||
      part.startsWith('"') ||
      part.startsWith('`')
    ) {
      return (
        <span key={idx} className="text-emerald-300/90">
          {part}
        </span>
      );
    }
    if (/^\d+(?:\.\d+)?$/.test(part)) {
      return (
        <span key={idx} className="text-amber-300/90">
          {part}
        </span>
      );
    }
    if (
      /^(import|from|export|function|async|await|return|const|let|type|interface|def|while|for|if|else|try|except|in|not|and|or|true|false|null|None|True|False)$/.test(
        part,
      )
    ) {
      return (
        <span key={idx} className="text-teal-300 font-medium">
          {part}
        </span>
      );
    }
    return <Fragment key={idx}>{part}</Fragment>;
  });
}

interface BlogCodeBlockProps {
  lang: string;
  filename: string;
  snippet: string;
}

export default function BlogCodeBlock({ lang, filename, snippet }: BlogCodeBlockProps) {
  const [copied, setCopied] = useState(false);
  const { playGlassClick, playSuccessChime } = useSound();

  const handleCopy = () => {
    playGlassClick();
    navigator.clipboard?.writeText(snippet).then(() => {
      setCopied(true);
      playSuccessChime();
      window.setTimeout(() => setCopied(false), 1800);
    });
  };

  const lines = snippet.split('\n');

  return (
    <div className="my-7 rounded-2xl border border-white/[0.11] bg-[#0B0D13] overflow-hidden shadow-[0_18px_46px_rgba(0,0,0,0.45)]">
      <div className="flex items-center justify-between gap-3 px-4 py-2.5 border-b border-white/[0.08] bg-white/[0.025]">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="text-[11px] font-mono text-white/75 truncate">{filename}</span>
          <span className="rounded-full border border-white/[0.1] bg-white/[0.04] px-2 py-0.5 text-[9.5px] font-mono uppercase tracking-[0.14em] text-[#99F6E4]">
            {lang}
          </span>
        </div>

        <button
          type="button"
          data-cursor="copy"
          onClick={handleCopy}
          aria-label={`Copy ${filename} snippet`}
          className="rounded-full border border-white/[0.12] bg-white/[0.04] hover:bg-white/[0.1] px-2.5 py-1 text-[10.5px] font-mono uppercase tracking-[0.14em] text-white/75 hover:text-white inline-flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
        >
          {copied ? (
            <>
              <Check className="w-3 h-3 text-emerald-400" />
              <span className="text-emerald-300">Copied</span>
            </>
          ) : (
            <>
              <Copy className="w-3 h-3" />
              <span>Copy</span>
            </>
          )}
        </button>
      </div>

      <pre
        data-lenis-prevent=""
        className="p-4 sm:p-5 overflow-x-auto text-[12.5px] sm:text-[13px] leading-[1.65] font-mono text-[#E2E8F0]"
      >
        <code>
          {lines.map((line, i) => (
            <div key={i} className="table-row">
              <span className="table-cell pr-4 select-none text-right text-white/25 tabular-nums w-7">
                {i + 1}
              </span>
              <span className="table-cell">{highlightLine(line)}</span>
            </div>
          ))}
        </code>
      </pre>
    </div>
  );
}
