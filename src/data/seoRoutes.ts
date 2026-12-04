import { projects } from './projects';
import { blogPosts, type BlogPost } from './blogPosts';

export const BASE_URL = 'https://sujalsule.in';
export const DEFAULT_OG_IMAGE = `${BASE_URL}/android-chrome-512x512.png`;
export const SITE_LASTMOD = '2026-12-05';

export interface SeoFallbackContent {
  eyebrow: string;
  heading: string;
  tagline: string;
  summary: string;
  detailsTitle: string;
  detailsBody: string;
  techStack: string[];
  highlights: string[];
  links: Array<{ label: string; href: string; external?: boolean }>;
}

export interface SeoRouteEntry {
  path: string;
  title: string;
  description: string;
  keywords: string[];
  canonical: string;
  ogType: 'website' | 'article';
  ogImage: string;
  changefreq: 'weekly' | 'monthly';
  priority: string;
  jsonLd: Record<string, unknown>;
  fallback: SeoFallbackContent;
  blogPost?: BlogPost;
}

const homeRoute: SeoRouteEntry = {
  path: '/',
  title: 'Sujal Sule | MERN Stack Developer, Python & Full-Stack Engineer | India',
  description:
    'Sujal Sule is a MERN Stack Developer and Python full-stack engineer from India. Building scalable web apps, AI-powered platforms, and hackathon-winning projects with React, Node.js, FastAPI & TypeScript.',
  keywords: [
    'Sujal Sule',
    'MERN Stack Developer',
    'Full-Stack AI Engineer',
    'Python FastAPI Developer India',
    'React TypeScript Portfolio',
    'SkillSwap',
    'SafePulse',
    'EchoBook',
    'SafeFlow',
    'Origyn',
    'AAROGYA AI',
  ],
  canonical: `${BASE_URL}/`,
  ogType: 'website',
  ogImage: DEFAULT_OG_IMAGE,
  changefreq: 'weekly',
  priority: '1.0',
  jsonLd: {
    '@context': 'https://schema.org',
    '@type': 'ProfilePage',
    '@id': `${BASE_URL}/#profilepage`,
    url: `${BASE_URL}/`,
    name: 'Sujal Sule — Full-Stack AI & MERN Developer Portfolio',
    dateCreated: '2025-05-24T18:36:00+05:30',
    dateModified: `${SITE_LASTMOD}T00:00:00+05:30`,
    mainEntity: {
      '@type': 'Person',
      '@id': `${BASE_URL}/#person`,
      name: 'Sujal Sule',
      givenName: 'Sujal',
      familyName: 'Sule',
      url: `${BASE_URL}/`,
      image: DEFAULT_OG_IMAGE,
      jobTitle: 'Full-Stack AI & Software Engineer',
      description:
        'Full-Stack AI & Product Engineer building real-time web platforms with React, TypeScript, MERN, Python/FastAPI, and Google Gemini AI.',
      email: 'sujalsule31@gmail.com',
      nationality: 'Indian',
      alumniOf: {
        '@type': 'EducationalOrganization',
        name: 'SDBC, Indore — B.Tech in Computer Science & Engineering (2023 – 2027)',
      },
      award: [
        '2nd Runner Up — Glitch the Grid Hackathon, GDG IIPS DAVV 2026',
        'Finalist — Project Morpheus, SIT Lonavala National Hackathon 2026',
        'Top 200 Nationwide — Odoo Hackathon Gandhinagar 2025',
      ],
      sameAs: [
        'https://github.com/Sujal-Sule',
        'https://www.linkedin.com/in/sujal-sule/',
        'https://x.com/SujalSule_31',
      ],
    },
  },
  fallback: {
    eyebrow: 'FULL-STACK AI & PRODUCT ENGINEER // INDORE, INDIA',
    heading: 'Sujal Sule — Crafting Scalable AI Systems & Modern Web Experiences',
    tagline:
      'Building real-time full-stack platforms, multimodal AI products, and tactile web interfaces — from architecture to production.',
    summary:
      'Open to 2026/2027 Full-Stack AI & Software Engineer roles (Remote / India). B.Tech CSE (2023–2027) at SDBC Indore and Vice President of the Software Incubation Center.',
    detailsTitle: 'Selected Builds & Writing',
    detailsBody:
      '6+ deployed full-stack and AI products spanning Gemini Live voice storytelling, WebSocket peer collaboration, Mapbox crowd intelligence, Web3 supply-chain telemetry, and engineering deep dives.',
    techStack: [
      'TypeScript',
      'React 19',
      'Next.js',
      'Python',
      'FastAPI',
      'Node.js',
      'WebSockets',
      'MongoDB',
      'PostgreSQL',
      'Three.js / WebGPU',
    ],
    highlights: [
      '2nd Runner Up — Glitch the Grid Hackathon (SkillSwap)',
      'Finalist — Project Morpheus National Hackathon (SafePulse)',
      'Top 200 Nationwide — Odoo Hackathon 2025 (SkillSwap v1.0)',
    ],
    links: [
      { label: 'Engineering Notes (/blog)', href: '/blog' },
      ...projects.map((p) => ({
        label: `${p.title} Case Study`,
        href: `/projects/${p.slug}`,
      })),
    ],
  },
};

