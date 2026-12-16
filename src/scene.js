import * as T from 'three'
import { buildTerrace } from './terrace.js'
import { buildCoast } from './coast.js'
import { beach } from './beach.js'
import { sea } from './sea.js'
import { models } from './models.js'

let playing = true
const refreshIcons = []

function lighting(scene) {
  scene.add(new T.HemisphereLight(0xfffaff, 0xc3b9ea, 1.75))
  const sun = new T.DirectionalLight(0xfff2d6, 2.25)
  sun.position.set(-4, 7, 4)
  const rim = new T.DirectionalLight(0xc1ebff, 2.5)
  rim.position.set(4, 4, -4)
  scene.add(sun, rim)
}

// Share one small renderer across the dock. Idle models cost no frames.
function dock(nav, apps) {
  if (!apps.length) return
  const renderer = new T.WebGLRenderer({ alpha: true, antialias: true })
  const scene = new T.Scene()
  lighting(scene)
  const camera = new T.PerspectiveCamera(24, 1, 0.1, 20)
  camera.position.z = 8
  renderer.setSize(288, 288)
  const cache = new Map()
  nav.querySelectorAll('a').forEach((link, i) => {
    const name = apps[i].icon
    if (!cache.has(name)) {
      const model = new T.Group()
      models[name](model)
      cache.set(name, model)
    }
    const model = cache.get(name)
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 288
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    let angle = 0
    let frame, last
    function paint(ms) {
      const active = playing && link.matches(':hover,:focus-visible')
      const direction = model.rotation.y < 0 ? 1 : -1
      const target = active ? direction * 0.51 : 0
      const dt = ms && last ? Math.max(0, ms - last) / 1000 : 0
      last = ms
      angle = playing ? T.MathUtils.damp(angle, target, 11, dt) : 0
      scene.add(model)
      scene.rotation.set(-Math.abs(angle) * 0.35, angle, angle * 0.2)
      renderer.render(scene, camera)
      scene.remove(model)
      ctx.clearRect(0, 0, 288, 288)
      ctx.drawImage(renderer.domElement, 0, 0)
      if (Math.abs(target - angle) > 0.003) frame = requestAnimationFrame(paint)
    }
    function update() {
      cancelAnimationFrame(frame)
      if (!playing) {
        if (angle) paint()
        return
      }
      if (!angle && !link.matches(':hover,:focus-visible')) return
      last = performance.now()
      frame = requestAnimationFrame(paint)
    }
    paint()
    link.firstChild.replaceChildren(canvas)
    link.onpointerenter = link.onpointerleave = link.onfocus = link.onblur = update
    refreshIcons.push(update)
  })
}

