// Places the parts on the perfboard by hole name, as in docs/devices/water-tank-filler.md.
// Millimetres, z up, origin at the board's front left corner on the component side.
import * as THREE from 'three'

export const BOARD = { width: 70, length: 90, thickness: 1.6 }

const PITCH = 2.54
const COLUMNS = 24
const ROWS = 30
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
  group.add(box([7.6, 10.16, 10], [middle.x, middle.y, 5], TERMINAL))
  for (const name of [first, second]) {
    const { x, y } = hole(name)
    group.add(post(1.7, 0.6, [x, y, 10.1], TIN))
    group.add(box([2.6, 0.5, 0.3], [x, y, 10.45], BLACK))
    group.add(box([0.4, 3.4, 3.6], [x - 3.8, y, 3.2], BLACK))
  }
  return group
}

function capacitor() {
  const group = new THREE.Group()
  const middle = hole('E3').add(hole('E5')).multiplyScalar(0.5)
  group.add(post(4, 11.5, [middle.x, middle.y, 6.2], plastic('#24324f')))
  group.add(post(3.5, 0.2, [middle.x, middle.y, 12], TIN))
  const stripe = new THREE.Mesh(new THREE.CylinderGeometry(4.04, 4.04, 11, 12, 1, true, -0.35, 0.7), plastic('#c9d0da'))
  stripe.rotation.x = QUARTER_TURN
  stripe.rotation.y = Math.PI
  stripe.position.set(middle.x, middle.y, 6.2)
  group.add(stripe)
  return group
}

function diode() {
  const group = new THREE.Group()
  const cathode = hole('F6')
  const anode = hole('F10')
  const middleY = (cathode.y + anode.y) / 2
  const alongRows = (radius: number, length: number, y: number, material: THREE.Material) => {
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, length, 24), material)
    mesh.position.set(cathode.x, y, 1.6)
    return mesh
  }
  group.add(alongRows(1.35, 5.2, middleY, BLACK))
  group.add(alongRows(1.38, 0.8, middleY + 1.7, TIN))
  group.add(wire([hole('F6', -0.5), hole('F6', 1.3), hole('F7', 1.6)], 0.35, TIN))
  group.add(wire([hole('F10', -0.5), hole('F10', 1.3), hole('F9', 1.6)], 0.35, TIN))
  return group
}

function transistor() {
  const group = new THREE.Group()
  const { x, y } = hole('H14')
  const outline = new THREE.Shape()
  // Flat face toward row 13, round face toward row 15.
  outline.absarc(0, 0, 2.4, Math.PI - 0.45, Math.PI * 2 + 0.45, false)
  outline.closePath()
  const body = new THREE.Mesh(new THREE.ExtrudeGeometry(outline, { depth: 4.6, bevelEnabled: false, curveSegments: 28 }), BLACK)
  body.position.set(x, y, 3.4)
  group.add(body)
  group.add(wire([hole('G14', -0.5), hole('G14', 1.6), new THREE.Vector3(x - 1.27, y, 3.6)], 0.28, TIN))
  group.add(wire([hole('H14', -0.5), hole('H14', 1.6), new THREE.Vector3(x, y, 3.6)], 0.28, TIN))
  group.add(wire([hole('I14', -0.5), hole('I14', 1.6), new THREE.Vector3(x + 1.27, y, 3.6)], 0.28, TIN))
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
  const { x, y } = hole('A23')
  group.add(box([2.5, 7.62, 2.5], [x, y, 1.25], BLACK))
  for (const name of ['A22', 'A23', 'A24']) {
    group.add(box([0.64, 0.64, 8.5], [x, hole(name).y, 4.25], GOLD))
  }
  return group
}

