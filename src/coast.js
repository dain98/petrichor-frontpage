import * as T from 'three'
import { batch, randomSequence } from './geometry.js'
import { seaLevel } from './sea.js'
import { sky } from './sky.js'

function island(parent, random, tree, x, z, width, depth, height, trees, houses) {
  const geometry = new T.PlaneGeometry(width, depth, 92, 64)
  geometry.rotateX(-Math.PI / 2)
  const points = geometry.attributes.position
  const colors = []
  const peaks = Array.from({ length: 10 }, () => [random() - 0.5, random() * 0.42 - 0.35, 0.22 + random() * 0.7])
  function elevation(u, v) {
    let peak = 0
    for (const [a, b, scale] of peaks) {
      peak = Math.max(peak, scale * Math.max(0, 1 - Math.hypot(u - a, v - b)))
    }
    const detail =
      0.065 * Math.sin(u * 19 + v * 7) +
      0.052 * Math.cos(v * 18 - u * 13) +
      0.026 * Math.sin(u * 47 + v * 31) +
      0.013 * Math.cos(u * 93 - v * 60)
    return height * (peak + detail) * Math.max(0, 1 - u * u - v * v) - 1.15
  }
  for (let i = 0; i < points.count; i++) {
    const u = (2 * points.getX(i)) / width,
      v = (2 * points.getZ(i)) / depth
    const y = elevation(u, v)
    points.setY(i, y)
    const color = new T.Color(0x669e45).lerp(new T.Color(0x136265), Math.min(1, (y / height) * 1.4))
    if (y < 0.76) color.set(0xffdd97)
    else if (y > height * 0.57 && random() > 0.55) color.set(0x64806e)
    colors.push(...color.multiplyScalar(0.78 + 0.32 * random()).toArray())
  }
  geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geometry.computeVertexNormals()
  const hill = new T.Mesh(geometry, new T.MeshLambertMaterial({ vertexColors: true }))
  hill.position.set(x, seaLevel, z)
  parent.add(hill)
  for (let i = 0; i < trees; i++) {
    const u = random() * 2 - 1,
      v = random()
    const y = elevation(u, v)
    if (y < 1 || y > height * 0.5) continue
    const size = 0.45 + random() * 1.5
    const px = x + (u * width) / 2,
      pz = z + (v * depth) / 2
    if (houses && y < 5 && u > -0.8 && random() > 0.56) {
      houses(px, seaLevel + y, pz, size)
    } else {
      tree(px, seaLevel + y, pz, size)
    }
  }
}

function sailingBoat(x, z, scale, angle, stripe) {
  const boat = new T.Group()
  const { box, part, rod, finish } = batch(boat)
  const hull = new T.CylinderGeometry(1, 0.74, 1, 18)
  part(boat, hull, 0xfdf5df, 0, 0.16, 0, 1.95, 0.55, 0.65)
  part(boat, hull, stripe, 0, 0.43, 0, 1.98, 0.13, 0.66)
  box(boat, 0xfff9e9, -0.32, 0.61, 0, 1.42, 0.39, 0.79)
  box(boat, 0x294e65, -0.32, 0.66, 0, 1.12, 0.16, 0.81)
  rod(boat, 0x7d6458, 0.23, 2.9, 0, 0.026, 5.2)
  box(boat, 0x936548, -0.63, 1.1, 0, 1.92, 0.055, 0.06)
  for (const end of [-1, 1]) {
    const rigging = rod(boat, 0x897d70, 0.23 + end * 0.85, 2.67, 0, 0.009, 4.62)
    rigging.rotation.z = end * 0.369
    for (const u of [-0.62, -0.19]) box(boat, 0xf7ecce, u, 0.66, end * 0.41, 0.038, 0.17, 0.04)
    for (let j = -3; j <= 3; j++) rod(boat, 0xfffbeb, j * 0.44, 0.62, end * (0.56 - 0.017 * j * j), 0.018, 0.33)
    box(boat, 0xe2d8cf, 0, 0.78, end * 0.49, 2.73, 0.025, 0.034)
  }
  part(boat, new T.ConeGeometry(0.14, 0.64, 3), 0xe74d2f, -0.08, 5.43, 0, 1, 1, 1).rotation.z = Math.PI / 2
  finish()
  for (const side of [-1, 1]) {
    const sail = new T.PlaneGeometry(1, 1, 8, 12)
    const p = sail.attributes.position
    for (let i = 0; i < p.count; i++) {
      const u = p.getX(i) + 0.5,
        v = p.getY(i) + 0.5
      p.setXYZ(
        i,
        0.23 + side * (0.055 + u * 1.71 * (1 - v)),
        1.16 + v * (side < 0 ? 4.16 : 3.53),
        0.39 * Math.sin(u * Math.PI) * (1 - v),
      )
    }
    sail.computeVertexNormals()
    boat.add(
      new T.Mesh(sail, new T.MeshLambertMaterial({ color: side < 0 ? 0xfff9df : stripe, side: T.DoubleSide })),
    )
  }
  boat.position.set(x, seaLevel, z)
  boat.rotation.y = angle
  boat.scale.setScalar(scale)
  return boat
}

