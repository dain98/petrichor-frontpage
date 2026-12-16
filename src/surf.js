// Two bands of filtered noise rise and recede at different rates.
export function surf() {
  const context = new AudioContext()
  const buffer = context.createBuffer(1, context.sampleRate * 10, context.sampleRate)
  const data = buffer.getChannelData(0)
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
  for (const [cutoff, speed, volume] of [[340, 0.105, 0.38], [1350, 0.14, 0.11]]) {
    const noise = context.createBufferSource()
    noise.buffer = buffer
    noise.loop = true
    const filter = context.createBiquadFilter()
    filter.frequency.value = cutoff
    const swell = context.createOscillator()
    swell.frequency.value = speed
    const depth = context.createGain()
    depth.gain.value = volume * 0.68
    const gain = context.createGain()
    gain.gain.value = volume
    swell.connect(depth).connect(gain.gain)
    noise.connect(filter).connect(gain).connect(context.destination)
    swell.start()
    noise.start(0, Math.random() * 10)
  }
  return context
}
