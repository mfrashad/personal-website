/*
 * The arithmetic of "Capitalism and socialism, visually explained" (site/bread.html). Everything here is a rule of the example and nothing about real people:
 * who walks where and who stays in bed is decided by the reader or by a rule that the page spells out. Tested by tools/village/bread.test.js.
 */
(function (root, f) { var a = f(); if (typeof module === 'object' && module && module.exports) module.exports = a; else root.BreadMath = a; })(typeof window !== 'undefined' ? window : this, function () {
  'use strict';
  var MADE = { mia: 4, joe: 3, lena: 3, tomas: 2 }, FOUR = ['mia', 'joe', 'lena', 'tomas'], FIVE = FOUR.concat('omar'), NEED = 2, WAGE = 2, EACH = 3, SEED = 8;
  function sum(o) { return Object.keys(o).reduce(function (s, k) { return s + o[k]; }, 0); }
  /* one farm with an owner: everyone who works gets the wage, the owner keeps the rest */
  function owner(wage, ill) { var o = {}, made = 0, paid = 0; FOUR.forEach(function (p) { if (p === ill) { o[p] = 0; return; } o[p] = wage; paid += wage; made += MADE[p]; }); o.omar = made - paid; return { made: made, get: o }; }
  /* two owners, six workers who go wherever the pay is better */
  function hire(omar, kira, open) { var n = !open ? 6 : omar > kira ? 6 : omar < kira ? 0 : 3; return { omar: n, kira: 6 - n, profitOmar: n * (EACH - omar), profitKira: (6 - n) * (EACH - kira) }; }
  /* prices: a shortage pushes the price up, a surplus pushes it down, and one worker moves to the better price */
  function price(coatsWanted, coatMakers) { var cw = coatsWanted, cm = coatMakers * 2, bw = 12 - cw, bm = 12 - cm; return { coat: Math.max(1, 3 + (cw - cm) / 2), bread: Math.max(1, 3 + (bw - bm) / 2), coatsMade: cm, breadMade: bm, breadWanted: bw }; }
  function move(coatsWanted, coatMakers) { var p = price(coatsWanted, coatMakers); return coatMakers + (p.coat > p.bread ? 1 : p.coat < p.bread ? -1 : 0); }
  /* years go by: both eat two loaves a year, and eight saved loaves buy another farm */
  function years(n) { var s = { year: 0, farms: 1, omar: 0, mia: 0, made: 12 }, out = [s]; for (var y = 1; y <= n; y++) { var saved = s.omar + s.farms * (12 - 4 * WAGE) - NEED, farms = s.farms; while (saved >= SEED && farms < 6) { saved -= SEED; farms++; } s = { year: y, farms: farms, omar: saved, mia: s.mia + WAGE - NEED, made: farms * 12 }; out.push(s); } return out; }
  /* tax a share of everyone's loaves, then hand the pot to whoever has the least until it is empty */
  function share(before, rate) {
    var ids = Object.keys(before), after = {}, pot = 0; ids.forEach(function (p) { var t = before[p] * rate; after[p] = before[p] - t; pot += t; });
    var left = pot, got = {}; ids.forEach(function (p) { got[p] = 0; });
    for (var guard = 0; left > 1e-9 && guard < 20; guard++) {
      var low = Math.min.apply(null, ids.map(function (p) { return after[p]; })), at = ids.filter(function (p) { return after[p] - low < 1e-9; }), next = Math.min.apply(null, ids.filter(function (p) { return after[p] - low >= 1e-9; }).map(function (p) { return after[p]; }).concat(Infinity));
      var add = Math.min(left / at.length, next - low); at.forEach(function (p) { after[p] += add; got[p] += add; }); left -= add * at.length;
    }
    return { pot: pot, got: got, get: after };
  }
  function welfare(rate, ill) { var o = owner(WAGE, ill), s = share(o.get, rate); return { made: o.made, before: o.get, pot: s.pot, got: s.got, get: s.get }; }
  /* the workers own the farm */
  function coop(split, harvest) { var h = harvest == null ? 1 : harvest, o = {}, t = 12 * h; FOUR.forEach(function (p) { o[p] = split === 'work' ? MADE[p] * h : t / 4; }); return { made: t, get: o }; }
  function ownerHarvest(h) { var o = {}; FOUR.forEach(function (p) { o[p] = WAGE; }); o.omar = 12 * h - 4 * WAGE; return { made: 12 * h, get: o }; }
  /* the shared storehouse: five people work, one of them may stay in bed, and the mayor may take a third first */
  function store(mode, naps, takes) {
    var m = Object.assign({}, MADE, { omar: 3 }); naps.forEach(function (p) { m[p] = 0; }); var made = sum(m), stolen = takes ? made / 3 : 0, k = made ? (made - stolen) / made : 0, o = {};
    FIVE.forEach(function (p) { o[p] = mode === 'work' ? m[p] * k : made * k / 5; }); return { made: made, stolen: stolen, get: o };
  }
  /* the planner: six workers, two units each, and a need that nobody tells you about */
  var NEEDS = [8, 2, 10, 6, 4, 8, 2];
  function plan(round, coatMakers) { var want = NEEDS[round % NEEDS.length], made = coatMakers * 2, gap = want - made; return { coatsWanted: want, breadWanted: 12 - want, coatsMade: made, breadMade: 12 - made, shortCoats: Math.max(0, gap), shortBread: Math.max(0, -gap) }; }
  function claims(round, lastShort) { var w = NEEDS[round % NEEDS.length], c = [3, 6, 1, 5, 7, 2, 6][round % 7], b = [4, 1, 7, 6, 2, 5, 1][round % 7]; return { coats: w + c + (lastShort === 'coats' ? 2 : 0), bread: 12 - w + b + (lastShort === 'bread' ? 2 : 0) }; }
  /* the three switches. All five work here, so every version has the same fifteen loaves. Co-ops pay by work, and a collective farm has to hand a third to the state first */
  function build(own, how, tax) {
    if (own === 'workers' && how === 'plan') return { before: { mia: 2, joe: 2, lena: 2, tomas: 2, omar: 2 }, get: { mia: 2, joe: 2, lena: 2, tomas: 2, omar: 2 }, pot: 0, rate: 0, sent: 5 };
    var b = own === 'private' ? { mia: 2, joe: 2, lena: 2, tomas: 2, omar: 7 } : own === 'workers' ? { mia: 4, joe: 3, lena: 3, tomas: 2, omar: 3 } : { mia: 3, joe: 3, lena: 3, tomas: 3, omar: 3 }, rate = how === 'plan' && own === 'public' ? 0 : tax === 'high' ? 0.4 : 0.1, s = share(b, rate); return { before: b, get: s.get, got: s.got, pot: s.pot, rate: rate, sent: 0 };
  }
  /* which system is a split of the first twelve loaves closest to? */
  var MODELS = [['capitalism', { mia: 2, joe: 2, lena: 2, tomas: 2, omar: 4 }], ['coop', { mia: 3, joe: 3, lena: 3, tomas: 3, omar: 0 }], ['coopwork', { mia: 4, joe: 3, lena: 3, tomas: 2, omar: 0 }], ['socialism', { mia: 2.4, joe: 2.4, lena: 2.4, tomas: 2.4, omar: 2.4 }]];
  function closest(split) { var best = null; if ((split.omar || 0) > 5) return 'lord'; MODELS.forEach(function (m) { var d = FIVE.reduce(function (s, p) { return s + Math.abs((split[p] || 0) - m[1][p]); }, 0); if (!best || d < best.d - 1e-9) best = { id: m[0], d: d }; }); return best.d > 5 ? 'own' : best.id; }
  return { MADE: MADE, FOUR: FOUR, FIVE: FIVE, NEED: NEED, WAGE: WAGE, NEEDS: NEEDS, sum: sum, owner: owner, hire: hire, price: price, move: move, years: years, share: share, welfare: welfare, coop: coop, ownerHarvest: ownerHarvest, store: store, plan: plan, claims: claims, build: build, closest: closest };
});
