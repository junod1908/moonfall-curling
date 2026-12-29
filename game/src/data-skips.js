import { rinks } from './data-rinks.js'
export const skips = [
  ['Nova Reid', 0.32, 0.27, 0.34, 'draw', '#40baff', 0],
  ['Lio Chen', 0.39, 0.39, 0.42, 'guard', '#36dbcf', 3],
  ['Mae Vega', 0.44, 0.63, 0.37, 'takeout', '#ae98ff', 1],
  ['Oren Park', 0.49, 0.34, 0.58, 'freeze', '#65cdfa', 2],
  ['Aya Holt', 0.54, 0.52, 0.53, 'guard', '#62eab1', 4],
  ['Pax Snow', 0.59, 0.75, 0.46, 'takeout', '#ffce51', 5],
  ['Mira Bell', 0.65, 0.46, 0.69, 'draw', '#78bcff', 2],
  ['Ren Okafor', 0.71, 0.56, 0.73, 'freeze', '#d6a1ff', 0],
  ['Tess Ray', 0.76, 0.72, 0.68, 'guard', '#4bdfef', 4],
  ['Niko Cruz', 0.82, 0.85, 0.79, 'takeout', '#7dc1ff', 1],
  ['Sora Lin', 0.87, 0.58, 0.88, 'draw', '#90ebb7', 3],
  ['Iris Vale', 0.93, 0.69, 0.97, 'freeze', '#56d5ff', 5],
].map(([name, accuracy, aggression, sweep, preferred, color, home]) => ({
  name,
  accuracy,
  aggression,
  sweep,
  preferred,
  color,
  home,
  homeRink: rinks[home].name,
}))
