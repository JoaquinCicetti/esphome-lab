export type StopId = 'case' | 'inside' | 'brain' | 'power' | 'valve' | 'sensor' | 'solder-side' | 'schematic'

export interface Part {
  ref: string
  name: string
  role: string
}

export interface Stop {
  id: StopId
  label: string
  title: string
  text: string
  parts: Array<Part>
}

export const STOPS: Array<Stop> = [
  {
    id: 'case',
    label: 'Case',
    title: 'Water tank filler',
    text: 'It keeps a tank between two levels and closes the valve on its own if filling takes too long. The printed case is about 87 × 107 × 37 mm. The mat under it has 1 cm squares.',
    parts: [],
  },
  {
    id: 'inside',
    label: 'Inside',
    title: 'Lid, board, box',
    text: 'The board sits on four standoffs and the lid drops inside the walls. Cables leave through two PG7 glands, and the USB opening lines up with the ESP32.',
    parts: [],
  },
  {
    id: 'brain',
    label: 'ESP32',
    title: 'The ESP32 runs the show',
    text: 'The NodeMCU-32S plugs into two female headers, so you can swap it. The fill logic and the failsafe run here.',
    parts: [{ ref: 'ESP32', name: 'NodeMCU-32S, 38 pins', role: 'Talks to Home Assistant over the ESPHome native API' }],
  },
  {
    id: 'power',
    label: 'Power',
    title: '5 V comes in here',
    text: 'Use a supply of at least 2 A. USB alone can brown out the ESP32 when the valve pulls current.',
    parts: [
      { ref: 'J1', name: 'Screw terminal', role: '5 V supply input' },
      { ref: 'C1', name: '470 µF capacitor', role: 'Stops the ESP32 from resetting when the valve opens' },
    ],
  },
  {
    id: 'valve',
    label: 'Valve driver',
    title: 'One transistor opens the valve',
    text: 'GPIO26 switches the transistor, and the transistor switches the 5 V solenoid valve.',
    parts: [
      { ref: 'Q1', name: '2N2222A or BC337-40', role: 'Switches the valve' },
      { ref: 'R1', name: '220 Ω', role: 'Carries GPIO26 to the base of Q1' },
      { ref: 'R2', name: '10 kΩ', role: 'Keeps Q1 off while the ESP32 boots' },
      { ref: 'D1', name: '1N4007', role: 'Absorbs the spike when the coil switches off' },
      { ref: 'J2', name: 'Screw terminal', role: 'Valve output' },
    ],
  },
  {
    id: 'sensor',
    label: 'Level sensor',
    title: 'The sensor sleeps between readings',
    text: 'Every 5 seconds the ESP32 powers the sensor, reads it and turns it off again. That slows down the corrosion of its copper traces.',
    parts: [{ ref: 'J3', name: '3 pin header', role: 'S to GPIO34, + to GPIO25, − to GND' }],
  },
  {
    id: 'solder-side',
    label: 'Solder side',
    title: 'Bridges under the board',
    text: 'The board is flipped, so column A is now on the right. Bare tinned wire joins the holes, and four insulated jumpers on the other side do the rest.',
    parts: [],
  },
  {
    id: 'schematic',
    label: 'Schematic',
    title: 'The whole circuit',
    text: 'The same parts as a drawing: sensor on the left, ESP32 in the middle, valve on the right.',
    parts: [],
  },
]
