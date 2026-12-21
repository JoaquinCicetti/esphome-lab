import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { STLLoader } from 'three/examples/jsm/loaders/STLLoader.js'
import { toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import boxUrl from '../../../../devices/water-tank-filler/case/case-box.stl?url'
import lidUrl from '../../../../devices/water-tank-filler/case/case-lid.stl?url'
import { BOARD, createPerfboard, LABEL_POINTS } from './perfboard'
import type { StopId } from './stops'

// Sizes from case.scad, in millimetres.
const CASE = { width: 87.4, length: 107.4, height: 34.4, lid: 2.4 }
const BOARD_INSET = 8.7
const BOARD_TOP = 9
const GLAND = { z: BOARD_TOP + 14, rows: [64, 26] }

const MAT_COLOR = '#1d5a57'
const MAT_LINE = '#3f8580'
const MAT_STRONG_LINE = '#69a7a0'
const MAT_SIZE = 1200
const CREASE_ANGLE = Math.PI / 6
const TWEEN_MS = 950
const WIDE_LAYOUT = 900
const FIELD_OF_VIEW = 32
const LABEL = { width: 48, height: 27, stem: 14 }

interface Pose {
  /** Height of the board and the lid over their places in the closed case. */
  boardLift: number
  lidLift: number
  caseOpacity: number
  /** 0 shows the component side, 1 the solder side. */
  flip: number
  target: THREE.Vector3
  camera: THREE.Vector3
}

export interface LabelPosition {
  ref: string
  x: number
  y: number
  /** Length in pixels of the line from the part up to its label. */
  stem: number
}

interface SceneOptions {
  canvas: HTMLCanvasElement
  reducedMotion: boolean
  onLabels: (labels: Array<LabelPosition>) => void
}

export interface ShowcaseScene {
  show: (stop: StopId, labels: Array<string>) => void
  dispose: () => void
}

/** From the case's own axes (z up) to the scene's (y up, case centred). */
function toWorld(x: number, y: number, z: number) {
  return new THREE.Vector3(x - CASE.width / 2, z, CASE.length / 2 - y)
}

const BOARD_ONLY = { boardLift: 0, lidLift: 70, caseOpacity: 0, flip: 0 }

function boardPose(x: number, y: number, offset: [x: number, y: number, z: number]): Pose {
  const target = toWorld(BOARD_INSET + x, BOARD_INSET + y, BOARD_TOP + 5)
  return { ...BOARD_ONLY, target, camera: target.clone().add(new THREE.Vector3(...offset)) }
}

const SCHEMATIC_POSE = boardPose(35, 45, [0, 230, 60])

const POSES: Record<StopId, Pose> = {
  case: {
    boardLift: 0,
    lidLift: 0,
    caseOpacity: 1,
    flip: 0,
    target: new THREE.Vector3(0, 14, 0),
    camera: new THREE.Vector3(-150, 150, 190),
  },
  inside: {
    boardLift: 42,
    lidLift: 92,
    caseOpacity: 1,
    flip: 0,
    target: new THREE.Vector3(0, 62, 0),
    camera: new THREE.Vector3(-215, 165, 255),
  },
  brain: boardPose(42, 38, [50, 120, 108]),
  power: boardPose(12, 74, [-75, 70, 45]),
  valve: boardPose(16, 55, [-52, 80, 52]),
  sensor: boardPose(16, 30, [-75, 70, 54]),
  'solder-side': {
    ...BOARD_ONLY,
    boardLift: 26,
    flip: 1,
    target: new THREE.Vector3(0, 34, 0),
    camera: new THREE.Vector3(0, 215, 95),
  },
  schematic: SCHEMATIC_POSE,
}

function matTexture() {
  const canvas = document.createElement('canvas')
  canvas.width = 1024
  canvas.height = 1024
  const context = canvas.getContext('2d')
  if (!context) {
    throw new Error('2D canvas is not available')
  }
  context.fillStyle = MAT_COLOR
  context.fillRect(0, 0, 1024, 1024)
  // One tile is 5 cm: a line each centimetre and a stronger one on its edge.
  for (let index = 0; index < 5; index++) {
    const at = (index * 1024) / 5
    context.fillStyle = index === 0 ? MAT_STRONG_LINE : MAT_LINE
    const thickness = index === 0 ? 9 : 5
    context.fillRect(at, 0, thickness, 1024)
    context.fillRect(0, at, 1024, thickness)
  }
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.wrapS = THREE.RepeatWrapping
  texture.wrapT = THREE.RepeatWrapping
  texture.repeat.set(MAT_SIZE / 50, MAT_SIZE / 50)
  texture.anisotropy = 16
  return texture
}

function createMat() {
  const mat = new THREE.Mesh(
    new THREE.PlaneGeometry(MAT_SIZE, MAT_SIZE),
    new THREE.MeshStandardMaterial({ map: matTexture(), roughness: 0.95, envMapIntensity: 0.3 })
  )
  mat.rotation.x = -Math.PI / 2
  mat.position.y = -0.2
  mat.receiveShadow = true
  return mat
}

function createGlands(material: THREE.Material) {
  const group = new THREE.Group()
  for (const row of GLAND.rows) {
    const nut = new THREE.Mesh(new THREE.CylinderGeometry(8.5, 8.5, 5, 6), material)
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(5.6, 7.4, 8, 32), material)
    nut.rotation.z = Math.PI / 2
    cap.rotation.z = Math.PI / 2
    nut.position.set(-2.5, BOARD_INSET + row, GLAND.z)
    cap.position.set(-9, BOARD_INSET + row, GLAND.z)
    group.add(nut, cap)
  }
  return group
}

