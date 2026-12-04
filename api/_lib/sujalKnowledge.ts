export const SUJAL_PROJECT_SLUGS = [
  'skillswap',
  'safepulse',
  'echobook',
  'safeflow',
  'origyn',
  'aarogya-ai',
] as const;

export type SujalProjectSlug = (typeof SUJAL_PROJECT_SLUGS)[number];

export interface KnowledgeProject {
  id: string;
  slug: SujalProjectSlug;
  title: string;
  tagline: string;
  year: string;
  stack: string[];
  summary: string;
  award?: string;
  liveUrl?: string;
  githubUrl?: string;
}

export const SUJAL_PROJECTS: KnowledgeProject[] = [
  {
    id: 'PROJECT 01',
    slug: 'skillswap',
    title: 'SkillSwap',
    tagline: 'AI-Powered Collaborative Skill Exchange',
    year: '2026',
    stack: ['React', 'TypeScript', 'FastAPI', 'Python', 'MongoDB', 'Firebase', 'WebSockets', 'Gemini AI'],
    summary:
      'Bidirectional peer-to-peer skill exchange platform with Gemini AI skill matching, WebSocket collaborative workspaces, and real-time Firebase sync.',
    award: '2nd Runner Up at Glitch the Grid (GDG IIPS DAVV, 2026); Top 200 Nationwide at Odoo Hackathon 2025 (v1.0)',
    liveUrl: 'https://skillswap.sujalsule.in',
    githubUrl: 'https://github.com/Sujal-Sule/SkillSwap-Minor-Project',
  },
  {
    id: 'PROJECT 02',
    slug: 'safepulse',
    title: 'SafePulse',
    tagline: 'AI-Driven Smart Crowd Monitoring & Emergency Response',
    year: '2026',
    stack: ['React', 'TypeScript', 'Mapbox GL', 'Python', 'Firebase', 'Supabase', 'Framer Motion'],
    summary:
      'Smart-city crowd monitoring and emergency response dashboard featuring live Mapbox GL density heatmaps, sub-second Firebase telemetry streaming, and automated threshold alerts.',
    award: 'Finalist at Project Morpheus (SIT Lonavala, 2026)',
    liveUrl: 'https://safepulse.teamcodezilla.in',
    githubUrl: 'https://github.com/Sujal-Sule/SafePulse',
  },
  {
    id: 'PROJECT 03',
    slug: 'echobook',
    title: 'EchoBook',
    tagline: 'Immersive AI-Powered Dynamic Storytelling',
    year: '2026',
    stack: ['Next.js', 'React', 'TypeScript', 'FastAPI', 'Python', 'WebSockets', 'Firebase', 'Gemini Live API'],
    summary:
      'Real-time multimodal storytelling platform supporting low-latency voice and text interaction powered by the Gemini Live API, FastAPI orchestration, and WebSocket streaming.',
    award: 'Google Cloud Gemini Live Agent Challenge 2026 entry',
    liveUrl: 'https://echobook.sujalsule.in',
    githubUrl: 'https://github.com/Sujal-Sule/EchoBook',
  },
  {
    id: 'PROJECT 04',
    slug: 'safeflow',
    title: 'SafeFlow',
    tagline: 'Intelligent Traffic & Crowd Flow Management',
    year: '2025',
    stack: ['React', 'TypeScript', 'Leaflet', 'Python', 'FastAPI'],
    summary:
      'Urban mobility and crowd-flow analytics system combining Leaflet spatial flow vectors with FastAPI time-series congestion prediction and rerouting suggestions.',
    liveUrl: 'https://safeflow.teamcodezilla.in',
    githubUrl: 'https://github.com/Sujal-Sule/Team_CodeZilla_SafeFlow_INNOTHON2.0',
  },
  {
    id: 'PROJECT 05',
    slug: 'origyn',
    title: 'Origyn',
    tagline: 'Blockchain-Powered Supply Chain Traceability',
    year: '2026',
    stack: ['React', 'Expo / React Native', 'TypeScript', 'FastAPI', 'Python', 'WebSockets', 'Web3', 'Mapbox'],
    summary:
      'Dual-client (React web + Expo mobile) blockchain provenance platform with immutable on-chain writes, JWT auth, and FastAPI WebSocket IoT telemetry alerts.',
    award: 'Built solo at BGI Hackathon Blockchain Supply Chain Challenge (2026)',
    githubUrl: 'https://github.com/Sujal-Sule/Origyn',
  },
  {
    id: 'PROJECT 06',
    slug: 'aarogya-ai',
    title: 'AAROGYA AI',
    tagline: 'AI-Powered Preventive Health Ecosystem',
    year: '2025',
    stack: ['React', 'TypeScript', 'FastAPI', 'Python', 'Firebase', 'Google Gemini', 'TensorFlow', 'OpenCV'],
    summary:
      'Preventive healthcare platform integrating TensorFlow MoveNet yoga posture correction, Gemini medical RAG document analysis, and real-time OpenCV fall detection.',
    award: "Built solo for HACKATRON by IIITM Gwalior (Infotsav '25)",
    githubUrl: 'https://github.com/Sujal-Sule/Team_CodeZilla_AAROGYA.AI',
  },
];

