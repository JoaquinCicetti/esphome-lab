// Places the parts on the perfboard by hole name, as in docs/devices/water-tank-filler.md.
// Millimetres, z up, origin at the board's front left corner on the component side.
import * as THREE from 'three'

export const BOARD = { width: 70, length: 50, thickness: 1.6 }

const PITCH = 2.54
const COLUMNS = 24
const ROWS = 18
const FIRST_COLUMN_X = (BOARD.width - (COLUMNS - 1) * PITCH) / 2
const FIRST_ROW_Y = BOARD.length - (BOARD.length - (ROWS - 1) * PITCH) / 2
const CORNER_HOLE_INSET = 2.5
const TEXTURE_SCALE = 14

const HEADER_HEIGHT = 8.5
const DEV_BOARD_BOTTOM = 10.7
const DEV_BOARD_TOP = 12.3
const QUARTER_TURN = Math.PI / 2

const plastic = (color: string) => new THREE.MeshStandardMaterial({ color, roughness: 0.55 })
const metal = (color: string) => new THREE.MeshStandardMaterial({ color, roughness: 0.32, metalness: 0.85 })

const BLACK = plastic('#1d2022')
const TERMINAL = plastic('#2f7fb5')
const TIN = metal('#cfd3d6')
const GOLD = metal('#d8b04c')

type Point = [x: number, y: number, z: number]

/** Centre of a hole such as "A3", at height z over the component side. */
export function hole(name: string, z = 0): THREE.Vector3 {
  const column = name.charCodeAt(0) - 'A'.charCodeAt(0)
  const row = Number(name.slice(1)) - 1
  return new THREE.Vector3(FIRST_COLUMN_X + column * PITCH, FIRST_ROW_Y - row * PITCH, z)
}

function box(size: Point, at: Point, material: THREE.Material) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(...size), material)
  mesh.position.set(...at)
  return mesh
}

/** A cylinder standing on z. */
function post(radius: number, height: number, at: Point, material: THREE.Material) {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, height, 28), material)
  mesh.rotation.x = QUARTER_TURN
  mesh.position.set(...at)
  return mesh
}

function wire(points: Array<THREE.Vector3>, radius: number, material: THREE.Material) {
  const curve = new THREE.CatmullRomCurve3(points, false, 'centripetal')
  return new THREE.Mesh(new THREE.TubeGeometry(curve, points.length * 12, radius, 10), material)
}

function boardTexture(side: 'components' | 'solder') {
  const canvas = document.createElement('canvas')
  canvas.width = BOARD.width * TEXTURE_SCALE
  canvas.height = BOARD.length * TEXTURE_SCALE
  const context = canvas.getContext('2d')
  if (!context) {
    throw new Error('2D canvas is not available')
  }
  const dot = (x: number, y: number, radius: number, color: string) => {
    context.fillStyle = color
    context.beginPath()
    context.arc(x * TEXTURE_SCALE, (BOARD.length - y) * TEXTURE_SCALE, radius * TEXTURE_SCALE, 0, Math.PI * 2)
    context.fill()
  }
  context.fillStyle = side === 'solder' ? '#b98a4c' : '#d3ab6b'
  context.fillRect(0, 0, canvas.width, canvas.height)
  for (let column = 0; column < COLUMNS; column++) {
    for (let row = 0; row < ROWS; row++) {
      const x = FIRST_COLUMN_X + column * PITCH
      const y = FIRST_ROW_Y - row * PITCH
      if (side === 'solder') {
        dot(x, y, 0.95, '#cf7a45')
      }
      dot(x, y, 0.45, '#4a3a26')
    }
  }
  for (const x of [CORNER_HOLE_INSET, BOARD.width - CORNER_HOLE_INSET]) {
    for (const y of [CORNER_HOLE_INSET, BOARD.length - CORNER_HOLE_INSET]) {
      dot(x, y, 1.1, '#33291c')
    }
  }
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = 8
  return texture
}

function bareBoard() {
  const edge = plastic('#b98a4c')
  const top = new THREE.MeshStandardMaterial({ map: boardTexture('components'), roughness: 0.7 })
  // The box maps its lower face with y reversed, so turn the texture to match.
  const solderTexture = boardTexture('solder')
  solderTexture.wrapT = THREE.RepeatWrapping
  solderTexture.repeat.y = -1
  const bottom = new THREE.MeshStandardMaterial({ map: solderTexture, roughness: 0.7 })
  const geometry = new THREE.BoxGeometry(BOARD.width, BOARD.length, BOARD.thickness)
  const mesh = new THREE.Mesh(geometry, [edge, edge, edge, edge, top, bottom])
  mesh.position.set(BOARD.width / 2, BOARD.length / 2, -BOARD.thickness / 2)
  return mesh
}

