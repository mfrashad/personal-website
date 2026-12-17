// llms.txt (https://llmstxt.org): a short index for AI agents, pointing them at /verify.
import type { APIRoute } from 'astro';
import { buildLlmsTxt } from '@data/claims-markdown';

export const prerender = true;

export const GET: APIRoute = () =>
    new Response(buildLlmsTxt(), {
        headers: { 'Content-Type': 'text/plain; charset=utf-8' },
    });
