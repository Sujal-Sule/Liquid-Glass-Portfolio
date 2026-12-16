import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ArrowUpRight, Loader2, RotateCcw, Send } from 'lucide-react';
import { GlassButton, GlassCard, GlassTabs } from '@/components/liquid-glass';
import AgentReplyText from './AgentReplyText';
import SujalAIGlyph from './SujalAIGlyph';
import { useRouteTransition } from '../context/RouteTransitionContext';
import { useCaseStudy } from '../context/CaseStudyContext';
import { useSound } from '../context/SoundContext';
import { usePerformance, type PerformanceMode } from '../context/PerformanceContext';
import { executeAgentActions, describeAgentAction } from '../lib/executeAgentActions';
import type {
  AgentClientAction,
  AgentHistoryTurn,
  PortfolioAgentReplyBody,
} from '../../api/_lib/portfolioAgent';
import type { SujalProjectSlug } from '../../api/_lib/sujalKnowledge';

interface ConsoleTurn {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  usedLiveGitHub?: boolean;
  actions?: AgentClientAction[];
  suggestions?: string[];
}

const RESUME_URL = import.meta.env.VITE_RESUME_URL || '/Sujal_Sule_Resume.pdf';
const EMAIL = 'sujalsule31@gmail.com';

const QUICK_PROMPTS_DEFAULT = [
  'Summarize Sujal’s engineering stack & impact in 30s',
  'Check live GitHub repositories and recent pushes',
  'Compare EchoBook and SkillSwap architectures',
];

const QUICK_PROMPTS_JD = [
  'Next.js, TypeScript, FastAPI & LLM streaming role — evaluate fit',
  'Full-Stack AI Intern (React, Python, WebSockets, cloud deploy)',
];

function buildCleanHistoryPayload(turns: ConsoleTurn[]): AgentHistoryTurn[] {
  const alternating: AgentHistoryTurn[] = [];
  for (const turn of turns) {
    const cleanText = turn.text.trim();
    if (!cleanText) continue;
    const prev = alternating[alternating.length - 1];
    if (prev && prev.role === turn.role) {
      alternating[alternating.length - 1] = { role: turn.role, text: cleanText };
    } else {
      alternating.push({ role: turn.role, text: cleanText });
    }
  }
  while (alternating.length > 0 && alternating[0].role !== 'user') {
    alternating.shift();
  }
  while (alternating.length > 0 && alternating[alternating.length - 1].role === 'user') {
    alternating.pop();
  }
  const sliced = alternating.slice(-6);
  while (sliced.length > 0 && sliced[0].role !== 'user') {
    sliced.shift();
  }
  return sliced;
}

