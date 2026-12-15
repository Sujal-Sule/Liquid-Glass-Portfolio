import {
  Component,
  Suspense,
  lazy,
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from 'react';
import { ArrowUpRight, CheckCircle2, Copy, Loader2 } from 'lucide-react';
import LiquidGlass from '../components/LiquidGlass';
import EditorialHeading from '../components/EditorialHeading';
import TelemetryScramble from '../components/TelemetryScramble';
import SujalAIGlyph from '../components/SujalAIGlyph';
import { useSound } from '../context/SoundContext';
import { usePerformance } from '../context/PerformanceContext';
import { isSectionForceMounted, preloadContactOrbChunk, subscribeForceMount } from '../lib/sectionPrewarm';

const ContactLiquidOrb = lazy(() => import('../components/ContactLiquidOrb'));

interface OrbErrorBoundaryProps {
  fallback: ReactNode;
  children: ReactNode;
  onError: () => void;
}

interface OrbErrorBoundaryState {
  hasError: boolean;
}

class OrbErrorBoundary extends Component<OrbErrorBoundaryProps, OrbErrorBoundaryState> {
  state: OrbErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): OrbErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch() {
    this.props.onError();
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}

function StaticOrbFallback() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0 flex items-center justify-center">
      <div
        className="w-[460px] h-[340px] sm:w-[680px] sm:h-[460px] rounded-full opacity-75"
        style={{
          background:
            'radial-gradient(ellipse 75% 65% at 50% 50%, rgba(13, 148, 136, 0.14) 0%, rgba(67, 56, 202, 0.14) 40%, rgba(5, 5, 7, 0) 74%)',
          boxShadow: 'inset 0 1px 24px rgba(226, 232, 240, 0.08)',
        }}
      />
    </div>
  );
}

function detectWebGLSupport(): boolean {
  if (typeof window === 'undefined' || typeof document === 'undefined') return false;
  try {
    if ('gpu' in navigator) return true;
    const canvas = document.createElement('canvas');
    return Boolean(canvas.getContext('webgl2') || canvas.getContext('webgl'));
  } catch {
    return false;
  }
}

