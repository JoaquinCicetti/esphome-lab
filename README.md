# ESPHome Lab

ESPHome devices for my smart home, from water tank fillers to whatever's next.

Each device is a plain [ESPHome](https://esphome.io) config with its own hardware: a schematic, a perfboard layout you can solder by hand, and a 3D printed case. They all talk to Home Assistant, or any other hub, over the ESPHome native API.

[![ESPHome configs](https://github.com/JoaquinCicetti/esphome-lab/actions/workflows/esphome.yml/badge.svg)](https://github.com/JoaquinCicetti/esphome-lab/actions/workflows/esphome.yml)
[![Docs](https://github.com/JoaquinCicetti/esphome-lab/actions/workflows/docs.yml/badge.svg)](https://github.com/JoaquinCicetti/esphome-lab/actions/workflows/docs.yml)

## Devices

| Device | Board | What it does |
| --- | --- | --- |
| [Water tank filler](devices/water-tank-filler) | NodeMCU-32S | Keeps a tank between two levels with a resistive sensor and a 5 V solenoid valve, with a max fill time failsafe |

<p align="center">
  <img src="devices/water-tank-filler/hardware/schematic.svg" alt="Water tank filler schematic" width="720">
</p>

## Layout

```text
common/            shared ESPHome packages (Wi-Fi, API, OTA, diagnostics) and secrets
devices/<name>/    one folder per device: YAML, hardware drawings, case
docs/              documentation site (VitePress)
```

## Quick start

```bash
pip install esphome
cp common/secrets.example.yaml common/secrets.yaml   # then fill it in
esphome run devices/water-tank-filler/water-tank-filler.yaml
```

The first flash goes over USB, later ones over Wi-Fi. The device then shows up in Home Assistant as a discovered ESPHome device.

## Docs

The docs are a [VitePress](https://vitepress.dev) site in `docs/`.

```bash
npm install
npm run docs:dev
```

A GitHub Actions workflow builds it and publishes it to GitHub Pages on every push to `main`.