const projectRoutes: SeoRouteEntry[] = projects.map((project) => {
  const canonical = `${BASE_URL}/projects/${project.slug}`;
  return {
    path: `/projects/${project.slug}`,
    title: project.seoTitle,
    description: project.seoDescription,
    keywords: project.seoKeywords,
    canonical,
    ogType: 'article',
    ogImage: DEFAULT_OG_IMAGE,
    changefreq: 'monthly',
    priority: project.imageIndex >= 0 ? '0.9' : '0.8',
    jsonLd: {
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'SoftwareApplication',
          '@id': `${canonical}#software`,
          name: project.title,
          headline: project.tagline,
          description: project.seoDescription,
          url: project.live || canonical,
          applicationCategory: 'WebApplication',
          operatingSystem: 'Web',
          datePublished: `${project.year}-01-01`,
          keywords: project.seoKeywords.join(', '),
          author: {
            '@type': 'Person',
            '@id': `${BASE_URL}/#person`,
            name: 'Sujal Sule',
            url: `${BASE_URL}/`,
          },
          ...(project.live ? { installUrl: project.live } : {}),
          ...(project.github ? { codeRepository: project.github } : {}),
          ...(project.hackathon?.award ? { award: project.hackathon.award } : {}),
        },
        {
          '@type': 'BreadcrumbList',
          '@id': `${canonical}#breadcrumb`,
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Home', item: `${BASE_URL}/` },
            { '@type': 'ListItem', position: 2, name: 'Projects', item: `${BASE_URL}/#archives` },
            { '@type': 'ListItem', position: 3, name: project.title, item: canonical },
          ],
        },
      ],
    },
    fallback: {
      eyebrow: `${project.id} // ${project.year}${project.hackathon?.award ? ` · ${project.hackathon.award}` : ''}`,
      heading: `${project.title} — ${project.tagline}`,
      tagline: project.description,
      summary: project.solution,
      detailsTitle: 'System Architecture',
      detailsBody: project.architecture,
      techStack: project.techStack.map((t) => `${t.name} (${t.role})`),
      highlights: project.features,
      links: [
        { label: '← Back to Sujal Sule Portfolio', href: '/' },
        { label: 'Engineering Notes (/blog)', href: '/blog' },
        ...(project.live ? [{ label: 'Live Deployment', href: project.live, external: true }] : []),
        ...(project.github ? [{ label: 'GitHub Repository', href: project.github, external: true }] : []),
        ...projects
          .filter((other) => other.slug !== project.slug)
          .map((other) => ({
            label: `${other.title} Case Study`,
            href: `/projects/${other.slug}`,
          })),
      ],
    },
  };
});

