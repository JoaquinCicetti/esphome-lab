# Water tank filler

A NodeMCU-32S reads a cheap resistive water level sensor and drives a 5 V solenoid valve through one NPN transistor. It keeps a tank between a low mark and a high mark, and closes the valve on its own if filling takes too long.

- **Config:** [`devices/water-tank-filler/water-tank-filler.yaml`](https://github.com/JoaquinCicetti/esphome-lab/blob/main/devices/water-tank-filler/water-tank-filler.yaml)
- **Hub:** ESPHome native API (Home Assistant or your own hub). No MQTT.
- **Build:** hand soldered on a 7 × 5 cm perfboard, in a 3D printed case.

[See it in 3D](../showcase/water-tank-filler): open the case and look at every part on the board.

## How it works

1. Every 5 seconds the ESP32 powers the sensor from GPIO25, waits 100 ms, reads the voltage on GPIO34 and powers the sensor off again. Keeping the sensor off between readings slows down corrosion of its copper traces.
2. The voltage becomes a 0 to 100 % level using two calibration values you set from Home Assistant.
3. In auto mode the valve opens when the level drops to the low mark and closes when it reaches the high mark. The gap between the two marks stops the valve from clicking on and off.
4. If the valve stays open longer than the max fill time, the ESP32 closes it, turns on **Fill timeout** and stops auto filling until you press **Reset fill timeout**. That covers a broken or unplugged sensor, or a water supply that has run dry.

Other safety rules:

- The valve is always closed after a power cut or reboot.
- Reaching the high mark closes the valve even in manual mode.
- Turning **Auto fill** off closes the valve.
- If the level is unknown (no calibration yet), auto mode does nothing.

## Entities

| Entity | Type | Notes |
| --- | --- | --- |
| Water level | sensor, % | Calibrated level |
| Valve | switch | Manual control, still limited by the high mark and the max fill time |
| Auto fill | switch | Remembered across reboots, on by default |
| Start filling below | number, % | Low mark, default 30 % |
| Stop filling at | number, % | High mark, default 80 % |
| Max fill time | number, min | Safety cutoff, default 10 min |
| Calibration empty voltage | number, V | Sensor voltage when dry |
| Calibration full voltage | number, V | Sensor voltage at your full level |
| Fill timeout | binary sensor | On after the safety cutoff fired |
| Reset fill timeout | button | Clears the fault and re-enables auto fill |
| Sensor voltage | sensor, V | Raw reading, used for calibration |
| Wi-Fi signal, Uptime, ESPHome version, IP address, Restart | diagnostics | From `common/diagnostics.yaml` |

All the numbers are stored in flash, so they survive a reboot.

## Schematic

![Schematic](../../devices/water-tank-filler/hardware/schematic.svg)

| From | To | Why |
| --- | --- | --- |
| GPIO26 | R1 220 Ω, then Q1 base | Turns the valve on and off |
| Q1 base | R2 10 kΩ to GND | Keeps the transistor off while the ESP32 boots |
| Q1 collector | Valve − (J2) | Low side switch |
| Q1 emitter | GND | |
| Valve + (J2) | +5 V | |
| D1 1N4007 | across the valve, band to +5 V | Absorbs the voltage spike when the coil switches off |
| C1 470 µF | +5 V to GND, near the valve | Stops the ESP32 from resetting when the valve opens |
| GPIO25 | Sensor + | Powers the sensor with 3.3 V only while reading |
| GPIO34 | Sensor S | Analog input (ADC1, works with Wi-Fi on) |
| GND | Sensor − | |
| 5V pin | +5 V | Powers the ESP32 from the same supply |

### Why the sensor runs on 3.3 V

The sensor board has its own small transistor and a power LED. Its S output sits about 0.7 V below its supply. On 5 V it could reach about 4.3 V, which is more than the ESP32 pin can take. On 3.3 V from GPIO25 it stays under about 2.6 V, inside the ADC range at 12 dB attenuation, and the board only draws a few mA.

### Picking the transistor

Measure the valve coil with a multimeter in ohms, then divide 5 V by that number to get its current.

| Coil current | Transistor | R1 | Notes |
| --- | --- | --- | --- |
| up to about 150 mA (coil 33 Ω or more) | 2N2222A or BC337-40 | 220 Ω | The design as drawn. About 11 mA of base current keeps it fully on. |
| 150 to 500 mA | TIP120 (Darlington) | 1 kΩ | Drops about 1 V, so the valve sees about 4 V. Most 5 V valves still open; check yours. |
| over 500 mA, or the valve won't open on 4 V | IRLB8721 logic level MOSFET | 100 Ω | Drops almost nothing. Keep R2 10 kΩ from gate to GND. |

::: warning Check the pin order
Pin order changes between makers, even for the same part number. Some 2N2222A are E-B-C and others (P2N2222A) are C-B-E. BC337 is C-B-E, TIP120 is B-C-E and IRLB8721 is G-D-S. With a multimeter on diode test, the base is the pin that shows about 0.6 V to both other pins.
:::

### Power

Use a 5 V supply of at least 2 A on J1. USB alone can brown out the ESP32 when the valve pulls current.

Don't feed J1 and USB at the same time unless your board has a diode on its USB 5 V line (most NodeMCU-32S boards do, but check). The simple habit: do the first flash over USB with J1 unplugged, then update over Wi-Fi from then on.

## Parts list

| Qty | Part | Notes |
| --- | --- | --- |
| 1 | NodeMCU-32S ESP32 dev board, 38 pins | Other ESP32 boards work with new pin positions |
| 1 | Perfboard 7 × 5 cm, single sided, 2.54 mm | 24 × 18 holes |
| 2 | Female header, 19 pins | Or 20 pin strips cut down. Lets you swap the ESP32 |
| 2 | Screw terminal, 2 pins, 5.08 mm | J1 power, J2 valve |
| 1 | Male header, 3 pins, 2.54 mm | J3 sensor |
| 1 | Q1: 2N2222A or BC337-40 | See the table above for bigger valves |
| 1 | R1: 220 Ω, 1/4 W | |
| 1 | R2: 10 kΩ, 1/4 W | |
| 1 | D1: 1N4007 | Any 1N4001 to 1N4007 works |
| 1 | C1: 470 µF, 10 V or more, electrolytic | |
| 1 | Water level sensor ("Xinda" red board, S + −) | |
| 1 | 5 V solenoid valve | Normally closed |
| 1 | 5 V power supply, 2 A or more | |
| 1 | 3 wire cable with female Dupont ends | From J3 to the sensor |
| - | Tinned bare wire | Solder side bridges |

For the case: 4 × M2 × 6 mm self tapping screws for the board, 4 × M3 × 8 mm self tapping screws for the lid, and 2 × PG7 cable glands.

## Perfboard layout

Holes are named by column letter (A to X, along the 7 cm side) and row number (1 to 18). The NodeMCU-32S lies sideways on female headers in rows 8 and 18, columns B to T, with its USB connector toward column A. The 5V pin goes in B8 and the 3V3 pin in T8. If your board's pin rows are 0.9" apart instead of 1.0", put the second header in row 17.

::: warning Coming from the 7 × 9 cm version?
J1 and J3 are the other way round. With the screw terminals away from you, J1 is now +5 V then GND from left to right, and J3 is −, +, S.
:::

### Component side

![Perfboard, component side](../../devices/water-tank-filler/hardware/perfboard-top.svg)

### Solder side

The board is flipped, so everything is mirrored left to right. Column A is now on the right.

![Perfboard, solder side](../../devices/water-tank-filler/hardware/perfboard-bottom.svg)

### Where each part goes

| Part | Holes |
| --- | --- |
| J1 power terminal | B2 = +5 V, D2 = GND |
| J2 valve terminal | F2 = V+, H2 = V− |
| J3 sensor header | R2 = −, S2 = +, T2 = S |
| C1 470 µF | O2 = +, O4 = − |
| D1 1N4007 | F5 = band (cathode), J5 = anode |
| Q1 | J2 = C, K2 = B, L2 = E, flat face toward row 1 |
| R1 220 Ω, standing | K5 (body) and K7 |
| R2 10 kΩ, standing | L4 (body) and K4 |
| Female headers | B8 to T8 and B18 to T18 |

### Solder side bridges

Use bare tinned wire (resistor leg offcuts are fine) or solder blobs between neighbouring holes. There are no jumpers on the component side.

| Net | Bridges |
| --- | --- |
| +5 V | B1 to O1 along row 1, B1 down to B8, F1 down to F5, O1 to O2 |
| GND | D2 down to D6, D6 to N6 along row 6, G6 to G8, L2 to L6, N4 to N6, N4 to R4, R4 up to R2 |
| Valve − | H2 to J2, J2 down to J5 |
| Base | K2 down to K5 |
| GPIO26 | K7 to K8 |
| GPIO25 / + | L8 to L7, L7 to O7, O7 up to O5, O5 to S5, S5 up to S2 |
| GPIO34 / S | P8 up to P6, P6 to T6, T6 up to T2 |

R1 passes over the GND wire at K6. Don't solder K5 or K7 to it.

### Soldering order and checks

1. Solder side bridges first, while the board is empty.
2. Then low parts: D1, R1, R2, Q1. Watch the pin order of Q1.
3. Then the female headers (plug the ESP32 in while soldering so they stay straight), the terminals, J3 and C1 (watch the + side).
4. Before powering: with a multimeter, check there is no short between +5 V and GND, and that K2 (base) is not bridged to J2 or L2 by accident.
5. First power up without the valve. Turn **Valve** on and off from Home Assistant and measure from J2 V− to GND: about 0.1 V when on, 5 V when off.
6. Then connect the valve.

## Calibration

1. Flash the device and add it to Home Assistant (or open the logs with `esphome logs`).
2. With the sensor dry, read **Sensor voltage**. Set **Calibration empty voltage** a little above it, for example dry reading + 0.05 V.
3. Dip the sensor to the depth that should count as full. Read **Sensor voltage** again and set **Calibration full voltage** to it.
4. **Water level** now reads 0 to 100 %. Set **Start filling below** and **Stop filling at**, for example 30 % and 80 %.
5. Time a full cycle from the low mark to the high mark, and set **Max fill time** to about one and a half times that.

The sensing traces are only about 4 cm long, and the reading is not linear. Mount the sensor upright, traces down, so that the band between your two marks falls on the traces. Keep the electronics and the top of the sensor board out of the water.

## 3D printed case

The case is a box and a lid, about 87 × 67 × 37 mm when closed.

- **Box:** four standoffs for the perfboard, M3 posts in the corners for the lid, two PG7 cable gland holes on the back wall (power and valve, sensor), a USB opening on the left wall lined up with the ESP32, vent slots on the right wall and two countersunk holes in the floor for wall mounting.
- **Lid:** a locating lip that drops inside the walls, countersunk screw holes, and a water drop with three waves set into the top.

Files in `devices/water-tank-filler/case/`:

| File | What it is |
| --- | --- |
| `case.scad` | Parametric OpenSCAD model. Change sizes at the top and export each part |
| `build_stl.py` | Builds the STLs from the same parameters with `manifold3d` |
| [`case-box.stl`](https://github.com/JoaquinCicetti/esphome-lab/blob/main/devices/water-tank-filler/case/case-box.stl), [`case-lid.stl`](https://github.com/JoaquinCicetti/esphome-lab/blob/main/devices/water-tank-filler/case/case-lid.stl) | Ready to slice. GitHub shows them in a 3D viewer |

Print in PETG if the box sits near water, 0.2 mm layers, 3 walls, 20 % infill, no supports. Print the lid with its decorated face down. The USB opening assumes 8.5 mm female headers. If yours are taller or shorter, change `usb_z_above_board` and rebuild.
