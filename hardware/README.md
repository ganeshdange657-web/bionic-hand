# Hardware

| File | Contents |
|---|---|
| [`bom.csv`](bom.csv) | Bill of materials (6 line items) |
| [`../docs/wiring-guide.md`](../docs/wiring-guide.md) | Connection table, safety notes, step-by-step wiring, troubleshooting |
| [`../assets/img/wiring-diagram.jpg`](../assets/img/wiring-diagram.jpg) | Team wiring diagram |
| [`../assets/img/electronics-real.jpg`](../assets/img/electronics-real.jpg) | Photo of the real wiring |
| [`../assets/img/cad-assembly.jpg`](../assets/img/cad-assembly.jpg) | SolidWorks assembly with its feature tree |

## Pin map

| Arduino pin | Connected to |
|---|---|
| D9 | MG995 thumb servo — signal |
| D10 | MG995 fingers servo — signal |
| GND | Distribution block GND (common ground) |
| USB | Programming computer |

## MG995 — typical datasheet values

| Parameter | Value |
|---|---|
| Operating voltage | 4.8 – 7.2 V |
| Stall torque | ≈ 8.5 – 9.4 kg·cm at 4.8 V |
| Speed | ≈ 0.20 s / 60° at 4.8 V |
| Stall current | up to ≈ 1.2 A |
| Size · weight | 40.7 × 19.7 × 42.9 mm · 55 g |

Values vary slightly between manufacturer datasheets.