export default function SujalOSAgentConsole() {
  const [mode, setMode] = useState<'default' | 'jd_match'>('default');
  const [turns, setTurns] = useState<ConsoleTurn[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [liveRefract, setLiveRefract] = useState(true);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setLiveRefract(!mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  const scrollRef = useRef<HTMLDivElement>(null);
  const jumpTimerRef = useRef<number | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const { navigateWithRipple } = useRouteTransition();
  const { openCaseStudy } = useCaseStudy();
  const { toggleSound, playGlassClick, playSuccessChime } = useSound();
  const { setManualTier } = usePerformance();

  useEffect(() => {
    return () => {
      if (jumpTimerRef.current !== null) window.clearTimeout(jumpTimerRef.current);
      abortRef.current?.abort();
    };
  }, []);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    el.scrollTop = el.scrollHeight;
  }, [turns, loading]);

  const navigateHomeToSection = (domId: string, onArrival?: () => void) => {
    navigateWithRipple('/');
    if (jumpTimerRef.current !== null) window.clearTimeout(jumpTimerRef.current);
    jumpTimerRef.current = window.setTimeout(() => {
      window.dispatchEvent(
        new CustomEvent('sujal:nav-jump', {
          detail: { target: domId, onArrival },
        }),
      );
    }, 680);
  };

  const buildActionHandlers = () => ({
    navigateToSection: navigateHomeToSection,
    openProjectCaseStudy: (slug: SujalProjectSlug) => openCaseStudy(slug),
    downloadResume: () => {
      const link = document.createElement('a');
      link.href = RESUME_URL;
      link.download = 'Sujal_Sule_Resume.pdf';
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      document.body.appendChild(link);
      link.click();
      link.remove();
    },
    copyEmail: () => {
      navigator.clipboard?.writeText(EMAIL).then(() => {
        window.dispatchEvent(new CustomEvent('sujal:email-copied'));
        playSuccessChime();
      });
    },
    switchPortfolioMode: (target: 'sujal_os' | 'editorial') => {
      navigateWithRipple(target === 'sujal_os' ? '/sujalOS-spatial-command-deck' : '/');
    },
    toggleSound: () => {
      void toggleSound();
    },
    setPerformanceTier: (nextTier: PerformanceMode) => setManualTier(nextTier),
    playSuccessChime,
  });

  const runSingleAction = (action: AgentClientAction) => {
    playGlassClick();
    executeAgentActions([action], buildActionHandlers());
  };

  const handleSuggestionClick = (rawSuggestion: string) => {
    const clean = rawSuggestion.trim();
    if (!clean || loading) return;

    const normalized = clean.toLowerCase();
    if (normalized.includes('copy email')) {
      playGlassClick();
      setError('');
      const onCopied = () => {
        window.dispatchEvent(new CustomEvent('sujal:email-copied'));
        playSuccessChime();
        window.dispatchEvent(
          new CustomEvent('sujal:agent-toast', {
            detail: { message: 'Copied sujalsule31@gmail.com to clipboard ✓' },
          }),
        );
      };
      if (navigator.clipboard?.writeText) {
        void navigator.clipboard.writeText(EMAIL).then(onCopied).catch(onCopied);
      } else {
        onCopied();
      }
      const now = Date.now();
      setTurns((prev) => [
        ...prev,
        { id: `user-${now}`, role: 'user', text: clean },
        {
          id: `assistant-${now + 1}`,
          role: 'assistant',
          text: 'Copied **sujalsule31@gmail.com** to clipboard ✓',
          actions: [{ type: 'copy_email' }],
          suggestions: ['Open EchoBook Case Study', 'Download Résumé'],
        },
      ]);
      return;
    }

    if (normalized.includes('download resum') || normalized.includes('download résum')) {
      playGlassClick();
      setError('');
      executeAgentActions([{ type: 'download_resume' }], buildActionHandlers());
      window.dispatchEvent(
        new CustomEvent('sujal:agent-toast', {
          detail: { message: 'Downloading Sujal_Sule_Resume.pdf ✓' },
        }),
      );
      const now = Date.now();
      setTurns((prev) => [
        ...prev,
        { id: `user-${now}`, role: 'user', text: clean },
        {
          id: `assistant-${now + 1}`,
          role: 'assistant',
          text: 'Downloading **Sujal_Sule_Resume.pdf** ✓',
          actions: [{ type: 'download_resume' }],
          suggestions: ['Copy email to connect', 'Open EchoBook Case Study'],
        },
      ]);
      return;
    }

    void submitPrompt(clean);
  };

  const submitPrompt = async (rawPrompt: string) => {
    const clean = rawPrompt.trim();
    if (!clean || loading) return;

    playGlassClick();
    setError('');
    setInput('');

    const historyPayload = buildCleanHistoryPayload(turns);

    const userTurn: ConsoleTurn = {
      id: `user-${Date.now()}`,
      role: 'user',
      text: clean,
    };

    setTurns((prev) => [...prev, userTurn]);
    setLoading(true);

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const res = await fetch('/api/agent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          message: clean,
          mode,
          history: historyPayload,
        }),
      });

      const data = (await res.json()) as PortfolioAgentReplyBody & { error?: string };
      if (!res.ok) {
        throw new Error(data.error || 'Failed to get AI response.');
      }

      if (controller.signal.aborted) return;

      const actions = Array.isArray(data.actions) ? data.actions : [];
      const assistantTurn: ConsoleTurn = {
        id: `assistant-${Date.now()}`,
        role: 'assistant',
        text: data.reply || 'Done.',
        usedLiveGitHub: Boolean(data.usedLiveGitHub),
        actions,
        suggestions: Array.isArray(data.suggestions) ? data.suggestions : [],
      };

      setTurns((prev) => [...prev, assistantTurn]);
      playSuccessChime();

      if (actions.length > 0) {
        const primaryLabel = describeAgentAction(actions[0]).replace(/^[↗◈⬇✓♪⚙]\s*/, '');
        window.requestAnimationFrame(() => {
          executeAgentActions(actions, buildActionHandlers());
          window.dispatchEvent(
            new CustomEvent('sujal:agent-toast', {
              detail: { message: primaryLabel },
            }),
          );
        });
      }
    } catch (err: unknown) {
      if ((err as { name?: string }).name === 'AbortError') return;
      setTurns((prev) => prev.filter((t) => t.id !== userTurn.id));
      setError((err as Error).message || 'AI console encountered an error.');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void submitPrompt(input);
  };

  const quickPrompts = mode === 'jd_match' ? QUICK_PROMPTS_JD : QUICK_PROMPTS_DEFAULT;

  return (
    <GlassCard
      material="clear"
      tint={0.32}
      blur={1.5}
      live={liveRefract}
      className="rounded-3xl p-5 sm:p-7 mb-10"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-white/[0.12]">
        <div>
          <div className="flex items-center gap-2.5 mb-1.5 flex-wrap">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 border border-emerald-400/30 px-2.5 py-0.5 font-mono text-[10px] font-medium uppercase tracking-[0.16em] text-emerald-300">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" aria-hidden="true" />
              AI
            </span>
            <span className="inline-flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-[0.18em] text-[#99F6E4]">
              <SujalAIGlyph size={13} animated={loading} className="text-[#99F6E4]" /> Sujal AI Intelligence Console
            </span>
            <span className="text-[10px] font-mono uppercase tracking-[0.16em] text-white/75">
              Multi-Turn · 6-Turn Memory
            </span>
          </div>
          <p className="text-xs sm:text-sm text-slate-200 font-body font-light">
            Query engineering architecture, inspect live GitHub repos, match job requirements, or dispatch navigation directly.
          </p>
        </div>

        <div className="flex items-center gap-2.5 self-start sm:self-auto">
          <GlassTabs<'default' | 'jd_match'>
            aria-label="Agent console mode"
            size="sm"
            value={mode}
            onValueChange={(nextMode) => {
              playGlassClick();
              setError('');
              setMode(nextMode);
            }}
            highlightClassName="bg-[#181B23] ring-1 ring-inset ring-white/[0.16]"
            landingGlow={false}
            darkObsidian
            className="border border-white/[0.12] bg-[#080A0F]/45"
            options={[
              { value: 'default', label: 'Ask Anything' },
              { value: 'jd_match', label: 'Role-Fit JD' },
            ]}
          />

          {turns.length > 0 && (
            <GlassButton
              size="sm"
              tint={0.35}
              aria-label="Reset AI conversation"
              onClick={() => {
                playGlassClick();
                setTurns([]);
                setError('');
              }}
              className="w-8 !px-0 text-white/85"
            >
              <RotateCcw />
            </GlassButton>
          )}
        </div>
      </div>

      <div
        ref={scrollRef}
        data-lenis-prevent=""
        className="max-h-[340px] min-h-[150px] overflow-y-auto overscroll-contain py-4 space-y-4 pr-1"
      >
        {turns.length === 0 ? (
          <div className="py-4 space-y-3">
            <p className="text-[11px] font-mono uppercase tracking-[0.16em] text-white/75">
              {mode === 'jd_match'
                ? 'Select a sample stack or paste a job description below:'
                : 'Quick intelligence queries:'}
            </p>
            <div className="flex flex-wrap gap-2">
              {quickPrompts.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => void submitPrompt(prompt)}
                  className="rounded-full border border-white/[0.16] bg-white/[0.06] hover:bg-white/[0.12] hover:border-white/[0.28] px-3.5 py-1.5 text-xs font-body text-white/90 hover:text-white transition-all cursor-pointer text-left inline-flex items-center gap-2"
                >
                  <SujalAIGlyph size={12} className="text-[#99F6E4]" />
                  <span>{prompt}</span>
                </button>
              ))}
            </div>
          </div>
        ) : (
          turns.map((turn) => (
            <div
              key={turn.id}
              className={`rounded-2xl p-4 ${
                turn.role === 'user'
                  ? 'bg-white/[0.05] border border-white/[0.1] ml-auto max-w-[85%]'
                  : 'bg-[#080A0F]/80 border border-white/[0.09] mr-auto max-w-[95%]'
              }`}
            >
              <div className="flex flex-wrap items-center gap-2 mb-2">
                <span className="text-[10px] font-mono uppercase tracking-[0.16em] text-white/45 inline-flex items-center gap-1.5">
                  {turn.role === 'user' ? (
                    'YOU'
                  ) : (
                    <>
                      <SujalAIGlyph size={11} className="text-[#99F6E4]" />
                      <span>SUJAL AI</span>
                    </>
                  )}
                </span>
                {turn.usedLiveGitHub && (
                  <span className="rounded-full border border-emerald-400/35 bg-emerald-400/10 px-2 py-0.5 text-[9.5px] font-mono uppercase tracking-[0.14em] text-emerald-300">
                    LIVE GITHUB
                  </span>
                )}
              </div>

              {turn.role === 'user' ? (
                <p className="text-sm text-white/95 font-body leading-relaxed">{turn.text}</p>
              ) : (
                <AgentReplyText text={turn.text} />
              )}

              {turn.actions && turn.actions.length > 0 && (
                <div className="mt-3 pt-3 border-t border-white/[0.07] flex flex-wrap gap-2">
                  {turn.actions.map((action, idx) => (
                    <button
                      key={`${turn.id}-act-${idx}`}
                      type="button"
                      data-cursor="pointer"
                      onClick={() => runSingleAction(action)}
                      className="rounded-full border border-[#14B8A6]/45 bg-[#14B8A6]/12 hover:bg-[#14B8A6]/22 px-3 py-1 text-[11px] font-mono text-[#99F6E4] inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <span>{describeAgentAction(action)}</span>
                      <ArrowUpRight className="w-3 h-3" />
                    </button>
                  ))}
                </div>
              )}

              {turn.suggestions && turn.suggestions.length > 0 && (
                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  {turn.suggestions.map((sug) => (
                    <button
                      key={sug}
                      type="button"
                      onClick={() => handleSuggestionClick(sug)}
                      className="rounded-full border border-white/[0.08] bg-white/[0.025] hover:bg-white/[0.07] px-2.5 py-0.5 text-[10.5px] font-body text-white/70 hover:text-white transition-colors cursor-pointer"
                    >
                      {sug}
                    </button>
                  ))}
                </div>
              )}
            </div>
          ))
        )}

        {loading && (
          <div className="flex items-center gap-2.5 text-xs font-mono uppercase tracking-[0.16em] text-[#99F6E4]/80 px-2 py-2">
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
            <span>Synthesizing telemetry...</span>
          </div>
        )}

        {error && (
          <div className="rounded-xl border border-red-400/25 bg-red-500/[0.06] px-4 py-2.5 text-xs text-red-200 font-body">
            {error}
          </div>
        )}
      </div>

      <form
        onSubmit={handleSubmit}
        className="pt-3 border-t border-white/[0.08] flex items-center gap-2.5 [color-scheme:dark]"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          disabled={loading}
          placeholder={
            mode === 'jd_match'
              ? 'Paste job description, role requirements, or tech stack...'
              : 'Ask about Sujal’s architecture, live GitHub activity, or availability...'
          }
          className="flex-1 rounded-full bg-[#0B0D12]/80 border border-white/[0.16] focus:border-[#14B8A6]/60 px-4 py-2.5 text-sm text-white placeholder:text-white/50 font-body focus:outline-none transition-colors [color-scheme:dark]"
        />
        <GlassButton
          type="submit"
          size="md"
          material="tinted"
          icon={<Send />}
          disabled={loading || !input.trim()}
          className="bg-white text-black font-semibold shadow-sm"
        >
          Send
        </GlassButton>
      </form>
    </GlassCard>
  );
}
