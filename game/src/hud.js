import { rinks, carryFactor, curlBoost, gravity, ENDS } from './data-rinks.js'
import { skips } from './data-skips.js'
import { drills } from './data-drills.js'
import { calls } from './ai-skip.js'
import { velocity, forecast } from './physics.js'
import { turn, inHouse, forecastLabel } from './rules.js'
const hud = document.querySelector('#hud'),
  controls = document.querySelector('#controls')
const menu = document.querySelector('#menu'),
  notice = document.querySelector('#notice')
const btn = (key, label, style = '') => `<button class="${style}" data-key="${key}">${label}</button>`
const glyphs = {
  M: 'M0 60V0H14L23 23L32 0H46V60H33V26L23 49L13 26V60Z',
  O: 'M0 10L10 0H35L45 10V50L35 60H10L0 50Z M14 14V46H31V14Z',
  N: 'M0 60V0H14L31 32V0H45V60H31L14 29V60Z',
  F: 'M0 0H44V13H15V25H39V38H15V60H0Z',
  A: 'M0 60L13 0H34L47 60H32L30 49H17L15 60Z M19 37H28L23 13Z',
  L: 'M0 0H15V46H41V60H0Z',
  C: 'M0 10L10 0H35L45 10V23H30V14H15V46H30V37H45V50L35 60H10L0 50Z',
  U: 'M0 0H15V46H30V0H45V50L35 60H10L0 50Z',
  R: 'M0 0H36L45 9V30L37 37L47 60H31L22 39H15V60H0Z M15 13V26H30V13Z',
  I: 'M0 0H15V60H0Z',
  G: 'M0 10L10 0H35L45 10V18H30V13H15V47H31V37H23V25H45V51L36 60H10L0 50Z',
}
function logo() {
  let x = 15
  const paths = [...'MOONFALL CURLING']
    .map((l, i) => {
      const start = x
      x += l === ' ' ? 19 : l === 'I' ? 20 : l === 'L' ? 45 : 50
      return l === ' '
        ? ''
        : `<path fill="${i < 8 ? '#f4faff' : '#ff5943'}" transform="translate(${start} 0)" d="${glyphs[l]}"/>`
    })
    .join('')
  return `<svg class="logo" role="img" aria-label="Moonfall Curling" width="898" height="85" viewBox="0 0 ${x} 60" preserveAspectRatio="none"><g fill-rule="evenodd" transform="skewX(-12)">${paths}</g></svg>
  <div class="rule">SAME THROW <b> / </b> TWO GRAVITIES</div>`
}
const team = (t) => (t ? 'Blue' : 'Red')
function stats(s) {
  const m = s.m
  const hammerShown = s.phase === 'end' && m.hammers.length ? m.hammers.at(-1) : m.hammer
  return `<div class="panel stats ${s.cover ? 'cover' : ''}">
  <div class="stat"><small>End</small><div class="value">${m.end > ENDS ? '<small>EXTRA</small>' : m.end + '<i> /' + ENDS + '</i>'}</div></div>
  <div class="stat"><small>Hammer</small><div class="value ${hammerShown ? 'blue' : 'red'}"><svg role="img" aria-label="${team(hammerShown)} hammer" width="43" height="40" viewBox="0 0 40 40"><path transform="rotate(40 20 20)" fill="currentColor" d="M4 4H35V17H24V39H16V17H4Z"/></svg></div></div>
  <div class="stat"><small>Score</small><div class="value"><b class="red">${m.total[0]}</b> <i>–</i> <b class="blue">${m.total[1]}</b></div></div>
  <div class="stat gravity"><div><small>${s.ice.event.name}</small><div class="value">${s.ice.g.toFixed(2)}g</div><small class="carry">${m.end > ENDS ? 'Gravity holds' : 'Free ice ×' + carryFactor(s.ice.g).toFixed(1)} · curl +${curlBoost(s.ice.g)}%${gravity[s.ice.gStep + 1] && m.end <= ENDS && s.mode !== 'drill' ? ' · DROP IN ' + (m.thrown < 8 ? 8 - m.thrown : 16 - m.thrown) + ' → ' + gravity[s.ice.gStep + 1].toFixed(2) + 'g' : ''}</small></div>
  <div class="bars">${Array.from({ length: gravity.length }, (_, i) => `<span style="height:${40 - i * 1.7}px;background:${i < gravity.length - s.ice.gStep ? 'var(--amber)' : ''}"></span>`).join('')}</div></div></div>`
}
function consolePanel(s) {
  const { shot, call } = s
  if (s.phase === 'aim')
    return `
    <div><div class="label">Shot call</div><div class="row calls">${Object.keys(calls)
      .map((k) => btn(k, k.toUpperCase(), call === k ? 'active' : ''))
      .join('')}</div><small class="intent">${calls[call]} · <span id="target">${s.target?.label || ''}</span> · ${s.ice.event.note}</small></div>
    <div><div class="label">Spin</div><div class="row">${btn('out', '↶ Q', shot.spin < 0 ? 'active' : '')}${btn('in', 'E ↷', shot.spin > 0 ? 'active' : '')}</div><small class="intent">${shot.spin < 0 ? 'Out-turn' : 'In-turn'} · bend ${shot.spin < 0 ? 'up' : 'down'} late</small></div>
    <div class="weightbox"><div class="label">Launch weight <span id="power"></span></div>
    <input type="range" aria-label="Launch weight in Earth-equivalent pixels" min="40" max="1750" step="1" value="${shot.weight}">
    <div class="ticks"><span>40</span><span>LIGHT → HEAVY</span><span>1750</span></div>
    <small class="intent" id="forecast"></small></div>
    ${btn('release', 'RELEASE<small>SPACE</small>', 'primary launch')}`
  const who = s.ai ? `${s.skip.name} · ${s.skip.epithet}` : 'Your stone'
  const intent = s.ai ? s.intent || calls[call] : calls[call] + ' — sweep the lane ahead of the stone'
  return `<div class="intentbox"><div class="label">${who} · ${call.toUpperCase()}</div><div class="big">${intent}</div>${
    s.ai && s.quote ? `<small class="intent">“${s.quote}”</small>` : ''
  }</div>
  <div><div class="label"><span id="temperature">Brush heat</span></div><div class="heat"><div id="heat"></div></div>
  <small class="intent" id="sweep-readout">${s.ai ? 'Watch the brush: position and timing bend the line' : 'Hold on the ice ahead of the stone · A/D steers the brush'}</small></div>
  ${s.ai ? '<div class="label rivalstate">' + (s.phase === 'plan' ? 'Reading the ice…' : 'Rival sliding') + '</div>' : btn('sweep', 'SWEEP<small>HOLD TO CENTRE</small>', 'launch primary')}`
}
export function refresh(s) {
  document.documentElement.style.setProperty('--blue', s.skip.color)
  const t = turn(s.m)
  document.querySelector('canvas').setAttribute('aria-label', s.example
    ? 'Same draw on empty ice. Stops in the house at 1.00g, runs out at 0.16g. Reduce weight every end.'
    : 'Curling sheet. Aim with up and down arrows. Press Space to release.')
  hud.innerHTML =
    (s.cover
      ? logo() + stats(s) + '<div class="scalestrip">10 ENDS · 160 STONES · 24 SKIPS × 12 VENUES = 288 · 90 DRILLS</div>' +
        (s.shotMode === 'cover' ? '' : btn('play', 'PLAY ▸', 'play'))
      : stats(s) + `
    <div class="turn"><span>${s.phase === 'end' ? '<b>End ' + s.m.end + ' complete</b>' : '<b class="' + (t ? 'blue' : 'red') + '">' + (s.ai ? s.skip.name : team(t)) + '</b> · ' + (s.mode === 'drill' ? s.drill.name : 'Stone ' + Math.min(8, 1 + Math.floor(s.m.thrown / 2)) + ' / 8')}</span><small>${s.ice.name} — ${s.ice.character}</small></div>
    <div class="tools"><button aria-label="Toggle sound" data-key="mute">${s.mute ? 'Off' : '♪'}</button><button aria-label="How to play" data-key="help">?</button><button aria-label="Pause" data-key="pause">Ⅱ</button></div>`)
  controls.innerHTML =
    s.cover || s.phase === 'end' ? '' : '<div class="panel console' + (s.phase === 'aim' ? '' : ' slide') + '">' + consolePanel(s) + '</div>'
  notice.textContent = s.cover ? '' : s.message || (s.mode === 'drill' ? s.drill.goal : '')
  updateMeters(s)
}
export function updateMeters(s) {
  const heat = document.querySelector('#heat'),
    power = document.querySelector('#power')
  if (heat) {
    heat.style.width = s.heat * 100 + '%'
    const label = document.querySelector('#temperature'),
      text = s.hot ? 'Brush overheated — cooling…' : 'Brush heat'
    if (label.textContent !== text) label.textContent = text
    const readout = document.querySelector('#sweep-readout')
    const rival = document.querySelector('.rivalstate')
    if (rival && s.phase === 'slide') {
      const state = s.brushing ? 'Rival sweeping' : 'Rival sliding'
      if (rival.textContent !== state) rival.textContent = state
    }
    const info = s.sweepInfo || (s.ai ? 'Watch the rival’s line' : 'Hold inside the oval · Space centres · A/D steer up/down')
    if (readout.textContent !== info) readout.textContent = info
  }
  if (power && s.shot) {
    power.textContent = Math.round(s.shot.weight) + ' · ' + Math.round(velocity(s.shot.weight)) + ' px/s'
    controls.querySelector('input').value = s.shot.weight
    controls.querySelector('#target').textContent = s.target.label
    const f = s.forecast ??= forecast(s.m.board, s.shot, s.ice, turn(s.m))
    controls.querySelector('#forecast').textContent =
      'Aim ' + (s.shot.angle * 180 / Math.PI).toFixed(1) + '° · unswept ' + forecastLabel(s.m, f) +
      ' · free ice bend ' + Math.abs(f.drift) + 'px' + (f.drift < 0 ? ' ↑' : f.drift > 0 ? ' ↓' : '') + ' · ' + f.hang.toFixed(1) + 's sim time'
  }
}
function table(s) {
  const m = s.m,
    n = Math.max(ENDS, m.end)
  const ends = Array.from({ length: Math.min(n, 10) }, (_, i) => Math.max(0, n - 10) + i)
  const st = m.stats
  const liveHouse = [0,1].map(t => st.house[t] + (s.phase === 'end' ? 0 : m.board.filter(r => r.team===t && inHouse(r)).length))
  const liveShots = [0,1].map(t => st.shots[t] + (s.phase==='slide' && s.shooter?.team===t ? 1 : 0))
  const pct = (a, b) => (b ? Math.round((100 * a) / b) + '%' : '—')
  const statRow = (label, fn) =>
    `<div class="mstat"><small>${label}</small><b class="red">${fn(0)}</b><b class="blue">${fn(1)}</b></div>`
  return `<table><tr><th>END</th>${ends.map((i) => '<th>' + (i + 1) + '</th>').join('')}<th>TOTAL</th></tr>
    ${[0, 1].map((t) => `<tr class="${t ? 'blue' : 'red'}"><td>${t && s.mode === 'ai' ? s.skip.name : team(t)}</td>${ends.map((i) => '<td>' + (m.scores[i]?.[t] ?? '·') + '</td>').join('')}<td>${m.total[t]}</td></tr>`).join('')}
    <tr class="hammerrow"><td>Hammer</td>${ends.map((i) => '<td>' + (m.hammers[i] === undefined ? '·' : m.hammers[i] ? '<span class="blue">◆</span>' : '<span class="red">◆</span>') + '</td>').join('')}<td></td></tr></table>
  <div class="match-stats">
    ${statRow('Stones thrown', (t) => liveShots[t])}
    ${statRow('Finished in house (total)', (t) => st.house[t] + ' · ' + pct(st.house[t], liveShots[t]))}
    ${statRow('In house now', (t) => m.board.filter((r) => r.team === t && inHouse(r)).length)}
    ${statRow('Contact made', (t) => st.hits[t])}
    ${statRow('Stones lost out (total)', (t) => st.outs[t])}
    ${statRow('Sweep time (sim)', (t) => st.sweep[t].toFixed(1) + 's')}
  </div>`
}
function content(s, id) {
  const m = s.m,
    back = btn('back', 'Back'),
    start = btn('start', 'Start Match', 'primary')
  switch (id) {
    case 'modes':
      return [
        'Play Moonfall',
        `<div class="grid">${btn('ai', 'Skip Ladder<small>Challenge 24 lunar rivals</small>', 'primary')}${btn('local', 'Two Players<small>Share this screen</small>')}${btn('drills', 'Drills<small>90 one-shot challenges</small>')}</div>`,
        back + btn('help', 'How to Play'),
      ]
    case 'ai':
    case 'local':
      return [
        id === 'ai' ? 'Skip Ladder' : 'Two Players',
        (id === 'ai'
          ? `<div class="grid four skips">${skips.map((k, i) => btn('skip' + i, `${i + 1} · ${k.name}<small>${k.epithet} · ${k.trait}</small><small>${k.preferred.toUpperCase()} · ${Math.round(k.accuracy * 100)}% · home: ${k.homeRink}</small>`, k === s.skip ? 'active' : '')).join('')}</div><small>“${s.skip.quote}” — ${s.skip.name}, ${s.skip.epithet}. Home ice gives your rival a precision bonus.</small>`
          : '') +
          `<h3>Select Venue</h3><div class="grid four venues">${rinks.map((r, i) => btn('ice' + i, r.name + `<small>${r.character}</small><small>Drag ×${r.pebble} · Curl ×${r.curl} · Dust ${Math.round(r.dust * 100)}%</small>`, i === s.rink ? 'active' : '')).join('')}</div>`,
        back + start,
      ]
    case 'drills':
      return [
        'Training Drills',
        `<div class="grid four drills">${drills.map((d, i) => btn('drill' + i, d.name + '<small>End ' + d.end + ' · ' + gravity[(d.end - 1) * 2].toFixed(2) + 'g</small>')).join('')}</div>`,
        back,
      ]
    case 'pause':
      return [
        s.pauseReason || 'Paused',
        table(s),
        btn('home', 'Title') +
          btn('restart', 'Restart') +
          (s.mode === 'drill' ? '' : btn('concede', 'Concede End')) +
          btn('help', 'Help') +
          btn('motion', s.reduced ? 'Motion Off' : 'Motion On') +
          btn('back', 'Resume', 'primary'),
      ]
    case 'help':
      return [
        'How to Play',
        `<p><strong>Aim</strong> on the ice with the pointer or ↑ ↓. The ghost dots show the full unswept line to its stop ring or OUT exit — sweeping is how you beat that forecast. Select a call with 1–4, turn with Q / E and tune weight with ← → or the slider (one weight control, no duplicate presets). Drag on the ice to aim — clicking never throws. Press Release or Space to throw. The forecast measures unswept distance from the button. Bend and simulation time cover free ice up to contact, exit or rest. Playback speeds up at low gravity and near rest.</p>
    <p><strong>Sweep</strong> by holding inside the moving oval. Aim near its centre for maximum grip or toward its top or bottom to steer. Hold SWEEP or Space for a centred brush. Hold A or D to steer up or down. Brushing cuts drag and curl, especially at medium speed. Release to cool.</p>
    <p><strong>Gravity drops at every half-end break</strong> — 20 steps from 1.00g to 0.16g across 10 ends, the first drop (to 0.84g) landing mid-way through end 1. Watch the DROP IN countdown: the same Draw that stops in the house runs out after a drop. Dial down weight as gravity falls and allow more room for late curl. Check the tip beneath the shot calls.</p>
    <p><strong>Score</strong> one per stone touching the house closer than the other side’s best. Hammer throws last and passes to the side that didn’t score. A blank keeps hammer. Ties after ten ends go to extras at 0.16g.</p>
    <p>Clear the second red line fully or hit a stone. Opposing guards in front of the house are protected for five throws. Esc pauses · M toggles sound.</p>`,
        back,
      ]
    case 'score':
    case 'won': {
      const done = id === 'won',
        result = done ? m.total : m.scores.at(-1),
        winner = +(result[1] > 0 && result[1] > result[0])
      const who = winner && s.mode === 'ai' ? s.skip.name : team(winner)
      return [
        done
          ? who + ' wins'
          : `End ${m.end} · ${result[winner] ? who + ' +' + result[winner] : 'Blank'}`,
        table(s) +
          (done
            ? ''
            : `<h3>Next hammer · ${m.hammer && s.mode === 'ai' ? s.skip.name : team(m.hammer)}</h3><small>${m.end >= ENDS ? 'EXTRA · Gravity holds at' : 'Gravity falls to'} ${(s.nextG ?? s.ice.g).toFixed(2)}g — free ice ×${carryFactor(s.nextG ?? s.ice.g).toFixed(1)}, curl +${curlBoost(s.nextG ?? s.ice.g)}%</small>`) +
          (s.mode === 'ai'
            ? `<div class="ladder"><small>SKIP LADDER · ${skips.indexOf(s.skip) + 1} / ${skips.length} · </small>${skips
                .slice(
                  Math.max(0, Math.min(skips.length - 4, skips.indexOf(s.skip) - 1)),
                  Math.max(4, Math.min(skips.length, skips.indexOf(s.skip) + 3)),
                )
                .map((k) => (k === s.skip ? '<strong>' + k.name + '</strong>' : k.name))
                .join('　 /　 ')}</div>`
            : ''),
        done
          ? btn('title', 'Title') +
            btn('start', 'Rematch') +
            (s.mode === 'ai' && !winner && s.skip !== skips.at(-1)
              ? btn('climb', 'Next Rival', 'primary')
              : '')
          : btn('next', 'Next End', 'primary'),
      ]
    }
    case 'result':
      return [
        s.passed ? 'Drill Cleared' : 'Try Again',
        '<p>' + s.drill.name + ' · ' + s.drill.goal + '</p>',
        btn('list', 'Drills') + btn('retry', 'Retry', 'primary') + btn('more', 'Next Drill'),
      ]
    default:
      return [
        id === 'home' ? 'Leave Match?' : id === 'restart' ? 'Restart?' : 'Concede End?',
        id === 'concede' ? 'Your opponent receives two points.' : 'Current progress will be lost.',
        back + btn('yes', 'Confirm', 'primary'),
      ]
  }
}
export function modal(s) {
  const id = s.stack.at(-1)
  hud.inert = controls.inert = !!id
  if (!id) {
    menu.innerHTML = ''
    return
  }
  const previous = menu.querySelector('#title')?.textContent,
    focusKey = document.activeElement?.dataset.key
  const [title, body, actions] = content(s, id)
  menu.innerHTML = `<div class="shade"><div role="dialog" aria-modal="true" aria-labelledby="title" class="dialog"><h2 id="title">${title}</h2>${body}<footer>${actions}</footer></div></div>`
  const retained = previous === title && focusKey && menu.querySelector('[data-key="' + focusKey + '"]')
  ;(retained || menu.querySelector('button')).focus({ preventScroll: true })
}
