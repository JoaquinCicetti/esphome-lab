# Shared packages

Devices pull in shared configuration with ESPHome [packages](https://esphome.io/components/packages/):

```yaml
substitutions:
  name: water-tank-filler
  friendly_name: Water Tank Filler

packages:
  base: !include ../../common/base.yaml
  diagnostics: !include ../../common/diagnostics.yaml
```

## `common/base.yaml`

Everything a device needs to join the network and be managed:

| Block | What it does |
| --- | --- |
| `logger` | Serial and API logs |
| `api` | Native API with encryption, for Home Assistant or your own hub |
| `ota` | Wi-Fi updates, encrypted with the API key |
| `wifi` | Joins your network, with a fallback hotspot called `<name> fallback` |
| `captive_portal` | Lets you set Wi-Fi from the fallback hotspot |

It expects the substitutions `name` and `friendly_name` from the device file.

## `common/diagnostics.yaml`

Health entities every device gets:

- Wi-Fi signal
- Uptime
- ESPHome version
- IP address
- Restart button

## Secrets

| Key | Used for |
| --- | --- |
| `wifi_ssid`, `wifi_password` | Your Wi-Fi |
| `fallback_ap_password` | The fallback hotspot |
| `api_encryption_key` | API and OTA encryption, 32 random bytes in base64 |

`common/secrets.yaml` is in `.gitignore`. Only `common/secrets.example.yaml` is committed.
