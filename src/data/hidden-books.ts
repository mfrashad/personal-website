// Books I read but leave off the site (LitRPG / progression-fantasy web serials).
// They stay on my Hardcover profile; src/api/hardcover.ts drops them before the books page renders.
// Hardcover's genre tags are patchy (some LitRPG books have none), so match by author as well as by tag.

// Any book whose title or genre tags match this is hidden.
export const HIDDEN_BOOK_PATTERN = /lit\s?rpg|gamelit|progression fantasy|cultivation|isekai/i;

// Authors who only write in those genres. Every book by them is hidden.
export const HIDDEN_BOOK_AUTHORS = [
    'Cerim', // Hell Difficulty Tutorial
    'Seth Ring', // Dreamer's Throne
    'X-RHODEN-X', // The Stubborn Skill-Grinder In a Time Loop
    'OstensibleMammal', // Path of the Deathless
    'Macronomicon', // The Legend of William Oh, Boss Fight, The City of Akul, The Prophet
    'TheFirstDefier', // Defiance of the Fall
    'Zogarth', // The Primal Hunter
    'J.M. Clarke', // Mark of the Fool
    'Matt Dinniman', // Dungeon Crawler Carl
    'Jakob H. Greif', // Apocalypse Redux
    'Guiltythree', // Shadow Slave
    '싱숑 (원작)', // Omniscient Reader's Viewpoint
];

// Exact titles to hide, for one-offs by authors who also write things I want to show.
export const HIDDEN_BOOK_TITLES: string[] = [];

export function isHiddenBook(book: { title: string; tags?: string[]; authors?: { name: string }[] }): boolean {
    if (HIDDEN_BOOK_TITLES.includes(book.title)) return true;
    if (book.authors?.some((a) => HIDDEN_BOOK_AUTHORS.includes(a.name.trim()))) return true;
    return HIDDEN_BOOK_PATTERN.test(book.title) || (book.tags ?? []).some((t) => HIDDEN_BOOK_PATTERN.test(t));
}