function screwTerminal(first: string, second: string) {
  const group = new THREE.Group()
  const middle = hole(first).add(hole(second)).multiplyScalar(0.5)
  group.add(box([10.16, 7.6, 10], [middle.x, middle.y, 5], TERMINAL))
  for (const name of [first, second]) {
    const { x, y } = hole(name)
    group.add(post(1.7, 0.6, [x, y, 10.1], TIN))
    group.add(box([0.5, 2.6, 0.3], [x, y, 10.45], BLACK))
    group.add(box([3.4, 0.4, 3.6], [x, y + 3.8, 3.2], BLACK))
  }
  return group
}

function capacitor() {
  const group = new THREE.Group()
  const middle = hole('O2').add(hole('O4')).multiplyScalar(0.5)
  group.add(post(4, 11.5, [middle.x, middle.y, 6.2], plastic('#24324f')))
  group.add(post(3.5, 0.2, [middle.x, middle.y, 12], TIN))
  const stripe = new THREE.Mesh(new THREE.CylinderGeometry(4.04, 4.04, 11, 12, 1, true, -0.35, 0.7), plastic('#c9d0da'))
  stripe.rotation.x = QUARTER_TURN
  stripe.position.set(middle.x, middle.y, 6.2)
  group.add(stripe)
  return group
}

function diode() {
  const group = new THREE.Group()
  const cathode = hole('F5')
  const anode = hole('J5')
  const middleX = (cathode.x + anode.x) / 2
  const alongColumns = (radius: number, length: number, x: number, material: THREE.Material) => {
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, length, 24), material)
    mesh.rotation.z = QUARTER_TURN
    mesh.position.set(x, cathode.y, 1.6)
    return mesh
  }
  group.add(alongColumns(1.35, 5.2, middleX, BLACK))
  group.add(alongColumns(1.38, 0.8, middleX - 1.7, TIN))
  group.add(wire([hole('F5', -0.5), hole('F5', 1.3), hole('G5', 1.6)], 0.35, TIN))
  group.add(wire([hole('J5', -0.5), hole('J5', 1.3), hole('I5', 1.6)], 0.35, TIN))
  return group
}

function transistor() {
  const group = new THREE.Group()
  const { x, y } = hole('K2')
  const outline = new THREE.Shape()
  // Flat face toward row 1, round face toward row 3.
  outline.absarc(0, 0, 2.4, Math.PI - 0.45, Math.PI * 2 + 0.45, false)
  outline.closePath()
  const body = new THREE.Mesh(new THREE.ExtrudeGeometry(outline, { depth: 4.6, bevelEnabled: false, curveSegments: 28 }), BLACK)
  body.position.set(x, y, 3.4)
  group.add(body)
  group.add(wire([hole('J2', -0.5), hole('J2', 1.6), new THREE.Vector3(x - 1.27, y, 3.6)], 0.28, TIN))
  group.add(wire([hole('K2', -0.5), hole('K2', 1.6), new THREE.Vector3(x, y, 3.6)], 0.28, TIN))
  group.add(wire([hole('L2', -0.5), hole('L2', 1.6), new THREE.Vector3(x + 1.27, y, 3.6)], 0.28, TIN))
  return group
}

function standingResistor(foot: string, end: string, bands: Array<string>) {
  const group = new THREE.Group()
  const { x, y } = hole(foot)
  group.add(post(1.1, 6, [x, y, 4], plastic('#d9c19a')))
  bands.forEach((color, index) => {
    group.add(post(1.14, 0.6, [x, y, 6.1 - index * 1.3], plastic(color)))
  })
  const between = hole(foot).lerp(hole(end), 0.5).setZ(9)
  group.add(wire([hole(foot, 7), hole(foot, 8.2), between, hole(end, 8.2), hole(end, -0.5)], 0.28, TIN))
  return group
}

function sensorHeader() {
  const group = new THREE.Group()
  const { x, y } = hole('S2')
  group.add(box([7.62, 2.5, 2.5], [x, y, 1.25], BLACK))
  for (const name of ['R2', 'S2', 'T2']) {
    group.add(box([0.64, 0.64, 8.5], [hole(name).x, y, 4.25], GOLD))
  }
  return group
}

