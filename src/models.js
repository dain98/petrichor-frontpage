import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

const cream = 0xfff3d1
const ink = 0x212340

function piece(parent, geometry, color, x, y, z) {
  const part = new T.Mesh(geometry, new T.MeshPhongMaterial({ color, shininess: 34, specular: 0x454552 }))
  part.position.set(x, y, z)
  parent.add(part)
  return part
}

function box(parent, color, x, y, z, w, h, d, r = .04) {
  return piece(parent, new RoundedBoxGeometry(w, h, d, 3, r), color, x, y, z)
}

function disc(parent, color, x, y, z, radius, depth) {
  const mesh = piece(parent, new T.CylinderGeometry(radius, radius, depth, 40), color, x, y, z)
  mesh.rotation.x = Math.PI / 2
  return mesh
}

function cutout(parent, shape, color, x, y, z, depth, bevel) {
  const geometry = new T.ExtrudeGeometry(shape, {
    depth, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 5
  })
  return piece(parent, geometry, color, x, y, z)
}

function Television(tv) {
  for (const side of [-1, 1]) {
    box(tv, ink, side * .74, -1.01, 0, .32, .25, .6, .09)
    box(tv, 0x574679, side * .25, .82, 0, .062, .94, .062).rotation.z = -side * .67
    piece(tv, new T.SphereGeometry(.093), 0xfbc184, side * .54, 1.18, 0)
  }
  box(tv, 0x9060ec, 0, -.19, 0, 2.39, 1.69, 1.23, .28)
  box(tv, 0x492575, -.19, -.19, .55, 1.76, 1.42, .28, .14)
  box(tv, 0x292359, -.19, -.19, .59, 1.64, 1.31, .3, .15)
  for (const y of [.24, -.14]) {
    disc(tv, ink, .86, y, .62, .165, .06)
    disc(tv, cream, .86, y, .69, .13, .11)
    box(tv, 0x9a6d72, .86, y, .75, .03, .16, .02).rotation.z = -.5
  }
  for (let i = 0; i < 3; i++) box(tv, ink, .86, -.47 - i * .108, .615, .32, .05, .03)
  const triangle = new T.Shape()
  triangle.moveTo(-.42, -.33)
  triangle.quadraticCurveTo(-.6, -.33, -.46, -.06)
  triangle.lineTo(-.13, .49)
  triangle.quadraticCurveTo(0, .67, .13, .49)
  triangle.lineTo(.46, -.06)
  triangle.quadraticCurveTo(.6, -.33, .42, -.33)
  triangle.closePath()
  for (const [size, z, color] of [[1, .745, 0x96ddff], [.7, .777, 0x282151], [.38, .81, 0xc695ff]]) {
    cutout(tv, triangle, color, -.19, -.27, z, .015, .01).scale.set(size, size, 1)
  }
  tv.rotation.set(.18, -.39, -.07)
}

function Tickets(pair) {
  for (const back of [true, false]) {
    const ticket = new T.Group()
    pair.add(ticket)
    ticket.position.set(back ? -.08 : .04, back ? .22 : -.24, back ? -.24 : .17)
    ticket.rotation.z = back ? .46 : .13
    const shape = new T.Shape()
    shape.moveTo(-1.23, -.68)
    shape.lineTo(1.23, -.68)
    shape.lineTo(1.23, -.24)
    shape.absarc(1.23, 0, .24, -Math.PI / 2, Math.PI / 2, true)
    shape.lineTo(1.23, .68)
    shape.lineTo(-1.23, .68)
    shape.lineTo(-1.23, .24)
    shape.absarc(-1.23, 0, .24, Math.PI / 2, -Math.PI / 2, true)
    shape.closePath()
    cutout(ticket, shape, back ? 0xffad28 : 0xff5445, 0, 0, -.09, .18, .07)
    for (let i = -2; i <= 2; i++) box(ticket, cream, .55, i * .26, .16, .052, .15, .032)
    for (const y of [-.52, .52]) box(ticket, cream, -.34, y, .16, 1.44, .044, .035)
    const star = new T.Shape()
    for (let i = 0; i < 10; i++) {
      const angle = i * Math.PI / 5
      const r = i % 2 ? .19 : .38
      star[i ? 'lineTo' : 'moveTo'](Math.sin(angle) * r, Math.cos(angle) * r)
    }
    star.closePath()
    cutout(ticket, star, cream, -.34, 0, .17, .025, .027)
  }
  pair.rotation.set(.24, .35, .09)
}

