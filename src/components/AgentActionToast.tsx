import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import LiquidGlass from './LiquidGlass';
import SujalAIGlyph from './SujalAIGlyph';

export default function AgentActionToast() {
  const [message, setMessage] = useState<string | null>(null);
  const [visible, setVisible] = useState(false);
  const hideTimerRef = useRef<number | null>(null);
  const unmountTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const onToast = (event: Event) => {
      const detail = (event as CustomEvent<{ message?: string }>).detail;
      const text = detail?.message?.trim();
      if (!text) return;

      if (hideTimerRef.current !== null) window.clearTimeout(hideTimerRef.current);
      if (unmountTimerRef.current !== null) window.clearTimeout(unmountTimerRef.current);

      setMessage(text);
      requestAnimationFrame(() => setVisible(true));

      hideTimerRef.current = window.setTimeout(() => {
        setVisible(false);
        unmountTimerRef.current = window.setTimeout(() => {
          setMessage(null);
        }, 260);
      }, 2800);
    };

    window.addEventListener('sujal:agent-toast', onToast);
    return () => {
      window.removeEventListener('sujal:agent-toast', onToast);
      if (hideTimerRef.current !== null) window.clearTimeout(hideTimerRef.current);
      if (unmountTimerRef.current !== null) window.clearTimeout(unmountTimerRef.current);
    };
  }, []);

  if (!message) return null;

  return createPortal(
    <div
      role="status"
      aria-live="polite"
      className={`fixed bottom-6 left-1/2 -translate-x-1/2 z-[120] pointer-events-none transition-all duration-250 ${
        visible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-2'
      }`}
    >
      <LiquidGlass
        variant="strong"
        shape="pill"
        interactive={false}
        className="rounded-full px-4 py-2 flex items-center gap-2.5 shadow-[0_16px_44px_rgba(0,0,0,0.65)]"
      >
        <SujalAIGlyph size={14} className="text-[#99F6E4]" />
        <span className="text-xs font-body text-white/95 whitespace-nowrap">
          {message}
        </span>
      </LiquidGlass>
    </div>,
    document.body,
  );
}
