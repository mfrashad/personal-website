import type { APIRoute } from 'astro';
import { getPostcardImage } from '@lib/postcards-db';

export const prerender = false;

// Serves one visitor drawing as a PNG so /postcards can link to images instead of
// inlining every base64 data URL. A postcard's drawing never changes, so it can be
// cached for a long time; hidden postcards 404 outside local dev (where moderation happens).
export const GET: APIRoute = async ({ params }) => {
    const { id, kind } = params;
    if (!id || (kind !== 'drawing' && kind !== 'card')) return new Response('Not found', { status: 404 });

    try {
        const image = await getPostcardImage(id, kind);
        if (!image || (image.hidden && !import.meta.env.DEV)) return new Response('Not found', { status: 404 });

        const match = image.dataUrl.match(/^data:(image\/[a-z+.-]+);base64,(.*)$/s);
        if (!match) return new Response('Not found', { status: 404 });

        return new Response(Buffer.from(match[2], 'base64'), {
            headers: {
                'Content-Type': match[1],
                'Cache-Control': 'public, max-age=31536000, immutable',
                'X-Robots-Tag': 'noindex',
            },
        });
    } catch (error) {
        console.error('Failed to load postcard image:', error);
        return new Response('Error', { status: 500 });
    }
};
