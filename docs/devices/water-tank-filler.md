# Water tank filler

A NodeMCU-32S reads a cheap resistive water level sensor and drives a 5 V solenoid valve through one NPN transistor. It keeps a tank between a low mark and a high mark, and closes the valve on its own if filling takes too long.

- **Config:** [`devices/water-tank-filler/water-tank-filler.yaml`](https://github.com/JoaquinCicetti/esphome-lab/blob/main/devices/water-tank-filler/water-tank-filler.yaml)
- **Hub:** ESPHome native API (Home Assistant or your own hub). No MQTT.
- **Build:** hand soldered on a 7 × 9 cm perfboard, in a 3D printed case.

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
| 1 | Perfboard 7 × 9 cm, single sided, 2.54 mm | 24 × 30 holes |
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
| - | Tinned bare wire and insulated hookup wire in 4 colours | Bridges and jumpers |

For the case: 4 × M2 × 6 mm self tapping screws for the board, 4 × M3 × 8 mm self tapping screws for the lid, and 2 × PG7 cable glands.

## Perfboard layout

Holes are named by column letter (A to X) and row number (1 to 30). The NodeMCU-32S sits on female headers in column L (left side, rows 11 to 29) and column V (right side). If your board's pin rows are 0.9" apart instead of 1.0", put the right header in column U.

### Component side

![Perfboard, component side](../../devices/water-tank-filler/hardware/perfboard-top.svg)

### Solder side

The board is flipped, so everything is mirrored left to right. Column A is now on the right.

![Perfboard, solder side](../../devices/water-tank-filler/hardware/perfboard-bottom.svg)

### Where each part goes

| Part | Holes |
| --- | --- |
| J1 power terminal | A3 = GND, A5 = +5 V |
| J2 valve terminal | A9 = V+, A11 = V− |
| J3 sensor header | A22 = S, A23 = +, A24 = − |
| C1 470 µF | E3 = −, E5 = + |
| D1 1N4007 | F6 = band (cathode), F10 = anode |
| Q1 | G14 = C, H14 = B, I14 = E, flat face toward row 13 |
| R1 220 Ω, standing | H15 and H16 |
| R2 10 kΩ, standing | I15 and I16 |
| Female headers | L11 to L29 and V11 to V29 |

### Solder side bridges

Use bare tinned wire (resistor leg offcuts are fine) or solder blobs between neighbouring holes.

| Net | Bridges |
| --- | --- |
| GND | A3 to J3 along row 3, J3 down to J24, A24 to L24 along row 24, I14 to J14, I16 to J16 |
| +5 V | A5 to H5 along row 5, B5 down to B9, A9 to B9, F5 to F6, B8 to C8, K29 to L29 |
| Valve − | A11 to G11 along row 11, G11 down to G14, F10 to F11 |
| Base | H14 to H15, H15 to I15 |
| GPIO26 | H16 to H17, K20 to L20 |
| GPIO34 / S | A22 to B22, K15 to L15 |
| GPIO25 / + | A23 to B23, K19 to L19 |

### Insulated jumpers (component side)

| Wire | From | To | Net |
| --- | --- | --- | --- |
| W1 red | C8 | K29 | +5 V to the ESP32 5V pin |
| W2 green | B22 | K15 | Sensor S to GPIO34 |
| W3 blue | B23 | K19 | Sensor + to GPIO25 |
| W4 yellow | H17 | K20 | R1 to GPIO26 |

The jumpers can cross each other on the component side. They are insulated.

### Soldering order and checks

1. Solder side bridges first, while the board is empty.
2. Then low parts: D1, R1, R2, Q1. Watch the pin order of Q1.
3. Then the female headers (plug the ESP32 in while soldering so they stay straight), the terminals, J3 and C1 (watch the + side).
4. Last, the four jumpers.
5. Before powering: with a multimeter, check there is no short between +5 V and GND, and that I14 and I15 are not bridged by accident.
6. First power up without the valve. Turn **Valve** on and off from Home Assistant and measure from J2 V− to GND: about 0.1 V when on, 5 V when off.
7. Then connect the valve.

## Calibration

1. Flash the device and add it to Home Assistant (or open the logs with `esphome logs`).
2. With the sensor dry, read **Sensor voltage**. Set **Calibration empty voltage** a little above it, for example dry reading + 0.05 V.
3. Dip the sensor to the depth that should count as full. Read **Sensor voltage** again and set **Calibration full voltage** to it.
4. **Water level** now reads 0 to 100 %. Set **Start filling below** and **Stop filling at**, for example 30 % and 80 %.
5. Time a full cycle from the low mark to the high mark, and set **Max fill time** to about one and a half times that.

The sensing traces are only about 4 cm long, and the reading is not linear. Mount the sensor upright, traces down, so that the band between your two marks falls on the traces. Keep the electronics and the top of the sensor board out of the water.

## 3D printed case

The case is a box and a lid, about 87 × 107 × 37 mm when closed.

- **Box:** four standoffs for the perfboard, M3 posts in the corners for the lid, two PG7 cable gland holes on the left wall (valve and power, sensor), a USB opening on the front wall lined up with the ESP32, vent slots on the right wall and two countersunk holes in the floor for wall mounting.
- **Lid:** a locating lip that drops inside the walls, countersunk screw holes, and a water drop with three waves set into the top.

Files in `devices/water-tank-filler/case/`:

| File | What it is |
| --- | --- |
| `case.scad` | Parametric OpenSCAD model. Change sizes at the top and export each part |
| `build_stl.py` | Builds the STLs from the same parameters with `manifold3d` |
| [`case-box.stl`](https://github.com/JoaquinCicetti/esphome-lab/blob/main/devices/water-tank-filler/case/case-box.stl), [`case-lid.stl`](https://github.com/JoaquinCicetti/esphome-lab/blob/main/devices/water-tank-filler/case/case-lid.stl) | Ready to slice. GitHub shows them in a 3D viewer |

Print in PETG if the box sits near water, 0.2 mm layers, 3 walls, 20 % infill, no supports. Print the lid with its decorated face down. The USB opening assumes 8.5 mm female headers. If yours are taller or shorter, change `usb_z_above_board` and rebuild.