function flock(scene) {
  const wing = new T.BufferGeometry()
  wing.setAttribute(
    'position',
    new T.Float32BufferAttribute(
      [0, 0, 0, 0.29, 0.15, -0.12, 0.24, 0.09, 0.1, 0.61, 0.11, 0.13, 0.85, 0.04, 0.27],
      3,
    ),
  )
  wing.setIndex([0, 1, 2, 2, 1, 3, 2, 3, 4])
  wing.computeVertexNormals()
  const body = new T.SphereGeometry(1, 8, 6)
  const material = new T.MeshLambertMaterial({ color: 0xfff6dc, side: T.DoubleSide })
  const gulls = Array.from({ length: 7 }, () => {
    const bird = new T.Group()
    const left = new T.Mesh(wing, material)
    const right = left.clone()
    left.scale.x = -1
    const breast = new T.Mesh(body, material)
    breast.scale.set(0.072, 0.084, 0.29)
    bird.add(left, right, breast)
    scene.add(bird)
    return bird
  })
  return (t) =>
    gulls.forEach((bird, i) => {
      const angle = t * 0.074 + i * 0.087 - 0.71
      bird.position.set(43 * Math.sin(angle), 6 + 1.8 * Math.sin(t * 0.7 + i * 5), -51 + 19 * Math.cos(angle))
      bird.rotation.y = Math.atan2(-43 * Math.cos(angle), 19 * Math.sin(angle))
      bird.rotation.z = 0.19 * Math.sin(t + i)
      const flap = 0.1 + 0.42 * Math.sin(t * 4.6 + i) * Math.max(0, Math.sin(t * 0.61 + i))
      bird.children[0].rotation.z = -flap
      bird.children[1].rotation.z = flap
    })
}

export function buildCoast(scene) {
  const random = randomSequence(1980732630)
  const drift = sky(scene)
  const buildings = new T.Group()
  scene.add(buildings)
  const { box, rock, rod, part, finish } = batch(buildings)
  const roof = new T.ConeGeometry(1, 1, 4)
  function village(x, y, z, size) {
    box(buildings, 0xfff0cf, x, y, z, size * 1.4, size * 2, size)
    part(buildings, roof, 0xe57143, x, y + 1.23 * size, z, 1.15 * size, 0.55 * size, 0.85 * size).rotation.y =
      0.785
    box(buildings, 0x88594b, x, y, z + 0.51 * size, 0.23 * size, 0.76 * size, 0.06)
    for (const dx of [-0.35, 0.35]) {
      box(buildings, 0x36607c, x + dx * size, y + 0.65 * size, z + 0.51 * size, 0.25 * size, 0.31 * size, 0.05)
    }
  }
  const tree = (x, y, z, r) => rock(buildings, random() < 0.5 ? 0x498739 : 0x2b7958, x, y, z, r, r * 1.27, r)
  for (const args of [
    [26, -355, 287, 176, 63, 500],
    [190, -275, 235, 170, 77, 600],
    [57, -192, 195, 109, 31, 2100, village],
    [154, -135, 136, 78, 30, 1150, village],
    [-208, -149, 170, 119, 52, 950],
    [-106, -93, 68, 76, 17, 580],
    [176, 8, 140, 124, 32, 720],
    [-230, 59, 227, 134, 66, 440],
  ])
    island(buildings, random, tree, ...args)

  // Beacon on a rocky outcrop just off the village.
  const tower = new T.CylinderGeometry(0.97, 1.45, 7, 16)
  for (let i = 0; i < 74; i++) {
    const a = random() * 6.28,
      r = random() * 8
    rock(
      buildings,
      i % 2 ? 0x888278 : 0x63747a,
      50 + Math.sin(a) * r,
      seaLevel,
      -93 + Math.cos(a) * r * 0.56,
      2,
      3 - r * 0.28,
      1.6,
    )
  }
  part(buildings, tower, 0xfff5d7, 50, seaLevel + 5, -93, 1, 1, 1)
  rod(buildings, 0xc44634, 50, seaLevel + 6, -93, 1.23, 1.22)
  rod(buildings, 0x384759, 50, seaLevel + 8.55, -93, 1.55, 0.32)
  rod(buildings, 0xffcd63, 50, seaLevel + 9.34, -93, 0.84, 1.43)
  part(buildings, new T.ConeGeometry(1.33, 1.12, 12), 0xd64a38, 50, seaLevel + 10.55, -93, 1, 1, 1)
  for (let j = 0; j < 12; j++) {
    const a = (j * Math.PI) / 6
    for (const r of [0.84, 1.46]) {
      const h = r < 1 ? 1.55 : 0.68
      rod(buildings, 0x303c4d, 50 + Math.sin(a) * r, seaLevel + 8.63 + h / 2, -93 + Math.cos(a) * r, 0.042, h)
    }
  }
  part(buildings, new T.TorusGeometry(1.46, 0.055, 6, 24), 0x344153, 50, seaLevel + 9.3, -93, 1, 1, 1).rotation.x =
    Math.PI / 2
  for (const y of [3.6, 5, 7.45]) {
    box(buildings, 0x263347, 49.35, seaLevel + y, -92.15, 0.33, 0.62, 0.58).rotation.y = -0.65
  }
  rod(buildings, 0x344153, 50, seaLevel + 11.31, -93, 0.061, 1.23)
  finish()
  const boats = [
    [-23, -49, 0.84, 0.29, 0xffecd2],
    [10, -56, 0.93, -0.53, 0xf67a44],
    [-5, -94, 0.63, 0.65, 0xfaf3d4],
    [28, -86, 0.66, -0.34, 0xffbd52],
    [-47, -114, 0.53, 0.2, 0xfdf8ee],
    [57, -51, 1.11, 0.22, 0xf5c563],
    [-39, -21, 0.88, 0.83, 0xff7555],
    [6, -120, 0.58, 0.2, 0xfff4c4],
  ].map((args) => sailingBoat(...args))
  scene.add(...boats)
  const birds = flock(scene)
  return (t) => {
    birds(t)
    drift(t)
    boats.forEach((boat, i) => {
      const phase = t * (1.1 + 0.07 * i) + i * 4.3
      boat.rotation.z = Math.sin(phase) * 0.042
      boat.position.y = seaLevel + 0.084 * Math.sin(phase + 0.76)
    })
  }
}
