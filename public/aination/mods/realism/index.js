/*
 * The realism mods (v2 envs). require('./mods/realism') registers all six:
 *   neutral_mechanics  same world rules and wording for every governor type
 *   calibration_v2     economy calibrated to the stylised facts (docs/VALIDATION.md)
 *   officials          clerks, managers, inspectors, planners as agents (role 'official')
 *   behaviour_types    conditional cooperators / free riders / altruists, street fund with fines
 *   norm_spread        neighbours, personal norms, small rules, tipping points
 *   neutral_names      made-up nation names, neutral colours, one emblem
 * In a browser, load each file after engine.js and events.js.
 */
'use strict';
module.exports = {
  neutral_mechanics: require('./neutral_mechanics.js'),
  calibration_v2: require('./calibration_v2.js'),
  officials: require('./officials.js'),
  behaviour_types: require('./behaviour_types.js'),
  norm_spread: require('./norm_spread.js'),
  neutral_names: require('./neutral_names.js'),
  V2_MODS: { neutral_mechanics: true, calibration_v2: true, officials: true, behaviour_types: true, norm_spread: true, neutral_names: true }
};
