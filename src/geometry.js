import * as T from 'three'

export function randomSequence(seed) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    return seed / 4294967296
  }
}

// Batch repeated parts by geometry, including transforms from their parent groups.
export function batch(root, castShadow = false) {
  const shapes = new Map()
  const handles = new T.Group()
  const plain = new T.MeshLambertMaterial()
  const cube = new T.BoxGeometry()
  const ball = new T.IcosahedronGeometry(1, 0)
  const pole = new T.CylinderGeometry(1, 1, 1, 12)

  function part(parent, geometry, color, x, y, z, w, h, d, material = plain) {
    const object = new T.Object3D()
    const container = parent === root ? handles : parent
    container.add(object)
    object.position.set(x, y, z)
    object.scale.set(w, h, d)
    if (!shapes.has(geometry)) shapes.set(geometry, new Map())
    const materials = shapes.get(geometry)
    if (!materials.has(material)) materials.set(material, [])
    materials.get(material).push({ object, color })
    return object
  }
  function group(parent, x, y, z, yaw = 0) {
    const node = new T.Group()
    node.position.set(x, y, z)
    node.rotation.y = yaw
    const container = parent === root ? handles : parent
    container.add(node)
    return node
  }
  function finish() {
    handles.updateMatrixWorld()
    for (const [geometry, materials] of shapes) {
      for (const [material, parts] of materials) {
        const mesh = new T.InstancedMesh(geometry, material, parts.length)
        parts.forEach(({ object, color }, index) => {
          mesh.setMatrixAt(index, object.matrixWorld)
          mesh.setColorAt(index, new T.Color(color))
        })
        mesh.castShadow = mesh.receiveShadow = castShadow && !material.transparent
        root.add(mesh)
      }
    }
    handles.clear()
    shapes.clear()
  }
  return {
    part,
    group,
    finish,
    box: (parent, ...args) => part(parent, cube, ...args),
    rock: (parent, ...args) => part(parent, ball, ...args),
    rod: (parent, color, x, y, z, r, h) => part(parent, pole, color, x, y, z, r, h, r),
  }
}