/** Built upright around its centre, then turned so the USB faces column A and the antenna column X. */
function devBoard() {
  const group = new THREE.Group()
  const top = DEV_BOARD_TOP
  for (const headerX of [-5 * PITCH, 5 * PITCH]) {
    group.add(box([2.5, 19 * PITCH, HEADER_HEIGHT], [headerX, 0, HEADER_HEIGHT / 2], BLACK))
    group.add(box([2.5, 19 * PITCH, 2.2], [headerX, 0, HEADER_HEIGHT + 1.1], plastic('#2b2f32')))
    for (let pin = -9; pin <= 9; pin++) {
      group.add(post(0.75, 0.5, [headerX, pin * PITCH, top + 0.15], TIN))
    }
  }
  group.add(box([28.4, 51.5, top - DEV_BOARD_BOTTOM], [0, 0, (top + DEV_BOARD_BOTTOM) / 2], plastic('#1b2a3d')))
  group.add(box([18, 25.5, 0.8], [0, 12.2, top + 0.4], plastic('#11161c')))
  group.add(box([15.8, 17.6, 2.4], [0, 9.2, top + 2], TIN))
  // The antenna is a zigzag trace at the far end of the module.
  for (let index = 0; index < 6; index++) {
    group.add(box([0.5, 4.2, 0.1], [-6.5 + index * 2.6, 21.6, top + 0.85], GOLD))
  }
  group.add(box([7.6, 5.6, 2.6], [0, -24, top + 1.3], TIN))
  for (const offset of [-8.6, 8.6]) {
    group.add(box([3.8, 3.2, 1.5], [offset, -22.6, top + 0.75], TIN))
    group.add(post(0.9, 0.8, [offset, -22.6, top + 1.8], BLACK))
  }
  group.add(box([4.2, 4.2, 1], [-4, -11, top + 0.5], BLACK))
  group.add(box([6.4, 3.6, 1.5], [5, -10.5, top + 0.75], BLACK))
  group.rotation.z = -QUARTER_TURN
  group.position.copy(hole('K13'))
  return group
}

/** Straight runs of bare wire, from the "Solder side bridges" table. */
const BRIDGES: Array<[from: string, to: string]> = [
  ['B1', 'O1'],
  ['B1', 'B8'],
  ['F1', 'F5'],
  ['O1', 'O2'],
  ['D2', 'D6'],
  ['D6', 'N6'],
  ['G6', 'G8'],
  ['L2', 'L6'],
  ['N4', 'N6'],
  ['N4', 'R4'],
  ['R2', 'R4'],
  ['H2', 'J2'],
  ['J2', 'J5'],
  ['K2', 'K5'],
  ['K7', 'K8'],
  ['L7', 'L8'],
  ['L7', 'O7'],
  ['O5', 'O7'],
  ['O5', 'S5'],
  ['S2', 'S5'],
  ['P6', 'P8'],
  ['P6', 'T6'],
  ['T2', 'T6'],
]

const SOLDERED_HOLES = [
  'B2',
  'D2',
  'F2',
  'H2',
  'R2',
  'S2',
  'T2',
  'O2',
  'O4',
  'F5',
  'J5',
  'J2',
  'K2',
  'L2',
  'K4',
  'L4',
  'K5',
  'K7',
]

function solderSide() {
  const group = new THREE.Group()
  const depth = -BOARD.thickness - 0.45
  for (const [from, to] of BRIDGES) {
    const line = new THREE.LineCurve3(hole(from, depth), hole(to, depth))
    group.add(new THREE.Mesh(new THREE.TubeGeometry(line, 1, 0.45, 10), TIN))
  }
  const headerHoles = Array.from({ length: 19 }, (_, index) => String.fromCharCode('B'.charCodeAt(0) + index)).flatMap((column) => [`${column}8`, `${column}18`])
  const bridgeEnds = BRIDGES.flat()
  for (const name of new Set([...SOLDERED_HOLES, ...headerHoles, ...bridgeEnds])) {
    const joint = new THREE.Mesh(new THREE.SphereGeometry(0.95, 16, 10), TIN)
    joint.scale.z = 0.8
    joint.position.copy(hole(name, -BOARD.thickness))
    group.add(joint)
  }
  return group
}

export function createPerfboard() {
  const group = new THREE.Group()
  group.add(
    bareBoard(),
    screwTerminal('B2', 'D2'),
    screwTerminal('F2', 'H2'),
    capacitor(),
    diode(),
    transistor(),
    standingResistor('K5', 'K7', ['#b3261e', '#b3261e', '#6b3e1f', '#c9a227']),
    standingResistor('L4', 'K4', ['#6b3e1f', '#1b1b1b', '#e07b1f', '#c9a227']),
    sensorHeader(),
    devBoard(),
    solderSide()
  )
  return group
}

/** Where each label points, over the component side. */
export const LABEL_POINTS: Record<string, THREE.Vector3> = {
  ESP32: hole('N13', 17),
  J1: hole('C2', 11),
  C1: hole('O3', 13),
  Q1: hole('K2', 8),
  R1: hole('K5', 7),
  R2: hole('L4', 7),
  D1: hole('H5', 3),
  J2: hole('G2', 11),
  J3: hole('S2', 9),
}
