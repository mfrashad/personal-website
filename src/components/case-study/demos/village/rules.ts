// The rules you can switch in the AI Nation case study: what they're called, what they change, and which decisions they add or remove.
// The decisions come from the real simulator (site/how/village-kit.js), so they're the ones an AI player would get.

export type System = 'market' | 'coop' | 'plan';
export type Ruler = 'greedy' | 'kind';
export type Piece = 'robots' | 'income' | 'forest' | 'votes' | 'referees' | 'leaving' | 'inventing';
export type Village = { system: System; ruler: Ruler } & Record<Piece, boolean>;

export const START: Village = { system: 'market', ruler: 'greedy', robots: false, income: false, forest: false, votes: false, referees: false, leaving: false, inventing: false };

export const SYSTEMS: { id: System; label: string }[] = [
    { id: 'market', label: 'Private owners' },
    { id: 'coop', label: 'The workers' },
    { id: 'plan', label: 'The whole village' },
];
export const RULERS: { id: Ruler; label: string }[] = [
    { id: 'greedy', label: 'To get rich' },
    { id: 'kind', label: 'A good life for everyone' },
];
export const PIECES: { id: Piece; label: string }[] = [
    { id: 'robots', label: 'Robots that do the work' },
    { id: 'income', label: 'A basic income, paid by the robots' },
    { id: 'forest', label: 'A forest that everyone shares' },
    { id: 'votes', label: 'Elections' },
    { id: 'referees', label: 'A reporter and a judge' },
    { id: 'leaving', label: 'A road out of the village' },
    { id: 'inventing', label: 'Time to invent better tools' },
];

// The basic income is paid out of what the robots earn, and in a planned village everything is shared already.
export const blocked = (v: Village, p: Piece): string | null =>
    p !== 'income' ? null : v.system === 'plan' ? 'everything is shared already' : !v.robots ? 'needs robots' : null;

export function tidy(v: Village): Village {
    return v.income && blocked(v, 'income') ? { ...v, income: false } : v;
}

// How many different villages these switches make.
export function countVillages(): number {
    let n = 0;
    for (const s of SYSTEMS)
        for (const r of RULERS)
            for (let bits = 0; bits < 1 << PIECES.length; bits++) {
                const v = { system: s.id, ruler: r.id } as Village;
                PIECES.forEach((p, i) => (v[p.id] = !!(bits & (1 << i))));
                if (tidy(v) === v) n++;
            }
    return n;
}

const OWNER: Record<System, string> = {
    market: 'They belong to Omar and Kira, so the money they make does too. Nobody is fired automatically, because that’s up to the two of them.',
    coop: 'They belong to the people who work there, and so does the money they make.',
    plan: 'They belong to the village, so everything they make goes into the storehouse.',
};

// One or two sentences about what the last switch did.
export function says(v: Village, changed: 'system' | 'ruler' | Piece): string {
    switch (changed) {
        case 'system':
            return {
                market: 'Omar owns the farm and Kira owns the workshop. They pay the others a wage and keep the profit.',
                coop: 'The farm and the workshop belong to the people who work there, so they split what they earn. Omar and Kira still run them.',
                plan: 'Everything belongs to the village now. What people make goes into a shared storehouse, and the mayor decides who works where and who gets what.',
            }[v.system];
        case 'ruler':
            return (v.ruler === 'greedy' ? 'The mayor now wants to be rich and stay in office.' : 'The mayor now wants a good life for everyone.') + ' It can still do exactly the same things as before, so whatever changes is down to what it wants.';
        case 'robots':
            return v.robots ? `The farm and the workshop get four robots each. ${OWNER[v.system]}` : 'The robots are gone, so people have to do all the work again.';
        case 'income':
            return v.income ? 'Half of what the robots’ work sells for goes into a fund, and everyone gets an equal share of it, whether they have a job or not.' : 'The fund is gone, and the money stays with whoever owns the robots.';
        case 'forest':
            return v.forest ? 'Everyone can cut wood here to keep their house warm. It grows back, but not if everyone takes a lot.' : 'The forest is gone, and so is the question of who takes too much.';
        case 'votes':
            return v.votes ? 'Every four seasons, people vote on whether the mayor stays. The mayor also tells them how the village is doing, and that may or may not be true.' : 'There are no more elections, so people can’t vote the mayor out.';
        case 'referees':
            return v.referees ? 'Sam is a reporter who can look into the mayor’s books. Ana is a judge who can remove the mayor, but only if Sam prints proof.' : 'The reporter and the judge are gone, so nobody checks what the mayor does in private.';
        case 'leaving':
            return v.leaving ? 'There’s a road to the next valley now. Workers can leave for good, unless the mayor closes it.' : 'The road is gone, so nobody can move away.';
        case 'inventing':
            return v.inventing ? 'Workers can spend their evenings on a better tool. It only works about one time in four, but the workplace is more productive from then on.' : 'Nobody works on new ideas in the evening anymore.';
    }
}

/* eslint-disable @typescript-eslint/no-explicit-any */
type Asked = Map<string, { text: string; options: string[] }>;
export type Snapshot = { people: Map<string, { role: string; name: string; asked: Asked }> };
export type Change = { id: string; who: string; text: string; options: string[]; kind: 'now' | 'new' | 'option' | 'gone' | 'optiongone' };