export const SUJAL_KNOWLEDGE_CONTEXT = `
IDENTITY & AVAILABILITY:
- Name: Sujal Sule
- Headline Role: Full-Stack AI & Product Engineer
- Location: Indore, Madhya Pradesh, India
- Availability: Open to 2026/2027 Full-Stack AI & Software Engineer roles (Remote / India)
- Direct Contact Email: sujalsule31@gmail.com
- Portfolio: https://sujalsule.in
- LinkedIn: https://www.linkedin.com/in/sujal-sule/
- GitHub: https://github.com/Sujal-Sule
- X / Twitter: https://x.com/SujalSule_31

EDUCATION & CREDENTIALS:
- Degree: B.Tech in Computer Science & Engineering, SDBC Indore (2023 – 2027)
- Verified Credentials:
  - ServiceNow University (AICTE & SmartBridge) Virtual Intern Credential ID: SNU2028585
  - HackerRank: 4-Star Gold in C++, JavaScript (Basic) Certified

EXPERIENCE & LEADERSHIP:
1. Open Source Contributor — GirlScript Summer of Code (GSSoC '26) | Jun 2026 – Aug 2026 | Remote
   - Collaborated on community-driven open-source repositories using Git/GitHub workflows, issue resolution, and peer code reviews.
2. ServiceNow Virtual Intern — ServiceNow University (AICTE & SmartBridge) | Jun 2026 – Jul 2026 | Remote | Credential ID: SNU2028585
   - Hands-on ServiceNow Administration, Flow Designer, Reporting, Automated Test Framework (ATF), Agentic AI fundamentals, and CSA exam prep.
3. Vice President — Software Incubation Center (SIC), SDBC Indore | Jul 2025 – Jun 2026 | Indore
   - Led student development teams, managed project roadmaps, optimized engineering workflows, and bridged campus tech initiatives.

TECHNICAL ARSENAL (24 TECHNOLOGIES):
- Languages: TypeScript, JavaScript (ES6+), Python, SQL, C++
- Frontend: React 19, Next.js, Vite, Tailwind CSS, Framer Motion, Three.js (WebGPU/TSL shaders)
- Backend & Data: FastAPI, Node.js, Express, WebSockets, MongoDB, PostgreSQL, Firebase, Supabase
- Cloud & Tools: Vercel, GCP, Render, Docker, Git/GitHub

SHIPPED PROJECTS & CASE STUDY SLUGS:
${SUJAL_PROJECTS.map(
  (p) =>
    `- [${p.slug}] ${p.title} (${p.year}) — ${p.tagline}. Stack: ${p.stack.join(', ')}. ${p.summary}${p.award ? ` Recognition: ${p.award}.` : ''}${p.liveUrl ? ` Live: ${p.liveUrl}.` : ''}${p.githubUrl ? ` GitHub: ${p.githubUrl}.` : ''}`,
).join('\n')}

HACKATHONS & COMPETITIVE ACHIEVEMENTS:
- Glitch the Grid (GDG IIPS DAVV, 2026): 2nd Runner Up — SkillSwap
- Project Morpheus (SIT Lonavala, 2026): Finalist — SafePulse
- BGI Hackathon (2026): Blockchain Supply Chain Challenge — Origyn
- Gemini Live Agent Challenge (Google Cloud, 2026): Dynamic Storytelling — EchoBook
- Odoo Hackathon 2025 (Gandhinagar, Gujarat, 2025): Top 200 Nationwide — SkillSwap (v1.0)
- HACKATRON (IIITM Gwalior, Infotsav '25, 2025): Preventive Health AI — AAROGYA AI

PUBLISHED TECHNICAL ARTICLES (https://sujalsule.in/blog):
- Optical Liquid Glass in React: True Edge Refraction with SVG feDisplacementMap (https://sujalsule.in/blog/optical-liquid-glass-svg-fedisplacementmap-react) — Covers canvas SDF bevel normal maps, chromatic SVG refraction, and plus-lighter specular rims.
- Three.js WebGPU & TSL Shaders in Production with Automatic WebGL 2 Fallback (https://sujalsule.in/blog/threejs-webgpu-tsl-shaders-webgl2-fallback) — Covers WebGPURenderer init, TSL node shaders, adaptive FPS tiering, and curved SDF borders.
- Building a Real-Time Voice AI App with Gemini Live API, FastAPI & WebSockets (https://sujalsule.in/blog/gemini-live-api-fastapi-websockets-voice-agent) — Covers EchoBook's full-duplex async WebSockets, interruption queues, and latency budgeting.
- Static HTML Pre-Rendering for React 19 & Vite SEO Without Next.js or Puppeteer (https://sujalsule.in/blog/prerender-react-vite-seo-without-nextjs) — Covers esbuild post-build HTML injection, JSON-LD, Vercel cleanUrls, and automated sitemap/RSS generation.

INTERACTIVE DEVELOPER TOOLS:
- Liquid Glass CSS & SVG Generator (https://sujalsule.in/tools/liquid-glass-generator) — Free interactive optical Liquid Glass studio with a draggable Card, Pill, and Circular Lens preview, live canvas-synthesized SVG feDisplacementMap meniscus refraction, optical vs CSS fallback toggle, shareable URL presets, and one-click code export for Vanilla CSS + SVG, Tailwind CSS v4, and React TSX.
`.trim();

