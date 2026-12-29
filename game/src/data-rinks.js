// Lunar venues and the gravity ladder: one named gravity event per end.
export const gravity = [1, 0.84, 0.68, 0.52, 0.4, 0.28, 0.21, 0.16]
export const gravityEvents = [
  ['Earthweight', 'Home gravity. Draw weight is honest; set guards early.'],
  ['First Lightening', 'Carry grows: shave weight, guards run longer.'],
  ['Long Slide', 'Same speed carries half again. Aim wider of the button.'],
  ['Half-G Drift', 'Curl wakes late. Sweep late to steer, not early.'],
  ['Regolith Rise', 'Dust hangs, brush heat matters. Short, timed sweeping.'],
  ['Feather Line', 'Guards float long. Feather weight; freeze beats force.'],
  ['Near-Silent Ice', 'A whisper reaches the house. Dial weight right down.'],
  ['Featherfall', '0.16g: tiny weight, huge curl. Sweep side steers the finish.'],
].map(([name, note], i) => ({ name, note, g: gravity[i] }))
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
].map(([name, pebble, curl, tint, dust, feature, character]) => ({
  name, pebble, curl, tint, dust, feature, character,
}))
export function ice(end, index = 0) {
  const step = Math.min(Math.max(end, 1), 8) - 1
  return { ...rinks[index], g: gravity[step], event: gravityEvents[step] }
}
// Same launch speed carries 1/g times as far; curl grows as g falls.
export const carryFactor = (g) => 1 / g
export const curlBoost = (g) => Math.round((g ** -0.34 - 1) * 100)
export function seeded(seed) {
  return () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
}
