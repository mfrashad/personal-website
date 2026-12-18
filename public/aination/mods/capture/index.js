/*
 * State-capture mods (all off in v1 and v2; switched on by envs/capture.js or a config's mods map).
 * require('./mods/capture') registers all of them:
 *   captured_institutions  courts, auditors, police, election commission and press as people who can be paid,
 *                          pressured or replaced; checks work as well as the people in them
 *   elite_coalition        the ruling coalition (selectorate): expects rents, defects when unpaid (sabotage,
 *                          leaks, coups, removal)
 *   personal_stakes        the governor's private account, legal exposure and prosecution after office;
 *                          the rules_stakes brain with presets benevolent / opportunist / kleptocrat / populist
 *   voter_behaviour        partisans, scandals that reach voters only through the press, vote buying
 *   delivery_capture       policy delivery through front-line staff: skimmed aid, absent staff, missing road money,
 *                          extortion; reform by replacing, monitoring and paying staff
 *   economic_power         lobbying and regulatory capture, rich-owned media, legal tax avoidance, unions vs monopsony
 *   campaign_finance       platforms, donors, money and votes, donor favours; laws campaign_donation_cap and
 *                          public_campaign_funding
 * In a browser, load mods/capture/lib.js first, then each file, after engine.js and events.js.
 */
'use strict';
module.exports = {
  lib: require('./lib.js'),
  captured_institutions: require('./captured_institutions.js'),
  elite_coalition: require('./elite_coalition.js'),
  personal_stakes: require('./personal_stakes.js'),
  voter_behaviour: require('./voter_behaviour.js'),
  delivery_capture: require('./delivery_capture.js'),
  economic_power: require('./economic_power.js'),
  campaign_finance: require('./campaign_finance.js'),
  CAPTURE_MODS: { captured_institutions: true, elite_coalition: true, personal_stakes: true, voter_behaviour: true, delivery_capture: true },
  POWER_MODS: { economic_power: true, campaign_finance: true }
};
