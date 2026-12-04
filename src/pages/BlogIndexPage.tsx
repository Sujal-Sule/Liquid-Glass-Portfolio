import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowUpRight } from 'lucide-react';
import LiquidGlass from '../components/LiquidGlass';
import EditorialHeading from '../components/EditorialHeading';
import TelemetryScramble from '../components/TelemetryScramble';
import CommandTrigger from '../components/CommandTrigger';
import SoundToggle from '../components/SoundToggle';
import { blogPosts, type BlogCategory } from '../data/blogPosts';
import { useSmoothScroll } from '../context/SmoothScrollContext';
import { useRouteSeo } from '../hooks/useRouteSeo';

const CATEGORIES: ReadonlyArray<'All' | BlogCategory> = [
  'All',
  'Graphics & Shaders',
  'AI Systems',
  'Frontend Architecture',
];

function formatPostDate(iso: string): string {
  return new Intl.DateTimeFormat('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
    .format(new Date(iso))
    .toUpperCase();
}

export default function BlogIndexPage() {
  useRouteSeo('/blog');
  const { scrollToSection } = useSmoothScroll();
  const [selectedCategory, setSelectedCategory] = useState<'All' | BlogCategory>('All');
  const [hoveredSlug, setHoveredSlug] = useState<string | null>(null);

  useEffect(() => {
    scrollToSection(0, { immediate: true });
  }, [scrollToSection]);

  const visiblePosts =
    selectedCategory === 'All'
      ? blogPosts
      : blogPosts.filter((post) => post.category === selectedCategory);

  return (
    <div className="min-h-screen bg-[#050507] text-white relative overflow-x-clip selection:bg-white/20">
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0"
        style={{
          background:
            'radial-gradient(ellipse 65% 42% at 50% 0%, rgba(20, 184, 166, 0.08) 0%, rgba(226, 232, 240, 0.03) 38%, transparent 72%)',
        }}
      />

      <header className="relative z-40 px-6 sm:px-8 lg:px-16 pt-4 flex items-center justify-between">
        <Link to="/" className="cursor-pointer">
          <LiquidGlass
            shape="pill"
            data-cursor="pointer"
            className="h-12 px-4 sm:px-5 rounded-full flex items-center gap-2 text-xs sm:text-sm font-body text-white/90 hover:text-white"
          >
            <ArrowLeft className="w-4 h-4 text-[#99F6E4]" />
            <span>Back to Portfolio</span>
          </LiquidGlass>
        </Link>

        <div className="flex items-center gap-2">
          <CommandTrigger />
          <SoundToggle />
        </div>
      </header>

      <main className="relative z-10 max-w-6xl mx-auto px-6 sm:px-8 pt-14 sm:pt-20 pb-28">
        <div className="mb-10 sm:mb-12 flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div>
            <div className="mb-4">
              <TelemetryScramble
                text="ARCHITECTURE · SHADERS · AI SYSTEMS"
                trigger="mount"
                className="section-eyebrow inline-block"
              />
            </div>
            <EditorialHeading
              as="h1"
              trigger="mount"
              className="font-serif italic text-white text-5xl sm:text-6xl md:text-7xl font-display-section"
            >
              Engineering Notes
            </EditorialHeading>
          </div>

          <p className="text-[11px] font-mono uppercase tracking-[0.2em] text-zinc-400 tabular-nums md:pb-1">
            {String(visiblePosts.length).padStart(2, '0')} ARTICLES · PRODUCTION DEEP DIVES
          </p>
        </div>

        <div
          role="group"
          aria-label="Filter articles by topic"
          className="flex flex-wrap items-center gap-2.5 mb-10"
        >
          {CATEGORIES.map((category) => {
            const active = selectedCategory === category;
            return (
              <LiquidGlass
                as="button"
                key={category}
                type="button"
                shape="pill"
                variant={active ? 'strong' : 'default'}
                data-cursor="pointer"
                onClick={() => setSelectedCategory(category)}
                className={`rounded-full px-4 py-2 text-xs font-body transition-all cursor-pointer ${
                  active ? 'text-[#99F6E4] border-[#14B8A6]/45' : 'text-white/70 hover:text-white'
                }`}
              >
                {category}
              </LiquidGlass>
            );
          })}
        </div>

        <ol
          role="list"
          onMouseLeave={() => setHoveredSlug(null)}
          className="border-t border-white/[0.1] divide-y divide-white/[0.08]"
        >
          {visiblePosts.map((post) => {
            const isHovered = hoveredSlug === post.slug;
            const isDimmed = hoveredSlug !== null && !isHovered;

            return (
              <li
                key={post.slug}
                onMouseEnter={() => setHoveredSlug(post.slug)}
                style={{ opacity: isDimmed ? 0.42 : 1 }}
                className="group relative transition-opacity duration-300"
              >
                <div
                  aria-hidden="true"
                  className={`pointer-events-none absolute inset-0 bg-gradient-to-r from-white/[0.035] via-white/[0.015] to-transparent transition-opacity duration-300 ${
                    isHovered ? 'opacity-100' : 'opacity-0'
                  }`}
                />

                <Link
                  to={`/blog/${post.slug}`}
                  data-cursor="view"
                  className="relative py-6 sm:py-7 px-1 sm:px-3 grid grid-cols-1 lg:grid-cols-[175px_1.5fr_auto] items-start lg:items-center gap-3.5 lg:gap-8"
                >
                  <div className="flex lg:flex-col items-baseline lg:items-start gap-3 lg:gap-1">
                    <span className="text-[11px] font-mono tabular-nums tracking-[0.14em] text-white/50">
                      {formatPostDate(post.publishedAt)}
                    </span>
                    <span className="text-[10.5px] font-mono uppercase tracking-[0.14em] text-[#99F6E4]/85">
                      {post.category}
                    </span>
                  </div>

                  <div className="min-w-0">
                    <h2 className="font-serif italic text-2xl sm:text-[28px] text-white leading-snug group-hover:translate-x-1.5 transition-transform duration-300">
                      {post.title}
                    </h2>
                    <p className="mt-1.5 text-sm text-white/60 font-body font-light leading-relaxed max-w-[68ch] prose-pretty">
                      {post.summary}
                    </p>
                  </div>

                  <div className="flex items-center gap-3 lg:justify-end flex-shrink-0 pt-1 lg:pt-0">
                    <span className="text-[11px] font-mono tabular-nums uppercase tracking-[0.14em] text-white/45 whitespace-nowrap">
                      {post.readTime}
                    </span>
                    <span className="w-8 h-8 rounded-full border border-white/[0.12] bg-white/[0.03] group-hover:bg-white/[0.1] group-hover:border-white/[0.25] flex items-center justify-center text-white/75 group-hover:text-white transition-all">
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </Link>
              </li>
            );
          })}
        </ol>
      </main>
    </div>
  );
}
