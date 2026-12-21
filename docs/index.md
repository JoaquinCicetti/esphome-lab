---
layout: home

hero:
  name: ESPHome Lab
  text: Small devices for a smart home
  tagline: "ESPHome devices for my smart home, from water tank fillers to whatever's next."
  image:
    src: /favicon.svg
    alt: ESPHome Lab
  actions:
    - theme: brand
      text: See it in 3D
      link: /showcase/water-tank-filler
    - theme: alt
      text: Water tank filler
      link: /devices/water-tank-filler
    - theme: alt
      text: Getting started
      link: /getting-started
    - theme: alt
      text: View on GitHub
      link: https://github.com/JoaquinCicetti/esphome-lab

features:
  - icon: 🔌
    title: Native ESPHome API
    details: Every device speaks the ESPHome native API, so it works with Home Assistant or any hub that talks the same protocol. No MQTT needed.
  - icon: 🧩
    title: Shared packages
    details: Wi-Fi, API, OTA and health sensors live in one place under common/, and each device pulls them in with a single include.
  - icon: 🛠️
    title: Hardware included
    details: Each device ships with a schematic, a perfboard layout you can solder by hand, a parts list and a 3D printed case.
  - icon: 🛡️
    title: Safe by default
    details: Outputs start off after a reboot, and devices that move water or power have their own failsafes on the chip.
---