export default function ContactSection() {
  const sectionRef = useRef<HTMLElement>(null);
  const [formData, setFormData] = useState({ name: '', email: '', message: '', website: '' });
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [errorMessage, setErrorMessage] = useState('');
  const [aiDraftHint, setAiDraftHint] = useState(false);
  const [copiedEmail, setCopiedEmail] = useState(false);

  const [isInView, setIsInView] = useState(false);
  const [shouldLoadOrb, setShouldLoadOrb] = useState(() => isSectionForceMounted('contact'));
  const [webglFailed, setWebglFailed] = useState(false);
  const [canUse3D, setCanUse3D] = useState(false);

  const { playSuccessChime } = useSound();
  const { tier, isEvaluated } = usePerformance();
  const EMAIL = 'sujalsule31@gmail.com';

  useEffect(() => {
    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const hasWebGL = detectWebGLSupport();

    const updateCapability = () => {
      setCanUse3D(!motionQuery.matches && hasWebGL);
    };

    updateCapability();
    motionQuery.addEventListener('change', updateCapability);
    return () => {
      motionQuery.removeEventListener('change', updateCapability);
    };
  }, []);

  useEffect(() => {
    const onPrefill = (event: Event) => {
      const detail = (event as CustomEvent<{ name?: string; email?: string; message?: string }>)
        .detail;
      if (!detail) return;
      setFormData((prev) => ({
        ...prev,
        ...(typeof detail.name === 'string' && detail.name.trim()
          ? { name: detail.name.trim() }
          : {}),
        ...(typeof detail.email === 'string' && detail.email.trim()
          ? { email: detail.email.trim() }
          : {}),
        ...(typeof detail.message === 'string' && detail.message.trim()
          ? { message: detail.message.trim() }
          : {}),
        website: '',
      }));
      setStatus('idle');
      setErrorMessage('');
      setAiDraftHint(true);
    };

    window.addEventListener('sujal:prefill-contact', onPrefill);
    return () => window.removeEventListener('sujal:prefill-contact', onPrefill);
  }, []);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el || !canUse3D || webglFailed) return;

    const unsubscribe = subscribeForceMount('contact', () => {
      void preloadContactOrbChunk();
      setShouldLoadOrb(true);
    });

    const preloadObserver = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          void preloadContactOrbChunk();
          setShouldLoadOrb(true);
          preloadObserver.disconnect();
        }
      },
      { rootMargin: '250px 0px' },
    );

    const viewObserver = new IntersectionObserver(
      ([entry]) => {
        setIsInView(entry.isIntersecting);
      },
      { rootMargin: '200px', threshold: 0 },
    );

    preloadObserver.observe(el);
    viewObserver.observe(el);

    return () => {
      unsubscribe();
      preloadObserver.disconnect();
      viewObserver.disconnect();
    };
  }, [canUse3D, webglFailed]);

  const handleCopyEmail = () => {
    navigator.clipboard.writeText(EMAIL).then(() => {
      setCopiedEmail(true);
      window.dispatchEvent(new CustomEvent('sujal:email-copied'));
      setTimeout(() => setCopiedEmail(false), 2000);
    });
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setStatus('loading');
    setErrorMessage('');
    if (!formData.name.trim() || !formData.email.trim() || !formData.message.trim()) {
      setStatus('error');
      setErrorMessage('Please fill out all fields before sending.');
      return;
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(formData.email.trim())) {
      setStatus('error');
      setErrorMessage('Please enter a valid email address.');
      return;
    }
    fetch('/api/contact', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(formData),
    })
      .then(async (response) => {
        const contentType = response.headers.get('content-type');
        let responseData;
        if (contentType && contentType.includes('application/json')) {
          responseData = await response.json();
        }
        if (!response.ok) {
          throw new Error(responseData?.error || response.statusText || 'Failed to send message.');
        }
        setStatus('success');
        setAiDraftHint(false);
        playSuccessChime();
        setFormData({ name: '', email: '', message: '', website: '' });
        setTimeout(() => setStatus('idle'), 5000);
      })
      .catch((error) => {
        setStatus('error');
        setErrorMessage(error.message || 'Network error. Please try again later.');
      });
  };

  const render3DOrb = isEvaluated && tier !== 'low' && canUse3D && !webglFailed;

  return (
    <section
      id="contact"
      ref={sectionRef}
      aria-label="Contact Sujal Sule — Get In Touch"
      className="min-h-screen flex flex-col justify-center items-center relative overflow-hidden px-6 py-28"
    >
      {render3DOrb ? (
        shouldLoadOrb ? (
          <OrbErrorBoundary fallback={<StaticOrbFallback />} onError={() => setWebglFailed(true)}>
            <Suspense fallback={<StaticOrbFallback />}>
              <ContactLiquidOrb containerRef={sectionRef} isInView={isInView} />
            </Suspense>
          </OrbErrorBoundary>
        ) : (
          <StaticOrbFallback />
        )
      ) : (
        <StaticOrbFallback />
      )}

      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-40 sm:h-48 z-[5] bg-gradient-to-b from-[#050507] via-[#050507]/60 to-transparent"
      />

      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-10"
        style={{
          background:
            'radial-gradient(ellipse 46% 52% at 50% 50%, rgba(5, 5, 7, 0.72) 0%, rgba(5, 5, 7, 0.42) 56%, rgba(5, 5, 7, 0) 100%)',
        }}
      />

      <div className="relative z-20 w-full max-w-2xl mx-auto flex flex-col items-center text-center my-auto">
        <div className="mb-4">
          <TelemetryScramble
            text="// CONTACT"
            className="section-eyebrow inline-block"
          />
        </div>
        <EditorialHeading
          as="h2"
          className="font-heading italic text-white text-5xl sm:text-6xl md:text-7xl font-display-section mb-4"
        >
          Start a conversation
        </EditorialHeading>
        <p className="text-sm sm:text-base text-zinc-300 font-body font-light leading-relaxed max-w-[54ch] prose-pretty mb-8">
          Open to Full-Stack AI &amp; Software Engineer roles (Remote / India) — let's talk.
        </p>

        <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-4 mb-8">
          <LiquidGlass
            as="button"
            type="button"
            shape="pill"
            data-cursor="copy"
            onClick={handleCopyEmail}
            aria-label={`Copy email address ${EMAIL}`}
            style={{
              background: 'rgba(5, 5, 7, 0.28)',
              textShadow: '0 1px 6px rgba(0, 0, 0, 0.7)',
            }}
            className="rounded-full px-5 py-2.5 text-xs sm:text-sm font-body text-white/90 flex items-center gap-2 cursor-pointer"
          >
            {copiedEmail ? (
              <>
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                <span className="text-emerald-300">Copied!</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5 text-white/60" />
                <span>{EMAIL}</span>
              </>
            )}
          </LiquidGlass>

          <LiquidGlass
            as="a"
            href="https://www.linkedin.com/in/sujal-sule/"
            target="_blank"
            rel="noopener noreferrer"
            shape="pill"
            style={{
              background: 'rgba(5, 5, 7, 0.28)',
              textShadow: '0 1px 6px rgba(0, 0, 0, 0.7)',
            }}
            className="rounded-full px-5 py-2.5 text-xs sm:text-sm font-body text-white/90 flex items-center gap-1.5 cursor-pointer"
          >
            LinkedIn <ArrowUpRight className="w-3.5 h-3.5 text-white/70" />
          </LiquidGlass>
        </div>

        <form onSubmit={handleSubmit} className="w-full max-w-xl flex flex-col gap-3.5 text-left [color-scheme:dark]">
          <input
            type="text"
            name="website"
            tabIndex={-1}
            autoComplete="off"
            aria-hidden="true"
            value={formData.website}
            onChange={(e) => setFormData({ ...formData, website: e.target.value })}
            className="hidden"
          />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            <LiquidGlass variant="sheet" shape="rounded" sheen className="w-full rounded-2xl">
              <input
                type="text"
                id="contact-name"
                aria-label="Your Name"
                placeholder="Name"
                required
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="w-full bg-transparent px-5 py-3.5 text-sm sm:text-base text-white placeholder-white/40 font-body focus:outline-none border-0 [color-scheme:dark]"
              />
            </LiquidGlass>
            <LiquidGlass variant="sheet" shape="rounded" sheen className="w-full rounded-2xl">
              <input
                type="email"
                id="contact-email"
                aria-label="Your Email Address"
                placeholder="Email"
                required
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                className="w-full bg-transparent px-5 py-3.5 text-sm sm:text-base text-white placeholder-white/40 font-body focus:outline-none border-0 [color-scheme:dark]"
              />
            </LiquidGlass>
          </div>
          <LiquidGlass variant="sheet" shape="rounded" sheen className="w-full rounded-2xl">
            <textarea
              id="contact-message"
              aria-label="Your Message"
              placeholder="Your Message..."
              rows={4}
              required
              value={formData.message}
              onChange={(e) => setFormData({ ...formData, message: e.target.value })}
              className="w-full bg-transparent px-5 py-3.5 text-sm sm:text-base text-white placeholder-white/40 font-body focus:outline-none resize-none border-0 block [color-scheme:dark]"
            />
          </LiquidGlass>
          {aiDraftHint && status === 'idle' && (
            <div className="text-[11px] font-mono tracking-[0.12em] uppercase text-[#99F6E4]/85 text-center flex items-center justify-center gap-1.5">
              <SujalAIGlyph size={12} className="text-[#99F6E4]" />
              <span>Drafted by Sujal AI — review &amp; send</span>
            </div>
          )}
          {status === 'error' && (
            <div className="text-red-400 text-xs sm:text-sm font-body px-2 text-center">{errorMessage}</div>
          )}
          {status === 'success' && (
            <div className="text-green-400 text-xs sm:text-sm font-body px-2 flex items-center justify-center gap-2">
              <CheckCircle2 className="w-4 h-4" /> Message sent successfully!
            </div>
          )}
          <LiquidGlass
            as="button"
            type="submit"
            variant="strong"
            shape="pill"
            disabled={status === 'loading'}
            className="w-full rounded-full px-8 py-4 text-sm font-medium text-white flex items-center justify-center gap-2 mt-1 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
          >
            {status === 'loading' ? (
              <>
                Sending... <Loader2 className="w-4 h-4 animate-spin" />
              </>
            ) : (
              <>
                Send Message <ArrowUpRight className="w-4 h-4" />
              </>
            )}
          </LiquidGlass>
        </form>
      </div>

      <TelemetryScramble
        as="p"
        text="Indore, India · Built by Sujal Sule · 2026"
        className="relative z-10 mt-14 text-[11px] font-mono tracking-[0.2em] uppercase text-white/35 text-center"
      />
    </section>
  );
}
