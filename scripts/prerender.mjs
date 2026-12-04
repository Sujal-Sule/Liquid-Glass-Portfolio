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

function renderBlogArticleMarkup(post) {
  const sectionsHtml = post.sections
    .map((section) => {
      const paragraphs = section.paragraphs
        .map((p) => `<p style="color:#e2e8f0;margin:0 0 16px;">${escapeHtml(p)}</p>`)
        .join('\n          ');

      const callout = section.callout
        ? `\n          <aside style="border-left:3px solid #14b8a6;padding:12px 16px;margin:20px 0;background:#0d1f21;color:#cbd5e1;">${escapeHtml(section.callout)}</aside>`
        : '';

      const code = section.code
        ? `\n          <figure style="margin:20px 0;background:#0b0d13;border:1px solid #222733;border-radius:12px;padding:16px;overflow-x:auto;"><figcaption style="font-size:12px;color:#94a3b8;margin-bottom:8px;">${escapeHtml(section.code.filename)} (${escapeHtml(section.code.lang)})</figcaption><pre style="margin:0;font-family:monospace;font-size:13px;color:#e2e8f0;"><code>${escapeHtml(section.code.snippet)}</code></pre></figure>`
        : '';

      return `
        <section id="${escapeAttr(section.id)}" style="margin-bottom:36px;">
          <h2 style="font-size:24px;color:#ffffff;margin:0 0 14px;font-style:italic;">${escapeHtml(section.heading)}</h2>
          ${paragraphs}${callout}${code}
        </section>`;
    })
    .join('\n');

  const navLinks = [
    `<a href="/blog" style="color:#99f6e4;margin-right:16px;text-decoration:none;">← All Engineering Notes</a>`,
    `<a href="/" style="color:#99f6e4;margin-right:16px;text-decoration:none;">Portfolio Home</a>`,
    ...post.internalLinks.map(
      (link) =>
        `<a href="${escapeAttr(link.href)}" style="color:#99f6e4;margin-right:16px;text-decoration:none;">${escapeHtml(link.label)}</a>`,
    ),
  ].join('\n          ');

  return `
      <main style="min-height:100vh;background:#050507;color:#f8fafc;padding:64px 24px;font-family:system-ui,-apple-system,sans-serif;max-width:820px;margin:0 auto;line-height:1.75;">
        <article>
          <p style="font-size:12px;letter-spacing:0.16em;text-transform:uppercase;color:#99f6e4;margin-bottom:12px;">${escapeHtml(post.category)} · ${escapeHtml(post.readTime)} · ${escapeHtml(post.publishedAt.slice(0, 10))}</p>
          <h1 style="font-size:clamp(2.1rem,4vw,3.3rem);margin:0 0 18px;font-style:italic;color:#ffffff;line-height:1.08;">${escapeHtml(post.title)}</h1>
          <p style="font-size:18px;color:#cbd5e1;margin:0 0 32px;">${escapeHtml(post.description)}</p>
          ${sectionsHtml}
          <nav aria-label="Article links" style="padding-top:24px;border-top:1px solid rgba(255,255,255,0.12);line-height:2;">
            ${navLinks}
          </nav>
        </article>
      </main>`;
}

function renderFallbackMarkup(route) {
  if (route.blogPost) {
    return renderBlogArticleMarkup(route.blogPost);
  }

  const { fallback } = route;
  const stackItems = fallback.techStack
    .map((item) => `<li>${escapeHtml(item)}</li>`)
    .join('\n          ');
  const highlightItems = fallback.highlights
    .map((item) => `<li>${escapeHtml(item)}</li>`)
    .join('\n          ');
  const navLinks = fallback.links
    .map((link) => {
      const attrs = link.external ? ' target="_blank" rel="noopener noreferrer"' : '';
      return `<a href="${escapeAttr(link.href)}"${attrs} style="color:#99f6e4;margin-right:16px;text-decoration:none;">${escapeHtml(link.label)}</a>`;
    })
    .join('\n        ');

  return `
      <main style="min-height:100vh;background:#050507;color:#f8fafc;padding:64px 24px;font-family:system-ui,-apple-system,sans-serif;max-width:860px;margin:0 auto;line-height:1.6;">
        <p style="font-size:12px;letter-spacing:0.16em;text-transform:uppercase;color:#94a3b8;margin-bottom:12px;">${escapeHtml(fallback.eyebrow)}</p>
        <h1 style="font-size:clamp(2rem,4vw,3.25rem);margin:0 0 16px;font-style:italic;color:#ffffff;">${escapeHtml(fallback.heading)}</h1>
        <p style="font-size:18px;color:#cbd5e1;margin:0 0 20px;">${escapeHtml(fallback.tagline)}</p>
        <p style="font-size:16px;color:#94a3b8;margin:0 0 32px;">${escapeHtml(fallback.summary)}</p>
        <section style="margin-bottom:28px;">
          <h2 style="font-size:20px;color:#ffffff;margin:0 0 10px;">${escapeHtml(fallback.detailsTitle)}</h2>
          <p style="color:#cbd5e1;margin:0;">${escapeHtml(fallback.detailsBody)}</p>
        </section>
        <section style="margin-bottom:28px;">
          <h2 style="font-size:18px;color:#ffffff;margin:0 0 10px;">Technical Stack</h2>
          <ul style="color:#cbd5e1;padding-left:20px;margin:0;">
            ${stackItems}
          </ul>
        </section>
        <section style="margin-bottom:32px;">
          <h2 style="font-size:18px;color:#ffffff;margin:0 0 10px;">Key Highlights</h2>
          <ul style="color:#cbd5e1;padding-left:20px;margin:0;">
            ${highlightItems}
          </ul>
        </section>
        <nav aria-label="Portfolio links" style="padding-top:20px;border-top:1px solid rgba(255,255,255,0.12);line-height:2;">
          ${navLinks}
        </nav>
      </main>`;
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

  html = replaceTag(
    html,
    /<div\s+id="root">[\s\S]*?<\/div>/i,
    `<div id="root"><div data-prerender-fallback="true">${renderFallbackMarkup(route)}\n      </div>\n    </div>`,
  );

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
