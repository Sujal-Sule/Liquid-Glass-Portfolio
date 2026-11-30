import FadingVideo from '../components/FadingVideo';

export default function AboutSection() {
  return (
    <section id="about" aria-label="About Sujal Sule" className="relative py-14 sm:py-32 px-6 sm:px-8 md:px-16 lg:px-20 bg-black overflow-hidden w-full flex justify-center">
      <div className="absolute inset-0 z-0 bg-gradient-to-b from-black via-white/[0.02] to-black" />
      <div className="relative z-10 w-full max-w-6xl">
        <div className="flex flex-col md:flex-row gap-10 sm:gap-16 lg:gap-24 items-center">
          <div className="relative w-full md:w-5/12 aspect-[4/5] sm:aspect-[3/4] max-w-[260px] sm:max-w-md mx-auto md:mx-0 liquid-glass rounded-[1.5rem] sm:rounded-[2.5rem] overflow-hidden group flex-shrink-0">
            <div className="absolute inset-2 md:inset-4 rounded-[2rem] overflow-hidden bg-black">
              <FadingVideo
                src={import.meta.env.VITE_ABOUT_VIDEO_URL}
                className="w-full h-full object-cover opacity-80 group-hover:scale-105 transition-transform duration-700"
                maxOpacity={0.9}
              />
            </div>
          </div>

          <div className="flex-1">
            <span className="text-sm font-body text-white/40 mb-6 block tracking-widest uppercase">// ABOUT ME</span>
            <h2 className="font-heading italic text-2xl sm:text-3xl md:text-4xl lg:text-[2.75rem] text-white mb-6 leading-[1.15]">
              Full-Stack AI &amp; Product Engineer building real-time web applications with MERN, TypeScript, and Python/FastAPI.
            </h2>
            <p className="text-base sm:text-lg text-white/60 font-body font-light leading-relaxed mb-6">
              Final-year CSE student and Vice President of the Software Incubation Center with 6+ deployed products across national hackathons. Focused on shipping fast interfaces backed by clean APIs and multimodal AI.
            </p>
            <div className="mb-8 pl-4 border-l border-white/15">
              <span className="text-[11px] font-mono uppercase tracking-widest text-white/40 block mb-1">Education</span>
              <p className="text-sm sm:text-base text-white/85 font-body font-medium">
                B.Tech in Computer Science &amp; Engineering
              </p>
              <p className="text-xs sm:text-sm text-white/50 font-body font-light">
                SDBC, Indore | 2023 – 2027
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-8">
              {[
                { name: 'GitHub', href: 'https://github.com/Sujal-Sule' },
                { name: 'LinkedIn', href: 'https://www.linkedin.com/in/sujal-sule/' },
                { name: 'X / Twitter', href: 'https://x.com/SujalSule_31' }
              ].map(social => (
                <a key={social.name} href={social.href} target="_blank" rel="noopener noreferrer" className="text-sm text-white/40 hover:text-white transition-colors font-body">{social.name}</a>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
