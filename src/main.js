import '@fontsource-variable/dm-sans'
import '@fontsource/dm-serif-display/latin-400.css'

import Television from './icons/Television.webp?inline'
import Tickets from './icons/Tickets.webp?inline'
import Books from './icons/Books.webp?inline'
import Controller from './icons/Controller.webp?inline'
import MediaCMS from './icons/MediaCMS.webp?inline'
import Folder from './icons/Folder.webp?inline'

const $ = selector => document.querySelector(selector)
const clock = new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit' })
function tick() {
  const now = new Date()
  const [time, period] = clock.format(now).split(/\s/)
  $('#clock').textContent = time
  $('#period').textContent = period
  $('#date').textContent = now.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })
  setTimeout(tick, 60000 - now.getTime() % 60000)
}
tick()

const full = $('#fullscreen')
full.hidden = !document.fullscreenEnabled
full.onclick = () => {
  const change = document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()
  change.catch(() => { $('#notice').textContent = 'Full screen is unavailable in this browser.' })
}
document.onfullscreenchange = () => full.ariaPressed = String(!!document.fullscreenElement)

const sound = $('#sound')
const ocean = $('#ocean')
const volume = $('#volume')
const soundControl = $('.sound-control')
document.addEventListener('pointerdown', event => {
  soundControl.classList.toggle('touched', event.pointerType === 'touch' && soundControl.contains(event.target))
})

const soundError = 'Ocean sounds could not play. Tap the speaker to retry.'
let gain
function updateSound() {
  sound.ariaPressed = String(!ocean.paused)
  volume.value = ocean.paused ? 0 : Math.round((gain?.gain.value ?? ocean.volume) * 100)
  const level = volume.value + '%'
  volume.parentElement.style.setProperty('--level', level)
  $('#level').textContent = level
}
function soundUnavailable() {
  ocean.pause()
  updateSound()
  $('#notice').textContent = soundError
}
ocean.onerror = soundUnavailable
ocean.onplaying = () => {
  if ($('#notice').textContent === soundError) $('#notice').textContent = ''
}
ocean.onplay = ocean.onpause = updateSound
function setVolume(level) {
  if (level === 0) return ocean.pause()
  if (!gain) ocean.volume = level
  // Some mobile browsers leave media volume fixed at 1. Scale the signal there.
  if (!gain && level < 1 && ocean.volume === 1) {
    try {
      const context = new AudioContext()
      const node = context.createGain()
      context.createMediaElementSource(ocean).connect(node).connect(context.destination)
      gain = node
    } catch {
      return soundUnavailable()
    }
  }
  if (gain) {
    gain.gain.value = level
    if (gain.context.state !== 'running') gain.context.resume().catch(soundUnavailable)
  }
  if (!ocean.paused) return updateSound()
  if (ocean.error) ocean.load()
  ocean.play().catch(error => {
    if (error.name !== 'AbortError') soundUnavailable()
  })
}
// Only commit the level at the end of a drag so sliding to zero preserves it.
let lastVolume = ocean.volume
sound.onclick = () => setVolume(ocean.paused ? lastVolume : 0)
volume.oninput = () => setVolume(volume.valueAsNumber / 100)
volume.onchange = () => {
  if (volume.valueAsNumber) lastVolume = volume.valueAsNumber / 100
}

const icons = { Television, Tickets, Books, Controller, MediaCMS, Folder }
const nav = $('nav')

function readApps(value) {
  if (!Array.isArray(value)) throw new Error('Expected a list of apps')
  return value.map(({ name, icon, description = '', url }) => {
    if (typeof name !== 'string' || !name.trim() || typeof description !== 'string' ||
        typeof url !== 'string' || !/^https?:\/\//i.test(url) || !URL.canParse(url)) {
      throw new Error('Expected an app name and HTTP(S) URL')
    }
    return {
      name: name.trim(),
      icon: typeof icon === 'string' && Object.hasOwn(icons, icon) ? icon : 'Folder',
      description: description.trim(),
      url: url.trim()
    }
  })
}

async function loadApps() {
  const response = await fetch('./apps.json', { cache: 'no-cache', signal: AbortSignal.timeout(8000) })
  if (!response.ok) throw new Error(response.statusText)
  const apps = readApps(await response.json())
  for (const app of apps) {
    const link = document.createElement('a')
    link.href = app.url
    link.target = '_blank'
    link.rel = 'noopener'
    link.title = app.name
    link.innerHTML = '<span class="model" aria-hidden="true"><img alt=""></span><strong></strong><span class="description"></span>'
    link.querySelector('img').src = icons[app.icon]
    link.querySelector('strong').textContent = app.name
    link.lastChild.textContent = app.description
    nav.append(link)
  }
  return apps
}

const apps = loadApps().catch(error => {
  console.warn('Could not load apps.json', error)
  $('#notice').textContent = 'Could not load apps.json. Check the file and app URLs.'
  return []
})

const motion = $('#motion')
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
const motionKey = 'petrichor.animations'
let preference, scene
try {
  preference = localStorage.getItem(motionKey)
} catch {
  // Storage may be blocked. The button still works for this visit.
}

function updateMotion() {
  const enabled = preference == null ? !reduced.matches : preference === 'true'
  motion.ariaPressed = String(enabled)
  motion.title = enabled ? 'Pause animations' : 'Play animations'
  document.documentElement.classList.toggle('paused', !enabled)
  if (scene) return scene.setPlaying(enabled)
  if (!enabled) return
  import('./scene.js').then(async ({ start }) => {
    // The user can pause or resume again while the module is downloading.
    if (scene || motion.ariaPressed !== 'true') return
    scene = start($('#terrace'))
    scene?.drawModels(nav, await apps)
  }).catch(error => console.warn('3D scene unavailable', error))
}

motion.onclick = () => {
  preference = String(motion.ariaPressed !== 'true')
  updateMotion()
  try {
    localStorage.setItem(motionKey, preference)
  } catch {
    $('#notice').textContent = 'Could not save your animation preference in this browser.'
  }
}
reduced.onchange = () => {
  if (preference == null) updateMotion()
}
updateMotion()