const blogIndexRoute: SeoRouteEntry = {
  path: '/blog',
  title: 'Engineering Notes — AI Systems, WebGPU & React Architecture | Sujal Sule',
  description:
    'Technical deep dives by Sujal Sule on optical Liquid Glass shaders, Three.js WebGPU TSL fallbacks, Gemini Live voice WebSockets, and Vite SEO pre-rendering.',
  keywords: [
    'Sujal Sule blog',
    'Engineering Notes',
    'WebGPU TSL tutorials',
    'React Liquid Glass SVG',
    'Gemini Live API FastAPI',
    'Vite SEO prerender',
  ],
  canonical: `${BASE_URL}/blog`,
  ogType: 'website',
  ogImage: DEFAULT_OG_IMAGE,
  changefreq: 'weekly',
  priority: '0.9',
  jsonLd: {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'CollectionPage',
        '@id': `${BASE_URL}/blog#collection`,
        url: `${BASE_URL}/blog`,
        name: 'Engineering Notes — Architecture, Shaders & AI Systems',
        description:
          'Production deep dives into WebGPU/TSL graphics, real-time Gemini Live voice pipelines, SVG optical glass refraction, and React 19 SEO pre-rendering.',
        isPartOf: { '@id': `${BASE_URL}/#website` },
        author: { '@type': 'Person', '@id': `${BASE_URL}/#person`, name: 'Sujal Sule', url: `${BASE_URL}/` },
        hasPart: blogPosts.map((post) => ({
          '@type': 'BlogPosting',
          headline: post.title,
          url: `${BASE_URL}/blog/${post.slug}`,
          datePublished: post.publishedAt,
        })),
      },
      {
        '@type': 'BreadcrumbList',
        '@id': `${BASE_URL}/blog#breadcrumb`,
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: `${BASE_URL}/` },
          { '@type': 'ListItem', position: 2, name: 'Engineering Notes', item: `${BASE_URL}/blog` },
        ],
      },
    ],
  },
  fallback: {
    eyebrow: 'ARCHITECTURE · SHADERS · AI SYSTEMS',
    heading: 'Engineering Notes',
    tagline:
      'Production architecture deep dives by Sujal Sule covering Three.js WebGPU shaders, SVG optical refraction, FastAPI voice sockets, and static React SEO.',
    summary: `${blogPosts.length} technical engineering articles with production code patterns, tradeoffs, and architecture walkthroughs.`,
    detailsTitle: 'Published Articles',
    detailsBody: blogPosts.map((p) => `${p.title} (${p.readTime}): ${p.summary}`).join(' '),
    techStack: ['Three.js WebGPU / TSL', 'SVG feDisplacementMap', 'Gemini Live API & FastAPI', 'Vite & esbuild'],
    highlights: blogPosts.map((p) => `${p.title} — ${p.category} · ${p.readTime}`),
    links: [
      { label: '← Back to Sujal Sule Portfolio', href: '/' },
      ...blogPosts.map((p) => ({
        label: p.title,
        href: `/blog/${p.slug}`,
      })),
    ],
  },
};

const blogPostRoutes: SeoRouteEntry[] = blogPosts.map((post) => {
  const canonical = `${BASE_URL}/blog/${post.slug}`;
  return {
    path: `/blog/${post.slug}`,
    title: post.seoTitle,
    description: post.description,
    keywords: post.tags,
    canonical,
    ogType: 'article',
    ogImage: DEFAULT_OG_IMAGE,
    changefreq: 'monthly',
    priority: '0.85',
    blogPost: post,
    jsonLd: {
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'BlogPosting',
          '@id': `${canonical}#post`,
          headline: post.title,
          description: post.description,
          datePublished: post.publishedAt,
          dateModified: post.updatedAt,
          image: DEFAULT_OG_IMAGE,
          keywords: post.tags.join(', '),
          articleSection: post.category,
          author: {
            '@type': 'Person',
            '@id': `${BASE_URL}/#person`,
            name: 'Sujal Sule',
            url: `${BASE_URL}/`,
          },
          publisher: {
            '@type': 'Person',
            name: 'Sujal Sule',
            url: `${BASE_URL}/`,
          },
          mainEntityOfPage: {
            '@type': 'WebPage',
            '@id': canonical,
          },
        },
        {
          '@type': 'BreadcrumbList',
          '@id': `${canonical}#breadcrumb`,
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Home', item: `${BASE_URL}/` },
            { '@type': 'ListItem', position: 2, name: 'Engineering Notes', item: `${BASE_URL}/blog` },
            { '@type': 'ListItem', position: 3, name: post.title, item: canonical },
          ],
        },
      ],
    },
    fallback: {
      eyebrow: `${post.category} // ${post.readTime}`,
      heading: post.title,
      tagline: post.description,
      summary: post.summary,
      detailsTitle: 'Topics Covered',
      detailsBody: post.sections.map((s) => s.heading).join(' · '),
      techStack: post.tags,
      highlights: post.sections.map((s) => s.heading),
      links: [
        { label: '← All Engineering Notes', href: '/blog' },
        { label: 'Portfolio Home', href: '/' },
        ...post.internalLinks,
      ],
    },
  };
});

