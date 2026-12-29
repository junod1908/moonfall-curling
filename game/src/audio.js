let ctx,
  master,
  hum,
  rumble,
  hiss,
  voices = 0
const buses = {}
export function unlock() {
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume()
    return
  }
  if (!window.AudioContext) return
  ctx = new AudioContext()
  master = ctx.createGain()
  master.gain.value = 0.65
  master.connect(ctx.destination)
  const limiter = ctx.createDynamicsCompressor()
  limiter.threshold.value = -14
  limiter.ratio.value = 14
  limiter.connect(master)
  for (const name of ['music', 'ambience', 'sfx']) {
    const bus = (buses[name] = ctx.createGain())
    bus.gain.value = name === 'sfx' ? 0.65 : 0.36
    bus.connect(limiter)
  }
  hum = ctx.createOscillator()
  hum.frequency.value = 88
  const pad = ctx.createGain()
  pad.gain.value = 0.12
  hum.connect(pad).connect(buses.ambience)
  hum.start()
  const buffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate)
  const data = buffer.getChannelData(0)
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
  function noise(freq) {
    const src = ctx.createBufferSource(),
      filter = ctx.createBiquadFilter(),
      amp = ctx.createGain()
    src.buffer = buffer
    src.loop = true
    filter.type = 'bandpass'
    filter.frequency.value = freq
    amp.gain.value = 0
    src.connect(filter).connect(amp).connect(buses.sfx)
    src.start()
    return { src, amp }
  }
  rumble = noise(180)
  hiss = noise(3900)
}
export function mix(g, speed, sweep, mute) {
  if (!ctx) return
  const set = (p, v) => {
    if (p.lastTarget === v) return
    p.lastTarget = v
    p.setTargetAtTime(v, ctx.currentTime, 0.045)
  }
  set(master.gain, mute ? 0 : 0.65)
  set(hum.frequency, 49 + 49 * g)
  set(rumble.amp.gain, Math.min(0.55, speed / 900))
  set(rumble.src.playbackRate, 0.5 + speed / 650)
  set(hiss.amp.gain, sweep ? 0.22 : 0)
}
function note(freq, duration, volume, delay = 0, bus = 'sfx') {
  if (!ctx || voices >= 12) return
  voices++
  const o = ctx.createOscillator(),
    a = ctx.createGain(),
    t = ctx.currentTime + delay
  o.frequency.value = freq
  o.type = bus === 'sfx' ? 'triangle' : 'sine'
  a.gain.setValueAtTime(0, t)
  a.gain.linearRampToValueAtTime(volume, t + 0.003)
  a.gain.exponentialRampToValueAtTime(0.0001, t + duration)
  o.connect(a).connect(buses[bus])
  o.start(t)
  o.stop(t + duration)
  o.onended = () => voices--
}
export function clack(power) {
  const f = 510 + Math.random() * 110,
    v = Math.min(0.35, power / 600)
  note(f, 0.09, v)
  note(f * 3.4, 0.052, v * 0.75)
  note(f * 0.42, 0.13, v)
}
export const tick = () => note(790, 0.08, 0.12)
export const chime = () => [392, 523, 659, 784].forEach((f, i) => note(f, 0.9, 0.28, i * 0.12, 'music'))
