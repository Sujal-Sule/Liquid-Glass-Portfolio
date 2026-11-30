import { motion } from 'motion/react';
import { Briefcase, Calendar, MapPin } from 'lucide-react';

interface ExperienceItem {
  role: string;
  organization: string;
  period: string;
  location: string;
  credentialId?: string;
  highlights: string[];
}

const experiences: ExperienceItem[] = [
  {
    role: 'Open Source Contributor',
    organization: "GirlScript Summer of Code (GSSoC '26)",
    period: 'Jun 2026 – Aug 2026',
    location: 'Remote',
    highlights: [
      'Collaborated on community-driven open-source repositories using Git and GitHub workflows.',
      'Contributed code, resolved issues, and participated in peer code reviews.',
    ],
  },
  {
    role: 'ServiceNow Virtual Intern',
    organization: 'ServiceNow University (AICTE & SmartBridge)',
    period: 'Jun 2026 – Jul 2026 (10 Jun – 06 Jul)',
    location: 'Remote',
    credentialId: 'SNU2028585',
    highlights: [
      'Completed hands-on training in ServiceNow Administration, Flow Designer, Reporting, and the Automated Test Framework (ATF).',
      'Explored Agentic AI fundamentals, enterprise workflow automation, and Certified System Administrator (CSA) exam prep.',
    ],
  },
  {
    role: 'Vice President',
    organization: 'Software Incubation Center (SIC), SDBC Indore',
    period: 'Jul 2025 – Jun 2026',
    location: 'Indore',
    highlights: [
      'Led student development teams, managed project roadmaps, and optimized technical workflows.',
      'Coordinated campus tech initiatives and bridged communication between developers and end users.',
    ],
  },
];

export default function ExperienceSection() {
  return (
    <section
      id="experience"
      aria-label="Experience and Leadership"
      className="relative py-16 sm:py-28 px-6 sm:px-8 md:px-16 lg:px-20 bg-black overflow-hidden"
    >
      <div className="absolute inset-0 z-0 bg-gradient-to-b from-black via-white/[0.015] to-black pointer-events-none" />

      <div className="relative z-10 w-full max-w-6xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          viewport={{ once: true }}
          className="mb-10 sm:mb-14"
        >
          <span className="text-sm font-body text-white/40 mb-4 sm:mb-6 block tracking-widest uppercase">
            // Experience
          </span>
          <h2 className="font-heading italic text-white text-4xl sm:text-5xl md:text-6xl tracking-[-2px]">
            Experience &amp; Leadership
          </h2>
        </motion.div>

        <ol role="list" className="flex flex-col gap-4 sm:gap-6">
          {experiences.map((item, i) => (
            <motion.li
              key={`${item.role}-${item.organization}`}
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: i * 0.08, ease: [0.16, 1, 0.3, 1] }}
              viewport={{ once: true, margin: '-40px' }}
              className="liquid-glass rounded-2xl sm:rounded-3xl p-5 sm:p-8 border border-white/5 hover:border-white/10 transition-colors"
            >
              <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-3 sm:gap-4 pb-4 mb-4 border-b border-white/[0.06]">
                <div className="flex items-start gap-3 sm:gap-4">
                  <div className="w-9 h-9 sm:w-11 sm:h-11 liquid-glass rounded-xl flex items-center justify-center text-white/70 flex-shrink-0 mt-0.5">
                    <Briefcase className="w-4 h-4 sm:w-5 sm:h-5" />
                  </div>
                  <div>
                    <h3 className="font-heading italic text-2xl sm:text-3xl text-white leading-tight">
                      {item.role}
                    </h3>
                    <p className="text-sm sm:text-base text-white/70 font-body font-normal mt-0.5">
                      {item.organization}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 sm:gap-3 text-[11px] sm:text-xs font-mono text-white/50 md:text-right md:justify-end">
                  <span className="inline-flex items-center gap-1.5 bg-white/[0.03] border border-white/5 rounded-full px-3 py-1">
                    <Calendar className="w-3 h-3 text-white/40" />
                    {item.period}
                  </span>
                  <span className="inline-flex items-center gap-1.5 bg-white/[0.03] border border-white/5 rounded-full px-3 py-1">
                    <MapPin className="w-3 h-3 text-white/40" />
                    {item.location}
                  </span>
                  {item.credentialId && (
                    <span className="inline-flex items-center bg-white/[0.04] border border-white/10 rounded-full px-3 py-1 text-white/70">
                      ID: {item.credentialId}
                    </span>
                  )}
                </div>
              </div>

              <ul role="list" className="space-y-2 sm:space-y-2.5 pl-0 sm:pl-14">
                {item.highlights.map((point) => (
                  <li
                    key={point}
                    className="flex gap-2.5 sm:gap-3 items-start text-xs sm:text-sm text-white/65 font-body font-light leading-relaxed"
                  >
                    <span className="flex-shrink-0 w-1.5 h-1.5 rounded-full bg-white/30 mt-2" />
                    <span>{point}</span>
                  </li>
                ))}
              </ul>
            </motion.li>
          ))}
        </ol>
      </div>
    </section>
  );
}
