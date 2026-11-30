import { motion } from 'motion/react';
import FadingVideo from '../components/FadingVideo';

const stackRows = [
  {
    category: 'Languages',
    skills: ['TypeScript', 'JavaScript (ES6+)', 'Python', 'SQL', 'C++'],
  },
  {
    category: 'Frontend',
    skills: ['React 19', 'Next.js', 'Vite', 'Tailwind CSS', 'Framer Motion', 'Three.js'],
  },
  {
    category: 'Backend & Data',
    skills: ['FastAPI', 'Node.js', 'Express', 'WebSockets', 'MongoDB', 'PostgreSQL', 'Firebase', 'Supabase'],
  },
  {
    category: 'Cloud & Tools',
    skills: ['Vercel', 'GCP', 'Render', 'Docker', 'Git/GitHub'],
  },
];

export default function TechStackSection() {
  return (
    <section
      id="stack"
      aria-label="Technical Stack — Languages, Frontend, Backend, Data, Cloud and Tools"
      className="relative py-16 sm:py-28 px-6 sm:px-8 md:px-16 lg:px-20 bg-black flex flex-col justify-center overflow-hidden"
    >
      <FadingVideo
        src={import.meta.env.VITE_STACK_VIDEO_URL}
        className="z-0"
        maxOpacity={0.36}
        fadeTop={22}
        fadeBottom={22}
      />
      <div className="relative z-10 w-full max-w-6xl mx-auto">
        <span className="text-sm font-body text-white/40 mb-4 sm:mb-6 block tracking-widest uppercase">
          // Technical Arsenal
        </span>
        <h2 className="font-heading italic text-white text-4xl sm:text-5xl md:text-6xl tracking-[-2px] mb-8 sm:mb-12">
          The Stack
        </h2>

        <div className="liquid-glass rounded-2xl sm:rounded-3xl border border-white/5 divide-y divide-white/[0.06] overflow-hidden">
          {stackRows.map((row, rowIndex) => (
            <motion.div
              key={row.category}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: rowIndex * 0.06 }}
              viewport={{ once: true }}
              className="p-5 sm:px-8 sm:py-6 flex flex-col md:flex-row md:items-center gap-3 sm:gap-6 hover:bg-white/[0.015] transition-colors"
            >
              <h3 className="text-xs sm:text-sm text-white/50 font-body uppercase tracking-widest md:w-44 flex-shrink-0">
                {row.category}
              </h3>
              <ul role="list" className="flex flex-wrap gap-2 sm:gap-2.5 flex-1">
                {row.skills.map((skill) => (
                  <li
                    key={skill}
                    className="liquid-glass rounded-full px-3.5 sm:px-4 py-1.5 sm:py-2 text-xs sm:text-sm text-white/85 font-body border border-white/5 hover:border-white/20 hover:text-white transition-colors"
                  >
                    {skill}
                  </li>
                ))}
              </ul>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
