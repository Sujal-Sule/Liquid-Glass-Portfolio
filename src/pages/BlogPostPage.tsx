import { useEffect, useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, ArrowUpRight, Layers } from 'lucide-react';
import LiquidGlass from '../components/LiquidGlass';
import BlogCodeBlock from '../components/BlogCodeBlock';
import CommandTrigger from '../components/CommandTrigger';
import SoundToggle from '../components/SoundToggle';
import { blogPosts, getBlogPostBySlug } from '../data/blogPosts';
import { getProjectBySlug } from '../data/projects';
import { useSmoothScroll } from '../context/SmoothScrollContext';
import { useRouteSeo } from '../hooks/useRouteSeo';

function formatFullDate(iso: string): string {
  return new Intl.DateTimeFormat('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(new Date(iso));
}

export default function BlogPostPage() {
  const { slug } = useParams<{ slug: string }>();
  const post = slug ? getBlogPostBySlug(slug) : undefined;
  useRouteSeo(post ? `/blog/${post.slug}` : undefined);

  const { scrollToSection } = useSmoothScroll();
  const [activeSectionId, setActiveSectionId] = useState<string>('');

  useEffect(() => {
    scrollToSection(0, { immediate: true });
    if (post && post.sections.length > 0) {
      setActiveSectionId(post.sections[0].id);
    }
  }, [post, scrollToSection]);

  useEffect(() => {
    if (!post) return;

    const elements = post.sections
      .map((s) => document.getElementById(s.id))
      .filter((el): el is HTMLElement => Boolean(el));

    if (elements.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]?.target.id) {
          setActiveSectionId(visible[0].target.id);
        }
      },
      { rootMargin: '-18% 0px -65% 0px', threshold: 0.01 },
    );

    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [post]);

  if (!post) {
    return (
      <div className="min-h-screen bg-[#050507] text-white flex flex-col items-center justify-center px-6">
        <Helmet>
          <title>Article Not Found | Sujal Sule</title>
          <meta name="robots" content="noindex" />
        </Helmet>
        <h1 className="font-serif italic text-5xl mb-4">404</h1>
        <p className="text-white/60 font-body mb-8">Article not found.</p>
        <Link to="/blog">
          <LiquidGlass
            variant="strong"
            shape="pill"
            className="rounded-full px-6 py-3 text-sm font-medium text-white flex items-center gap-2"
          >
            <ArrowLeft className="w-4 h-4" /> Back to Engineering Notes
          </LiquidGlass>
        </Link>
      </div>
    );
  }

  const currentIdx = blogPosts.findIndex((p) => p.slug === post.slug);
  const nextPost = blogPosts[(currentIdx + 1) % blogPosts.length];
  const relatedProject = post.relatedProjectSlug
    ? getProjectBySlug(post.relatedProjectSlug)
    : undefined;

  return (
    <div className="min-h-screen bg-[#050507] text-white relative overflow-x-clip selection:bg-white/20">
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0"
        style={{
          background:
            'radial-gradient(ellipse 65% 42% at 50% 0%, rgba(20, 184, 166, 0.07) 0%, rgba(226, 232, 240, 0.025) 38%, transparent 72%)',
        }}
      />

      <header className="relative z-40 px-6 sm:px-8 lg:px-16 pt-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <Link to="/" className="cursor-pointer">
            <LiquidGlass
              shape="pill"
              data-cursor="pointer"
              className="h-12 px-4 rounded-full flex items-center gap-2 text-xs sm:text-sm font-body text-white/90 hover:text-white"
            >
              <ArrowLeft className="w-4 h-4 text-[#99F6E4]" />
              <span className="hidden sm:inline">Portfolio</span>
            </LiquidGlass>
          </Link>

          <Link to="/blog" className="cursor-pointer">
            <LiquidGlass
              shape="pill"
              data-cursor="pointer"
              className="h-12 px-4 rounded-full flex items-center gap-2 text-xs sm:text-sm font-body text-white/80 hover:text-white"
            >
              <span>All Notes</span>
            </LiquidGlass>
          </Link>
        </div>

        <div className="flex items-center gap-2">
          <CommandTrigger />
          <SoundToggle />
        </div>
      </header>

      <main className="relative z-10 max-w-6xl mx-auto px-6 sm:px-8 pt-14 sm:pt-20 pb-28">
        <div className="grid grid-cols-1 lg:grid-cols-[8fr_3fr] gap-12 lg:gap-14 items-start">
          <article className="min-w-0 max-w-[68ch]">
            <div className="flex flex-wrap items-center gap-3 mb-5 text-[11px] font-mono uppercase tracking-[0.16em] text-white/50 tabular-nums">
              <span className="rounded-full border border-[#14B8A6]/40 bg-[#14B8A6]/10 px-3 py-0.5 text-[#99F6E4]">
                {post.category}
              </span>
              <span>{formatFullDate(post.publishedAt)}</span>
              <span>·</span>
              <span>{post.readTime}</span>
            </div>

            <h1 className="font-serif italic text-4xl sm:text-5xl md:text-[3.4rem] leading-[1.03] tracking-[-0.025em] text-white mb-6">
              {post.title}
            </h1>

            <p className="text-base sm:text-lg text-zinc-300 font-body font-light leading-relaxed mb-6 prose-pretty">
              {post.description}
            </p>

            <div className="flex flex-wrap gap-2 pb-8 mb-10 border-b border-white/[0.1]">
              {post.tags.map((tag) => (
                <span
                  key={tag}
                  className="rounded-full border border-white/[0.1] bg-white/[0.03] px-3 py-1 text-[11px] font-mono text-white/70"
                >
                  #{tag}
                </span>
              ))}
            </div>

            <div className="space-y-11">
              {post.sections.map((section, idx) => (
                <section key={section.id} id={section.id} className="scroll-mt-28">
                  <h2 className="font-serif italic text-2xl sm:text-3xl text-white mb-4 leading-snug">
                    {section.heading}
                  </h2>

                  <div className="space-y-4 text-[16px] leading-[1.75] text-[#E2E8F0] font-body font-light">
                    {section.paragraphs.map((paragraph, pIdx) => (
                      <p key={pIdx} className="prose-pretty">
                        {paragraph}
                      </p>
                    ))}
                  </div>

                  {section.callout && (
                    <aside className="my-6 rounded-2xl border border-[#14B8A6]/30 border-l-[3px] border-l-[#14B8A6] bg-[#14B8A6]/[0.06] px-5 py-4 text-sm text-zinc-200 font-body leading-relaxed">
                      {section.callout}
                    </aside>
                  )}

                  {section.code && (
                    <BlogCodeBlock
                      lang={section.code.lang}
                      filename={section.code.filename}
                      snippet={section.code.snippet}
                    />
                  )}

                  {idx === 0 && post.interactiveCta && (
                    <Link to={post.interactiveCta.href} className="block my-7 group">
                      <LiquidGlass
                        variant="strong"
                        shape="rounded"
                        className="rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-[#14B8A6]/35 hover:border-[#14B8A6]/60 transition-colors"
                      >
                        <div>
                          <span className="block text-[10px] font-mono uppercase tracking-[0.18em] text-[#99F6E4] mb-1">
                            {post.interactiveCta.eyebrow}
                          </span>
                          <p className="text-sm sm:text-base font-medium text-white">
                            {post.interactiveCta.title}
                          </p>
                        </div>
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-white text-black px-4 py-2 text-xs font-semibold shrink-0 group-hover:scale-[1.03] transition-transform">
                          {post.interactiveCta.label}
                        </span>
                      </LiquidGlass>
                    </Link>
                  )}
                </section>
              ))}
            </div>

            <div className="mt-14 pt-8 border-t border-white/[0.1] space-y-6">
              {post.internalLinks.length > 0 && (
                <div className="flex flex-wrap items-center gap-3">
                  <span className="text-[10.5px] font-mono uppercase tracking-[0.18em] text-white/40">
                    Referenced Routes:
                  </span>
                  {post.internalLinks.map((item) => (
                    <Link
                      key={item.href}
                      to={item.href}
                      className="text-xs font-mono text-[#99F6E4] hover:text-white underline underline-offset-4 decoration-[#14B8A6]/40"
                    >
                      {item.label}
                    </Link>
                  ))}
                </div>
              )}

              {relatedProject && (
                <LiquidGlass
                  variant="strong"
                  shape="rounded"
                  className="rounded-3xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-5"
                >
                  <div>
                    <span className="inline-flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-[0.18em] text-[#99F6E4] mb-1.5">
                      <Layers className="w-3 h-3" /> Related Case Study
                    </span>
                    <h3 className="font-serif italic text-2xl sm:text-3xl text-white">
                      {relatedProject.title}
                    </h3>
                    <p className="text-xs sm:text-sm text-zinc-300 font-body font-light mt-1 max-w-[48ch]">
                      {relatedProject.tagline}
                    </p>
                  </div>

                  <Link to={`/projects/${relatedProject.slug}`} className="shrink-0">
                    <span className="bg-white text-black rounded-full px-5 py-2.5 text-xs font-semibold inline-flex items-center gap-1.5 hover:scale-105 transition-transform">
                      View Case Study <ArrowUpRight className="w-3.5 h-3.5" />
                    </span>
                  </Link>
                </LiquidGlass>
              )}

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2">
                <div>
                  <p className="text-sm font-medium text-white font-body">
                    Sujal Sule — Full-Stack AI &amp; Product Engineer
                  </p>
                  <p className="text-xs text-white/45 font-body">
                    Indore, India · Open to 2026/2027 Engineering Roles
                  </p>
                </div>

                {nextPost && nextPost.slug !== post.slug && (
                  <Link
                    to={`/blog/${nextPost.slug}`}
                    className="group inline-flex items-center gap-2 rounded-full border border-white/[0.12] bg-white/[0.03] hover:bg-white/[0.08] px-4 py-2 text-xs font-body text-white/85 hover:text-white transition-all"
                  >
                    <span>Next: {nextPost.title.split(':')[0]}</span>
                    <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                  </Link>
                )}
              </div>
            </div>
          </article>

          <aside className="hidden lg:block lg:sticky lg:top-28">
            <LiquidGlass
              variant="strong"
              shape="rounded"
              interactive={false}
              className="rounded-2xl p-5 space-y-4"
            >
              <span className="block text-[10px] font-mono uppercase tracking-[0.2em] text-white/45">
                On This Page
              </span>
              <nav aria-label="Table of contents" className="space-y-2">
                {post.sections.map((section) => {
                  const isActive = activeSectionId === section.id;
                  return (
                    <button
                      key={section.id}
                      type="button"
                      onClick={() => {
                        setActiveSectionId(section.id);
                        document
                          .getElementById(section.id)
                          ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                      }}
                      className={`block w-full text-left text-xs leading-snug transition-colors py-1 pl-3 border-l cursor-pointer ${
                        isActive
                          ? 'border-[#14B8A6] text-white font-medium'
                          : 'border-white/[0.08] text-white/50 hover:text-white/85'
                      }`}
                    >
                      {section.heading}
                    </button>
                  );
                })}
              </nav>
            </LiquidGlass>
          </aside>
        </div>
      </main>
    </div>
  );
}