function bay(renderer, container) {
  const coast = new T.Scene()
  const terrace = new T.Scene()
  const camera = new T.PerspectiveCamera(54, 1, 0.055, 1100)
  camera.position.set(0, 2.03, 4.4)
  camera.rotation.x = -0.095
  coast.fog = new T.FogExp2(0xbde5fa, 0.0038)
  coast.add(new T.HemisphereLight(0xfffaff, 0xa0cae9, 1.68))
  const sun = new T.DirectionalLight(0xffe2ac, 3.05)
  sun.position.set(-12, 14, -16)
  coast.add(sun.clone())
  sun.castShadow = true
  sun.shadow.mapSize.set(1536, 1536)
  sun.shadow.autoUpdate = false
  Object.assign(sun.shadow.camera, { left: -10, right: 10, bottom: -10, top: 10, near: 0.5, far: 49 })
  sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.normalBias = 0.012
  sun.shadow.bias = -0.00018
  terrace.add(sun, new T.HemisphereLight(0xd9eeff, 0x91b1d9, 1.58))
  const animateCoast = buildCoast(coast)
  const breeze = { value: 0 }
  const foliage = new T.MeshPhongMaterial({
    side: T.DoubleSide,
    vertexColors: true,
    specular: 0x34382a,
    shininess: 19,
  })
  // Flex the tips in phase across each plant, leaving the stem fixed.
  foliage.onBeforeCompile = (shader) => {
    shader.uniforms.breeze = breeze
    shader.vertexShader =
      'uniform float breeze;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      float phase = dot(instanceMatrix[3].xz,vec2(1.8,.64));
      float wind = .026*sin(breeze*1.16 + phase) + .014*sin(2.54*breeze + phase*.6);
      transformed.y += wind * dot(position, position);
    `,
      )
  }
  const sway = buildTerrace(terrace, foliage)
  beach(terrace, foliage)
  const leafDepth = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking })
  leafDepth.onBeforeCompile = foliage.onBeforeCompile
  terrace.traverse((object) => {
    if (object.material === foliage) object.customDepthMaterial = leafDepth
  })
  const reflect = sea(terrace, coast)
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFSoftShadowMap
  renderer.autoClear = false
  container.append(renderer.domElement)
  const eye = new T.Vector2()
  window.addEventListener('pointermove', (event) => {
    if (event.pointerType !== 'mouse') return
    eye.set((event.clientX / innerWidth - 0.5) * 0.79, (0.5 - event.clientY / innerHeight) * 0.29)
  })
  document.documentElement.addEventListener('pointerleave', () => eye.set(0, 0))

  let frame,
    last = 0,
    elapsed = 0,
    shadowTime = 0
  let samples = 0,
    sampleTime = 0,
    fastTime = 0,
    maxRatio
  // Average over several frames so occasional shadow updates don't trigger a resize.
  function adaptResolution(dt) {
    if (!dt) return
    sampleTime += dt
    samples++
    if (sampleTime < 0.6) return
    const average = sampleTime / samples
    // A stable 30 Hz screen still has a normal frame interval of 33 ms.
    fastTime = average < 0.035 ? fastTime + sampleTime : 0
    samples = sampleTime = 0
    const ratio = renderer.getPixelRatio()
    if (average > 0.038 && ratio > maxRatio * 0.65) {
      renderer.setPixelRatio(ratio * 0.8)
    } else if (fastTime >= 6 && ratio < maxRatio) {
      renderer.setPixelRatio(Math.min(maxRatio, ratio / 0.8))
      fastTime = 0
    }
  }

  function draw(ms) {
    if (document.hidden) return
    if (playing) frame = requestAnimationFrame(draw)
    // On fast displays, draw every refresh during parallax and skip redundant idle frames.
    const offset = Math.abs(eye.x - camera.position.x) + Math.abs(2.03 + eye.y - camera.position.y)
    if (ms && ms - last < 11 && offset < 0.002) return
    const dt = ms && last ? Math.min(0.5, (ms - last) / 1000) : 0
    last = ms
    elapsed += dt

    adaptResolution(dt)
    if (!ms || elapsed - shadowTime >= 0.1) {
      sun.shadow.needsUpdate = true
      shadowTime = elapsed
    }

    camera.position.x = T.MathUtils.damp(camera.position.x, eye.x, 7, dt)
    camera.position.y = T.MathUtils.damp(camera.position.y, 2.03 + eye.y, 7, dt)
    breeze.value = elapsed
    animateCoast(elapsed)
    sway(elapsed)
    reflect(renderer, camera, elapsed, !ms)
    renderer.clear()
    renderer.render(coast, camera)
    renderer.render(terrace, camera)
  }

  function resize() {
    cancelAnimationFrame(frame)
    const { clientWidth: w, clientHeight: h } = container
    if (!w || !h || document.hidden) return
    camera.fov = Math.max(43, Math.min(65, 88 / (w / h)))
    camera.aspect = w / h
    camera.updateProjectionMatrix()
    maxRatio = Math.min(devicePixelRatio, 1.5, 1920 / Math.max(w, h))
    renderer.setPixelRatio(maxRatio)
    renderer.setSize(w, h)
    draw(0)
  }
  renderer.domElement.addEventListener('webglcontextrestored', resize)
  new ResizeObserver(resize).observe(container)
  document.addEventListener('visibilitychange', resize)
  return (enabled) => {
    playing = enabled
    cancelAnimationFrame(frame)
    last = 0
    if (playing && maxRatio && !document.hidden) frame = requestAnimationFrame(draw)
    for (const update of refreshIcons) update()
  }
}

export function start(container) {
  const canvas = document.createElement('canvas')
  const context = canvas.getContext('webgl2', { alpha: true, antialias: true })
  if (!context) return
  return {
    setPlaying: bay(new T.WebGLRenderer({ canvas, context }), container),
    drawModels: dock,
  }
}
