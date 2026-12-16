import * as T from 'three'
import { batch, randomSequence } from './geometry.js'
import { chime } from './chime.js'

function woodGrain(random) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 512
  const ctx = canvas.getContext('2d')
  if (!ctx) return new T.MeshLambertMaterial()
  ctx.fillStyle = '#fff6eb'
  ctx.fillRect(0, 0, 512, 512)
  for (let i = 0; i < 1700; i++) {
    const x = random() * 650 - 180,
      y = random() * 512
    ctx.strokeStyle = 'rgba(78,31,14,' + random() * 0.16 + ')'
    ctx.lineWidth = random() * 2.5
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.quadraticCurveTo(x + 90, y + 6, x + random() * 340, y)
    ctx.stroke()
  }
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  return new T.MeshLambertMaterial({ map })
}

// A folded, tapered blade with a bent midrib.
function leafShape() {
  const mesh = new T.PlaneGeometry(1, 1, 2, 7)
  const p = mesh.attributes.position
  const colors = []
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i),
      v = 0.5 + p.getY(i)
    const width = Math.sin(Math.PI * v) ** 0.72
    const vein = u === 0 ? 0.15 : 0
    colors.push(0.22 + v * 1.14 + vein, 0.31 + v * 0.84 + vein, 0.61 + v * 0.19)
    p.setXYZ(i, u * width, v - 0.82 * v ** 2 + width * (0.14 * Math.abs(u) + 0.02 * Math.sin(v * 11)), v)
  }
  mesh.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  mesh.computeVertexNormals()
  return mesh
}

