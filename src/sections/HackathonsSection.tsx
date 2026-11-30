import { motion } from 'motion/react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Github, Globe, Trophy } from 'lucide-react';
import FadingVideo from '../components/FadingVideo';

interface HackathonEntry {
  event: string;
  organizer: string;
  year: string;
  award?: string;
  project: string;
  slug?: string;
  summary: string;
  liveUrl?: string;
  github?: string;
}

const hackathons: HackathonEntry[] = [
  {
    event: 'Glitch the Grid',
    organizer: 'GDG IIPS DAVV',
    year: '2026',
    award: '2nd Runner Up',
    project: 'SkillSwap',
    slug: 'skillswap',
    summary: 'Solo Full-Stack Developer — Built the real-time workspace sync and Gemini AI matching platform end-to-end.',
    liveUrl: 'https://skillswap.sujalsule.in/',
    github: 'https://github.com/Sujal-Sule/SkillSwap-Minor-Project',
  },
  {
    event: 'Project Morpheus',
    organizer: 'SIT Lonavala',
    year: '2026',
    award: 'Finalist',
    project: 'SafePulse',
    slug: 'safepulse',
    summary: 'Full-Stack Developer — Engineered live Mapbox crowd-containment dashboards and animated threat gauges.',
    liveUrl: 'https://safepulse.teamcodezilla.in/',
    github: 'https://github.com/Sujal-Sule/SafePulse',
  },
  {
    event: 'BGI Hackathon',
    organizer: 'Blockchain Supply Chain Challenge',
    year: '2026',
    project: 'Origyn',
    slug: 'origyn',
    summary: 'Solo Web3 Developer — Shipped dual-client (React + Expo) provenance tracking with FastAPI IoT telemetry.',
    github: 'https://github.com/Sujal-Sule/Origyn',
  },
  {
    event: 'Gemini Live Agent Challenge',
    organizer: 'Google Cloud',
    year: '2026',
    project: 'EchoBook',
    slug: 'echobook',
    summary: 'AI & Frontend Lead — Built low-latency multimodal voice/text state management over WebSockets.',
    liveUrl: 'https://echobook.sujalsule.in/',
    github: 'https://github.com/Sujal-Sule/EchoBook',
  },
  {
    event: 'Odoo Hackathon 2025',
    organizer: 'Gandhinagar, Gujarat',
    year: '2025',
    award: 'Top 200 Nationwide',
    project: 'SkillSwap (v1.0)',
    summary: 'Full-Stack Developer — Shipped the initial SkillSwap prototype in a 6-hour sprint, qualifying for offline finals.',
    github: 'https://github.com/Rishiraj-1/Skill-Swap-Platform',
  },
  {
    event: 'HACKATRON',
    organizer: "IIITM Gwalior (Infotsav '25)",
    year: '2025',
    project: 'AAROGYA AI',
    slug: 'aarogya-ai',
    summary: 'Solo Full-Stack & AI Developer — Integrated TensorFlow yoga pose correction, medical RAG, and fall detection.',
    github: 'https://github.com/Sujal-Sule/Team_CodeZilla_AAROGYA.AI',
  },
];

export default function HackathonsSection() {
  return (
    <section
      id="hackathons"
      aria-label="Hackathon Experience and Competitive Achievements"
      className="relative py-16 sm:py-28 px-6 sm:px-8 md:px-16 lg:px-20 bg-black flex flex-col justify-center overflow-hidden"
    >
      <FadingVideo
        src={import.meta.env.VITE_HACKATHONS_VIDEO_URL}
        className="z-0"
        style={{ filter: 'grayscale(100%) brightness(0.24) contrast(1.25)' }}
        maxOpacity={0.38}
        fadeTop={22}
        fadeBottom={22}
      />

      <div className="relative z-10 w-full max-w-6xl mx-auto">
        <div className="mb-8 sm:mb-12">
          <span className="text-sm font-body text-white/40 mb-4 sm:mb-6 block tracking-widest uppercase">
            // COMPETITIVE BUILD EXPERIENCE
          </span>
          <h2 className="font-heading italic text-white text-4xl sm:text-5xl md:text-6xl tracking-[-2px]">
            Hackathons &amp; Prototyping
          </h2>
        </div>

        <ol
          role="list"
          className="liquid-glass rounded-2xl sm:rounded-3xl border border-white/5 divide-y divide-white/[0.06] overflow-hidden"
        >
          {hackathons.map((item, i) => (
            <motion.li
              key={`${item.event}-${item.year}`}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: i * 0.05 }}
              viewport={{ once: true }}
              className="p-5 sm:px-8 sm:py-6 hover:bg-white/[0.015] transition-colors flex flex-col lg:flex-row lg:items-center justify-between gap-4"
            >
              <div className="flex-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2 sm:gap-3 mb-1.5">
                  <span className="text-xs font-mono text-white/40">{item.year}</span>
                  <h3 className="font-heading italic text-xl sm:text-2xl text-white leading-none">
                    {item.event}
                  </h3>
                  <span className="text-xs font-body text-white/45">
                    — {item.organizer}
                  </span>
                  {item.award && (
                    <span className="inline-flex items-center gap-1.5 text-[10px] sm:text-xs font-mono tracking-wide bg-white/10 text-white px-2.5 py-0.5 rounded-full border border-white/15">
                      <Trophy className="w-3 h-3 text-amber-300" />
                      {item.award}
                    </span>
                  )}
                </div>

                <p className="text-xs sm:text-sm text-white/65 font-body font-light leading-relaxed">
                  <span className="text-white/90 font-medium">{item.project}:</span>{' '}
                  {item.summary}
                </p>
              </div>

              <div className="flex items-center gap-2.5 flex-shrink-0">
                {item.slug && (
                  <Link
                    to={`/projects/${item.slug}`}
                    className="liquid-glass rounded-full px-3.5 py-1.5 text-[11px] font-body text-white/80 hover:text-white hover:bg-white/[0.05] transition-colors inline-flex items-center gap-1"
                  >
                    Case Study <ArrowUpRight className="w-3 h-3" />
                  </Link>
                )}
                {item.liveUrl && (
                  <a
                    href={item.liveUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="liquid-glass rounded-full px-3.5 py-1.5 text-[11px] font-body text-white/70 hover:text-white hover:bg-white/[0.05] transition-colors inline-flex items-center gap-1"
                  >
                    <Globe className="w-3 h-3" /> Live
                  </a>
                )}
                {item.github && (
                  <a
                    href={item.github}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="liquid-glass rounded-full px-3.5 py-1.5 text-[11px] font-body text-white/70 hover:text-white hover:bg-white/[0.05] transition-colors inline-flex items-center gap-1"
                  >
                    <Github className="w-3 h-3" /> Repo
                  </a>
                )}
              </div>
            </motion.li>
          ))}
        </ol>
      </div>
    </section>
  );
}
