import fs from 'node:fs';
import path from 'node:path';
import { buildSync } from 'esbuild';

const rootDir = process.cwd();
const distDir = path.join(rootDir, 'dist');
const templatePath = path.join(distDir, 'index.html');

if (!fs.existsSync(templatePath)) {
  throw new Error('dist/index.html not found. Run vite build before prerender.');
}

const bundledRoutes = buildSync({
  entryPoints: [path.join(rootDir, 'src/data/seoRoutes.ts')],
  bundle: true,
  platform: 'node',
  format: 'esm',
  write: false,
});

const routesUrl = `data:text/javascript;base64,${Buffer.from(
  bundledRoutes.outputFiles[0].text,
  'utf8',
).toString('base64')}`;
const { seoRoutes, BASE_URL, DEFAULT_OG_IMAGE, SITE_LASTMOD } = await import(routesUrl);

const bundledPosts = buildSync({
  entryPoints: [path.join(rootDir, 'src/data/blogPosts.ts')],
  bundle: true,
  platform: 'node',
  format: 'esm',
  write: false,
});

const postsUrl = `data:text/javascript;base64,${Buffer.from(
  bundledPosts.outputFiles[0].text,
  'utf8',
).toString('base64')}`;
const { blogPosts } = await import(postsUrl);

const baseHtml = fs.readFileSync(templatePath, 'utf8');

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function escapeAttr(value) {
  return escapeHtml(value);
}

function serializeJsonLd(data) {
  return JSON.stringify(data).replace(/</g, '\\u003c');
}

function replaceTag(html, regex, replacement) {
  return regex.test(html) ? html.replace(regex, replacement) : html;
}

function buildRouteHtml(route) {
  let html = baseHtml;

  html = replaceTag(html, /<title>[\s\S]*?<\/title>/i, `<title>${escapeHtml(route.title)}</title>`);
  html = replaceTag(
    html,
    /<link\s+rel="canonical"\s+href="[^"]*"\s*\/?>/i,
    `<link rel="canonical" href="${escapeAttr(route.canonical)}" />`,
  );
  html = replaceTag(
    html,
    /<meta\s+name="description"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="description" content="${escapeAttr(route.description)}" />`,
  );
  html = replaceTag(
    html,
    /<meta\s+name="keywords"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="keywords" content="${escapeAttr(route.keywords.join(', '))}" />`,
  );

  html = replaceTag(
    html,
    /<meta\s+property="og:type"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:type" content="${escapeAttr(route.ogType)}" />`,
  );
  html = replaceTag(
    html,
    /<meta\s+property="og:url"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:url" content="${escapeAttr(route.canonical)}" />`,
  );
  html = replaceTag(
    html,
    /<meta\s+property="og:title"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:title" content="${escapeAttr(route.title)}" />`,
  );
  html = replaceTag(
    html,
    /<meta\s+property="og:description"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:description" content="${escapeAttr(route.description)}" />`,
  );
  html = replaceTag(
    html,
    /<meta\s+property="og:image"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:image" content="${escapeAttr(route.ogImage)}" />`,
  );

  html = replaceTag(
    html,
    /<meta\s+name="twitter:url"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="twitter:url" content="${escapeAttr(route.canonical)}" />`,
  );
  html = replaceTag(
    html,
    /<meta\s+name="twitter:title"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="twitter:title" content="${escapeAttr(route.title)}" />`,
  );
  html = replaceTag(
    html,
    /<meta\s+name="twitter:description"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="twitter:description" content="${escapeAttr(route.description)}" />`,
  );
  html = replaceTag(
    html,
    /<meta\s+name="twitter:image"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="twitter:image" content="${escapeAttr(route.ogImage)}" />`,
  );

  if (route.path !== '/') {
    html = html.replace(/<script\s+type="application\/ld\+json"[^>]*>[\s\S]*?<\/script>\s*/gi, '');
    const routeJsonLdTag = `    <script type="application/ld+json" id="route-jsonld">${serializeJsonLd(route.jsonLd)}</script>\n  </head>`;
    html = html.replace(/<\/head>/i, routeJsonLdTag);
  }