const sujalOsRoute: SeoRouteEntry = {
  path: '/sujalOS-spatial-command-deck',
  title: 'SujalOS Spatial Command Deck — Interactive AI & WebGPU Workspace | Sujal Sule',
  description:
    'Explore SujalOS, the interactive WebGPU spatial command deck and multi-turn AI recruiter console engineered by Sujal Sule with React 19, TypeScript, and Google Gemini.',
  keywords: [
    'SujalOS',
    'Spatial Command Deck',
    'Sujal Sule AI Portfolio',
    'WebGPU TSL Portfolio',
    'Interactive Recruiter Console',
    'Full-Stack AI Engineer Portfolio',
  ],
  canonical: `${BASE_URL}/sujalOS-spatial-command-deck`,
  ogType: 'website',
  ogImage: DEFAULT_OG_IMAGE,
  changefreq: 'monthly',
  priority: '0.8',
  jsonLd: {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    '@id': `${BASE_URL}/sujalOS-spatial-command-deck#app`,
    name: 'SujalOS Spatial Command Deck',
    url: `${BASE_URL}/sujalOS-spatial-command-deck`,
    description:
      'Interactive WebGPU spatial command deck and multi-turn Gemini AI recruiter console built by Sujal Sule.',
    applicationCategory: 'DeveloperApplication',
    operatingSystem: 'Web',
    author: {
      '@type': 'Person',
      '@id': `${BASE_URL}/#person`,
      name: 'Sujal Sule',
      url: `${BASE_URL}/`,
    },
  },
  fallback: {
    eyebrow: 'SUJAL_OS // v2.6 SPATIAL COMMAND DECK',
    heading: 'SujalOS Command Deck — Interactive AI & Engineering Telemetry',
    tagline:
      'Multi-turn AI recruiter intelligence console paired with direct access to shipped builds, resume telemetry, and architecture notes.',
    summary:
      'Full-Stack & AI Engineer crafting real-time React/TypeScript interfaces, FastAPI backends, and low-latency WebSocket architectures.',
    detailsTitle: 'Command Deck Modules',
    detailsBody:
      'Query Sujal’s engineering dossier, inspect live GitHub repository pushes, evaluate role-fit requirements, and launch WebGPU-powered project case studies.',
    techStack: ['React 19', 'TypeScript', 'Three.js WebGPU / TSL', 'Google Gemini AI', 'GSAP', 'FastAPI'],
    highlights: [
      'Multi-turn Gemini AI console with live GitHub repository telemetry',
      'Role-Fit JD Matcher mapping stack requirements to verified shipped work',
      'Direct case study launcher for SkillSwap, SafePulse, EchoBook, SafeFlow, Origyn, and AAROGYA AI',
    ],
    links: [
      { label: '← Return to Editorial Portfolio', href: '/' },
      { label: 'Engineering Notes (/blog)', href: '/blog' },
      { label: 'Liquid Glass CSS & SVG Generator', href: '/tools/liquid-glass-generator' },
      ...projects.map((p) => ({
        label: `${p.title} Case Study`,
        href: `/projects/${p.slug}`,
      })),
    ],
  },
};

