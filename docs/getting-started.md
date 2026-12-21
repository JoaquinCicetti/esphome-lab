# Getting started

Every device in this repo is a plain ESPHome YAML file under `devices/<name>/`. The pieces they share, such as Wi-Fi, the API and OTA, live under `common/`.

## Repository layout

```text
esphome-lab/
├── common/
│   ├── base.yaml              # logger, api, ota, wifi, captive portal
│   ├── diagnostics.yaml       # Wi-Fi signal, uptime, version, restart button
│   ├── secrets.example.yaml   # copy to secrets.yaml and fill in
│   └── secrets.yaml           # yours, ignored by git
├── devices/
│   └── water-tank-filler/
│       ├── water-tank-filler.yaml
│       ├── hardware/          # schematic and perfboard layout
│       └── case/              # 3D printed case (OpenSCAD + STL)
└── docs/                      # this site (VitePress)
```

## 1. Install ESPHome

```bash
python3 -m venv .venv
source .venv/bin/activate
pip install esphome
```

The ESPHome add-on in Home Assistant works too. Point it at this folder, or copy `common/` next to your device files.

## 2. Create your secrets

```bash
cp common/secrets.example.yaml common/secrets.yaml
python3 -c "import secrets,base64;print(base64.b64encode(secrets.token_bytes(32)).decode())"
```

Paste the printed key as `api_encryption_key`, and fill in your Wi-Fi name and password. ESPHome looks for `secrets.yaml` next to the file that uses `!secret`, which is why it lives in `common/`.

## 3. Check and flash

Run every command from the repo root.

```bash
esphome config devices/water-tank-filler/water-tank-filler.yaml   # validate
esphome run devices/water-tank-filler/water-tank-filler.yaml      # build and flash
```

The first flash goes over USB. Pick the serial port when ESPHome asks. After that, `esphome run` finds the device on your network and updates it over Wi-Fi. OTA uses the same encryption key as the API.

## 4. Add it to your hub

- **Home Assistant:** the device shows up under Settings, Devices and services, as a discovered ESPHome device. Enter the API encryption key when asked.
- **Any other hub:** connect with an ESPHome native API client (for example `aioesphomeapi` in Python) to the device on port 6053, using the same key.

## 5. Build the docs

```bash
npm install
npm run docs:dev     # live preview at http://localhost:5173/esphome-lab/
npm run docs:build   # static site in docs/.vitepress/dist
```