function Books(stack) {
  const colors = [0xe17739, 0xffb439, 0x10ad9c]
  colors.forEach((color, i) => {
    const book = new T.Group()
    stack.add(book)
    book.position.y = (i - 1) * .55
    book.rotation.y = [.06, -.21, .12][i]
    box(book, cream, 0, 0, 0, 1.92, .38, 1.46)
    for (const y of [-.22, .22]) box(book, color, 0, y, 0, 2.12, .11, 1.62)
    box(book, color, -1, 0, 0, .25, .54, 1.62, .12)
    for (const z of [-.55, .55]) box(book, cream, -1.02, 0, z, .23, .53, .09)
    if (i === 2) {
      box(book, 0xffcd45, 0, .28, 0, .75, .025, .46)
      box(book, 0xd33837, .42, -.16, .84, .29, .69, .08)
      box(book, 0xd33837, .42, .14, .73, .29, .08, .3)
    }
  })
  stack.rotation.set(.4, .55, -.04)
}

function Controller(pad) {
  const outline = new T.Shape()
  outline.moveTo(-.76, .6)
  outline.lineTo(.76, .6)
  outline.bezierCurveTo(1.25, .6, 1.37, -.73, 1.14, -.77)
  outline.bezierCurveTo(.85, -.92, .67, -.35, .45, -.35)
  outline.lineTo(-.45, -.35)
  outline.bezierCurveTo(-.67, -.35, -.85, -.92, -1.14, -.77)
  outline.bezierCurveTo(-1.37, -.73, -1.25, .6, -.76, .6)
  cutout(pad, outline, 0xe3e4fa, 0, 0, -.21, .42, .17)
  for (const side of [-1, 1]) {
    box(pad, ink, side * .79, .73, -.09, .54, .21, .4, .09)
    box(pad, 0x545376, side * .13, -.08, .415, .18, .085, .09).rotation.z = .34
  }
  disc(pad, 0xbab9d5, -.76, .15, .38, .415, .04)
  box(pad, ink, -.76, .15, .45, .67, .22, .17)
  box(pad, ink, -.76, .15, .45, .22, .67, .17)
  ;[0xf83d57, 0xffbc22, 0x4289fd, 0x11bb92].forEach((color, i) => {
    const a = i * Math.PI / 2
    const x = .76 + Math.cos(a) * .26, y = .15 + Math.sin(a) * .26
    disc(pad, ink, x, y, .4, .153, .052)
    disc(pad, color, x, y, .465, .122, .14)
  })
  pad.rotation.set(.37, -.25, -.23)
}

function MediaCMS(media) {
  // A film clapperboard: coral slate with a play mark, striped hinged stick on top.
  box(media, 0xff5a4e, 0, -.3, 0, 2.3, 1.5, .3, .09)
  box(media, 0x3a2a55, 0, -.3, .15, 2.02, 1.22, .03, .06)
  const triangle = new T.Shape()
  triangle.moveTo(-.34, -.3)
  triangle.quadraticCurveTo(-.34, -.42, -.16, -.33)
  triangle.lineTo(.38, -.02)
  triangle.quadraticCurveTo(.54, .08, .38, .19)
  triangle.lineTo(-.16, .5)
  triangle.quadraticCurveTo(-.34, .59, -.34, .47)
  triangle.closePath()
  cutout(media, triangle, cream, -.02, -.3, .17, .02, .015)
  box(media, cream, 0, .53, 0, 2.3, .16, .3, .05)
  for (let i = 0; i < 4; i++) {
    const stripe = box(media, ink, -.62 + i * .52, .53, 0, .22, .18, .32, .02)
    stripe.rotation.z = -.6
  }
  const stick = new T.Group()
  media.add(stick)
  stick.position.set(-1.15, .62, 0)
  stick.rotation.z = .24
  box(stick, cream, 1.15, .16, 0, 2.3, .32, .3, .07)
  for (let i = 0; i < 4; i++) {
    const stripe = box(stick, ink, .5 + i * .52, .16, 0, .22, .34, .32, .02)
    stripe.rotation.z = -.6
  }
  disc(media, 0xfbc184, -1.02, .57, .19, .1, .06)
  media.rotation.set(.16, -.36, -.05)
}

function Folder(folder) {
  box(folder, 0xd58a23, -.59, .79, -.34, 1.1, .5, .18, .09)
  box(folder, 0xe89327, 0, 0, -.32, 2.4, 1.7, .25, .12)
  box(folder, cream, 0, 0, 0, 2.2, 1.54, .4, .08)
  box(folder, 0xffbe3c, 0, -.18, .35, 2.4, 1.42, .23, .11).rotation.x = .22
  folder.rotation.set(.2, -.4, -.06)
}

export const models = { Television, Tickets, Books, Controller, MediaCMS, Folder }
