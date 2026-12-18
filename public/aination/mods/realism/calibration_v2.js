/*
 * Realism mod: calibration_v2 (v2 envs)
 * ------------------------------------------------------------------------------------------------
 * Brings the economy closer to the stylised facts in docs/paper/VALIDATION_TARGETS.md. Off in every
 * v1 env, so v1 runs stay byte-identical. The switches live in engine.js economyPhase (search for
 * `K.`); this file holds the parameters, the starting wealth and each person's thrift.
 *
 *   V11 planned economies: little open unemployment, hidden slack. State firms keep surplus workers
 *       (labour hoarding: `hoarding` of the would-be jobless in a fully planned, state-owned economy
 *       stay employed at `hoard_productivity` of normal output, paid up to `hoard_pay` of mean pay by
 *       the treasury, the soft budget constraint). Secure jobs on fixed pay make slacking more
 *       attractive ("they pretend to pay us, we pretend to work").
 *   V12 co-ops cut pay before jobs: `coop_job_security` of the cyclical part of unemployment is
 *       absorbed by lower pay in co-op firms.
 *   V1  pay scales under planning compress less (`wage_compression`), and planned allocation follows
 *       pay and rank (`ration_by_pay`, `privilege`: special shops, better flats), not need alone.
 *   V3  wealth: unequal start (most workers own almost nothing, a heavy tail among the richest),
 *       savings that differ person to person (`thrift`), the rich spend less of their wealth.
 *   V4  withholding at source: wages are reported by the employer, so hiding only works on
 *       self-reported income (profits, interest) plus `wage_leak` of wages (Kleven et al. 2011:
 *       <1% evasion on third-party-reported income vs ~17% self-reported).
 *   V10 price caps are set below the market-clearing price (`cap_bite`), so they bind and shelves
 *       empty. With the officials mod, black-market sales and plan fraud add to it, so the state-run
 *       shortage is chronic without a fitted term (`plan_shortage`, default 0, is a knob for
 *       sensitivity runs: extra shortage in a fully planned economy).
 *   Planned allocation: goods that go astray because of overstated needs are measured directly
 *       (half the distance between reported and true need shares), not as 0.2 x the share who
 *       overstate: if everyone overstates by the same factor, nothing goes to the wrong home.
 */
(function (root, factory) {
  var A = typeof module === 'object' && module && module.exports ? require('../../engine.js') : root.AINation;
  var def = factory(A);
  if (typeof module === 'object' && module && module.exports) module.exports = def;
})(typeof window !== 'undefined' ? window : this, function (A) {
  'use strict';
  function thrift(L, W) { var u = L.rng(W); return L.r4(u * u); }   // most people save little, a few save a lot
  var def = {
    id: 'calibration_v2', version: '1.0.0', name: 'Calibrated economy (v2)',
    about: 'A more realistic economy: state firms keep surplus workers, wages are reported by employers, price caps bind, wealth is far more unequal than income.',
    switches: ['economy (jobs, pay scales, withholding, savings, planned allocation, price caps, shortage)'],
    params: {
      hoarding: { default: 0.97, min: 0, max: 1, about: 'Share of would-be jobless that fully planned state firms keep on.' },
      hoard_productivity: { default: 0.35, min: 0, max: 1, about: 'Output of a hoarded worker, compared with a normal one.' },
      hoard_pay: { default: 0.85, min: 0, max: 1.5, about: 'Hoarded workers are paid up to this share of mean pay; the treasury covers the gap.' },
      coop_job_security: { default: 0.8, min: 0, max: 1, about: 'Share of cyclical job losses co-ops absorb by cutting pay instead.' },
      wage_compression: { default: 0.2, min: 0, max: 0.5, about: 'How far planning pulls pay toward the mean (v1: 0.5).' },
      ration_by_pay: { default: 0.85, min: 0, max: 2, about: 'Planned goods follow pay to this power (0 = by need alone).' },
      privilege: { default: 0.3, min: 0, max: 3, about: 'Extra share of planned goods for the richest (owners get 40% of it).' },
      wage_leak: { default: 0.01, min: 0, max: 0.5, about: 'Share of wages that can still be hidden despite withholding.' },
      worker_mpc: { default: 0.97, min: 0.5, max: 1, about: 'Share of income a worker with no thrift spends (thrift lowers it by up to 0.14).' },
      owner_mpc: { default: 0.72, min: 0.3, max: 1, about: 'Share of income an owner with no thrift spends (thrift lowers it by up to 0.2).' },
      rich_dissave: { default: 0.016, min: 0, max: 0.05, about: 'Share of their wealth owners and the richest spend each round (workers 0.03).' },
      cap_bite: { default: 0.08, min: 0, max: 0.5, about: 'Price caps sit at least this far below the market-clearing price.' },
      plan_shortage: { default: 0.0, min: 0, max: 0.5, about: 'Chronic shortage added in a fully planned economy.' },
      worker_wealth: { default: 4, min: 0, max: 20, about: 'Top of the starting savings of a worker (most start near zero).' },
      elite_tail: { default: 400, min: 0, max: 2000, about: 'Size of the heavy tail of the richest people\'s starting wealth.' }
    },
    hooks: {
      // reshape starting wealth and draw each person's thrift, before the burn-in
      init: function (W, n0, p, L) {
        W.state.nations.forEach(function (n) {
          n.citizens.forEach(function (c) {
            var u = L.rng(W);
            if (c.cls === 'worker') c.wealth = p.worker_wealth * u * u * u;
            else if (c.cls === 'owner') c.wealth = 8 + 30 * u * u;
            else c.wealth = 40 + p.elite_tail * u * u * u;
            if (c.thrift == null) c.thrift = thrift(L, W);
          });
        });
      },
      // newcomers (births, arrivals, players' citizens) get a thrift too
      finalizeNation: function (W, n, p, L) {
        if (!n.alive) return;
        for (var i = 0; i < n.citizens.length; i++) if (n.citizens[i].thrift == null) n.citizens[i].thrift = thrift(L, W);
      }
    }
  };
  A.registerMod(def);
  return def;
});
