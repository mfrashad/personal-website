// Structured data (schema.org Article) for /projects/<slug> case studies, so search engines
// and AI assistants can tell who wrote each one and which organisation it is about.
// The @id values match the ones each organisation's own site publishes, so the entities merge.
import type { CollectionEntry } from 'astro:content';

type Entity = { '@type': string; '@id'?: string; name: string; url?: string };

const PERSON = {
    '@type': 'Person',
    '@id': 'https://www.mfrashad.com/#person',
    name: 'Muhammad Fathy Rashad',
    alternateName: ['Fathy Rashad', 'Rashad'],
    url: 'https://www.mfrashad.com',
};

const BFP: Entity = {
    '@type': 'Organization',
    '@id': 'https://www.buildforpublic.com/#organization',
    name: 'Build for Public',
    url: 'https://www.buildforpublic.com',
};

// Main subject of each case study about an organisation or product, plus people/orgs named in it.
const ENTITIES: Record<string, { about: Entity; mentions?: Entity[] }> = {
    jomjelas: {
        about: { '@type': 'Organization', '@id': 'https://www.jomjelas.com/#organization', name: 'Jom Jelas', url: 'https://www.jomjelas.com' },
        mentions: [BFP],
    },
    pocketofpink: {
        about: { '@type': 'NGO', '@id': 'https://www.pocketofpink.com/#organization', name: 'Pocket of Pink', url: 'https://www.pocketofpink.com' },
        mentions: [
            { '@type': 'Person', '@id': 'https://www.pocketofpink.com/people/ain#person', name: 'Ain Husniza Saiful Nizam', url: 'https://www.pocketofpink.com/people/ain' },
            BFP,
        ],
    },
    voicenglish: {
        about: { '@type': 'NGO', '@id': 'https://www.voice-nglish.com/#organization', name: 'VOICE English Initiative', url: 'https://www.voice-nglish.com' },
        mentions: [BFP],
    },
    humaine: {
        about: { '@type': 'Organization', '@id': 'https://www.humaine-movement.com/#organization', name: 'HumAIne Movement', url: 'https://www.humaine-movement.com' },
        mentions: [{ '@type': 'Person', name: 'Aster Wei Su Hwa' }, { '@type': 'Person', name: 'Chang Yin Jue' }, BFP],
    },
    titiklab: {
        about: { '@type': 'Organization', '@id': 'https://www.titiklab.org/#organization', name: 'TitikLab', url: 'https://www.titiklab.org' },
        mentions: [{ '@type': 'Person', name: 'Ayunee Mahammod' }, BFP],
    },
    istaid: {
        about: { '@type': 'Organization', name: 'ISTAID Center', url: 'https://www.istaidcenter.com' },
    },
    myresearchguide: {
        about: { '@type': 'Organization', name: 'MYResearchGuide', url: 'https://www.myresearchguide.org' },
        mentions: [{ '@type': 'Person', name: 'Dun Li Chan' }, { '@type': 'Person', name: 'Hazel Lim' }],
    },
    buildforpublic: { about: BFP },
    clublist: { about: { '@type': 'WebSite', name: 'clublist.my', url: 'https://www.clublist.my' }, mentions: [BFP] },
    openngo: { about: { '@type': 'WebSite', name: 'OpenNGO', url: 'https://www.openngo.my' }, mentions: [BFP] },
    bookshelf: { about: { '@type': 'WebApplication', name: 'Bookshelf', url: 'https://bookshelf.aiforgood.my' }, mentions: [BFP] },
    cleve: { about: { '@type': 'Organization', name: 'Cleve', url: 'https://www.cleve.ai' } },
};

