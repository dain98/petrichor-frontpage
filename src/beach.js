import * as T from 'three'
import { batch, randomSequence } from './geometry.js'
import { seaLevel } from './sea.js'

// Paired leaflets sweep out from a tapered spine, drooping at the tips.
function palmFrond() {
  const vertices = [],
    colors = [],
    indices = []
  const arch = (x) => x * (1.1 - 1.55 * x)
  function strip(points, shade) {
    const base = vertices.length / 3
    points.forEach(([x, y, z], i) => {
      vertices.push(x, y, z)
      colors.push(shade, shade, 0.86 * shade)
      if (i < 2) return
      const j = base + i
      if (i % 2) indices.push(j - 2, j - 1, j)
      else indices.push(j - 2, j, j - 1)
    })
  }
  const stem = []
  for (let i = 0; i <= 18; i++) {
    const x = i / 18
    stem.push([x, arch(x), -0.024], [x, arch(x), 0.024])
    if (!i) continue
    for (const side of [-1, 1]) {
      const u = x * 0.89 + 0.06
      const w = side * 0.54 * Math.sin(Math.PI * u) ** 0.65
      const y = arch(u)
      strip(
        [
          [u - 0.04, arch(u - 0.04), 0],
          [u + 0.018, arch(u + 0.018), 0],
          [u + 0.007, y - 0.045, w * 0.56],
          [u + 0.062, y - 0.065, w * 0.56],
          [u + 0.14, y - 0.22, w],
        ],
        0.68 + 0.3 * x + 0.13 * Math.sin(i * 37 + side),
      )
    }
  }
  strip(stem, 1.22)
  const leaf = new T.BufferGeometry()
  leaf.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  leaf.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  leaf.setIndex(indices)
  leaf.computeVertexNormals()
  return leaf
}

export function beach(scene, foliage) {
  const random = randomSequence(995)
  const shore = new T.Group()
  scene.add(shore)
  const { group, part, box, rock, rod, finish } = batch(shore, true)
  const sand = new T.PlaneGeometry(64, 36, 75, 28)
  sand.rotateX(-Math.PI / 2)
  const points = sand.attributes.position
  const colors = []
  for (let i = 0; i < points.count; i++) {
    const x = points.getX(i),
      z = points.getZ(i)
    const y = 0.139 * (z + 12 + Math.sin(x * 0.41) * 0.64 + Math.sin(x * 0.93) * 0.21)
    points.setY(i, seaLevel + y)
    const tint = new T.Color(y < 0.24 ? 0xe7ba78 : 0xffe2a0)
    colors.push(...tint.multiplyScalar(0.9 + random() * 0.1).toArray())
  }
  sand.computeVertexNormals()
  sand.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  const ground = new T.Mesh(sand, new T.MeshLambertMaterial({ vertexColors: true }))
  ground.receiveShadow = true
  shore.add(ground)

  const trunk = new T.CylinderGeometry(0.94, 1.08, 1, 9)
  const leaf = palmFrond()
  for (const [x, z, size] of [
    [-7.66, -4, 0.99],
    [7.65, -5, 1.11],
    [-9, -7, 0.82],
    [11, -2, 0.92],
  ]) {
    const palm = group(shore, x, seaLevel + 0.139 * (z + 11), z, random() * 4)
    palm.scale.setScalar(size)
    for (let j = 0; j < 23; j++) {
      const radius = 0.25 - j * 0.004
      part(
        palm,
        trunk,
        j % 2 ? 0xaa7240 : 0x936138,
        0.0016 * j * j,
        j * 0.22,
        0,
        radius,
        0.238,
        radius,
      ).rotation.z = -0.014 * j
    }
    for (let j = 0; j < 18; j++) {
      const frond = group(palm, 0.8, 4.99, 0, j * 2.4)
      frond.rotation.order = 'YXZ'
      frond.rotation.z = random() * 0.82 - 0.36
      part(frond, leaf, j % 2 ? 0x167058 : 0x78b542, 0, 0, 0, 2.8, 2.1, 0.97, foliage)
    }
    for (let i = 0; i < 5; i++)
      rock(palm, 0x795126, 0.8 + 0.26 * Math.sin(i * 2), 4.72, 0.28 * Math.cos(i * 2), 0.18, 0.21, 0.19)
  }

  const sector = new T.ConeGeometry(1, 0.4, 3, 1, true, 0, Math.PI / 6)
  const fabric = new T.MeshLambertMaterial({ side: T.DoubleSide })
  for (const x of [-11, -3.9, 4.4, 13]) {
    const z = -7.6 + random()
    const stand = group(shore, x, seaLevel + 0.139 * (z + 12), z, 0.18 * Math.sin(x))
    const stripe = x < 0 ? 0xf25f40 : 0x21a9c1
    rod(stand, 0xd59051, 0, 1.05, 0, 0.035, 2.3)
    for (let i = 0; i < 12; i++) {
      part(stand, sector, i % 2 ? 0xfff5d8 : stripe, 0, 1.94, 0, 1.56, 1.25, 1.56, fabric).rotation.y =
        (i * Math.PI) / 6
    }
    for (const side of [-1, 1]) {
      const lounger = group(stand, side * 0.66, 0, -0.5, side * 0.18)
      box(lounger, 0xca8443, 0, 0.22, 0, 0.75, 0.12, 1.9)
      box(lounger, 0xfff3cc, 0, 0.32, -0.36, 0.7, 0.12, 1.15)
      box(lounger, 0xfff3cc, 0, 0.55, 0.54, 0.7, 0.12, 0.89).rotation.x = -0.54
      box(lounger, stripe, 0, 0.39, -0.62, 0.71, 0.024, 0.35)
      for (const dz of [-0.7, 0.7]) box(lounger, 0x985039, 0, 0.07, dz, 0.67, 0.27, 0.065)
    }
  }
  finish()
}
