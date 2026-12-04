import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ArrowUpRight, Loader2, RotateCcw, Send } from 'lucide-react';
import LiquidGlass from './LiquidGlass';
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

export default function SujalOSAgentConsole() {
  const [mode, setMode] = useState<'default' | 'jd_match'>('default');
  const [turns, setTurns] = useState<ConsoleTurn[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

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

  const runSingleAction = (action: AgentClientAction) => {
    playGlassClick();
    executeAgentActions([action], {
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
      switchPortfolioMode: (target) => {
        navigateWithRipple(target === 'sujal_os' ? '/sujalOS-spatial-command-deck' : '/');
      },
      toggleSound: () => {
        void toggleSound();
      },
      setPerformanceTier: (nextTier: PerformanceMode) => setManualTier(nextTier),
      playSuccessChime,
    });
  };

  const submitPrompt = async (rawPrompt: string) => {
    const clean = rawPrompt.trim();
    if (!clean || loading) return;

    playGlassClick();
    setError('');
    setInput('');

    const userTurn: ConsoleTurn = {
      id: `user-${Date.now()}`,
      role: 'user',
      text: clean,
    };

    const nextTurns = [...turns, userTurn];
    setTurns(nextTurns);
    setLoading(true);

    const historyPayload: AgentHistoryTurn[] = turns.slice(-6).map((t) => ({
      role: t.role,
      text: t.text,
    }));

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

      const assistantTurn: ConsoleTurn = {
        id: `assistant-${Date.now()}`,
        role: 'assistant',
        text: data.reply,
        usedLiveGitHub: Boolean(data.usedLiveGitHub),
        actions: Array.isArray(data.actions) ? data.actions : [],
        suggestions: Array.isArray(data.suggestions) ? data.suggestions : [],
      };

      setTurns((prev) => [...prev, assistantTurn]);
      playSuccessChime();
    } catch (err: unknown) {
      if ((err as { name?: string }).name === 'AbortError') return;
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
    <LiquidGlass
      variant="strong"
      shape="rounded"
      interactive={false}
      className="rounded-3xl p-5 sm:p-7 mb-10 border border-white/[0.12]"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-white/[0.08]">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#14B8A6]/40 bg-[#14B8A6]/12 px-2.5 py-0.5 text-[10px] font-mono uppercase tracking-[0.18em] text-[#99F6E4]">
              <SujalAIGlyph size={12} animated={loading} className="text-[#99F6E4]" /> Sujal AI Intelligence Console
            </span>
            <span className="text-[10px] font-mono uppercase tracking-[0.16em] text-white/35">
              Multi-Turn · 6-Turn Memory
            </span>
          </div>
          <p className="text-xs sm:text-sm text-zinc-400 font-body font-light">
            Query engineering architecture, inspect live GitHub repos, match job requirements, or dispatch navigation directly.
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <div className="inline-flex rounded-full p-1 bg-white/[0.03] border border-white/[0.09]">
            <button
              type="button"
              onClick={() => {
                playGlassClick();
                setMode('default');
              }}
              className={`rounded-full px-3 py-1 text-[11px] font-mono uppercase tracking-[0.12em] transition-colors cursor-pointer ${
                mode === 'default'
                  ? 'bg-white text-black font-semibold'
                  : 'text-white/60 hover:text-white'
              }`}
            >
              Ask Anything
            </button>
            <button
              type="button"
              onClick={() => {
                playGlassClick();
                setMode('jd_match');
              }}
              className={`rounded-full px-3 py-1 text-[11px] font-mono uppercase tracking-[0.12em] transition-colors cursor-pointer ${
                mode === 'jd_match'
                  ? 'bg-[#2DD4BF] text-[#050507] font-semibold'
                  : 'text-white/60 hover:text-white'
              }`}
            >
              Role-Fit JD Matcher
            </button>
          </div>

          {turns.length > 0 && (
            <button
              type="button"
              aria-label="Reset AI conversation"
              onClick={() => {
                playGlassClick();
                setTurns([]);
                setError('');
              }}
              className="w-8 h-8 rounded-full border border-white/[0.1] bg-white/[0.03] hover:bg-white/[0.08] flex items-center justify-center text-white/65 hover:text-white transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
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
            <p className="text-[11px] font-mono uppercase tracking-[0.16em] text-white/40">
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
                  className="rounded-full border border-white/[0.1] bg-white/[0.03] hover:bg-white/[0.08] hover:border-white/[0.22] px-3.5 py-1.5 text-xs font-body text-white/85 hover:text-white transition-all cursor-pointer text-left inline-flex items-center gap-2"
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
                      onClick={() => void submitPrompt(sug)}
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
          className="flex-1 rounded-full bg-white/[0.04] border border-white/[0.1] focus:border-[#14B8A6]/50 px-4 py-2.5 text-sm text-white placeholder-white/35 font-body focus:outline-none transition-colors [color-scheme:dark]"
        />
        <button
          type="submit"
          disabled={loading || !input.trim()}
          className="bg-white text-black rounded-full px-4 sm:px-5 py-2.5 text-xs font-semibold inline-flex items-center gap-1.5 hover:scale-[1.03] active:scale-95 disabled:opacity-45 disabled:cursor-not-allowed transition-all cursor-pointer"
        >
          <span>Send</span>
          <Send className="w-3.5 h-3.5" />
        </button>
      </form>
    </LiquidGlass>
  );
}
