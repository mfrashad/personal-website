# Domain migration: www.mfrashad.com → rashadventure.com

Status: **not started.** Main domain stays `www.mfrashad.com` until the job hunt is over (decided 20 Dec 2026).
Planned target: bare `rashadventure.com` (no www).

Do the whole switch in one go. Half-done switches (canonical on one domain, sitemap on another) confuse Google.

## Current domain setup (Vercel project `personal-website`)

DNS: mfrashad.com and rashadcodes.com at Namecheap; rashadventure.com registered and DNS at Cloudflare (bought Nov 2026).

| Domain | Now | After the switch |
|---|---|---|
| www.mfrashad.com | serves the site | 308 → rashadventure.com (keep forever: CVs, referee letters and old links use it) |
| mfrashad.com | 308 → www.mfrashad.com | 308 → rashadventure.com |
| rashadventure.com | **307** → www.mfrashad.com (temporary on purpose, so browsers don't cache it) | serves the site |
| www.rashadventure.com | 307 → www.mfrashad.com | 308 → rashadventure.com |
| rashadcodes.com, www.rashadcodes.com | 308 → www.mfrashad.com | 308 → rashadventure.com |
| personal-website-phi-ten-10.vercel.app | 308 → www.mfrashad.com | 308 → rashadventure.com |

Vercel only lets a domain redirect to a domain that isn't itself redirecting. Order: first remove the redirect on
rashadventure.com, then point everything else at it. Vercel keeps the path (`/speaking` → `/speaking`).

**Email:** `contact@mfrashad.com` (src/utils/email.ts) needs mfrashad.com's MX records. Keep the domain and its DNS.

## This repo

Find everything: `git grep -n "mfrashad\.com" -- . ':!package-lock.json'` (~106 hits on 20 Dec 2026).

Must change:
- `astro.config.mjs` → `site:` (drives canonicals and the sitemap)
- `src/layouts/Layout.astro` → Person JSON-LD: `@id` (`https://www.mfrashad.com/#person`), `url`, `image`; add
  `https://www.mfrashad.com` to `sameAs`
- `src/pages/about.astro`, `src/pages/verify.astro` → ProfilePage JSON-LD (`#person` @id)
- `src/pages/sitemap-extra.xml.ts`, `public/robots.txt` (Sitemap lines, llms.txt and verify URLs)
- `scripts/indexnow.mjs` (`SITE` default) and keep `public/9232525a45d7915d236ddb600bb09ba0.txt` (IndexNow key file)
- `CNAME`, `.env.example` + Vercel env `PUBLIC_SITE_URL`, `PUBLIC_WEBMENTION_IO_DOMAIN` (+ re-register on webmention.io)
- `src/pages/api/refs/seen.ts` (ntfy click URL), `src/layouts/CaseStudyLayout.astro`, `GardenLayout.astro`,
  `blog/[slug].astro`, `speaking*.astro`, `resources/[category].astro`, `hobbies.astro`, `ContactLinksSection.astro`
- `src/data/claims-markdown.ts`, `src/data/refs/*.ts` (links in the referee pages)
- Docs: README.md, AGENTS.md, DEPLOYMENT.md

Leave as is: `public/refs/docs/*.pdf`, `public/talks/**`, `public/speaking-slides/**` (already handed out; redirects cover them).

## Other sites that link here

Each has a `/people/rashad` page with Person JSON-LD (`@id` `https://www.mfrashad.com/#person`) and links to
www.mfrashad.com. Change the links, `url`, `@id`, `sameAs` and `image`. The @id must match the main site's new @id.

| Site | Repo | Files | Page linked on the site? |
|---|---|---|---|
| buildforpublic.com | buildforpublic/buildforpublic | app/people/rashad/page.tsx, lib/outreachTemplates.ts | yes (founder card on /about, rendered client-side) |
| openngo.my | mfrashad/OpenNGO | web/src/app/people/rashad/page.tsx | yes (footer) |
| clublist.my | mfrashad/touchgrass-directory | src/app/people/rashad/page.tsx | yes (footer) |
| bookshelf.buildforpublic.com | buildforpublic/bookshelf | src/app/people/rashad/page.tsx, src/app/layout.tsx (rel=author), src/app/page.tsx, src/app/impact/page.tsx, README.md | no (sitemap only) |
| pocketofpink.com | buildforpublic/pocketofpink | public/people/rashad/index.html | no (sitemap only) |
| titiklab.org | buildforpublic/titiklab | app/people/rashad/page.tsx | no (sitemap only) |
| jomjelas.com | buildforpublic/jomjelas | src/app/[locale]/people/rashad/page.tsx (en + bm) | yes (bottom footer); domain needs a manual promote in Vercel |
| voice-nglish.com | buildforpublic/voicenglish | people/rashad page (en + id) | yes (bottom footer) |
| humaine-movement.com | buildforpublic/humaine | src/app/people/rashad/page.tsx, founding-members card | yes (his Founding Members card); no Git integration, deploy with `vercel deploy --prod` |

Every site except buildforpublic.com also has a `/build-for-public` page whose Organization JSON-LD names the founder by the `#person` @id, and an `/llms.txt` that links to www.mfrashad.com. Each profile also ends with a case-study card linking to www.mfrashad.com/projects/<slug> (image from /case-studies/<slug>/thumb.webp). Update all three.

Clone fresh from GitHub to edit. Local copies in ~/Desktop/code often have uncommitted work or stale remotes.

## Outside the code

- Google Search Console: add `rashadventure.com` as a property, then run **Change of address** from the old property.
  Submit `sitemap-index.xml` and `sitemap-extra.xml` on the new domain.
- Bing Webmaster Tools: Site Move tool, and resubmit the sitemaps. Then run `node scripts/indexnow.mjs`.
- GA4 (property 338537636): update the web stream URL. PostHog: update any `$host` filters (project 373861 is shared
  with other sites).
- Profile links: LinkedIn website, GitHub profile + README, Google Scholar homepage, X, Instagram and TikTok bio links,
  Medium, Cleve profile, speaker bios on event sites, CV (`cv/master.yaml` → /update-cv), email signature.
- Keep paying for mfrashad.com for good: old links, CVs and referee letters point to it.

## After the switch

- `curl -sI https://www.mfrashad.com/speaking` → 308 to `https://rashadventure.com/speaking`
- Canonical, og:url and JSON-LD on the new domain show rashadventure.com
- Search the old domain on Google and Bing (`site:mfrashad.com`) every few weeks until the results move over.
