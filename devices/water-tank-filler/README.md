# Water tank filler

A NodeMCU-32S reads a resistive water level sensor and drives a 5 V solenoid valve through an NPN transistor, keeping a tank between a low and a high mark. It talks to Home Assistant, or any other hub, over the ESPHome native API.

**Full build guide:** [docs/devices/water-tank-filler.md](../../docs/devices/water-tank-filler.md) (also on the docs site).

![Schematic](hardware/schematic.svg)

## Wiring

| ESP32 pin | Goes to |
| --- | --- |
| GPIO26 | R1 220 Ω, then the NPN base (R2 10 kΩ from base to GND) |
| GPIO34 | Sensor S |
| GPIO25 | Sensor + (powered only while reading) |
| GND | Sensor −, NPN emitter, supply GND |
| 5V | +5 V supply, valve +, D1 band side |

Valve − goes to the NPN collector, with a 1N4007 across the valve (band to +5 V) and 470 µF across the supply.

## Entities

Water level, Valve, Auto fill, Start filling below, Stop filling at, Max fill time, two calibration voltages, Fill timeout, Reset fill timeout, Sensor voltage, plus the shared diagnostics.

## Safety

- Valve closed on every boot.
- High mark closes the valve, even in manual mode.
- Max fill time closes the valve and latches **Fill timeout** until you reset it.

## Files

| Path | What it is |
| --- | --- |
| `water-tank-filler.yaml` | ESPHome config |
| `hardware/schematic.svg` | Schematic |
| `hardware/perfboard-top.svg` | Perfboard layout, component side |
| `hardware/perfboard-bottom.svg` | Perfboard layout, solder side (mirrored) |
| `case/case.scad` | Parametric OpenSCAD case |
| `case/build_stl.py` | Builds the STLs from the same parameters |
| `case/case-box.stl`, `case/case-lid.stl` | Ready to print |

## Build and flash

From the repo root, after creating `common/secrets.yaml`:

```bash
esphome run devices/water-tank-filler/water-tank-filler.yaml
```
