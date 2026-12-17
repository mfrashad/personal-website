// /verify as one Markdown file, for AI agents and tools that read plain text.
import type { APIRoute } from 'astro';
import { buildVerifyMarkdown } from '@data/claims-markdown';

export const prerender = true;

export const GET: APIRoute = () =>
    new Response(buildVerifyMarkdown(), {
        headers: { 'Content-Type': 'text/markdown; charset=utf-8' },
    });