export function buildTerrace(scene, foliage) {
  const random = randomSequence(921)
  const deck = new T.Group()
  deck.rotation.y = 0.35
  scene.add(deck)
  const parts = batch(deck, true)
  const { box, rod, group, part, finish } = parts
  const wood = woodGrain(random)
  const plank = (parent, color, ...size) => box(parent, color, ...size, wood)
  const cedar = 0xb37150,
    teak = 0xedb279,
    frame = 0x384453

  for (let i = 0; i < 44; i++) {
    const color = new T.Color(0xe3aa78).multiplyScalar(0.7 + 0.36 * random())
    plank(deck, color, 0, -0.055, i * 0.19, 23, 0.11, 0.187)
  }
  box(deck, 0x553936, 0, -0.22, 4, 23, 0.24, 8.2)
  for (let i = -10; i <= 10; i++) {
    box(deck, frame, i * 1.12, 0.54, 0, 0.055, 1.08, 0.06)
    box(deck, 0x988372, i * 1.12, 0.04, 0, 0.12, 0.08, 0.12)
  }
  for (const y of [0.23, 0.51, 0.79, 1.065]) box(deck, 0xa5b6ba, 0, y, 0, 22.4, 0.012, 0.012)
  plank(deck, cedar, 0, 1.115, 0, 22.5, 0.085, 0.135)
  plank(deck, teak, 0, 1.16, 0, 22.5, 0.018, 0.143)

  // Timber pergola with an open skylight over the dining area.
  for (const x of [-9, -5.6, -3.15, 2.38, 5.55, 8.72]) {
    plank(deck, cedar, x, 2, 0.05, 4, 0.145, 0.15).rotation.z = Math.PI / 2
    box(deck, frame, x, 0.18, 0.05, 0.17, 0.36, 0.175)
    box(deck, frame, x, 3.71, 0.05, 0.17, 0.16, 0.175)
    plank(deck, cedar, x, 4.05, 3.38, 7.8, 0.18, 0.155).rotation.y = Math.PI / 2
  }
  for (const z of [0, 2.4, 4.8, 7.2]) {
    plank(deck, 0x966145, 0, 3.77, z, 22, 0.19, 0.22)
    box(deck, frame, 0, 3.66, z, 22, 0.035, 0.23)
  }
  for (let i = -14; i <= 14; i++) {
    plank(deck, 0x78554a, i * 0.74, 4.16, 3.5, 8, 0.09, 0.19).rotation.y = Math.PI / 2
  }

  // Feather contact shadows around feet and planters, including under the eaves.
  const patch = new T.PlaneGeometry()
  const shade = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    vertexShader: `
      varying vec2 coord;
      void main() {
        coord = position.xy;
        gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position,1.);
      }`,
    fragmentShader: `
      varying vec2 coord;
      void main() {
        gl_FragColor = vec4(.08,.08,.16,.42 * (1.-smoothstep(.05,.49,length(coord))));
      }`,
  })
  function shadow(parent, x, y, z, w, d = w) {
    part(parent, patch, 0xffffff, x, y + 0.002, z, w, d, 1, shade).rotation.x = -Math.PI / 2
  }
  const pot = new T.CylinderGeometry(1, 0.74, 1, 20)
  const blade = leafShape()
  const petal = new T.SphereGeometry(1, 8, 5)
  const leaves = [0x17635b, 0x298858, 0x8ebc46, 0x57a843, 0xb4d354, 0x28745f]
  function plant(parent, x, y, z, size, flowers = false) {
    const bush = group(parent, x, y, z)
    bush.scale.setScalar(size)
    for (let i = 0; i < 40; i++) {
      const length = 0.45 + random() * 0.72
      const leaf = part(
        bush,
        blade,
        leaves[i % leaves.length],
        0,
        0,
        0,
        0.18 + random() * 0.232,
        length,
        length,
        foliage,
      )
      leaf.rotation.set(-1.2 + random() * 1.85, i * 2.4, random() * 0.6, 'YXZ')
    }
    if (!flowers) return
    for (let i = 0; i < 11; i++) {
      const sprig = group(bush, random() - 0.5, 0.45 + random() * 0.5, random() - 0.5, i)
      rod(sprig, 0x45672f, 0, -0.46, 0, 0.013, 0.92)
      sprig.scale.setScalar(0.71 + 0.15 * Math.cos(i * 4))
      sprig.rotation.x = 0.54 + 0.31 * Math.sin(i)
      for (let j = 0; j < 5; j++) {
        const a = j * Math.PI * 0.4
        const color = [0xfff4d7, 0xff6163, 0xff9849, 0xff4970][i % 4]
        part(
          sprig,
          petal,
          color,
          0.075 * Math.sin(a),
          0.018,
          0.075 * Math.cos(a),
          0.057,
          0.028,
          0.086,
        ).rotation.set(-0.34, a, 0.22, 'YXZ')
      }
      part(sprig, petal, 0xffc244, 0, 0.05, 0, 0.039, 0.033, 0.039)
    }
  }
  function planter(parent, x, y, z, size, color, flowers) {
    shadow(parent, x, y, z, 2.6 * size)
    part(parent, pot, color, x, y + size * 0.45, z, size * 0.73, size * 0.9, size * 0.73)
    rod(parent, color, x, y + size * 0.88, z, size * 0.79, size * 0.17)
    rod(parent, 0x463931, x, y + size * 0.97, z, size * 0.68, 0.012)
    plant(parent, x, y + size, z, size, flowers)
  }
  for (let i = -12; i <= 12; i++) {
    const size = 0.19 + random() * 0.32
    planter(deck, i * 0.74, 0, 0.33, size, [0xb96544, 0x56818b, 0xd29868][Math.abs(i % 3)], i % 3 === 0)
    plant(deck, i * 0.74 + 0.28, 0.1, -0.03, 0.32)
  }
  for (let i = 0; i < 42; i++) {
    plant(deck, random() * 14 - 7, 3.85, random() * 0.5 - 0.28, 0.32 + random() * 0.5)
  }
  // Trails of ivy loop over the outer beam.
  for (const x of [-2.4, -1.95, -1.81, 1.02, 1.13, 1.8, 2.6, 3.35, 4.05, 4.48, 5, 6.2]) {
    const count = 7 + Math.floor(random() * 13)
    for (let j = 0; j < count; j++) {
      const u = x + 0.055 * Math.sin(j * 0.52)
      rod(deck, 0x5d723f, u, 3.82 - j * 0.045, 0.16, 0.009, 0.065).rotation.z = 0.62 * Math.cos(j * 0.52)
      const leaf = part(deck, blade, leaves[j % 6], u, 3.82 - j * 0.045, 0.16, 0.11, 0.11, 0.16, foliage)
      leaf.rotation.set(0.8, j % 2 ? -1 : 1, 0, 'YXZ')
    }
  }
  plant(deck, -2.69, 0.42, 1.45, 1.12)
  plant(deck, -2.17, 0.05, 1.95, 1.1, true)
  plant(deck, 2.9, 0.23, 3.82, 1.15)

  function chair(x, z, yaw) {
    const seat = group(deck, x, 0, z, yaw)
    shadow(seat, 0, 0, 0, 1, 0.93)
    for (const side of [-1, 1]) {
      plank(seat, cedar, side * 0.24, 0.235, 0.23, 0.056, 0.47, 0.056)
      plank(seat, cedar, side * 0.24, 0.52, -0.23, 0.06, 1.04, 0.058).rotation.x = -0.105
    }
    for (let j = -2; j <= 2; j++) {
      plank(seat, teak, j * 0.108, 0.47, 0.025, 0.102, 0.056, 0.53)
      plank(seat, teak, j * 0.088, 0.81, -0.26, 0.074, 0.43, 0.036).rotation.x = -0.105
    }
    plank(seat, cedar, 0, 1.047, -0.288, 0.55, 0.063, 0.062)
    plank(seat, cedar, 0, 0.59, -0.24, 0.55, 0.055, 0.055)
  }
  for (const x of [2.16, 5.18, 8.2]) {
    shadow(deck, x, 0, 1.63, 2.4, 1.9)
    for (const dx of [-0.65, 0.65]) {
      for (const dz of [-0.39, 0.39]) plank(deck, cedar, x + dx, 0.39, 1.63 + dz, 0.08, 0.78, 0.08)
    }
    for (const side of [-1, 1]) {
      plank(deck, cedar, x, 0.707, 1.63 + side * 0.4, 1.52, 0.12, 0.048)
    }
    for (let i = -3; i <= 3; i++) plank(deck, teak, x, 0.8, 1.63 + i * 0.153, 1.7, 0.07, 0.148)
    planter(deck, x, 0.84, 1.59, 0.164, 0x40859a, true)
    chair(x - 0.4, 0.86, 0.16)
    chair(x + 0.41, 0.84, -0.14)
    chair(x - 0.43, 2.55, Math.PI - 0.22)
    chair(x + 0.48, 2.48, Math.PI + 0.09)
  }
  lemonade(deck, parts, shadow)
  finish()
  return chime(deck)
}