const HOME_HERO_SHELL = `<main class="relative min-h-screen bg-[#050507] text-white selection:bg-white/20" role="main"><div class="relative z-10"><section id="portfolio" aria-label="Hero — Sujal Sule Full-Stack AI & Product Engineer" class="relative lg:sticky lg:top-0 lg:z-[1] min-h-screen w-full overflow-hidden flex flex-col justify-between px-6 md:px-10 pt-28 pb-8 bg-transparent"><div class="pointer-events-none absolute inset-0"><div aria-hidden="true" class="pointer-events-none absolute inset-0 z-0" style="background:radial-gradient(ellipse 78% 56% at 50% 42%, rgba(226, 232, 240, 0.09) 0%, rgba(13, 148, 136, 0.16) 34%, rgba(67, 56, 202, 0.08) 54%, rgba(5, 5, 7, 0) 76%), radial-gradient(ellipse 52% 38% at 62% 34%, rgba(20, 184, 166, 0.10) 0%, transparent 70%)"></div><div aria-hidden="true" class="absolute inset-0 z-[1] pointer-events-none" style="background:linear-gradient(to bottom, transparent 58%, #050507 100%)"></div></div><div class="relative z-10 flex-1 flex flex-col justify-between"><div aria-hidden="true" class="hidden md:block h-2"></div><div class="flex flex-col items-center justify-center my-auto py-4 text-center"><div class="mb-7 md:mb-8"><div class="relative rounded-full flex items-center px-1.5 py-1.5 pr-4 text-xs md:text-[13px] border border-white/15 bg-white/10 text-white shadow-sm"><span class="bg-white text-black px-3 py-1 text-xs md:text-[13px] font-semibold rounded-full mr-3">Sujal Sule</span><span class="text-xs md:text-[13px] text-white/95 font-light inline-block">Full-Stack AI &amp; Product Engineer</span></div></div><h1 class="font-serif italic text-white font-display-hero text-[clamp(3.6rem,7.4vw,7rem)] leading-[0.94] tracking-[-0.03em] max-w-[1140px] mx-auto text-center">Crafting Scalable AI Systems &amp; Modern Web Experiences</h1><p class="text-[15px] md:text-[17px] leading-relaxed text-white/78 max-w-[640px] mx-auto mt-6 font-body font-light text-center prose-pretty [text-shadow:0_2px_20px_rgba(5,5,7,0.75)]">Building real-time full-stack platforms, multimodal AI products, and tactile web interfaces — from architecture to production.</p><div class="mt-9 flex flex-wrap items-center justify-center gap-3"><a href="#archives" class="inline-flex h-12 px-6 items-center justify-center rounded-full border border-white/15 bg-white/10 text-white text-[15px] font-semibold">View My Work</a><a href="/Sujal_Sule_Resume.pdf" class="inline-flex h-12 px-6 items-center justify-center rounded-full bg-white text-neutral-950 text-[15px] font-semibold">Download Résumé (PDF)</a><a href="#contact" class="inline-flex h-12 px-6 items-center justify-center rounded-full border border-white/15 bg-white/10 text-white text-[15px] font-semibold">Let&#39;s Connect</a></div></div><div class="w-full max-w-[1440px] mx-auto pt-4 grid grid-cols-1 md:grid-cols-3 items-end gap-4 text-[11px] font-mono tracking-[0.16em] uppercase text-white/45 tabular-nums"><div class="hidden md:flex items-center gap-2.5"><span class="relative flex w-1.5 h-1.5" aria-hidden="true"><span class="relative inline-flex w-1.5 h-1.5 rounded-full bg-emerald-400"></span></span><span>AVAILABLE FOR 2026/2027 ROLES · INDORE, IN</span></div><div class="flex flex-col items-center gap-2.5 mx-auto text-white/55"><span aria-hidden="true" class="block w-px h-[22px] bg-gradient-to-b from-white/15 via-white/80 to-white/15"></span><span class="inline-block">SCROLL TO EXPLORE</span></div><div class="hidden md:block md:text-right"><span>6+ SHIPPED PRODUCTS · ODOO NATIONAL FINALIST</span></div></div></div></section></div></main>`;

  const rootContent = route.path === '/' ? HOME_HERO_SHELL : '';
  html = replaceTag(html, /<div\s+id="root">[\s\S]*?<\/div>/i, `<div id="root">${rootContent}</div>`);

  return html;
}

