// Lunar venues and the gravity ladder. Regulation 10 ends; gravity drops
// at every half-end break, 20 states from 1.00g to 0.16g. The first drop
// is the big one (1.00 -> 0.84g after stone 8) so the hook is felt inside
// the opening end, then the ladder eases geometrically to Featherfall.
export const ENDS = 10
export const gravity = [
  1, 0.84, 0.77, 0.7, 0.64, 0.58, 0.53, 0.48, 0.44, 0.4,
  0.37, 0.33, 0.3, 0.28, 0.25, 0.23, 0.21, 0.19, 0.17, 0.16,
]
// One named gravity event per end; g is the end's opening gravity.
export const gravityEvents = [
  ['Earthweight', 'Home gravity, then the first drop at the half-end break.'],
  ['First Lightening', 'Carry grows: shave weight, guards run longer.'],
  ['Long Slide', 'Same speed carries half again. Aim wider of the button.'],
  ['Half-G Drift', 'Curl wakes late. Sweep late to steer, not early.'],
  ['Regolith Rise', 'Dust hangs, brush heat matters. Short, timed sweeping.'],
  ['Feather Line', 'Guards float long. Feather weight; freeze beats force.'],
  ['Near-Silent Ice', 'A whisper reaches the house. Dial weight right down.'],
  ['Slow Comet', 'Stones hang in the air. Let the curl finish its sentence.'],
  ['Last Light', 'Nearly weightless: touch weight, huge late bend.'],
  ['Featherfall', '0.17g to 0.16g: tiny weight, huge curl. Sweep side steers.'],
].map(([name, note], i) => ({ name, note, g: gravity[i * 2] }))
// name, pebble (drag), curl, ice tint, dust level, landmark, character line
export const rinks = [
  ['Tranquility Bay', 1, 1, '#c9e5f2', 0.35, 'domes', 'Habitat domes, honest ice'],
  ['Tycho Ridge', 1.09, 1.13, '#cbd7f3', 0.55, 'ridge', 'Bright rays, grippy pebble'],
  ['Shackleton Deep', 0.92, 1.18, '#bce7ec', 0.25, 'shadow', 'Polar shadow, slick and bending'],
  ['Mare Imbrium', 0.97, 0.87, '#d3e1ec', 0.45, 'plain', 'Basalt plain, true and calm'],
  ['Copernicus Rim', 1.13, 0.94, '#ced9e6', 0.7, 'crater', 'Terraced rim, heavy drag'],
  ['Ocean of Storms', 0.88, 1.24, '#bfd9f4', 0.6, 'storm', 'Dark mare, wildest curl'],
  ['Clavius Shelf', 1.16, 0.82, '#d8e2ea', 0.95, 'shelf', 'Dust shelf, stones plough to rest'],
  ['Aristarchus Glow', 0.94, 1.31, '#c4e9e4', 0.4, 'glow', 'Glowing plateau, late bend'],
  ['Sinus Iridum', 0.95, 1.08, '#c2e2ea', 0.3, 'bay', 'Rainbow bay, glassy inlets'],
  ['Vallis Alpes', 1.06, 0.9, '#d6e4ee', 0.5, 'valley', 'Alpine valley, channelled lines'],
  ['Lacus Somniorum', 0.9, 1.2, '#bcd8f0', 0.38, 'lake', 'Lake of Dreams, slick mirror ice'],
  ['Mons Huygens', 1.18, 0.8, '#dbe4ea', 0.85, 'peak', 'Tallest peak, heavy dust drag'],
].map(([name, pebble, curl, tint, dust, feature, character]) => ({
  name, pebble, curl, tint, dust, feature, character,
}))
// half: 0 before the half-end break, 1 after it. Extra ends hold 0.16g.
export function ice(end, index = 0, half = 0) {
  const step = Math.min(Math.max(end, 1), ENDS) - 1
  const gStep = Math.min(step * 2 + (half ? 1 : 0), gravity.length - 1)
  return { ...rinks[index], g: gravity[gStep], gStep, event: gravityEvents[step] }
}
// Same launch speed carries 1/g times as far; curl grows as g falls.
export const carryFactor = (g) => 1 / g
export const curlBoost = (g) => Math.round((g ** -0.34 - 1) * 100)
export function seeded(seed) {
  return () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
}