function devBoard() {
  const group = new THREE.Group()
  const middle = hole('L20').add(hole('V20')).multiplyScalar(0.5)
  const { x, y } = middle
  const top = DEV_BOARD_TOP
  for (const column of ['L', 'V']) {
    const headerX = hole(`${column}20`).x
    group.add(box([2.5, 19 * PITCH, HEADER_HEIGHT], [headerX, y, HEADER_HEIGHT / 2], BLACK))
    group.add(box([2.5, 19 * PITCH, 2.2], [headerX, y, HEADER_HEIGHT + 1.1], plastic('#2b2f32')))
    for (let row = 11; row <= 29; row++) {
      group.add(post(0.75, 0.5, [headerX, hole(`L${row}`).y, top + 0.15], TIN))
    }
  }
  group.add(box([28.4, 51.5, top - DEV_BOARD_BOTTOM], [x, y, (top + DEV_BOARD_BOTTOM) / 2], plastic('#1b2a3d')))
  group.add(box([18, 25.5, 0.8], [x, y + 12.2, top + 0.4], plastic('#11161c')))
  group.add(box([15.8, 17.6, 2.4], [x, y + 9.2, top + 2], TIN))
  // The antenna is a zigzag trace at the far end of the module.
  for (let index = 0; index < 6; index++) {
    group.add(box([0.5, 4.2, 0.1], [x - 6.5 + index * 2.6, y + 21.6, top + 0.85], GOLD))
  }
  group.add(box([7.6, 5.6, 2.6], [x, y - 24, top + 1.3], TIN))
  for (const offset of [-8.6, 8.6]) {
    group.add(box([3.8, 3.2, 1.5], [x + offset, y - 22.6, top + 0.75], TIN))
    group.add(post(0.9, 0.8, [x + offset, y - 22.6, top + 1.8], BLACK))
  }
  group.add(box([4.2, 4.2, 1], [x - 4, y - 11, top + 0.5], BLACK))
  group.add(box([6.4, 3.6, 1.5], [x + 5, y - 10.5, top + 0.75], BLACK))
  return group
}

const JUMPERS: Array<[from: string, to: string, color: string]> = [
  ['C8', 'K29', '#c8362e'],
  ['B22', 'K15', '#2f9150'],
  ['B23', 'K19', '#2c62b8'],
  ['H17', 'K20', '#e0b21f'],
]

function jumpers() {
  const group = new THREE.Group()
  JUMPERS.forEach(([from, to, color], index) => {
    const height = 2.2 + index * 1.2
    const start = hole(from).lerp(hole(to), 0.12).setZ(height)
    const end = hole(from).lerp(hole(to), 0.88).setZ(height)
    group.add(wire([hole(from, -0.5), hole(from, 1.2), start, end, hole(to, 1.2), hole(to, -0.5)], 0.7, plastic(color)))
  })
  return group
}

/** Straight runs of bare wire, from the "Solder side bridges" table. */
const BRIDGES: Array<[from: string, to: string]> = [
  ['A3', 'J3'],
  ['J3', 'J24'],
  ['A24', 'L24'],
  ['I14', 'J14'],
  ['I16', 'J16'],
  ['A5', 'H5'],
  ['B5', 'B9'],
  ['A9', 'B9'],
  ['F5', 'F6'],
  ['B8', 'C8'],
  ['K29', 'L29'],
  ['A11', 'G11'],
  ['G11', 'G14'],
  ['F10', 'F11'],
  ['H14', 'H15'],
  ['H15', 'I15'],
  ['H16', 'H17'],
  ['K20', 'L20'],
  ['A22', 'B22'],
  ['K15', 'L15'],
  ['A23', 'B23'],
  ['K19', 'L19'],
]

const SOLDERED_HOLES = [
  'A3',
  'A5',
  'A9',
  'A11',
  'A22',
  'A23',
  'A24',
  'E3',
  'E5',
  'F6',
  'F10',
  'G14',
  'H14',
  'I14',
  'H15',
  'H16',
  'I15',
  'I16',
]

function solderSide() {
  const group = new THREE.Group()
  const depth = -BOARD.thickness - 0.45
  for (const [from, to] of BRIDGES) {
    const line = new THREE.LineCurve3(hole(from, depth), hole(to, depth))
    group.add(new THREE.Mesh(new THREE.TubeGeometry(line, 1, 0.45, 10), TIN))
  }
  const headerHoles = Array.from({ length: 19 }, (_, index) => index + 11).flatMap((row) => [`L${row}`, `V${row}`])
  const jumperHoles = JUMPERS.flatMap(([from, to]) => [from, to])
  const bridgeEnds = BRIDGES.flat()
  for (const name of new Set([...SOLDERED_HOLES, ...headerHoles, ...jumperHoles, ...bridgeEnds])) {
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
    screwTerminal('A3', 'A5'),
    screwTerminal('A9', 'A11'),
    capacitor(),
    diode(),
    transistor(),
    standingResistor('H15', 'H16', ['#b3261e', '#b3261e', '#6b3e1f', '#c9a227']),
    standingResistor('I15', 'I16', ['#6b3e1f', '#1b1b1b', '#e07b1f', '#c9a227']),
    sensorHeader(),
    devBoard(),
    jumpers(),
    solderSide()
  )
  return group
}

/** Where each label points, over the component side. */
export const LABEL_POINTS: Record<string, THREE.Vector3> = {
  ESP32: hole('Q15', 17),
  J1: hole('A4', 11),
  C1: hole('E4', 13),
  Q1: hole('H14', 8),
  R1: hole('H15', 7),
  R2: hole('I15', 7),
  D1: hole('F8', 3),
  J2: hole('A10', 11),
  J3: hole('A23', 9),
}
