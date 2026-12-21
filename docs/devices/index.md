# Devices

| Device | Board | What it does |
| --- | --- | --- |
| [Water tank filler](./water-tank-filler) | NodeMCU-32S (ESP32) | Reads a water level sensor and opens a 5 V solenoid valve to keep a tank between two marks |

## Adding a device

1. Create `devices/<name>/<name>.yaml` with `name` and `friendly_name` substitutions.
2. Include `common/base.yaml` and `common/diagnostics.yaml` as packages.
3. Put drawings under `hardware/` and a case under `case/` if it has one.
4. Add a page here in `docs/devices/` and a link in `docs/.vitepress/config.mts`.
