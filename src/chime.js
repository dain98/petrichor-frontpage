import * as T from 'three'

// A Japanese glass wind bell. The paper sail hangs from the striker inside.
export function chime(scene) {
  const hanger = new T.Group()
  const sail = new T.Group()
  scene.add(hanger)
  hanger.position.set(3.06, 3.66, 0.1)
  hanger.scale.setScalar(0.0054)
  hanger.add(sail)
  sail.position.y = -102

  const brass = new T.MeshPhongMaterial({ color: 0xffbd55, specular: 0xfff2c7 })
  const cord = new T.MeshBasicMaterial({ color: 0x653526 })
  function strand(group, length) {
    const thread = new T.Mesh(new T.CylinderGeometry(0.86, 0.86, length, 8), cord)
    thread.position.y = -length / 2
    group.add(thread)
    const bead = new T.Mesh(new T.SphereGeometry(4, 20, 16), brass)
    bead.position.y = -length
    group.add(bead)
  }
  strand(hanger, 66)
  strand(sail, 48)
  const glass = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    vertexShader: `
      varying vec3 N;
      varying vec3 V;
      void main() {
        vec4 p = modelViewMatrix * vec4(position,1.);
        N = normalMatrix * normal;
        V = -p.xyz;
        gl_Position = projectionMatrix * p;
      }`,
    fragmentShader: `
      varying vec3 N;
      varying vec3 V;
      void main() {
        vec3 n = normalize(N);
        float edge = pow(1.-abs(dot(n,normalize(V))), 2.);
        vec3 r = reflect(-normalize(V),n);
        float sky = smoothstep(-.11,.4,r.y);
        float glint = pow(max(dot(r,normalize(vec3(-.9,.55,-.5))),0.),32.);
        vec3 glass = mix(vec3(.02,.41,.57), vec3(.28,.9,1.), sky);
        float shine = edge * .72 + glint;
        gl_FragColor = vec4(mix(glass,vec3(1.,1.,.91),shine), .21+.13*sky+shine);
      }`,
  })
  const bell = new T.Mesh(new T.SphereGeometry(36, 48, 32, 0, Math.PI * 2, 0, 2.36), glass)
  bell.position.y = -104
  hanger.add(bell)
  for (const [radius, y] of [
    [25.4, -129.5],
    [31.7, -121],
    [7, -69],
  ]) {
    const rim = new T.Mesh(new T.TorusGeometry(radius, 1, 8, 48), brass)
    rim.position.y = y
    rim.rotation.x = Math.PI / 2
    hanger.add(rim)
  }
  const striker = new T.Mesh(new T.SphereGeometry(7), brass)
  striker.position.y = -22
  sail.add(striker)
  const map = paintTag()
  const color = map ? 0xffffff : 0x20aabb
  const tag = new T.Mesh(new T.PlaneGeometry(24, 80), new T.MeshBasicMaterial({ map, color, side: T.DoubleSide }))
  tag.position.y = -90
  sail.add(tag)
  return (t) => {
    hanger.rotation.z = -0.05 + 0.06 * Math.sin(t * 1.55)
    sail.rotation.z = -0.23 + 0.2 * Math.sin(t * 1.55 - 1.1) + 0.07 * Math.sin(t * 2.82)
    tag.rotation.y = -0.4 + 0.68 * Math.sin(t * 1.3)
  }
}

function paintTag() {
  const paper = document.createElement('canvas')
  paper.width = 96
  paper.height = 320
  const ctx = paper.getContext('2d')
  if (!ctx) return null
  const sky = ctx.createLinearGradient(0, 0, 0, 320)
  sky.addColorStop(0, '#074f87')
  sky.addColorStop(0.72, '#1dc8ce')
  sky.addColorStop(1, '#ffefb4')
  ctx.fillStyle = sky
  ctx.fillRect(0, 0, 96, 320)
  ctx.fillStyle = '#fff9e1'
  ctx.beginPath()
  ctx.arc(48, 119, 25, 0, Math.PI * 2)
  ctx.fill()
  ctx.strokeStyle = ctx.fillStyle
  ctx.lineWidth = 4
  for (let y = 156; y < 215; y += 17) {
    ctx.beginPath()
    ctx.moveTo(0, y)
    ctx.bezierCurveTo(38, y - 21, 58, y + 21, 96, y)
    ctx.stroke()
  }
  const map = new T.CanvasTexture(paper)
  map.colorSpace = T.SRGBColorSpace
  return map
}
