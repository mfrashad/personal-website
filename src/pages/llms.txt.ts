// llms.txt (https://llmstxt.org): a guide to Rashad and this site for AI agents (speaking, hiring, partnerships, press, background checks).
import type { APIRoute } from 'astro';
import { buildLlmsTxt } from '@data/llms';

export const prerender = true;

export const GET: APIRoute = () =>
    new Response(buildLlmsTxt(), {
        headers: { 'Content-Type': 'text/plain; charset=utf-8' },
    });