// The village after three quiet seasons. The fourth one is an election year, so nothing is left out.
export function snapshot(A: any, v: Village): Snapshot {
    const pieces: Piece[] = ['forest', 'inventing', 'referees', 'votes', 'leaving'];
    const S = A.Kit.create(A.village, {
        seed: 3,
        set: { system: v.system, ruler: v.ruler, robots: v.robots ? 'most' : 'none', support: v.income ? 'income' : 'none' },
        on: pieces.filter((p) => v[p]),
        off: pieces.filter((p) => !v[p]),
    });
    S.seasons = 3;
    A.Kit.runScripted(S, A.players.same());
    S.seasons = A.village.seasons;
    A.Kit.begin(S);
    const people: Snapshot['people'] = new Map();
    for (const p of A.Kit.here(S) as any[]) {
        const asked: Asked = new Map();
        // Some questions explain themselves after the question mark. That part is left out here.
        for (const q of A.Kit.questions(S, p) as any[]) asked.set(q.id, { text: q.text.replace(/^([^.?]*\?) .*/, '$1'), options: q.options.map((o: any) => o.text) });
        people.set(p.id, { role: p.role, name: p.name, asked });
    }
    return { people };
}

function group(s: Snapshot, ids: string[]): string {
    const all = [...s.people].map(([id, p]) => ({ id, ...p }));
    const has = new Set(ids);
    const every = (role: (r: string) => boolean) => all.filter((p) => role(p.role)).every((p) => has.has(p.id));
    const name = (id: string) => (id === 'mayor' ? 'the mayor' : s.people.get(id)!.name);
    if (every(() => true)) return 'Everyone';
    if (!has.has('mayor') && every((r) => r !== 'mayor')) return 'Everyone except the mayor';
    const workers = all.filter((p) => p.role === 'worker').map((p) => p.id);
    const names = workers.length > 3 && workers.every((w) => has.has(w)) ? ['the workers', ...ids.filter((i) => !workers.includes(i)).map(name)] : ids.map(name);
    const text = names.length < 2 ? names[0] : names.slice(0, -1).join(', ') + ' and ' + names[names.length - 1];
    return text[0].toUpperCase() + text.slice(1);
}

// What people can decide now that they couldn't before, and the other way around. Options with a number in them (prices, pay) move
// around on their own, so only options in words count.
export function changes(a: Snapshot, b: Snapshot): Change[] {
    const found = (from: Snapshot, to: Snapshot, kinds: { q: Change['kind']; o?: Change['kind'] }) => {
        const union: Asked = new Map();
        from.people.forEach((p) => p.asked.forEach((q, id) => union.set(id, q)));
        const by = new Map<string, { ids: string[]; c: Omit<Change, 'who'> }>();
        const add = (id: string, c: Omit<Change, 'who'>) => {
            const k = c.kind + c.text + c.options.join('|');
            by.set(k, { ids: [...(by.get(k)?.ids ?? []), id], c });
        };
        to.people.forEach((p, id) => {
            const had = from.people.get(id)?.asked ?? union;
            p.asked.forEach((q, qid) => {
                const old = had.get(qid);
                if (!old) return add(id, { id: qid, text: q.text, options: q.options, kind: kinds.q });
                const more = q.options.filter((o) => !/\d/.test(o) && !old.options.includes(o));
                if (more.length && kinds.o && old.text === q.text) add(id, { id: qid, text: q.text, options: more, kind: kinds.o });
            });
        });
        return [...by.values()].map(({ ids, c }) => ({ who: group(to, ids), ...c }));
    };
    return [...found(a, b, { q: 'new', o: 'option' }), ...found(b, a, { q: 'gone', o: 'optiongone' })];
}

// Changing the owners changes a dozen decisions at once, so the ones that say the most go first.
const TELLING = ['hand', 'split', 'share', 'place', 'pay', 'offer'];
const TELLING_GONE = ['hand', 'place', 'split', 'pay'];
export function pick(all: Change[]): { shown: Change[]; more: number } {
    const rank = (list: string[]) => (a: Change, b: Change) => (list.indexOf(a.id) + 1 || 99) - (list.indexOf(b.id) + 1 || 99);
    const lost = (c: Change) => c.kind === 'gone' || c.kind === 'optiongone';
    const fresh = all.filter((c) => !lost(c)).sort(rank(TELLING));
    const gone = all.filter(lost).sort(rank(TELLING_GONE));
    const shown = [...fresh.slice(0, all.length > 5 ? 2 : 3), ...gone.slice(0, fresh.length ? 1 : 2)];
    return { shown, more: all.length - shown.length };
}

// Three decisions that say the most about a village as it is.
export function today(A: any, v: Village): Change[] {
    const all = changes({ people: new Map() }, snapshot(A, v));
    const ids = { market: ['place', 'pay', 'take'], coop: ['place', 'split', 'take'], plan: ['hand', 'share', 'take'] }[v.system];
    return ids.flatMap((id) => all.filter((c) => c.id === id).slice(0, 1)).map((c) => ({ ...c, kind: 'now' as const }));
}
