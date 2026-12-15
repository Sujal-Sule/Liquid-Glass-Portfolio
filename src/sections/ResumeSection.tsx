import { Suspense, lazy, useEffect, useRef, useState } from 'react';
import {
  ArrowUpRight,
  ExternalLink,
  FileDown,
  FileText,
  Mail,
  MapPin,
  Phone,
} from 'lucide-react';
import { GlassButton } from '@/components/liquid-glass/glass-button';
import { GlassTabs } from '@/components/liquid-glass/glass-tabs';
import EditorialHeading from '../components/EditorialHeading';
import LiquidGlass from '../components/LiquidGlass';
import TelemetryScramble from '../components/TelemetryScramble';
import { useSound } from '../context/SoundContext';
import { resumeData } from '../data/resume';

const PdfCanvasViewer = lazy(() => import('../components/PdfCanvasViewer'));

type ResumeViewerMode = 'normal' | 'interactive';

const CORE_STACK = [
  'React.js',
  'Next.js',
  'Node.js',
  'Express.js',
  'FastAPI',
  'MongoDB',
  'Python',
  'TypeScript',
  'TensorFlow / PyTorch',
  'Git & Cloud Deploy',
];

export default function ResumeSection() {
  const { playGlassClick } = useSound();
  const [viewerMode, setViewerMode] = useState<ResumeViewerMode>('normal');
  const [shouldMountPdf, setShouldMountPdf] = useState(false);
  const viewerContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (shouldMountPdf) return;
    const target = viewerContainerRef.current;
    if (!target) return;

    if (typeof window === 'undefined' || !('IntersectionObserver' in window)) {
      setShouldMountPdf(true);
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setShouldMountPdf(true);
          observer.disconnect();
        }
      },
      { rootMargin: '300px 0px', threshold: 0 },
    );

    observer.observe(target);
    return () => observer.disconnect();
  }, [shouldMountPdf]);

  const primaryEdu = resumeData.education[0];

  return (
    <section
      id="resume"
      aria-label="Curriculum Vitae and Résumé"
      className="relative py-20 sm:py-28 px-6 sm:px-8 md:px-12 xl:px-16 overflow-x-clip"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0"
        style={{
          background:
            'radial-gradient(ellipse 68% 48% at 50% 35%, rgba(20, 184, 166, 0.08) 0%, rgba(226, 232, 240, 0.025) 42%, transparent 75%)',
        }}
      />

      <div className="relative z-10 w-full max-w-7xl mx-auto">
        <div className="mb-10 sm:mb-12 max-w-2xl">
          <div className="mb-4">
            <TelemetryScramble
              text="// CURRICULUM VITAE"
              className="section-eyebrow inline-block"
            />
          </div>
          <EditorialHeading
            as="h2"
            className="font-serif italic text-white text-[clamp(2.6rem,4.5vw,4.25rem)] leading-[0.98] font-display-section"
          >
            Résumé
          </EditorialHeading>
          <p className="mt-4 text-sm sm:text-base text-white/75 font-body font-light leading-relaxed prose-pretty">
            Switch between the formatted PDF document and the clean interactive ATS breakdown—or download the ready-to-share copy directly.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 lg:items-stretch">
          <div className="lg:col-span-5 flex">
            <LiquidGlass
              variant="sheet"
              refraction="none"
              className="w-full rounded-[28px] p-6 sm:p-7 border border-white/[0.12] shadow-[0_24px_80px_rgba(0,0,0,0.55)] flex flex-col justify-between gap-5"
            >
              <div className="flex flex-col gap-5">
                <div className="pb-5 border-b border-white/[0.12]">
                  <div className="flex items-center gap-2 text-[11px] font-mono uppercase tracking-[0.2em] text-[#99F6E4]">
                    <FileText className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>HIGHLIGHTS &amp; CREDENTIALS</span>
                  </div>
                  <h3 className="mt-2 font-serif italic text-2xl sm:text-3xl text-white tracking-tight">
                    {resumeData.name}
                  </h3>
                  <p className="mt-1 inline-flex items-center gap-1.5 text-xs sm:text-sm font-body text-white/75">
                    <MapPin className="w-3.5 h-3.5 text-[#14B8A6]" aria-hidden="true" />
                    <span>{resumeData.location}</span>
                  </p>
                  <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs font-mono text-white/75">
                    <a
                      href={resumeData.emailHref}
                      data-cursor="pointer"
                      className="inline-flex items-center gap-1.5 hover:text-[#99F6E4] transition-colors"
                    >
                      <Mail className="w-3.5 h-3.5 text-[#99F6E4]" aria-hidden="true" />
                      <span>{resumeData.email}</span>
                    </a>
                    {resumeData.links.map((item) => (
                      <a
                        key={item.display}
                        href={item.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        data-cursor="pointer"
                        className="inline-flex items-center gap-1 hover:text-white transition-colors"
                      >
                        <span>{item.display}</span>
                        <ArrowUpRight className="w-3 h-3 text-[#99F6E4]" aria-hidden="true" />
                      </a>
                    ))}
                  </div>
                </div>

                <div className="rounded-2xl border border-white/[0.08] bg-white/[0.025] p-4 sm:p-5">
                  <p className="text-[11px] font-mono uppercase tracking-[0.18em] text-[#99F6E4]">
                    Education
                  </p>
                  <p className="mt-2 text-sm sm:text-base font-medium text-white font-body">
                    {primaryEdu.degree}
                  </p>
                  <p className="mt-0.5 text-xs sm:text-sm text-white/75 font-body">
                    {primaryEdu.institution}
                  </p>
                  <div className="mt-3 pt-2.5 border-t border-white/[0.08] flex items-center justify-between text-xs font-mono tabular-nums text-white/80">
                    <span>{primaryEdu.period}</span>
                    <span className="text-[#99F6E4] font-semibold">{primaryEdu.score}</span>
                  </div>
                </div>

                <div className="rounded-2xl border border-white/[0.08] bg-white/[0.025] p-4 sm:p-5">
                  <p className="text-[11px] font-mono uppercase tracking-[0.18em] text-[#99F6E4]">
                    Experience
                  </p>
                  <div className="mt-2.5 space-y-3">
                    {resumeData.experience.map((exp) => (
                      <div
                        key={exp.role}
                        className="pb-2.5 last:pb-0 border-b last:border-b-0 border-white/[0.08]"
                      >
                        <div className="flex flex-wrap items-baseline justify-between gap-2">
                          <p className="text-sm font-medium text-white font-body">{exp.role}</p>
                          <span className="text-[11px] font-mono tabular-nums text-white/65">
                            {exp.period}
                          </span>
                        </div>
                        <p className="text-xs text-white/70 font-body mt-0.5">{exp.organization}</p>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="rounded-2xl border border-white/[0.08] bg-white/[0.025] p-4 sm:p-5">
                  <p className="text-[11px] font-mono uppercase tracking-[0.18em] text-[#99F6E4]">
                    Achievements
                  </p>
                  <ul className="mt-2 space-y-1.5 text-xs sm:text-sm text-white/85 font-body leading-relaxed">
                    <li>Glitch the Grid — 2nd Runner Up</li>
                    <li>Project Morpheus (SIT Lonavala) — Finalist</li>
                    <li>Odoo Hackathon &apos;25 — Top 200 Finalist</li>
                  </ul>
                </div>

                <div>
                  <p className="text-[11px] font-mono uppercase tracking-[0.18em] text-white/75 mb-2.5">
                    Core Stack
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {CORE_STACK.map((item) => (
                      <span
                        key={item}
                        className="liquid-glass rounded-full px-2.5 py-1 text-[11px] font-body text-white/85"
                      >
                        {item}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              <div className="pt-1">
                <GlassButton
                  asChild
                  size="lg"
                  material="tinted"
                  icon={<FileDown />}
                  data-cursor="pointer"
                  data-cursor-magnetic=""
                  onClick={() => playGlassClick()}
                  className="bg-white text-black font-semibold w-full justify-center"
                >
                  <a href={resumeData.pdfPath} download={resumeData.pdfFileName}>
                    Download Resume (PDF)
                  </a>
                </GlassButton>
              </div>
            </LiquidGlass>
          </div>

          <div ref={viewerContainerRef} className="lg:col-span-7 flex">
            <LiquidGlass
              variant="sheet"
              refraction="none"
              className="w-full h-full lg:min-h-[680px] rounded-[28px] p-3 sm:p-4 border border-white/[0.12] shadow-[0_24px_80px_rgba(0,0,0,0.58)] flex flex-col"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3.5 px-1 shrink-0">
                <GlassTabs<ResumeViewerMode>
                  aria-label="Résumé display mode"
                  value={viewerMode}
                  onValueChange={(next) => {
                    playGlassClick();
                    setViewerMode(next);
                  }}
                  size="md"
                  darkObsidian
                  landingGlow={false}
                  highlightClassName="bg-neutral-800/90"
                  className="border border-white/[0.12] bg-[#080A0F]/60"
                  options={[
                    { value: 'normal', label: 'Normal Resume' },
                    { value: 'interactive', label: 'Interactive' },
                  ]}
                />

                <GlassButton
                  asChild
                  size="sm"
                  tint={0.35}
                  icon={<FileDown />}
                  data-cursor="pointer"
                  onClick={() => playGlassClick()}
                  className="h-9 px-4 text-white"
                >
                  <a href={resumeData.pdfPath} download={resumeData.pdfFileName}>
                    Download / Print PDF
                  </a>
                </GlassButton>
              </div>

              <div className="relative flex-1 min-h-[560px] sm:min-h-[640px] lg:min-h-[580px]">
                <div
                  data-lenis-prevent=""
                  className="h-[560px] sm:h-[640px] lg:h-full lg:absolute lg:inset-0 rounded-2xl border border-white/[0.1] bg-[#0B0D12] overflow-y-auto overscroll-contain p-2.5 sm:p-3.5"
                >
                {viewerMode === 'normal' ? (
                  shouldMountPdf ? (
                    <Suspense
                      fallback={
                        <div className="w-full h-full min-h-[520px] flex flex-col items-center justify-center gap-3 p-6 text-center text-white/75 font-body text-sm">
                          <FileText className="w-8 h-8 text-[#99F6E4]" aria-hidden="true" />
                          <span>Loading PDF renderer…</span>
                        </div>
                      }
                    >
                      <PdfCanvasViewer
                        url={resumeData.pdfPath}
                        fileName={resumeData.pdfFileName}
                      />
                    </Suspense>
                  ) : (
                    <div className="w-full h-full min-h-[520px] flex flex-col items-center justify-center gap-3 p-6 text-center text-white/75 font-body text-sm">
                      <FileText className="w-8 h-8 text-[#99F6E4]" aria-hidden="true" />
                      <span>Preparing live PDF preview…</span>
                    </div>
                  )
                ) : (
                  <article
                    data-cursor-surface="light"
                    aria-label="Interactive ATS Résumé document"
                    className="rounded-xl bg-white text-neutral-900 p-6 sm:p-8 md:p-10 shadow-sm border border-neutral-200"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-5 border-b border-neutral-200">
                      <div>
                        <h3 className="text-2xl sm:text-3xl font-bold tracking-tight text-neutral-950 font-body">
                          {resumeData.name}
                        </h3>
                        <p className="mt-1 inline-flex items-center gap-1.5 text-xs sm:text-sm text-neutral-700 font-body">
                          <MapPin className="w-3.5 h-3.5 text-neutral-600" aria-hidden="true" />
                          <span>{resumeData.location}</span>
                        </p>
                      </div>

                      <div className="flex flex-col sm:items-end gap-1 text-xs sm:text-[13px] font-body text-neutral-800">
                        <div className="flex flex-wrap sm:justify-end items-center gap-x-3.5 gap-y-1">
                          <a
                            href={resumeData.phoneHref}
                            data-cursor="pointer"
                            className="inline-flex items-center gap-1 hover:text-teal-700 transition-colors"
                          >
                            <Phone className="w-3 h-3 text-neutral-600" aria-hidden="true" />
                            <span>{resumeData.phone}</span>
                          </a>
                          <a
                            href={resumeData.emailHref}
                            data-cursor="pointer"
                            className="inline-flex items-center gap-1 hover:text-teal-700 transition-colors"
                          >
                            <Mail className="w-3 h-3 text-neutral-600" aria-hidden="true" />
                            <span>{resumeData.email}</span>
                          </a>
                        </div>

                        <div className="flex flex-wrap sm:justify-end items-center gap-x-3 gap-y-1 text-xs font-medium text-teal-700">
                          {resumeData.links.map((item) => (
                            <a
                              key={item.display}
                              href={item.href}
                              target="_blank"
                              rel="noopener noreferrer"
                              data-cursor="pointer"
                              className="hover:underline"
                            >
                              {item.display}
                            </a>
                          ))}
                        </div>
                      </div>
                    </div>

                    <div className="mt-5 space-y-5 text-[13px] sm:text-sm leading-relaxed text-neutral-800 font-body">
                      <section aria-labelledby="ats-objective">
                        <h4
                          id="ats-objective"
                          className="text-xs font-mono font-semibold uppercase tracking-[0.16em] text-neutral-950 border-b border-neutral-200 pb-1 mb-2"
                        >
                          Objective
                        </h4>
                        <p className="text-neutral-700">{resumeData.objective}</p>
                      </section>

                      <section aria-labelledby="ats-education">
                        <h4
                          id="ats-education"
                          className="text-xs font-mono font-semibold uppercase tracking-[0.16em] text-neutral-950 border-b border-neutral-200 pb-1 mb-2.5"
                        >
                          Education
                        </h4>
                        <div className="space-y-2">
                          {resumeData.education.map((edu) => (
                            <div
                              key={edu.degree}
                              className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-1 sm:gap-4"
                            >
                              <div>
                                <span className="font-semibold text-neutral-950">{edu.degree}</span>
                                {edu.institution !== 'Shri Sai Academy' && (
                                  <span className="block text-xs text-neutral-600">
                                    {edu.institution}
                                  </span>
                                )}
                              </div>
                              <span className="text-xs font-mono tabular-nums text-neutral-700 shrink-0">
                                {edu.degree.includes('B.Tech') ? `${edu.period} · ` : ''}
                                <strong className="text-neutral-950">{edu.score}</strong>
                              </span>
                            </div>
                          ))}
                        </div>
                      </section>

                      <section aria-labelledby="ats-skills">
                        <h4
                          id="ats-skills"
                          className="text-xs font-mono font-semibold uppercase tracking-[0.16em] text-neutral-950 border-b border-neutral-200 pb-1 mb-2.5"
                        >
                          Skills
                        </h4>
                        <div className="space-y-1.5">
                          {resumeData.skills.map((group) => (
                            <p key={group.category} className="text-neutral-700">
                              <strong className="text-neutral-950">{group.category}:</strong>{' '}
                              {group.items.join(', ')}
                            </p>
                          ))}
                        </div>
                      </section>

                      <section aria-labelledby="ats-experience">
                        <h4
                          id="ats-experience"
                          className="text-xs font-mono font-semibold uppercase tracking-[0.16em] text-neutral-950 border-b border-neutral-200 pb-1 mb-2.5"
                        >
                          Experience
                        </h4>
                        <div className="space-y-3.5">
                          {resumeData.experience.map((exp) => (
                            <div key={exp.role}>
                              <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-1">
                                <div>
                                  <p className="font-semibold text-neutral-950">{exp.role}</p>
                                  <p className="text-xs text-neutral-600">{exp.organization}</p>
                                </div>
                                <span className="text-xs font-mono tabular-nums text-neutral-700 shrink-0">
                                  {exp.period}
                                </span>
                              </div>
                              <ul className="mt-1.5 list-disc pl-5 space-y-1 text-neutral-700">
                                {exp.highlights.map((bullet) => (
                                  <li key={bullet}>{bullet}</li>
                                ))}
                              </ul>
                            </div>
                          ))}
                        </div>
                      </section>

                      <section aria-labelledby="ats-projects">
                        <h4
                          id="ats-projects"
                          className="text-xs font-mono font-semibold uppercase tracking-[0.16em] text-neutral-950 border-b border-neutral-200 pb-1 mb-2.5"
                        >
                          Projects
                        </h4>
                        <div className="space-y-3">
                          {resumeData.projects.map((project) => (
                            <div key={project.title}>
                              <div className="flex flex-wrap items-baseline justify-between gap-2">
                                <p className="font-semibold text-neutral-950">
                                  {project.title} –{' '}
                                  <span className="font-normal text-neutral-700">
                                    {project.subtitle}
                                  </span>
                                </p>
                                <a
                                  href={project.liveUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  data-cursor="pointer"
                                  className="text-xs font-mono font-semibold text-teal-700 hover:underline shrink-0"
                                >
                                  (Live)
                                </a>
                              </div>
                              <ul className="mt-1 list-disc pl-5 space-y-1 text-neutral-700">
                                {project.bullets.map((bullet) => (
                                  <li key={bullet}>{bullet}</li>
                                ))}
                              </ul>
                            </div>
                          ))}
                        </div>
                      </section>

                      <section aria-labelledby="ats-hackathons">
                        <h4
                          id="ats-hackathons"
                          className="text-xs font-mono font-semibold uppercase tracking-[0.16em] text-neutral-950 border-b border-neutral-200 pb-1 mb-2"
                        >
                          Hackathons &amp; Achievements
                        </h4>
                        <ul className="list-disc pl-5 space-y-1 text-neutral-700">
                          {resumeData.hackathonsAndAchievements.map((item) => (
                            <li key={item}>{item}</li>
                          ))}
                        </ul>
                      </section>

                      <section aria-labelledby="ats-extra">
                        <h4
                          id="ats-extra"
                          className="text-xs font-mono font-semibold uppercase tracking-[0.16em] text-neutral-950 border-b border-neutral-200 pb-1 mb-2"
                        >
                          Extra-Curricular
                        </h4>
                        <ul className="list-disc pl-5 space-y-1 text-neutral-700">
                          {resumeData.extraCurricular.map((item) => (
                            <li key={item}>{item}</li>
                          ))}
                        </ul>
                      </section>
                    </div>
                  </article>
                )}
                </div>
              </div>

              <div className="mt-auto pt-3 px-2 flex flex-wrap items-center justify-between gap-2 text-xs font-body text-white/75 shrink-0">
                <span>{resumeData.pdfFileName}</span>
                <div className="flex items-center gap-4">
                  <a
                    href={resumeData.pdfPath}
                    target="_blank"
                    rel="noopener noreferrer"
                    data-cursor="pointer"
                    className="inline-flex items-center gap-1.5 text-[#99F6E4] hover:text-white transition-colors font-mono uppercase tracking-[0.12em]"
                  >
                    <span>Open in Tab</span>
                    <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                  </a>
                  <a
                    href={resumeData.pdfPath}
                    download={resumeData.pdfFileName}
                    data-cursor="pointer"
                    className="inline-flex items-center gap-1.5 text-white hover:text-[#99F6E4] transition-colors font-mono uppercase tracking-[0.12em]"
                  >
                    <span>Download</span>
                    <FileDown className="w-3.5 h-3.5" aria-hidden="true" />
                  </a>
                </div>
              </div>
            </LiquidGlass>
          </div>
        </div>
      </div>
    </section>
  );
}
