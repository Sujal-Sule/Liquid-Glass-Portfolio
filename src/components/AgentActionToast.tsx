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

export default function AgentActionToast() {
  useEffect(() => {
    const onToast = (event: Event) => {
      const detail = (event as CustomEvent<{ message?: string; description?: string }>).detail;
      const text = detail?.message?.trim();
      if (!text) return;

      toast(text, {
        description: detail?.description,
        duration: 3000,
      });
    };

    window.addEventListener('sujal:agent-toast', onToast);
    return () => {
      window.removeEventListener('sujal:agent-toast', onToast);
    };
  }, []);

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
