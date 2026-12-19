import type { APIRoute } from 'astro';
import * as resourcePages from './resources/[category].astro';
import * as hackathonPages from './hackathons/[id].astro';
import * as speakingPages from './speaking/[id].astro';
import * as topicPages from './topics/[topic].astro';

// @astrojs/sitemap only lists prerendered pages, so these server-rendered detail pages
// (resource lists, talks, hackathons, topics) were missing from the sitemap even though
// the resource lists are the main way search engines and AI assistants find the site.
// Paths come from each route's own getStaticPaths, so the two can't drift apart.
export const prerender = true;

const routes: [string, (typeof resourcePages)['getStaticPaths']][] = [
    ['/resources/', resourcePages.getStaticPaths],
    ['/hackathons/', hackathonPages.getStaticPaths],
    ['/speaking/', speakingPages.getStaticPaths],
    ['/topics/', topicPages.getStaticPaths],
];

export const GET: APIRoute = async ({ site }) => {
    const base = (site ?? new URL('https://www.mfrashad.com')).toString().replace(/\/$/, '');
    const urls: string[] = [];
    for (const [prefix, getPaths] of routes) {
        const paths = await (getPaths as any)({} as any);
        for (const p of paths) {
            const value = Object.values(p.params ?? {})[0];
            if (value) urls.push(`${base}${prefix}${encodeURIComponent(String(value))}/`);
        }
    }
    const body =
        '<?xml version="1.0" encoding="UTF-8"?>\n' +
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
        [...new Set(urls)].map((u) => `  <url><loc>${u}</loc></url>`).join('\n') +
        '\n</urlset>\n';
    return new Response(body, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
};
