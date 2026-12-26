import { defineCollection, z } from 'astro:content';

// Growth stage enum for digital garden notes
const growthStageEnum = z.enum(['seedling', 'budding', 'evergreen']).default('budding');

const blogCollection = defineCollection({
    schema: ({ image }) =>
        z.object({
            title: z.string(),
            subtitle: z.string().optional(),
            image: image().optional(),
            description: z.string().optional(),
            date: z.date(),
            category: z.string().optional(),
            mastodonId: z.string().optional(),
            ogImageName: z.string().optional(),
            // New fields for digital garden features
            growthStage: growthStageEnum,
            topics: z.array(z.string()).optional().default([]),
            tags: z.array(z.string()).optional().default([]),
            aliases: z.array(z.string()).optional().default([]),
            enableWebmentions: z.boolean().optional().default(true),
            featured: z.boolean().optional().default(false),
            updated: z.date().optional()
        })
});

const essaysCollection = defineCollection({
    schema: ({ image }) =>
        z.object({
            title: z.string(),
            subtitle: z.string().optional(),
            image: image().optional(),
            description: z.string().optional(),
            date: z.date(),
            updated: z.date().optional(),
            growthStage: growthStageEnum,
            topics: z.array(z.string()).optional().default([]),
            tags: z.array(z.string()).optional().default([]),
            aliases: z.array(z.string()).optional().default([]),
            enableWebmentions: z.boolean().optional().default(true),
            featured: z.boolean().optional().default(false),
            ogImageName: z.string().optional()
        })
});

const notesCollection = defineCollection({
    schema: ({ image }) =>
        z.object({
            title: z.string(),
            description: z.string().optional(),
            date: z.date(),
            updated: z.date().optional(),
            growthStage: growthStageEnum,
            topics: z.array(z.string()).optional().default([]),
            tags: z.array(z.string()).optional().default([]),
            aliases: z.array(z.string()).optional().default([]),
            enableWebmentions: z.boolean().optional().default(true),
            image: image().optional()
        })
});

// Talks are now managed in src/data/speaking.ts instead of content collections
// const talksCollection = defineCollection({
//     schema: ({ image }) =>
//         z.object({
//             title: z.string(),
//             description: z.string().optional(),
//             date: z.date(),
//             event: z.string().optional(),
//             location: z.string().optional(),
//             slidesUrl: z.string().optional(),
//             videoUrl: z.string().optional(),
//             recordingUrl: z.string().optional(),
//             image: image().optional(),
//             topics: z.array(z.string()).optional().default([]),
//             featured: z.boolean().optional().default(false)
//         })
// });

// Project case studies: one MDX file per project, rendered at /projects/<slug>.
// Media lives in public/case-studies/<slug>/ and is referenced by absolute path.
const caseStudiesCollection = defineCollection({
    type: 'content',
    schema: z.object({
        name: z.string(), // short project name, e.g. "ClothingGAN"
        title: z.string(), // the case-study headline
        seoTitle: z.string().optional(), // short <title> for search results; the page keeps `title` as its H1
        tagline: z.string(), // one sentence, used on cards and meta description
        year: z.string(),
        order: z.number().default(100), // lower = earlier in lists
        status: z.string().optional(), // e.g. "Live", "Archived", "Prototype"
        role: z.string().optional(),
        team: z.string().optional(),
        duration: z.string().optional(),
        category: z.enum(['startup', 'ai-safety', 'impact', 'ml', 'hardware', 'web', 'mobile', 'games']),
        labels: z.array(z.string()).default([]),
        stack: z.array(z.string()).default([]),
        icon: z.string().optional(), // small icon/logo next to the name
        thumb: z.string(), // card image (16:10-ish)
        thumbVideo: z.string().optional(), // short muted 16:10 loop, played over the thumb on fast connections
        ogImage: z.string().optional(),
        links: z
            .array(z.object({ label: z.string(), href: z.string() }))
            .default([]),
        theme: z
            .object({
                accent: z.string().optional(), // highlight colour (text)
                accentDark: z.string().optional(),
                soft: z.string().optional(), // pale card background
                cream: z.string().optional(), // stats banner / end card
                bg: z.string().optional(), // page background
                nav: z.string().optional(), // active nav pill
            })
            .default({}),
        nav: z
            .array(z.object({ id: z.string(), label: z.string() }))
            .default([
                { id: 'overview', label: 'Overview' },
                { id: 'problem', label: 'Problem' },
                { id: 'process', label: 'Process' },
                { id: 'result', label: 'Result' },
                { id: 'reflection', label: 'Reflection' },
            ]),
        // Hero: rows of tilted devices (Pomato-style banner), or one wide image/video.
        banner: z
            .object({
                kind: z.enum(['devices', 'image', 'video']).default('devices'),
                tilt: z.number().default(-12),
                src: z.string().optional(),
                poster: z.string().optional(),
                rows: z
                    .array(
                        z.array(
                            z.object({
                                type: z.enum(['laptop', 'tablet', 'phone', 'photo']).default('laptop'),
                                src: z.string(),
                                pos: z.string().optional(), // object-position
                                feature: z.boolean().optional(), // bigger, and its row stays centred on it
                            }),
                        ),
                    )
                    .default([]),
            })
            .optional(),
        intro: z.array(z.string()).default([]), // paragraphs under the title (rich inline markup)
        homepage: z.boolean().default(true),
        draft: z.boolean().default(false),
    }),
});

export const collections = {
    'case-studies': caseStudiesCollection,
    blog: blogCollection,
    essays: essaysCollection,
    notes: notesCollection,
    // talks: talksCollection // Now using data file approach
};