function clonePose(pose: Pose): Pose {
  return { ...pose, target: pose.target.clone(), camera: pose.camera.clone() }
}

/** Lengthens the lines of labels that would cover one another. */
function spreadLabels(points: Array<{ ref: string; x: number; y: number }>): Array<LabelPosition> {
  const placed: Array<LabelPosition> = []
  const fromTop = [...points].sort((a, b) => a.y - b.y)
  for (const point of fromTop) {
    const label = { ...point, stem: LABEL.stem }
    const covers = (other: LabelPosition) =>
      Math.abs(other.x - label.x) < LABEL.width && Math.abs(other.y - other.stem - (label.y - label.stem)) < LABEL.height
    let blocker = placed.find(covers)
    while (blocker) {
      label.stem = label.y - (blocker.y - blocker.stem) + LABEL.height
      blocker = placed.find(covers)
    }
    placed.push(label)
  }
  return placed
}

function ease(t: number) {
  return t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2
}

export async function createShowcaseScene(options: SceneOptions): Promise<ShowcaseScene> {
  const { canvas, reducedMotion, onLabels } = options
  const loader = new STLLoader()
  const [boxGeometry, lidGeometry] = await Promise.all([loader.loadAsync(boxUrl), loader.loadAsync(lidUrl)])

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
  renderer.shadowMap.enabled = true
  renderer.toneMapping = THREE.NeutralToneMapping

  const scene = new THREE.Scene()
  scene.background = new THREE.Color(MAT_COLOR)
  scene.fog = new THREE.Fog(MAT_COLOR, 380, 760)
  const environment = new THREE.PMREMGenerator(renderer)
  const environmentMap = environment.fromScene(new RoomEnvironment(), 0.04)
  environment.dispose()
  scene.environment = environmentMap.texture
  scene.environmentIntensity = 0.55

  const lamp = new THREE.DirectionalLight('#fff4e2', 2.4)
  lamp.position.set(-120, 260, 110)
  lamp.castShadow = true
  lamp.shadow.mapSize.set(2048, 2048)
  lamp.shadow.radius = 5
  lamp.shadow.normalBias = 0.3
  Object.assign(lamp.shadow.camera, { left: -170, right: 170, top: 170, bottom: -170, near: 50, far: 520 })
  scene.add(lamp, createMat())

  const caseMaterial = new THREE.MeshStandardMaterial({ color: '#ece8dc', roughness: 0.6 })
  const lidMaterial = new THREE.MeshStandardMaterial({ color: '#f0a23a', roughness: 0.6 })
  const glandMaterial = new THREE.MeshStandardMaterial({ color: '#2a2d30', roughness: 0.6 })
  const lidEdgeMaterial = new THREE.LineBasicMaterial({ color: '#a8620f' })
  const caseMaterials = [caseMaterial, lidMaterial, glandMaterial, lidEdgeMaterial]

  // Everything in here uses the case's axes: z up, front left corner at the origin.
  const device = new THREE.Group()
  device.rotation.x = -Math.PI / 2
  device.position.copy(toWorld(0, 0, 0))
  scene.add(device)

  const box = new THREE.Group()
  box.add(new THREE.Mesh(toCreasedNormals(boxGeometry, CREASE_ANGLE), caseMaterial), createGlands(glandMaterial))
  // The lid prints face down, so turn it over to close the box.
  const lid = new THREE.Mesh(toCreasedNormals(lidGeometry, CREASE_ANGLE), lidMaterial)
  lid.rotation.y = Math.PI
  lid.position.x = CASE.width
  // The drop on the lid is only 0.8 mm deep, so outline it or it gets lost.
  lid.add(new THREE.LineSegments(new THREE.EdgesGeometry(lidGeometry, 40), lidEdgeMaterial))
  const board = createPerfboard()
  board.position.set(-BOARD.width / 2, -BOARD.length / 2, 0)
  const boardPivot = new THREE.Group()
  boardPivot.add(board)
  device.add(box, lid, boardPivot)
  device.traverse((object) => {
    object.castShadow = true
    object.receiveShadow = true
  })

  const camera = new THREE.PerspectiveCamera(FIELD_OF_VIEW, 1, 5, 1600)
  const controls = new OrbitControls(camera, canvas)
  controls.enablePan = false
  controls.enableDamping = !reducedMotion
  controls.minDistance = 60
  controls.maxDistance = 520
  controls.maxPolarAngle = Math.PI / 2 - 0.06

  let currentStop: StopId = 'case'
  let labelRefs: Array<string> = []
  let pose = clonePose(POSES.case)
  let from = pose
  let to = pose
  let tweenStart: number | null = null
  let frame = 0

  function fitted(stop: StopId): Pose {
    const next = clonePose(POSES[stop])
    const aspect = canvas.clientWidth / Math.max(1, canvas.clientHeight)
    const stretch = Math.max(1, 1.25 / aspect)
    next.camera.sub(next.target).multiplyScalar(stretch).add(next.target)
    return next
  }

  function applyParts() {
    boardPivot.position.set(CASE.width / 2, CASE.length / 2, BOARD_TOP + pose.boardLift)
    boardPivot.rotation.y = pose.flip * Math.PI
    lid.position.z = CASE.height + CASE.lid + pose.lidLift
    for (const material of caseMaterials) {
      const isSolid = pose.caseOpacity > 0.999
      if (material.transparent === isSolid) {
        material.transparent = !isSolid
        material.needsUpdate = true
      }
      material.opacity = pose.caseOpacity
    }
    const showsCase = pose.caseOpacity > 0.01
    box.visible = showsCase
    lid.visible = showsCase
  }

  function placeLabels() {
    if (tweenStart !== null) {
      onLabels([])
      return
    }
    const labels = labelRefs.map((ref) => {
      const point = board.localToWorld(LABEL_POINTS[ref].clone()).project(camera)
      return { ref, x: ((point.x + 1) / 2) * canvas.clientWidth, y: ((1 - point.y) / 2) * canvas.clientHeight }
    })
    onLabels(spreadLabels(labels))
  }

  function requestRender() {
    if (frame === 0) {
      frame = requestAnimationFrame(render)
    }
  }

  function advanceTween(now: number) {
    if (tweenStart === null) {
      return
    }
    const progress = reducedMotion ? 1 : Math.min(1, (now - tweenStart) / TWEEN_MS)
    const amount = ease(progress)
    pose = {
      boardLift: THREE.MathUtils.lerp(from.boardLift, to.boardLift, amount),
      lidLift: THREE.MathUtils.lerp(from.lidLift, to.lidLift, amount),
      caseOpacity: THREE.MathUtils.lerp(from.caseOpacity, to.caseOpacity, amount),
      flip: THREE.MathUtils.lerp(from.flip, to.flip, amount),
      target: from.target.clone().lerp(to.target, amount),
      camera: from.camera.clone().lerp(to.camera, amount),
    }
    camera.position.copy(pose.camera)
    controls.target.copy(pose.target)
    applyParts()
    if (progress === 1) {
      tweenStart = null
      controls.enabled = true
    }
  }

  function render(now: number) {
    frame = 0
    advanceTween(now)
    controls.update()
    renderer.render(scene, camera)
    placeLabels()
    if (tweenStart !== null) {
      requestRender()
    }
  }

  function moveTo(stop: StopId) {
    from = { ...pose, target: controls.target.clone(), camera: camera.position.clone() }
    to = fitted(stop)
    tweenStart = performance.now()
    controls.enabled = false
    requestRender()
  }

  function resize() {
    const { clientWidth: width, clientHeight: height } = canvas
    if (width === 0 || height === 0) {
      return
    }
    renderer.setSize(width, height, false)
    camera.aspect = width / height
    // Beside the text on wide screens, so move the subject out from under it.
    if (window.innerWidth >= WIDE_LAYOUT) {
      camera.setViewOffset(width, height, -width * 0.15, 0, width, height)
    } else {
      camera.clearViewOffset()
    }
    camera.updateProjectionMatrix()
    pose = fitted(currentStop)
    camera.position.copy(pose.camera)
    controls.target.copy(pose.target)
    tweenStart = null
    controls.enabled = true
    applyParts()
    requestRender()
  }

  controls.addEventListener('change', requestRender)
  const observer = new ResizeObserver(resize)
  observer.observe(canvas)
  resize()

  return {
    show(stop, labels) {
      labelRefs = labels
      if (stop !== currentStop) {
        currentStop = stop
        moveTo(stop)
        return
      }
      requestRender()
    },
    dispose() {
      cancelAnimationFrame(frame)
      observer.disconnect()
      controls.dispose()
      scene.traverse((object) => {
        if (!(object instanceof THREE.Mesh || object instanceof THREE.LineSegments)) {
          return
        }
        object.geometry.dispose()
        const materials: Array<THREE.Material> = [object.material].flat()
        for (const material of materials) {
          if (material instanceof THREE.MeshStandardMaterial) {
            material.map?.dispose()
          }
          material.dispose()
        }
      })
      environmentMap.dispose()
      renderer.dispose()
    },
  }
}