for (const route of seoRoutes) {
  const html = buildRouteHtml(route);
  if (route.path === '/') {
    fs.writeFileSync(templatePath, html, 'utf8');
    console.log('[prerender] Updated dist/index.html');
  } else {
    const cleanSegment = route.path.replace(/^\/+|\/+$/g, '');
    const outDir = path.join(distDir, cleanSegment);
    fs.mkdirSync(outDir, { recursive: true });
    const outFile = path.join(outDir, 'index.html');
    fs.writeFileSync(outFile, html, 'utf8');
    console.log(`[prerender] Wrote dist/${cleanSegment}/index.html`);
  }
}

const sitemapUrls = seoRoutes
  .map((route) => {
    const imageBlock =
      route.path === '/'
        ? `\n    <image:image>\n      <image:loc>${escapeHtml(DEFAULT_OG_IMAGE)}</image:loc>\n      <image:title>Sujal Sule — Full-Stack AI &amp; MERN Developer Portfolio</image:title>\n    </image:image>`
        : '';

    return `  <url>
    <loc>${escapeHtml(route.canonical)}</loc>
    <lastmod>${SITE_LASTMOD}</lastmod>
    <changefreq>${route.changefreq}</changefreq>
    <priority>${route.priority}</priority>${imageBlock}
  </url>`;
  })
  .join('\n');

const sitemapXml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
        xmlns:image="http://www.google.com/schemas/sitemap-image/1.1"
        xsi:schemaLocation="http://www.sitemaps.org/schemas/sitemap/0.9
                            http://www.sitemaps.org/schemas/sitemap/0.9/sitemap.xsd">
${sitemapUrls}
</urlset>
`;

fs.writeFileSync(path.join(rootDir, 'public/sitemap.xml'), sitemapXml, 'utf8');
fs.writeFileSync(path.join(distDir, 'sitemap.xml'), sitemapXml, 'utf8');
console.log(`[prerender] Generated public/sitemap.xml & dist/sitemap.xml (${seoRoutes.length} routes)`);

const rssItems = blogPosts
  .map((post) => {
    const postUrl = `${BASE_URL}/blog/${post.slug}`;
    const pubDate = new Date(post.publishedAt).toUTCString();
    return `  <item>
    <title>${escapeHtml(post.title)}</title>
    <link>${escapeHtml(postUrl)}</link>
    <guid isPermaLink="true">${escapeHtml(postUrl)}</guid>
    <description>${escapeHtml(post.description)}</description>
    <category>${escapeHtml(post.category)}</category>
    <pubDate>${pubDate}</pubDate>
  </item>`;
  })
  .join('\n');

const rssXml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>Sujal Sule — Engineering Notes</title>
    <link>${BASE_URL}/blog</link>
    <description>Technical deep dives on WebGPU/TSL shaders, SVG optical refraction, Gemini Live WebSocket AI systems, and React + Vite architecture.</description>
    <language>en-us</language>
    <lastBuildDate>${new Date().toUTCString()}</lastBuildDate>
    <atom:link href="${BASE_URL}/rss.xml" rel="self" type="application/rss+xml" />
${rssItems}
  </channel>
</rss>
`;

fs.writeFileSync(path.join(rootDir, 'public/rss.xml'), rssXml, 'utf8');
fs.writeFileSync(path.join(distDir, 'rss.xml'), rssXml, 'utf8');
console.log(`[prerender] Generated public/rss.xml & dist/rss.xml (${blogPosts.length} items)`);
