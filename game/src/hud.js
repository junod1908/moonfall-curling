import { rinks } from './data-rinks.js'
import { skips } from './data-skips.js'
import { drills } from './data-drills.js'
import { calls } from './ai-skip.js'
import { weights, velocity } from './physics.js'
import { turn } from './rules.js'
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
  <div class="rule"><b>▼</b> GRAVITY DROPS EVERY END <b>1.00g → 0.16g</b></div>`
}
const team = (t) => (t ? 'Blue' : 'Red')
function stats(s) {
  const m = s.m
  return `<div class="panel stats ${s.cover ? 'cover' : ''}">
  <div class="stat"><small>End</small><div class="value">${m.end}<i> /8</i></div></div>
  <div class="stat"><small>Hammer</small><div class="value ${m.hammer ? 'blue' : 'red'}"><svg width="43" height="40" viewBox="0 0 40 40"><path transform="rotate(40 20 20)" fill="currentColor" d="M4 4H35V17H24V39H16V17H4Z"/></svg></div></div>
  <div class="stat"><small>Score</small><div class="value"><b class="red">${m.total[0]}</b> <i>–</i> <b class="blue">${m.total[1]}</b></div></div>
  <div class="stat gravity"><div><small>Gravity</small><div class="value">${s.ice.g.toFixed(2)}g</div></div>
  <div class="bars">${Array.from({ length: 8 }, (_, i) => `<span style="height:${13 + i * 6}px;background:${i < 9 - Math.min(m.end, 8) ? 'var(--amber)' : ''}"></span>`).join('')}</div></div></div>`
}
function consolePanel(s) {
  const { shot, call } = s
  if (s.phase === 'aim')
    return `
    <div><div class="label">Shot call</div><div class="row">${Object.keys(calls)
      .map((k) => btn(k, k.toUpperCase(), call === k ? 'active' : ''))
      .join('')}</div></div>
    <div><div class="label">Spin</div><div class="row">${btn('out', '↶ Q', shot.spin < 0 ? 'active' : '')}${btn('in', 'E ↷', shot.spin > 0 ? 'active' : '')}</div><small style="margin-top:5px">${shot.spin < 0 ? 'Out-turn' : 'In-turn'}</small></div>
    <div class="weight"><div class="label">Weight <span id="power"></span></div>
    <input type="range" aria-label="Shot weight" min="430" max="1750" step="1" value="${shot.weight}">
    <div class="row">${Object.keys(weights)
      .map((k) => btn('w-' + k, k[0].toUpperCase() + k.slice(1)))
      .join('')}</div></div>
    ${btn('release', 'RELEASE<small>SPACE</small>', 'primary launch')}`
  return `<div><div class="label">${s.ai ? s.skip.name : 'Shot in play'}</div><div class="big">${call.toUpperCase()} — ${calls[call]}</div></div>
  <div><div class="label"><span id="temperature">Brush heat</span></div><div class="heat"><div id="heat"></div></div></div>
  ${s.ai ? '<div class="label">' + (s.phase === 'plan' ? 'Planning…' : 'Rival shot') + '</div>' : btn('sweep', 'SWEEP<small>HOLD SPACE</small>', 'launch primary')}`
}
export function refresh(s) {
  document.documentElement.style.setProperty('--blue', s.skip.color)
  const t = turn(s.m)
  hud.innerHTML =
    stats(s) +
    (s.cover
      ? logo() + btn('play', 'PLAY ▸', 'play')
      : `
    <div class="turn"><b class="${t ? 'blue' : 'red'}">${s.ai ? s.skip.name.split(' ')[0] : team(t)}</b> · ${s.mode === 'drill' ? s.drill.name : 'Stone ' + Math.min(8, 1 + Math.floor(s.m.thrown / 2)) + ' / 8'}<small>${s.ice.name}</small></div>
    <div class="tools"><button aria-label="Toggle sound" data-key="mute">${s.mute ? 'Off' : '♪'}</button><button aria-label="How to play" data-key="help">?</button><button aria-label="Pause" data-key="pause">Ⅱ</button></div>`)
  controls.innerHTML =
    s.cover || s.phase === 'end' ? '' : '<div class="panel console">' + consolePanel(s) + '</div>'
  notice.textContent = s.cover ? '' : s.message || (s.mode === 'drill' ? s.drill.goal : '')
  updateMeters(s)
}
export function updateMeters(s) {
  const heat = document.querySelector('#heat'),
    power = document.querySelector('#power')
  if (heat) {
    heat.style.width = s.heat * 100 + '%'
    const label = document.querySelector('#temperature'),
      text = s.hot ? 'Cooling…' : 'Brush heat'
    if (label.textContent !== text) label.textContent = text
  }
  if (power) {
    power.textContent = Math.round(velocity(s.shot.weight, s.ice)) + ' px/s'
    controls.querySelector('input').value = s.shot.weight
    controls
      .querySelectorAll('[data-key^="w-"]')
      .forEach((b) => b.classList.toggle('active', weights[b.dataset.key.slice(2)] === s.shot.weight))
  }
}
function table(s) {
  const m = s.m,
    n = Math.max(8, m.end)
  const ends = Array.from({ length: Math.min(n, 10) }, (_, i) => Math.max(0, n - 10) + i)
  return `<table><tr><th>END</th>${ends.map((i) => '<th>' + (i + 1) + '</th>').join('')}<th>TOTAL</th></tr>
    ${[0, 1].map((t) => `<tr class="${t ? 'blue' : 'red'}"><td>${t && s.mode === 'ai' ? s.skip.name : team(t)}</td>${ends.map((i) => '<td>' + (m.scores[i]?.[t] ?? '·') + '</td>').join('')}<td>${m.total[t]}</td></tr>`).join('')}</table>`
}
function content(s, id) {
  const m = s.m,
    back = btn('back', 'Back'),
    start = btn('start', 'Start Match', 'primary')
  switch (id) {
    case 'modes':
      return [
        'Play Moonfall',
        `<div class="grid">${btn('ai', 'Skip Ladder<small>Challenge 12 lunar rivals</small>', 'primary')}${btn('local', 'Two Players<small>Share this screen</small>')}${btn('drills', 'Drills<small>24 one-shot challenges</small>')}</div>`,
        back + btn('help', 'How to Play'),
      ]
    case 'ai':
    case 'local':
      return [
        id === 'ai' ? 'Skip Ladder' : 'Two Players',
        (id === 'ai'
          ? `<div class="grid four">${skips.map((k, i) => btn('skip' + i, `${i + 1} · ${k.name}<small>${k.preferred.toUpperCase()} · ${Math.round(k.accuracy * 100)}%</small>`, k === s.skip ? 'active' : '')).join('')}</div><small>Call preference & accuracy · Home ice gives your rival a precision bonus.</small>`
          : '') +
          `<h3>Select Ice</h3><div class="grid">${rinks.map((r, i) => btn('ice' + i, r.name + `<small>Drag ×${r.pebble} · Curl ×${r.curl}</small>`, i === s.rink ? 'active' : '')).join('')}</div>`,
        back + start,
      ]
    case 'drills':
      return [
        'Training Drills',
        `<div class="grid four">${drills.map((d, i) => btn('drill' + i, d.name)).join('')}</div>`,
        back,
      ]
    case 'pause':
      return [
        'Paused',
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
        `<p><strong>Aim</strong> on the ice with the pointer or ↑ ↓. The dots predict an unswept shot. Select a call with 1–4, turn with Q / E and tune weight with ← → or the slider. Click the ice, Release or press Space to throw.</p>
    <p><strong>Hold Space or press the ice</strong> after release to sweep your stone. It travels farther and curls less. Release to cool the brush. Each end lowers gravity and increases curl. Presets adjust for the ice.</p>
    <p><strong>Score</strong> one per stone touching the house closer than the other side’s best. Hammer throws last and passes to the side that didn’t score. A blank keeps hammer. Ties after eight ends go to extras.</p>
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
            : `<h3>Next hammer · ${m.hammer && s.mode === 'ai' ? s.skip.name : team(m.hammer)}</h3>`) +
          (s.mode === 'ai'
            ? `<div class="ladder"><small>SKIP LADDER · ${skips.indexOf(s.skip) + 1} / 12</small>${skips
                .slice(
                  Math.max(0, Math.min(8, skips.indexOf(s.skip) - 1)),
                  Math.max(4, Math.min(12, skips.indexOf(s.skip) + 3)),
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
  ;(retained || menu.querySelector('.primary') || menu.querySelector('button')).focus()
}
