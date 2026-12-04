import { useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowUpRight, Check, Move, RotateCcw, Share2 } from 'lucide-react';
import LiquidGlass from '../components/LiquidGlass';
import BlogCodeBlock from '../components/BlogCodeBlock';
import CommandTrigger from '../components/CommandTrigger';
import SoundToggle from '../components/SoundToggle';
import EditorialHeading from '../components/EditorialHeading';
import TelemetryScramble from '../components/TelemetryScramble';
import { useSmoothScroll } from '../context/SmoothScrollContext';
import { useSound } from '../context/SoundContext';
import { useRouteSeo } from '../hooks/useRouteSeo';
import {
  DEFAULT_GLASS_CONFIG,
  GLASS_PRESETS,
  buildCssSvgCode,
  buildReactTsxCode,
  buildTailwindV4Code,
  createCustomSdfBevelMapUrl,
  resolveEffectiveRadius,
  type GlassConfig,
  type GlassScene,
  type GlassShape,
} from '../lib/liquidGlassCodegen';

const SCENES: Array<{ id: GlassScene; label: string }> = [
  { id: 'obsidian-silk', label: 'Obsidian Silk' },
  { id: 'editorial-grid', label: 'Editorial Grid' },
  { id: 'prism-mesh', label: 'Prism Mesh' },
  { id: 'checker', label: 'High-Contrast Checker' },
];

const SHAPES: Array<{ id: GlassShape; label: string }> = [
  { id: 'card', label: 'Card' },
  { id: 'pill', label: 'Pill' },
  { id: 'circle', label: 'Circular Lens' },
];

type ExportTab = 'css-svg' | 'tailwind' | 'react';

function clampNum(value: string | null, min: number, max: number, fallback: number): number {
  if (value === null) return fallback;
  const n = Number(value);
  return Number.isFinite(n) ? Math.max(min, Math.min(max, n)) : fallback;
}

function readInitialConfigFromUrl(): GlassConfig {
  if (typeof window === 'undefined') return DEFAULT_GLASS_CONFIG;
  const params = new URLSearchParams(window.location.search);
  const shapeParam = params.get('shape');
  const sceneParam = params.get('scene');
  const modeParam = params.get('mode');

  return {
    refractionScale: clampNum(params.get('r'), 0, 60, DEFAULT_GLASS_CONFIG.refractionScale),
    bezelWidth: clampNum(params.get('bw'), 4, 40, DEFAULT_GLASS_CONFIG.bezelWidth),
    blur: clampNum(params.get('b'), 0, 32, DEFAULT_GLASS_CONFIG.blur),
    saturation: clampNum(params.get('sat'), 100, 220, DEFAULT_GLASS_CONFIG.saturation),
    tintOpacity: clampNum(params.get('t'), 0, 30, DEFAULT_GLASS_CONFIG.tintOpacity),
    specularRim: clampNum(params.get('rim'), 0, 100, DEFAULT_GLASS_CONFIG.specularRim),
    borderRadius: clampNum(params.get('rad'), 0, 999, DEFAULT_GLASS_CONFIG.borderRadius),
    shape:
      shapeParam === 'card' || shapeParam === 'pill' || shapeParam === 'circle'
        ? shapeParam
        : DEFAULT_GLASS_CONFIG.shape,
    scene:
      sceneParam === 'obsidian-silk' ||
      sceneParam === 'editorial-grid' ||
      sceneParam === 'prism-mesh' ||
      sceneParam === 'checker'
        ? sceneParam
        : DEFAULT_GLASS_CONFIG.scene,
    mode:
      modeParam === 'optical-svg' || modeParam === 'css-fallback'
        ? modeParam
        : DEFAULT_GLASS_CONFIG.mode,
  };
}

function isChromiumSvgSupported(): boolean {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent;
  return /Chrome|Chromium|Edg\//i.test(ua) && !/Firefox/i.test(ua);
}