// Dates come from git: published = commit that added the case study, updated = its latest committed edit.
// Bump 'updated' when a case study gets a real content change (not typo fixes or redeploys).
export const caseStudyDates: Record<string, { published: string; updated: string }> = {
    'aide-glass': { published: '2026-12-18', updated: '2026-12-18' },
    'aination': { published: '2026-12-18', updated: '2026-12-25' },
    'bookshelf': { published: '2026-12-18', updated: '2026-12-19' },
    'buildforpublic': { published: '2026-12-18', updated: '2026-12-21' },
    'bustime': { published: '2026-12-18', updated: '2026-12-18' },
    'charactergan': { published: '2026-12-18', updated: '2026-12-19' },
    'cleve': { published: '2026-12-18', updated: '2026-12-19' },
    'clothinggan': { published: '2026-12-18', updated: '2026-12-19' },
    'clublist': { published: '2026-12-18', updated: '2026-12-19' },
    'creativegan': { published: '2026-12-18', updated: '2026-12-19' },
    'cube-runner': { published: '2026-12-18', updated: '2026-12-19' },
    'dot-hit': { published: '2026-12-18', updated: '2026-12-19' },
    'dsc-utp': { published: '2026-12-18', updated: '2026-12-18' },
    'gancreate': { published: '2026-12-18', updated: '2026-12-19' },
    'gray-task-bench': { published: '2026-12-26', updated: '2026-12-26' },
    'hazwan-dental': { published: '2026-12-18', updated: '2026-12-19' },
    'humaine': { published: '2026-12-20', updated: '2026-12-20' },
    'ioasis': { published: '2026-12-18', updated: '2026-12-18' },
    'istaid': { published: '2026-12-18', updated: '2026-12-19' },
    'jomjelas': { published: '2026-12-18', updated: '2026-12-20' },
    'legacy-brand': { published: '2026-12-18', updated: '2026-12-19' },
    'merchant-portal': { published: '2026-12-18', updated: '2026-12-19' },
    'myresearchguide': { published: '2026-12-20', updated: '2026-12-20' },
    'openngo': { published: '2026-12-18', updated: '2026-12-19' },
    'oppo': { published: '2026-12-20', updated: '2026-12-20' },
    'photosketch': { published: '2026-12-18', updated: '2026-12-19' },
    'pocketofpink': { published: '2026-12-18', updated: '2026-12-22' },
    'quote-generator': { published: '2026-12-18', updated: '2026-12-19' },
    'rangkai': { published: '2026-12-18', updated: '2026-12-20' },
    'robocon': { published: '2026-12-18', updated: '2026-12-19' },
    'text2art': { published: '2026-12-18', updated: '2026-12-19' },
    'titiklab': { published: '2026-12-18', updated: '2026-12-22' },
    'twitchtv': { published: '2026-12-18', updated: '2026-12-19' },
    'uncover-the-offer': { published: '2026-12-18', updated: '2026-12-21' },
    'url-shortener': { published: '2026-12-18', updated: '2026-12-19' },
    'voicenglish': { published: '2026-12-18', updated: '2026-12-19' },
};

/** "December 2026" from "2026-12-20". */
export function monthYear(iso: string): string {
    return new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' });
}

export function caseStudySchema(entry: CollectionEntry<'case-studies'>, url: string, image: string) {
    const d = entry.data;
    const dates = caseStudyDates[entry.slug];
    const site = d.links.find((l) => l.href.startsWith('http'));
    const ent = ENTITIES[entry.slug];
    return {
        '@context': 'https://schema.org',
        '@type': 'Article',
        '@id': `${url}#article`,
        headline: `${d.name}: ${d.title}`,
        description: d.tagline,
        url,
        mainEntityOfPage: url,
        image: [image],
        inLanguage: 'en',
        ...(dates && { datePublished: dates.published, dateModified: dates.updated }),
        author: PERSON,
        publisher: { '@id': PERSON['@id'] },
        about: ent?.about ?? { '@type': 'CreativeWork', name: d.name, ...(site && { url: site.href }) },
        ...(ent?.mentions && { mentions: ent.mentions }),
        ...(d.labels.length > 0 && { keywords: d.labels.join(', ') }),
    };
}
