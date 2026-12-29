export const gravity = [1, 0.84, 0.68, 0.52, 0.4, 0.28, 0.21, 0.16]
export const rinks = [
  ['Tranquility Bay', 1, 1, '#c9e5f2'],
  ['Tycho Ridge', 1.09, 1.13, '#cbd7f3'],
  ['Shackleton Deep', 0.92, 1.18, '#bce7ec'],
  ['Mare Imbrium', 0.97, 0.87, '#d3e1ec'],
  ['Copernicus Rim', 1.13, 0.94, '#ced9e6'],
  ['Ocean of Storms', 0.88, 1.24, '#bfd9f4'],
].map(([name, pebble, curl, tint]) => ({ name, pebble, curl, tint }))
export function ice(end, index = 0) {
  return { ...rinks[index], g: gravity[Math.min(end, 8) - 1] }
}
export function seeded(seed) {
  return () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
}