function lemonade(deck, { group, rod, part, box }, shadow) {
  // A cold citrus drink on the near table.
  const glass = group(deck, 1.59, 0.838, 1.77, -0.72)
  shadow(glass, 0, 0, 0, 0.4)
  rod(glass, 0xca7741, 0, 0.008, 0, 0.119, 0.016)
  const juice = new T.MeshLambertMaterial({ emissive: 0xe66608, emissiveIntensity: 0.86 })
  part(glass, new T.CylinderGeometry(0.068, 0.066, 0.176, 24), 0xffb71b, 0, 0.118, 0, 1, 1, 1, juice)
  rod(glass, 0xffdc62, 0, 0.21, 0, 0.066, 0.012)
  const rim = new T.TorusGeometry(0.073, 0.004, 6, 24)
  for (const h of [0.024, 0.246]) part(glass, rim, 0xfff8d9, 0, h, 0, 1, 1, 1).rotation.x = Math.PI / 2
  const clear = new T.MeshPhongMaterial({ transparent: true, opacity: 0.22, shininess: 75, depthWrite: false })
  part(glass, new T.CylinderGeometry(0.074, 0.071, 0.22, 28), 0xe5ffff, 0, 0.135, 0, 1, 1, 1, clear)
  const straw = group(glass, 0.026, 0.207, 0)
  straw.rotation.z = -0.28
  rod(straw, 0xfff9e1, 0, 0.093, 0, 0.007, 0.19)
  for (let i = 0; i < 5; i++) rod(straw, 0xff5742, 0, 0.062 + 0.028 * i, 0, 0.0075, 0.013)
  const slice = group(glass, -0.064, 0.246, 0, 0.27)
  slice.rotation.x = Math.PI / 2
  rod(slice, 0xff870d, 0, 0, 0, 0.057, 0.015)
  rod(slice, 0xfff1ad, 0, 0.008, 0, 0.051, 0.003)
  part(slice, new T.CylinderGeometry(0.046, 0.046, 0.003, 24), 0xffcf28, 0, 0.01, 0, 1, 1, 1, juice)
  for (let i = 0; i < 4; i++) box(slice, 0xffefad, 0, 0.012, 0, 0.092, 0.002, 0.003).rotation.y = (i * Math.PI) / 4
}
