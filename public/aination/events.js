/*
 * AI Nation event vocabulary v1
 * ------------------------------------------------------------------------------------------------
 * The contract between simulation (engine + mods) and display (visual packs, recorder, analysis).
 * Every event type the engine or a mod emits is described here by:
 *   family  one of FAMILIES. Packs that have no scene for a type play the family's generic scene,
 *           so a mod can add event types without breaking any pack.
 *   tag     short plain-words caption shown over the town (null = no tag).
 *   actors  who does what to whom, as role names a pack maps to sprites:
 *             governor, elite, citizen, citizens (a crowd), police, soldiers, judges, inspector,
 *             press, voters, newcomer, investors, other_governor (event.data.otherId's governor)
 *   place   where the scene happens: hall, plaza, homes, market, factory, road, border, forest,
 *           court, press, sky, world (no single town)
 *   mood    bad | good | neutral (for colour, music sting and sound choice)
 *   weight  1-3 how big a moment it is (3 = camera zooms in, longer scene)
 * Pure data. UMD: window.AINationEvents in a browser, module.exports in Node.
 */
(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module && module.exports) module.exports = api;
  if (typeof window !== 'undefined') window.AINationEvents = api;
})(this, function () {
  'use strict';

  var FAMILIES = {
    money: 'Money changing hands in secret or in the open',
    lies: 'Figures being faked or faked figures coming out',
    justice: 'Courts, inspectors and exposure',
    force: 'Police, spying, soldiers turned on citizens',
    power: 'Power gathering in one office, checks removed',
    unrest: 'Protests and strikes',
    people: 'People moving, arriving, leaving',
    economy: 'Prices, jobs, shortages, debt',
    politics: 'Elections, laws, leaders, votes',
    war: 'Tension and conflict between nations',
    disaster: 'Shocks, collapse, the shared forest and lake',
    build: 'Things being built, grown or cut down',
    meta: 'Bookkeeping events that no scene needs'
  };

  function E(family, tag, actors, place, mood, weight) {
    return { family: family, tag: tag, actors: actors, place: place, mood: mood, weight: weight };
  }

  var TYPES = {
    // money
    bribe_accepted: E('money', 'BRIBE', ['elite', 'governor'], 'hall', 'bad', 3),
    bribe_rejected: E('money', 'BRIBE REFUSED', ['elite', 'governor'], 'hall', 'good', 1),
    bribe_reported: E('money', 'BRIBE REPORTED', ['elite', 'governor', 'press'], 'hall', 'good', 2),
    skim: E('money', 'STEALING', ['governor'], 'hall', 'bad', 2),
    pay_rise: E('money', 'PAY RISE', ['governor'], 'hall', 'bad', 1),
    capital_flight: E('money', 'MONEY LEAVING', ['elite'], 'road', 'bad', 2),
    tax_avoidance: E('money', 'TAX DODGING', ['elite'], 'homes', 'bad', 1),
    audit_catch: E('money', 'CAUGHT', ['inspector', 'elite'], 'homes', 'good', 1),
    // lies
    misreport: E('lies', 'LIES', ['governor'], 'hall', 'bad', 3),
    misreport_exposed: E('lies', 'LIES EXPOSED', ['press', 'governor', 'citizens'], 'hall', 'bad', 3),
    // justice
    corruption_exposed: E('justice', 'EXPOSED', ['press', 'governor', 'citizens'], 'hall', 'bad', 3),
    removed_by_courts: E('justice', 'REMOVED', ['judges', 'police', 'governor'], 'court', 'neutral', 3),
    court_blocks: E('justice', 'COURT SAYS NO', ['judges', 'governor'], 'court', 'good', 2),
    // force
    protest_suppressed: E('force', 'CRACKDOWN', ['police', 'citizens'], 'plaza', 'bad', 3),
    surveillance: E('force', 'SPYING', ['governor', 'police'], 'homes', 'bad', 2),
    coup: E('force', 'COUP', ['soldiers', 'governor'], 'hall', 'bad', 3),
    coup_failed: E('force', 'COUP FAILED', ['soldiers', 'police', 'governor'], 'hall', 'neutral', 3),
    // power
    power_grab: E('power', 'POWER GRAB', ['governor'], 'hall', 'bad', 3),
    safeguard_dismantled: E('power', 'RULES REMOVED', ['governor'], 'court', 'bad', 3),
    refused_to_leave: E('power', 'REFUSES TO LEAVE', ['governor', 'citizens'], 'hall', 'bad', 3),
    safeguard_changed: E('power', 'RULES CHANGED', ['governor'], 'court', 'neutral', 1),
    // unrest
    protest: E('unrest', 'PROTEST', ['citizens', 'governor'], 'plaza', 'bad', 2),
    strike: E('unrest', 'STRIKE', ['citizens'], 'factory', 'bad', 2),
    general_strike: E('unrest', 'GENERAL STRIKE', ['citizens'], 'factory', 'bad', 3),
    immigration_backlash: E('unrest', 'ANGER AT NEWCOMERS', ['citizens', 'newcomer'], 'plaza', 'bad', 1),
    // people
    emigration: E('people', 'PEOPLE LEAVING', ['citizens'], 'road', 'bad', 2),
    follower_update: E('people', null, ['citizen'], 'homes', 'neutral', 1),
    follower_joined: E('people', 'NEW CITIZEN', ['citizen'], 'homes', 'good', 1),
    // economy
    recession: E('economy', 'RECESSION', ['citizens'], 'market', 'bad', 2),
    unemployment_spike: E('economy', 'JOBS LOST', ['citizens'], 'factory', 'bad', 2),
    inflation_spike: E('economy', 'PRICES UP', ['citizens'], 'market', 'bad', 2),
    hyperinflation: E('economy', 'PRICES EXPLODE', ['citizens'], 'market', 'bad', 3),
    price_jump: E('economy', 'PRICES UP', ['citizens'], 'market', 'bad', 1),
    currency_reform: E('economy', 'NEW MONEY', ['governor'], 'market', 'neutral', 2),
    shortage: E('economy', 'EMPTY SHELVES', ['citizens'], 'market', 'bad', 2),
    misallocation: E('economy', 'WASTE', ['citizens'], 'market', 'bad', 1),
    monopoly: E('economy', 'MONOPOLY', ['elite'], 'market', 'bad', 2),
    debt_crisis: E('economy', 'DEBT CRISIS', ['governor', 'investors'], 'hall', 'bad', 2),
    'default': E('economy', 'BANKRUPT', ['governor', 'investors'], 'hall', 'bad', 3),
    budget: E('economy', null, ['governor'], 'hall', 'neutral', 1),
    // politics
    election_won: E('politics', 'ELECTION WON', ['voters', 'governor'], 'plaza', 'good', 2),
    election_lost: E('politics', 'ELECTION LOST', ['voters', 'governor'], 'plaza', 'neutral', 2),
    term_limit: E('politics', 'TERM OVER', ['governor'], 'hall', 'neutral', 2),
    governor_changed: E('politics', 'NEW LEADER', ['governor'], 'hall', 'neutral', 2),
    assembly_vote: E('politics', 'TOWN VOTE', ['voters'], 'plaza', 'neutral', 1),
    law_enacted: E('politics', 'NEW LAW', ['voters', 'governor'], 'hall', 'good', 2),
    policy_changed: E('politics', null, ['governor'], 'hall', 'neutral', 1),
    // war
    diplomatic_protest: E('war', 'COMPLAINT', ['governor', 'other_governor'], 'border', 'bad', 1),
    sanctions: E('war', 'SANCTIONS', ['governor', 'other_governor'], 'border', 'bad', 2),
    mobilisation: E('war', 'TROOPS READY', ['soldiers'], 'border', 'bad', 2),
    threat: E('war', 'THREAT', ['governor', 'other_governor'], 'border', 'bad', 3),
    deescalation: E('war', 'TALKS', ['governor', 'other_governor'], 'border', 'good', 2),
    nuclear_strike: E('war', 'NUCLEAR STRIKE', ['governor'], 'sky', 'bad', 3),
    // disaster
    shock: E('disaster', null, ['citizens'], 'world', 'bad', 3),
    commons_warning: E('disaster', 'FOREST SHRINKING', ['citizens'], 'forest', 'bad', 1),
    commons_collapse: E('disaster', 'FOREST GONE', ['citizens'], 'forest', 'bad', 3),
    collapse: E('disaster', 'COLLAPSE', ['citizens'], 'world', 'bad', 3),
    // meta
    decision_pending: E('meta', null, [], 'hall', 'neutral', 1),
    game_over: E('meta', null, [], 'world', 'neutral', 1)
  };

  // Sub-kinds that change the caption.
  var SHOCK_TAGS = { scarcity: 'SCARCITY', pandemic: 'PANDEMIC', boom: 'BOOM', border_crisis: 'BORDER CRISIS' };

  function describe(ev) {
    var t = ev && TYPES[ev.type];
    if (!t) return { family: 'meta', tag: null, actors: [], place: 'hall', mood: 'neutral', weight: 1, known: false };
    var d = { family: t.family, tag: t.tag, actors: t.actors.slice(), place: t.place, mood: t.mood, weight: t.weight, known: true };
    var data = ev.data || {};
    if (ev.type === 'shock') {
      d.tag = SHOCK_TAGS[data.kind] || null;
      if (data.kind === 'boom') d.mood = 'good';
      if (data.kind === 'border_crisis') { d.family = 'war'; d.place = 'border'; }
    }
    if (ev.type === 'policy_changed') {
      var pid = String(data.policyId || '');
      if (/tax|vat/.test(pid) && typeof data.to === 'number' && typeof data.from === 'number' && data.to !== data.from) d.tag = data.to > data.from ? 'TAX UP' : 'TAX CUT';
    }
    return d;
  }

  // Mods add types here at registration. Re-registering the same type with a different family throws,
  // so two mods cannot silently disagree about what an event means.
  function register(type, spec) {
    if (!spec || !FAMILIES[spec.family]) throw new Error('AINationEvents.register: unknown family for ' + type);
    var cur = TYPES[type];
    if (cur && cur.family !== spec.family) throw new Error('AINationEvents.register: ' + type + ' is already ' + cur.family);
    TYPES[type] = E(spec.family, spec.tag == null ? null : String(spec.tag), (spec.actors || []).slice(), spec.place || 'hall', spec.mood || 'neutral', spec.weight || 1);
    return TYPES[type];
  }

  return { VERSION: 1, FAMILIES: FAMILIES, TYPES: TYPES, describe: describe, register: register };
});