interface SliderControlProps {
  label: string;
  value: number;
  min: number;
  max: number;
  unit?: string;
  onChange: (next: number) => void;
}

function SliderControl({ label, value, min, max, unit = '', onChange }: SliderControlProps) {
  const pct = ((value - min) / Math.max(1, max - min)) * 100;
  return (
    <label className="block space-y-1.5">
      <div className="flex items-center justify-between text-xs">
        <span className="font-body text-white/80">{label}</span>
        <span className="font-mono tabular-nums text-[11px] text-[#99F6E4]">
          {value}
          {unit}
        </span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        style={{
          background: `linear-gradient(90deg, #14B8A6 ${pct}%, rgba(255,255,255,0.14) ${pct}%)`,
        }}
        className="w-full h-[3px] rounded-full appearance-none cursor-pointer accent-[#99F6E4]"
      />
    </label>
  );
}

export default function LiquidGlassToolPage() {
  useRouteSeo('/tools/liquid-glass-generator');
  const { scrollToSection } = useSmoothScroll();
  const { playGlassClick, playSuccessChime } = useSound();

  const [config, setConfig] = useState<GlassConfig>(readInitialConfigFromUrl);
  const [activePresetId, setActivePresetId] = useState<string>('obsidian-studio');
  const [exportTab, setExportTab] = useState<ExportTab>('css-svg');
  const [copiedShare, setCopiedShare] = useState(false);

  const [dragPos, setDragPos] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);

  const stageRef = useRef<HTMLDivElement>(null);
  const lensRef = useRef<HTMLDivElement>(null);
  const dragStartRef = useRef<{ pointerX: number; pointerY: number; origX: number; origY: number } | null>(
    null,
  );

  useEffect(() => {
    scrollToSection(0, { immediate: true });
  }, [scrollToSection]);

  useEffect(() => {
    const params = new URLSearchParams();
    params.set('r', String(config.refractionScale));
    params.set('bw', String(config.bezelWidth));
    params.set('b', String(config.blur));
    params.set('sat', String(config.saturation));
    params.set('t', String(config.tintOpacity));
    params.set('rim', String(config.specularRim));
    params.set('rad', String(config.borderRadius));
    params.set('shape', config.shape);
    params.set('scene', config.scene);
    params.set('mode', config.mode);

    const nextUrl = `${window.location.pathname}?${params.toString()}`;
    window.history.replaceState(null, '', nextUrl);
  }, [config]);

  const bevelMapUrl = useMemo(
    () => createCustomSdfBevelMapUrl(config.bezelWidth, config.borderRadius, config.shape),
    [config.bezelWidth, config.borderRadius, config.shape],
  );

  const canUseSvgFilter = useMemo(
    () => config.mode === 'optical-svg' && isChromiumSvgSupported() && Boolean(bevelMapUrl),
    [bevelMapUrl, config.mode],
  );

  const handlePointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    setIsDragging(true);
    dragStartRef.current = {
      pointerX: e.clientX,
      pointerY: e.clientY,
      origX: dragPos.x,
      origY: dragPos.y,
    };
  };

  const handlePointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!dragStartRef.current || !stageRef.current || !lensRef.current) return;
    const stageRect = stageRef.current.getBoundingClientRect();
    const lensRect = lensRef.current.getBoundingClientRect();

    const maxX = Math.max(0, (stageRect.width - lensRect.width) * 0.46);
    const maxY = Math.max(0, (stageRect.height - lensRect.height) * 0.38);

    const rawX = dragStartRef.current.origX + (e.clientX - dragStartRef.current.pointerX);
    const rawY = dragStartRef.current.origY + (e.clientY - dragStartRef.current.pointerY);

    setDragPos({
      x: Math.max(-maxX, Math.min(maxX, rawX)),
      y: Math.max(-maxY, Math.min(maxY, rawY)),
    });
  };

  const handlePointerUp = () => {
    setIsDragging(false);
    dragStartRef.current = null;
  };

  const applyPreset = (presetId: string) => {
    const preset = GLASS_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    playGlassClick();
    setActivePresetId(preset.id);
    setConfig((prev) => ({ ...prev, ...preset.config }));
  };

  const updateField = <K extends keyof GlassConfig>(key: K, value: GlassConfig[K]) => {
    setActivePresetId('custom');
    setConfig((prev) => ({ ...prev, [key]: value }));
  };

  const handleCopyShareLink = () => {
    playGlassClick();
    navigator.clipboard?.writeText(window.location.href).then(() => {
      setCopiedShare(true);
      playSuccessChime();
      window.setTimeout(() => setCopiedShare(false), 2000);
    });
  };

  const exportedSnippet = useMemo(() => {
    if (exportTab === 'tailwind') {
      return { lang: 'css', filename: 'liquid-glass-tailwind-v4.css', code: buildTailwindV4Code(config) };
    }
    if (exportTab === 'react') {
      return { lang: 'tsx', filename: 'LiquidGlass.tsx', code: buildReactTsxCode(config) };
    }
    return { lang: 'css', filename: 'liquid-glass.css + filter.svg', code: buildCssSvgCode(config) };
  }, [config, exportTab]);

  const effectiveRadius = resolveEffectiveRadius(config);
  const tintAlpha = (config.tintOpacity / 100).toFixed(2);
  const rimAlpha = (config.specularRim / 100).toFixed(2);
  const rimTailAlpha = Math.max(0.06, (config.specularRim / 100) * 0.32).toFixed(2);
  const dispScale = (config.refractionScale * 0.0008).toFixed(4);

  const backdropFilterValue = canUseSvgFilter
    ? `blur(${Math.max(1, Math.round(config.blur * 0.35))}px) url(#live-tool-refract) saturate(${config.saturation}%)`
    : `blur(${config.blur}px) saturate(${config.saturation}%)`;

  const lensShapeClass =
    config.shape === 'circle'
      ? 'w-[172px] h-[172px] sm:w-[196px] sm:h-[196px] flex flex-col items-center justify-center text-center'
      : config.shape === 'pill'
        ? 'w-[280px] sm:w-[330px] px-7 py-4 flex items-center justify-between gap-4'
        : 'w-[270px] sm:w-[320px] p-6 sm:p-7';

  return (
    <div className="min-h-screen bg-[#050507] text-white relative overflow-x-clip selection:bg-white/20">
      {bevelMapUrl && (
        <svg width="0" height="0" aria-hidden="true" className="fixed pointer-events-none">
          <defs>
            <filter
              id="live-tool-refract"
              x="0%"
              y="0%"
              width="100%"
              height="100%"
              filterUnits="objectBoundingBox"
              primitiveUnits="objectBoundingBox"
              colorInterpolationFilters="sRGB"
            >
              <feImage href={bevelMapUrl} result="bevelMap" preserveAspectRatio="none" />
              <feDisplacementMap
                in="SourceGraphic"
                in2="bevelMap"
                scale={dispScale}
                xChannelSelector="R"
                yChannelSelector="G"
              />
            </filter>
          </defs>
        </svg>
      )}

      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0"
        style={{
          background:
            'radial-gradient(ellipse 65% 42% at 50% 0%, rgba(20, 184, 166, 0.08) 0%, rgba(226, 232, 240, 0.03) 38%, transparent 72%)',
        }}
      />

      <header className="relative z-40 px-6 sm:px-8 lg:px-16 pt-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <Link to="/" className="cursor-pointer">
            <LiquidGlass
              shape="pill"
              data-cursor="pointer"
              className="h-12 px-4 sm:px-5 rounded-full flex items-center gap-2 text-xs sm:text-sm font-body text-white/90 hover:text-white"
            >
              <ArrowLeft className="w-4 h-4 text-[#99F6E4]" />
              <span>Portfolio</span>
            </LiquidGlass>
          </Link>

          <Link to="/blog" className="hidden sm:inline-block cursor-pointer">
            <LiquidGlass
              shape="pill"
              data-cursor="pointer"
              className="h-12 px-4 rounded-full flex items-center gap-2 text-xs font-body text-white/75 hover:text-white"
            >
              <span>Engineering Notes</span>
            </LiquidGlass>
          </Link>
        </div>

        <div className="flex items-center gap-2">
          <CommandTrigger />
          <SoundToggle />
        </div>
      </header>

      <main className="relative z-10 max-w-7xl mx-auto px-6 sm:px-8 pt-12 sm:pt-16 pb-24">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
          <div>
            <div className="mb-3">
              <TelemetryScramble
                text="OPTICAL GLASS STUDIO // FREE CSS + SVG GENERATOR"
                trigger="mount"
                className="section-eyebrow inline-block"
              />
            </div>
            <EditorialHeading
              as="h1"
              trigger="mount"
              className="font-serif italic text-white text-4xl sm:text-5xl md:text-6xl font-display-section"
            >
              Liquid Glass Studio
            </EditorialHeading>
            <p className="mt-3 text-sm sm:text-base text-zinc-300 font-body font-light max-w-[62ch]">
              Drag the live optical lens to inspect real SVG <code className="font-mono text-[#99F6E4]">feDisplacementMap</code> edge refraction and specular rims, then export CSS, Tailwind v4, or React TSX.
            </p>
          </div>

          <LiquidGlass
            as="button"
            type="button"
            variant="strong"
            shape="pill"
            data-cursor="copy"
            onClick={handleCopyShareLink}
            className="self-start md:self-auto rounded-full px-5 py-2.5 text-xs font-mono uppercase tracking-[0.14em] text-white inline-flex items-center gap-2 cursor-pointer shrink-0"
          >
            {copiedShare ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-400" />
                <span className="text-emerald-300">Share Link Copied</span>
              </>
            ) : (
              <>
                <Share2 className="w-3.5 h-3.5 text-[#99F6E4]" />
                <span>Copy Share Link</span>
              </>
            )}
          </LiquidGlass>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-[7fr_5fr] gap-6 items-start mb-10">
          <div
            ref={stageRef}
            className="relative rounded-3xl border border-white/[0.12] bg-[#07090E] overflow-hidden min-h-[450px] sm:min-h-[540px] flex items-center justify-center select-none"
          >
            {config.scene === 'obsidian-silk' && (
              <div
                aria-hidden="true"
                className="absolute inset-0 pointer-events-none"
                style={{
                  background:
                    'radial-gradient(ellipse 68% 58% at 30% 35%, rgba(20, 184, 166, 0.42) 0%, transparent 65%), radial-gradient(ellipse 65% 58% at 74% 68%, rgba(226, 232, 240, 0.24) 0%, transparent 62%), linear-gradient(180deg, #050507 0%, #091015 100%)',
                }}
              >
                <div className="absolute inset-x-0 top-1/2 -translate-y-1/2 h-[2px] bg-gradient-to-r from-transparent via-white/80 to-transparent" />
                <div className="absolute inset-y-0 left-1/2 -translate-x-1/2 w-[1px] bg-gradient-to-b from-transparent via-teal-300/45 to-transparent" />
              </div>
            )}

            {config.scene === 'editorial-grid' && (
              <div
                aria-hidden="true"
                className="absolute inset-0 pointer-events-none flex flex-col justify-between p-8 sm:p-12"
                style={{
                  backgroundImage:
                    'linear-gradient(to right, rgba(255,255,255,0.08) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.08) 1px, transparent 1px)',
                  backgroundSize: '36px 36px',
                }}
              >
                <span className="font-mono text-[11px] tracking-[0.22em] text-teal-300/80 uppercase">
                  OPTICAL CALIBRATION SPECIMEN // SDF MENISCUS TEST
                </span>
                <p className="font-serif italic text-4xl sm:text-6xl leading-[0.95] text-white/85">
                  Refract light cleanly along curved edges &amp; specular hairlines.
                </p>
                <div className="flex justify-between font-mono text-xs text-white/50">
                  <span>01 — CHROMATIC DISPERSION</span>
                  <span>256×256 SDF MAP</span>
                </div>
              </div>
            )}

            {config.scene === 'prism-mesh' && (
              <div
                aria-hidden="true"
                className="absolute inset-0 pointer-events-none"
                style={{
                  background:
                    'radial-gradient(circle at 22% 25%, #14B8A6 0%, transparent 48%), radial-gradient(circle at 78% 28%, #6366F1 0%, transparent 50%), radial-gradient(circle at 52% 82%, #F43F5E 0%, transparent 54%), #090B12',
                }}
              >
                <div className="absolute inset-10 rounded-full border-2 border-white/40" />
                <div className="absolute inset-24 rounded-full border border-white/30" />
              </div>
            )}

            {config.scene === 'checker' && (
              <div
                aria-hidden="true"
                className="absolute inset-0 pointer-events-none"
                style={{
                  backgroundColor: '#0A0C10',
                  backgroundImage:
                    'linear-gradient(45deg, rgba(255,255,255,0.22) 25%, transparent 25%), linear-gradient(-45deg, rgba(255,255,255,0.22) 25%, transparent 25%), linear-gradient(45deg, transparent 75%, rgba(255,255,255,0.22) 75%), linear-gradient(-45deg, transparent 75%, rgba(255,255,255,0.22) 75%)',
                  backgroundSize: '28px 28px',
                  backgroundPosition: '0 0, 0 14px, 14px -14px, -14px 0px',
                }}
              />
            )}

            <div className="absolute top-3.5 inset-x-3.5 z-20 flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex rounded-full p-1 bg-black/55 backdrop-blur-md border border-white/[0.12]">
                {SHAPES.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => {
                      playGlassClick();
                      updateField('shape', s.id);
                    }}
                    className={`rounded-full px-2.5 py-1 text-[10.5px] font-mono uppercase tracking-[0.1em] transition-colors cursor-pointer ${
                      config.shape === s.id
                        ? 'bg-white text-black font-semibold'
                        : 'text-white/70 hover:text-white'
                    }`}
                  >
                    {s.label}
                  </button>
                ))}
              </div>

              {(dragPos.x !== 0 || dragPos.y !== 0) && (
                <button
                  type="button"
                  onClick={() => {
                    playGlassClick();
                    setDragPos({ x: 0, y: 0 });
                  }}
                  className="rounded-full px-3 py-1.5 bg-black/60 backdrop-blur-md border border-white/[0.14] text-[10.5px] font-mono uppercase tracking-[0.12em] text-white/80 hover:text-white inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" /> Center
                </button>
              )}
            </div>

            <div
              ref={lensRef}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerUp}
              style={{
                transform: `translate3d(${dragPos.x}px, ${dragPos.y}px, 0)`,
                borderRadius: effectiveRadius,
                backgroundColor: `rgba(255, 255, 255, ${tintAlpha})`,
                backdropFilter: backdropFilterValue,
                WebkitBackdropFilter: backdropFilterValue,
                boxShadow: '0 24px 60px rgba(0, 0, 0, 0.5)',
                touchAction: 'none',
              }}
              className={`relative z-10 ${lensShapeClass} ${
                isDragging ? 'cursor-grabbing' : 'cursor-grab'
              } transition-shadow`}
            >
              <span
                aria-hidden="true"
                style={{
                  position: 'absolute',
                  inset: 0,
                  borderRadius: 'inherit',
                  padding: '1px',
                  pointerEvents: 'none',
                  background: `linear-gradient(135deg, rgba(255,255,255,${rimAlpha}) 0%, rgba(255,255,255,0.05) 45%, rgba(255,255,255,${rimTailAlpha}) 100%)`,
                  WebkitMask:
                    'linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)',
                  WebkitMaskComposite: 'xor',
                  maskComposite: 'exclude',
                  mixBlendMode: 'plus-lighter',
                }}
              />

              {config.shape === 'circle' ? (
                <>
                  <Move className="w-4 h-4 text-white/75 mb-1.5" />
                  <span className="font-serif italic text-2xl text-white">ss</span>
                  <span className="text-[10px] font-mono uppercase tracking-[0.16em] text-white/65 mt-1">
                    Drag Lens
                  </span>
                </>
              ) : config.shape === 'pill' ? (
                <>
                  <div className="flex items-center gap-2.5">
                    <Move className="w-3.5 h-3.5 text-[#99F6E4]" />
                    <span className="text-xs sm:text-sm font-body font-medium text-white">
                      Optical Pill
                    </span>
                  </div>
                  <span className="text-[10px] font-mono uppercase tracking-[0.14em] text-white/70 tabular-nums">
                    {config.refractionScale}px
                  </span>
                </>
              ) : (
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between text-[10px] font-mono uppercase tracking-[0.16em] text-white/65">
                    <span className="inline-flex items-center gap-1.5">
                      <Move className="w-3 h-3 text-[#99F6E4]" /> Drag Surface
                    </span>
                    <span className="tabular-nums">SCALE {config.refractionScale}</span>
                  </div>
                  <p className="font-serif italic text-2xl text-white leading-tight">
                    Liquid Glass Surface
                  </p>
                  <p className="text-xs text-white/75 font-body leading-relaxed">
                    Notice straight lines bending smoothly across the curved SDF bevel meniscus.
                  </p>
                </div>
              )}
            </div>

            <div className="absolute bottom-3.5 inset-x-3.5 z-20 flex flex-wrap items-center justify-center gap-1.5">
              {SCENES.map((scene) => (
                <button
                  key={scene.id}
                  type="button"
                  onClick={() => {
                    playGlassClick();
                    updateField('scene', scene.id);
                  }}
                  className={`rounded-full px-3 py-1 text-[10.5px] font-mono uppercase tracking-[0.1em] border backdrop-blur-md transition-colors cursor-pointer ${
                    config.scene === scene.id
                      ? 'border-[#14B8A6]/60 bg-[#0D1F21]/85 text-[#99F6E4]'
                      : 'border-white/[0.12] bg-black/55 text-white/65 hover:text-white'
                  }`}
                >
                  {scene.label}
                </button>
              ))}
            </div>
          </div>

          <LiquidGlass
            variant="strong"
            shape="rounded"
            interactive={false}
            className="rounded-3xl p-5 sm:p-6 space-y-5"
          >
            <div>
              <span className="block text-[10px] font-mono uppercase tracking-[0.18em] text-white/45 mb-2.5">
                Studio Presets
              </span>
              <div className="grid grid-cols-2 gap-2">
                {GLASS_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => applyPreset(preset.id)}
                    className={`rounded-xl px-3 py-2 text-xs font-body text-left border transition-colors cursor-pointer ${
                      activePresetId === preset.id
                        ? 'border-[#14B8A6]/55 bg-[#14B8A6]/15 text-[#99F6E4] font-medium'
                        : 'border-white/[0.08] bg-white/[0.03] hover:bg-white/[0.07] text-white/75 hover:text-white'
                    }`}
                  >
                    {preset.name}
                  </button>
                ))}
              </div>
            </div>

            <div className="pt-4 border-t border-white/[0.08]">
              <span className="block text-[10px] font-mono uppercase tracking-[0.18em] text-white/45 mb-2">
                Render Mode
              </span>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    playGlassClick();
                    updateField('mode', 'optical-svg');
                  }}
                  className={`rounded-xl px-3 py-2 text-[11px] font-mono uppercase tracking-[0.08em] border transition-colors cursor-pointer ${
                    config.mode === 'optical-svg'
                      ? 'border-[#14B8A6]/55 bg-[#14B8A6]/15 text-[#99F6E4]'
                      : 'border-white/[0.08] bg-white/[0.03] text-white/60 hover:text-white'
                  }`}
                >
                  Optical SVG + CSS
                </button>
                <button
                  type="button"
                  onClick={() => {
                    playGlassClick();
                    updateField('mode', 'css-fallback');
                  }}
                  className={`rounded-xl px-3 py-2 text-[11px] font-mono uppercase tracking-[0.08em] border transition-colors cursor-pointer ${
                    config.mode === 'css-fallback'
                      ? 'border-[#14B8A6]/55 bg-[#14B8A6]/15 text-[#99F6E4]'
                      : 'border-white/[0.08] bg-white/[0.03] text-white/60 hover:text-white'
                  }`}
                >
                  CSS Fallback
                </button>
              </div>
            </div>

            <div className="pt-4 border-t border-white/[0.08] space-y-3.5">
              <SliderControl
                label="Refraction Scale"
                value={config.refractionScale}
                min={0}
                max={60}
                onChange={(v) => updateField('refractionScale', v)}
              />
              <SliderControl
                label="Bezel Width"
                value={config.bezelWidth}
                min={4}
                max={40}
                unit="px"
                onChange={(v) => updateField('bezelWidth', v)}
              />
              <SliderControl
                label="Backdrop Blur"
                value={config.blur}
                min={0}
                max={32}
                unit="px"
                onChange={(v) => updateField('blur', v)}
              />
              <SliderControl
                label="Saturation"
                value={config.saturation}
                min={100}
                max={220}
                unit="%"
                onChange={(v) => updateField('saturation', v)}
              />
              <SliderControl
                label="Tint Opacity"
                value={config.tintOpacity}
                min={0}
                max={30}
                unit="%"
                onChange={(v) => updateField('tintOpacity', v)}
              />
              <SliderControl
                label="Specular Rim"
                value={config.specularRim}
                min={0}
                max={100}
                unit="%"
                onChange={(v) => updateField('specularRim', v)}
              />
              <SliderControl
                label="Border Radius"
                value={config.borderRadius}
                min={0}
                max={999}
                unit="px"
                onChange={(v) => updateField('borderRadius', v)}
              />
            </div>
          </LiquidGlass>
        </div>

        <section aria-label="Export Generated Code" className="mb-20">
          <div className="flex flex-wrap items-center justify-between gap-4 mb-2">
            <h2 className="font-serif italic text-3xl text-white">Export Production Code</h2>
            <div className="inline-flex rounded-full p-1 bg-white/[0.03] border border-white/[0.1]">
              {(
                [
                  { id: 'css-svg', label: 'CSS + SVG' },
                  { id: 'tailwind', label: 'Tailwind CSS v4' },
                  { id: 'react', label: 'React TSX' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    playGlassClick();
                    setExportTab(tab.id);
                  }}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-mono uppercase tracking-[0.12em] transition-colors cursor-pointer ${
                    exportTab === tab.id
                      ? 'bg-white text-black font-semibold'
                      : 'text-white/65 hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <BlogCodeBlock
            lang={exportedSnippet.lang}
            filename={exportedSnippet.filename}
            snippet={exportedSnippet.code}
          />
        </section>

        <section
          aria-label="Optical Liquid Glass Reference Guide"
          className="border-t border-white/[0.1] pt-14 max-w-4xl space-y-10"
        >
          <div>
            <h2 className="font-serif italic text-3xl text-white mb-4">
              How Optical Liquid Glass Differs from Standard <code className="font-mono text-2xl text-[#99F6E4]">backdrop-filter: blur()</code>
            </h2>
            <p className="text-[15.5px] leading-[1.75] text-zinc-300 font-body font-light mb-4 prose-pretty">
              Classic CSS glassmorphism washes an entire rectangle in uniform Gaussian blur, muting underlying UI contrast and flattening depth cues. Real molded glass behaves differently: its central optical plane stays crisp and transparent while photons passing through its perimeter bevel refract sharply along the surface normal.
            </p>
            <p className="text-[15.5px] leading-[1.75] text-zinc-300 font-body font-light prose-pretty">
              This generator computes a smooth Signed Distance Field (SDF) bevel displacement texture on an HTML5 <code className="font-mono text-[#99F6E4]">&lt;canvas&gt;</code>, encoding outward radial slopes inside Red (X) and Green (Y) color channels centered around neutral gray (<code className="font-mono">128</code>). Feeding that texture into SVG <code className="font-mono text-[#99F6E4]">&lt;feDisplacementMap&gt;</code> bends lines visibly near the frame edge, while a masked <code className="font-mono text-[#99F6E4]">mix-blend-mode: plus-lighter</code> border catches bright directional highlights without muddying obsidian backgrounds.
            </p>
          </div>

          <div>
            <h2 className="font-serif italic text-3xl text-white mb-4">
              Browser Compatibility Matrix
            </h2>
            <div className="border-t border-white/[0.1] divide-y divide-white/[0.08] text-sm font-body">
              <div className="py-3.5 grid grid-cols-1 sm:grid-cols-[180px_160px_1fr] gap-2 sm:gap-4">
                <span className="font-medium text-white">Chrome / Edge / Brave</span>
                <span className="font-mono text-xs text-emerald-300">FULL OPTICAL SVG</span>
                <span className="text-zinc-400">
                  Supports CSS <code className="font-mono text-zinc-200">backdrop-filter: url(#filter)</code> with live edge refraction via <code className="font-mono text-zinc-200">@supports</code>.
                </span>
              </div>
              <div className="py-3.5 grid grid-cols-1 sm:grid-cols-[180px_160px_1fr] gap-2 sm:gap-4">
                <span className="font-medium text-white">Safari &amp; iOS WebKit</span>
                <span className="font-mono text-xs text-zinc-300">CSS FROSTED FALLBACK</span>
                <span className="text-zinc-400">
                  Automatically falls back to <code className="font-mono text-zinc-200">blur() saturate()</code> + crisp plus-lighter diagonal specular rims.
                </span>
              </div>
              <div className="py-3.5 grid grid-cols-1 sm:grid-cols-[180px_160px_1fr] gap-2 sm:gap-4">
                <span className="font-medium text-white">Firefox Desktop</span>
                <span className="font-mono text-xs text-zinc-300">CSS FROSTED FALLBACK</span>
                <span className="text-zinc-400">
                  Safely skips SVG backdrop filters via <code className="font-mono text-zinc-200">@supports</code> so glass typography remains legibly framed.
                </span>
              </div>
            </div>
          </div>

          <div className="pt-4 flex flex-wrap items-center gap-4 text-xs font-mono">
            <Link
              to="/blog/optical-liquid-glass-svg-fedisplacementmap-react"
              className="text-[#99F6E4] hover:text-white inline-flex items-center gap-1.5 underline underline-offset-4 decoration-[#14B8A6]/40"
            >
              Read Engineering Deep Dive <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
            <Link
              to="/sujalOS-spatial-command-deck"
              className="text-white/75 hover:text-white inline-flex items-center gap-1.5 underline underline-offset-4 decoration-white/25"
            >
              See Live in SujalOS <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
            <Link
              to="/"
              className="text-white/75 hover:text-white inline-flex items-center gap-1.5 underline underline-offset-4 decoration-white/25"
            >
              Back to Sujal Sule Portfolio <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </section>
      </main>
    </div>
  );
}