interface GitHubCache {
  text: string;
  fetchedAt: number;
}

const GITHUB_CACHE_TTL_MS = 600_000;
const GITHUB_TIMEOUT_MS = 3500;
let githubCache: GitHubCache | null = null;

interface GitHubRepo {
  name?: string;
  language?: string | null;
  stargazers_count?: number;
  pushed_at?: string;
  description?: string | null;
  html_url?: string;
}

interface GitHubEvent {
  type?: string;
  created_at?: string;
  repo?: { name?: string };
  payload?: { size?: number; ref?: string };
}

export async function fetchLiveGitHubContext(): Promise<string> {
  const now = Date.now();
  if (githubCache && now - githubCache.fetchedAt < GITHUB_CACHE_TTL_MS) {
    return githubCache.text;
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), GITHUB_TIMEOUT_MS);

  try {
    const headers: Record<string, string> = {
      Accept: 'application/vnd.github+json',
      'User-Agent': 'sujalsule-portfolio',
    };

    const token = process.env.GITHUB_TOKEN?.trim();
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }

    const [reposRes, eventsRes] = await Promise.all([
      fetch('https://api.github.com/users/Sujal-Sule/repos?sort=pushed&per_page=8', {
        headers,
        signal: controller.signal,
      }),
      fetch('https://api.github.com/users/Sujal-Sule/events/public?per_page=10', {
        headers,
        signal: controller.signal,
      }),
    ]);

    if (!reposRes.ok) {
      throw new Error(`GitHub repos HTTP ${reposRes.status}`);
    }

    const repos = (await reposRes.json()) as GitHubRepo[];
    const events = eventsRes.ok ? ((await eventsRes.json()) as GitHubEvent[]) : [];

    const repoLines = repos.slice(0, 8).map((r) => {
      const pushed = r.pushed_at ? r.pushed_at.slice(0, 10) : 'unknown';
      const lang = r.language || 'Mixed';
      const stars = typeof r.stargazers_count === 'number' ? r.stargazers_count : 0;
      const desc = r.description ? ` — ${r.description.slice(0, 90)}` : '';
      return `• ${r.name} [${lang}, ★${stars}, pushed ${pushed}]${desc}`;
    });

    const eventLines = events.slice(0, 6).map((ev) => {
      const date = ev.created_at ? ev.created_at.slice(0, 10) : '';
      const repoName = ev.repo?.name || 'repo';
      const commits = ev.type === 'PushEvent' && ev.payload?.size ? ` (${ev.payload.size} commits)` : '';
      return `• ${ev.type || 'Activity'} on ${repoName}${commits} [${date}]`;
    });

    const formatted = [
      `LIVE GITHUB SNAPSHOT FOR @Sujal-Sule (synced ${new Date().toISOString()}):`,
      'Recent Pushed Repositories:',
      repoLines.length ? repoLines.join('\n') : '• No public repositories returned.',
      '',
      'Recent Public Events:',
      eventLines.length ? eventLines.join('\n') : '• No recent public event entries returned.',
    ].join('\n');

    githubCache = { text: formatted, fetchedAt: now };
    return formatted;
  } catch {
    if (githubCache) {
      return `${githubCache.text}\n(Note: Served from cached GitHub snapshot due to live request timeout.)`;
    }
    return 'Live GitHub API could not be reached within 3.5s. Do not fabricate live commit dates; answer using the curated portfolio repository facts instead.';
  } finally {
    clearTimeout(timeout);
  }
}
