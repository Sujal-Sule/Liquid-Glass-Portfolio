import { Fragment } from 'react';

function renderInlineBold(text: string) {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={idx} className="font-semibold text-white">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <Fragment key={idx}>{part}</Fragment>;
  });
}

export default function AgentReplyText({ text }: { text: string }) {
  const lines = text
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);

  return (
    <div className="space-y-1.5 text-[13px] sm:text-sm text-zinc-200 font-body font-light leading-relaxed">
      {lines.map((line, idx) => {
        const bulletMatch = line.match(/^[-•*]\s+(.+)$/);
        if (bulletMatch) {
          return (
            <div key={idx} className="flex items-start gap-2 pl-0.5">
              <span
                aria-hidden="true"
                className="w-1.5 h-1.5 rounded-full bg-[#2DD4BF] mt-[7px] shrink-0"
              />
              <span className="flex-1 prose-pretty">{renderInlineBold(bulletMatch[1])}</span>
            </div>
          );
        }

        return (
          <p key={idx} className="prose-pretty">
            {renderInlineBold(line)}
          </p>
        );
      })}
    </div>
  );
}
