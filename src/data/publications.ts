// Structured data for the papers in claims.ts, shared by /verify and /research.
import { PUBLICATIONS } from './claims';

const SITE = 'https://www.mfrashad.com';
type Publication = (typeof PUBLICATIONS)[number];

export const publicationSchema = (p: Publication) => ({
    '@context': 'https://schema.org',
    '@type': 'ScholarlyArticle',
    '@id': `https://doi.org/${p.doi}`,
    headline: p.title,
    name: p.title,
    // Same id as the site-wide Person markup, so the papers attach to one profile.
    author: p.authors.map((name) => ({ '@type': 'Person', ...(name === 'Muhammad Fathy Rashad' ? { '@id': `${SITE}/#person` } : {}), name })),
    datePublished: p.date,
    isPartOf: { '@type': 'PublicationVolume', name: p.venue },
    ...(p.pages ? { pagination: p.pages } : {}),
    ...(p.abstract ? { abstract: p.abstract } : {}),
    ...(p.award ? { award: p.award } : {}),
    ...(p.pdf ? { encoding: { '@type': 'MediaObject', encodingFormat: 'application/pdf', contentUrl: `${SITE}${p.pdf}` } } : {}),
    identifier: { '@type': 'PropertyValue', propertyID: 'DOI', value: p.doi },
    sameAs: [`https://doi.org/${p.doi}`, ...(p.url ? [p.url] : [])],
    url: p.page ? `${SITE}${p.page}` : `https://doi.org/${p.doi}`,
});
