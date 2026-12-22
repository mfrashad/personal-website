import { defineConfig } from 'astro/config';
import tailwind from '@astrojs/tailwind';
import icon from 'astro-icon';
import react from '@astrojs/react';
import mdx from '@astrojs/mdx';
import remarkGfm from 'remark-gfm';
import remarkWikiLink from 'remark-wiki-link';
import remarkUnwrapImages from 'remark-unwrap-images';
import rehypeSlug from 'rehype-slug';
import rehypeAutolinkHeadings from 'rehype-autolink-headings';
import rehypeExternalLinks from 'rehype-external-links';
import vercel from '@astrojs/vercel';
import sitemap from '@astrojs/sitemap';
import { fileURLToPath } from 'url';

// https://astro.build/config
export default defineConfig({
    site: 'https://www.mfrashad.com',
    output: 'server',
    adapter: vercel({
        runtime: 'nodejs20.x',
        isr: {
            // Cache for 60 seconds, then revalidate in background
            expiration: 60,
            // ISR caches by path and drops the query string, so any route whose
            // behaviour depends on query params must bypass it.
            exclude: ['/api/whatsapp/webhook', '/api/refs/seen'],
        }
    }),
    redirects: {
        '/brand': '/media',
        '/brand-kit': '/media',
        '/create': '/content',
        '/friends': '/people'
    },
    vite: {
        resolve: {
            alias: {
                '@': fileURLToPath(new URL('./src', import.meta.url))
            }
        }
    },
    integrations: [
        tailwind(),
        icon(),
        react(),
        mdx(),
        sitemap({
            // Leave out private pages and URLs that redirect or canonicalise elsewhere.
            filter: (page) =>
                !page.includes('/admin/') &&
                !page.includes('/refs/') &&
                !/\/(garden|postcards\/new|create)\/?$/.test(page),
        }),
    ],
    markdown: {
        remarkPlugins: [
            remarkGfm,
            [remarkWikiLink, {
                pageResolver: (name) => [name.toLowerCase().replace(/\s/g, '-')],
                hrefTemplate: (permalink) => `/${permalink}`,
                wikiLinkClassName: 'wiki-link',
                newClassName: 'wiki-link-new'
            }],
            remarkUnwrapImages
        ],
        rehypePlugins: [
            rehypeSlug,
            [rehypeAutolinkHeadings, {
                behavior: 'wrap',
                properties: {
                    className: ['anchor-link']
                }
            }],
            [rehypeExternalLinks, {
                target: '_blank',
                rel: ['noopener', 'noreferrer']
            }]
        ],
        shikiConfig: {
            theme: 'github-dark',
            wrap: true
        }
    }
});
