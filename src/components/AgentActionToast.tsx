import { useEffect } from 'react';
import {
  GlassToast,
  GlassToastAction,
  GlassToastDescription,
  GlassToastTitle,
  GlassToaster,
  toast,
} from '@/components/liquid-glass/glass-toast';
import SujalAIGlyph from './SujalAIGlyph';

export interface AgentToastPayload {
  message?: string;
  description?: string;
}

export default function AgentActionToast({
  initialToast,
}: {
  initialToast?: AgentToastPayload | null;
}) {
  useEffect(() => {
    const showToast = (detail?: AgentToastPayload | null) => {
      const text = detail?.message?.trim();
      if (!text) return;

      toast(text, {
        description: detail?.description,
        duration: 3000,
      });
    };

    if (initialToast) {
      showToast(initialToast);
    }

    const onToast = (event: Event) => {
      showToast((event as CustomEvent<AgentToastPayload>).detail);
    };

    window.addEventListener('sujal:agent-toast', onToast);
    return () => {
      window.removeEventListener('sujal:agent-toast', onToast);
    };
  }, [initialToast]);

  return (
    <GlassToaster side="bottom" align="center" aria-label="Studio notifications">
      {() => (
        <GlassToast icon={<SujalAIGlyph size={15} className="text-[#99F6E4] shrink-0" />}>
          <div className="flex min-w-0 flex-1 flex-col gap-0.5 py-0.5">
            <GlassToastTitle />
            <GlassToastDescription />
          </div>
          <GlassToastAction />
        </GlassToast>
      )}
    </GlassToaster>
  );
}
