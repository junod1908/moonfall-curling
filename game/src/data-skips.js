import { rinks } from './data-rinks.js'
// Twenty-four rival skips, each a person: epithet, temperament, a line they
// actually say at the hack, an emblem stamped on their stones, a home venue,
// and the call their temperament reaches for first.
// name, accuracy, aggression, sweep, preferred, color, home, epithet, trait, quote, emblem
export const skips = [
  ['Nova Reid', 0.44, 0.4, 0.62, 'draw', '#40baff', 0, 'The Cartographer', 'Maps every line twice', 'Draw me a map to the button.', 'ring'],
  ['Mara Voss', 0.455, 0.42, 0.5, 'guard', '#4fd8c8', 8, 'The Baywarden', 'Seals the inlet, then waits', 'Come through my bay.', 'ring'],
  ['Lio Chen', 0.47, 0.39, 0.42, 'guard', '#36dbcf', 3, 'The Locksmith', 'Guards first, questions later', 'Nothing enters without my key.', 'bar'],
  ['Mae Vega', 0.5, 0.63, 0.37, 'takeout', '#ae98ff', 1, 'The Quarrywoman', 'Hits like a dropped girder', 'That rock is coming out.', 'bolt'],
  ['Ione Kray', 0.515, 0.68, 0.44, 'takeout', '#c792ff', 9, 'The Crater Comet', 'Fast lines, loud contact', 'Catch the comet.', 'bolt'],
  ['Oren Park', 0.53, 0.34, 0.58, 'freeze', '#65cdfa', 2, 'The Glazier', 'Freezes stones glass to glass', 'Softly. Let it kiss.', 'diamond'],
  ['Aya Holt', 0.56, 0.52, 0.53, 'guard', '#62eab1', 4, 'The Shepherd', 'Herds guards into a fence', 'Stay behind the fence, little one.', 'chevron'],
  ['Nessa Quill', 0.575, 0.48, 0.66, 'draw', '#7fe3b0', 10, 'The Rille Runner', 'Threads cracks like rivers', 'Follow the rille home.', 'chevron'],
  ['Pax Snow', 0.59, 0.75, 0.46, 'takeout', '#ffce51', 5, 'The Avalanche', 'Peels first, apologises never', 'Clear the whole slope.', 'star'],
  ['Mira Bell', 0.63, 0.46, 0.69, 'draw', '#78bcff', 2, 'The Astronomer', 'Draws by starlight and patience', 'The button is just a small moon.', 'moon'],
  ['Petra Sloane', 0.645, 0.6, 0.7, 'freeze', '#ffb3d9', 11, 'The Peak Warden', 'Freezes from the high ground', 'The peak sees your line.', 'diamond'],
  ['Ren Okafor', 0.66, 0.56, 0.73, 'freeze', '#d6a1ff', 0, 'The Surgeon', 'Freezes with a scalpel touch', 'No blood. Just contact.', 'cross'],
  ['Tess Ray', 0.71, 0.72, 0.68, 'guard', '#4bdfef', 6, 'The Dustkeeper', 'Reads regolith like weather', 'The dust tells me where it stops.', 'ring'],
  ['Dax Mercer', 0.735, 0.8, 0.6, 'takeout', '#ffd166', 8, 'The Low-G Hammer', 'Hits harder as gravity leaves', 'Light ice, heavy hammer.', 'star'],
  ['Niko Cruz', 0.76, 0.85, 0.79, 'takeout', '#7dc1ff', 1, 'The Meteor', 'Arrives loud, leaves craters', 'Incoming. Duck.', 'bolt'],
  ['Sora Lin', 0.81, 0.58, 0.88, 'draw', '#90ebb7', 7, 'The Tidecaller', 'Sweeps lines straight by feel', 'Brush it home, brush it true.', 'moon'],
  ['Orin Tal', 0.83, 0.55, 0.9, 'guard', '#8be9fd', 9, 'The Valley Keeper', 'Walls the valley mouth shut', 'No road through my valley.', 'bar'],
  ['Iris Vale', 0.85, 0.69, 0.97, 'freeze', '#56d5ff', 5, 'The Frostbite', 'Freezes you out of the end', 'Cold hands, colder heart.', 'diamond'],
  ['Jun Marek', 0.89, 0.81, 0.84, 'takeout', '#ffb35c', 4, 'The Demolitionist', 'Doubles are his love language', 'Two for one, every time.', 'star'],
  ['Kellan Rho', 0.905, 0.74, 0.88, 'draw', '#a3b8ff', 10, 'The Terminator', 'Owns the line of dawn', 'I play where light ends.', 'moon'],
  ['Wren Osei', 0.92, 0.62, 0.91, 'guard', '#7df0d4', 6, 'The Night Watch', 'Never lets a lead sleep unguarded', 'I guard. You dream.', 'chevron'],
  ['Cato Lind', 0.95, 0.77, 0.93, 'draw', '#a8c8ff', 7, 'The Metronome', 'Same delivery, every gravity', 'Tempo is truth.', 'bar'],
  ['Sable Quinn', 0.96, 0.84, 0.96, 'freeze', '#e8c8ff', 11, 'The Far-Side Anchor', 'Never seen, never moved', 'The far side holds.', 'cross'],
  ['Vera Moon', 0.97, 0.88, 0.99, 'freeze', '#e3b3ff', 2, 'The Featherfall', 'Born for 0.16g, fears nothing', 'Gravity left. I stayed.', 'cross'],
].map(([name, accuracy, aggression, sweep, preferred, color, home, epithet, trait, quote, emblem]) => ({
  name, accuracy, aggression, sweep, preferred, color, home, epithet, trait, quote, emblem,
  homeRink: rinks[home].name,
}))