const liquidGlassToolRoute: SeoRouteEntry = {
  path: '/tools/liquid-glass-generator',
  title: 'Liquid Glass CSS & SVG Generator — Free Interactive Optical Tool | Sujal Sule',
  description:
    'Interactive liquid glass CSS & SVG feDisplacementMap generator. Tweak refraction, chromatic dispersion, blur, specular rim & export production CSS, Tailwind v4, or React code.',
  keywords: [
    'liquid glass css generator',
    'apple liquid glass css',
    'svg fedisplacementmap generator',
    'glassmorphism css generator',
    'backdrop-filter refraction css',
    'tailwind v4 liquid glass',
    'react liquid glass component',
    'Sujal Sule',
  ],
  canonical: `${BASE_URL}/tools/liquid-glass-generator`,
  ogType: 'website',
  ogImage: DEFAULT_OG_IMAGE,
  changefreq: 'weekly',
  priority: '0.95',
  jsonLd: {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebApplication',
        name: 'Liquid Glass CSS & SVG Generator',
        url: `${BASE_URL}/tools/liquid-glass-generator`,
        description:
          'Interactive liquid glass CSS & SVG feDisplacementMap generator. Tweak refraction, chromatic dispersion, blur, specular rim & export production CSS, Tailwind v4, or React code.',
        applicationCategory: 'DeveloperApplication',
        operatingSystem: 'Any',
        isAccessibleForFree: true,
        offers: {
          '@type': 'Offer',
          price: '0',
          priceCurrency: 'USD',
        },
        author: {
          '@type': 'Person',
          name: 'Sujal Sule',
          url: BASE_URL,
        },
        featureList: [
          'Live draggable Card, Pill, and Circular Lens optical preview',
          'Real-time canvas-synthesized SVG feDisplacementMap convex meniscus lens',
          '7 precision refraction, chromatic dispersion, blur, frost, and specular controls',
          'Instant Vanilla CSS + SVG, Tailwind CSS v4, and React TSX export',
          'URL query parameter state sharing and browser compatibility matrix',
        ],
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          {
            '@type': 'ListItem',
            position: 1,
            name: 'Home',
            item: `${BASE_URL}/`,
          },
          {
            '@type': 'ListItem',
            position: 2,
            name: 'Tools',
            item: `${BASE_URL}/tools/liquid-glass-generator`,
          },
          {
            '@type': 'ListItem',
            position: 3,
            name: 'Liquid Glass Generator',
            item: `${BASE_URL}/tools/liquid-glass-generator`,
          },
        ],
      },
    ],
  },
  fallback: {
    eyebrow: 'Interactive Developer Tool · Sujal Sule',
    heading: 'Liquid Glass Studio — CSS & SVG feDisplacementMap Generator',
    tagline:
      'Generate production-ready optical glass surfaces with genuine edge refraction, specular rims, and instant Vanilla CSS, Tailwind v4, or React TSX export.',
    summary:
      'Standard CSS glassmorphism relies on uniform backdrop-filter blur. This free interactive optical tool synthesizes a convex SDF meniscus displacement map in real time, letting you drag a live Card, Pill, or Circular Lens across high-contrast studio backgrounds and copy ready-to-ship CSS, SVG filters, Tailwind v4 utilities, or React TSX components.',
    detailsTitle: 'How Optical SVG Edge Refraction Works',
    detailsBody:
      'An offscreen canvas computes a normalized red/green displacement vector field matching the border radius and bezel width of your surface. Chromium browsers apply that vector field through SVG feDisplacementMap inside backdrop-filter, bending underlying pixels smoothly around the rim while Safari and Firefox fall back cleanly to frosted glass and directional specular highlights.',
    techStack: [
      'SVG feDisplacementMap',
      'CSS backdrop-filter',
      'Canvas 2D SDF',
      'Tailwind CSS v4',
      'React TSX',
      'TypeScript',
    ],
    highlights: [
      'Physical draggable optical preview over 4 high-contrast backgrounds',
      '4 curated presets: Obsidian Studio, Apple Vision, Frosted Pill, Crystal Lens',
      'Optical SVG + CSS vs CSS Fallback comparison mode',
      'Zero-dependency Vanilla CSS + SVG, Tailwind CSS v4, and React TSX code export',
      'Shareable permalink state via URL query parameters',
    ],
    links: [
      { label: '← Return to Editorial Portfolio', href: '/' },
      {
        label: 'Read Deep Dive: Optical Liquid Glass in React',
        href: '/blog/optical-liquid-glass-svg-fedisplacementmap-react',
      },
      { label: 'All Engineering Notes (/blog)', href: '/blog' },
      { label: 'SujalOS Spatial Command Deck', href: '/sujalOS-spatial-command-deck' },
    ],
  },
};

export const seoRoutes: SeoRouteEntry[] = [
  homeRoute,
  blogIndexRoute,
  ...blogPostRoutes,
  liquidGlassToolRoute,
  ...projectRoutes,
  sujalOsRoute,
];

export function getSeoRoute(path: string): SeoRouteEntry {
  const normalized = path === '/' ? '/' : path.replace(/\/+$/, '');
  return seoRoutes.find((route) => route.path === normalized) ?? homeRoute;
}
