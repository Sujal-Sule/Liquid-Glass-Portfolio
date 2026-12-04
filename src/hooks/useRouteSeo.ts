import { useEffect } from 'react';
import { getSeoRoute } from '../data/seoRoutes';

function upsertMeta(selector: string, attrName: 'name' | 'property', attrValue: string, content: string) {
  let el = document.head.querySelector<HTMLMetaElement>(selector);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attrName, attrValue);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function upsertCanonical(href: string) {
  let el = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!el) {
    el = document.createElement('link');
    el.setAttribute('rel', 'canonical');
    document.head.appendChild(el);
  }
  el.setAttribute('href', href);
}

function upsertRouteJsonLd(data: Record<string, unknown>) {
  let script = document.head.querySelector<HTMLScriptElement>('script#route-jsonld');
  if (!script) {
    script = document.createElement('script');
    script.id = 'route-jsonld';
    script.type = 'application/ld+json';
    document.head.appendChild(script);
  }
  script.textContent = JSON.stringify(data);
}

export function useRouteSeo(routePath: string | undefined) {
  useEffect(() => {
    if (!routePath) return;
    const seo = getSeoRoute(routePath);

    document.title = seo.title;
    upsertCanonical(seo.canonical);

    upsertMeta('meta[name="description"]', 'name', 'description', seo.description);
    upsertMeta('meta[name="keywords"]', 'name', 'keywords', seo.keywords.join(', '));

    upsertMeta('meta[property="og:type"]', 'property', 'og:type', seo.ogType);
    upsertMeta('meta[property="og:url"]', 'property', 'og:url', seo.canonical);
    upsertMeta('meta[property="og:title"]', 'property', 'og:title', seo.title);
    upsertMeta('meta[property="og:description"]', 'property', 'og:description', seo.description);
    upsertMeta('meta[property="og:image"]', 'property', 'og:image', seo.ogImage);

    upsertMeta('meta[name="twitter:url"]', 'name', 'twitter:url', seo.canonical);
    upsertMeta('meta[name="twitter:title"]', 'name', 'twitter:title', seo.title);
    upsertMeta('meta[name="twitter:description"]', 'name', 'twitter:description', seo.description);
    upsertMeta('meta[name="twitter:image"]', 'name', 'twitter:image', seo.ogImage);

    upsertRouteJsonLd(seo.jsonLd);
  }, [routePath]);
}
