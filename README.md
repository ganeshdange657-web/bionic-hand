<div align="center">

<img src="assets/img/og-cover.jpg" alt="Bionic Hand — Arduino Uno + 2 × MG995 servos" width="100%">

# 🦾 Bionic Hand

**A low-cost, servo-actuated prosthetic hand prototype — Arduino Uno + 2 × MG995 servo motors.**

[**🌐 Live website**](https://ganeshdange657-web.github.io/bionic-hand/) &nbsp;·&nbsp;
[**🧾 Poster (PDF)**](poster/bionic-hand-poster.pdf) &nbsp;·&nbsp;
[**🎬 Demo video**](assets/video/bionic-hand-demo.mp4) &nbsp;·&nbsp;
[**📄 Project report**](docs/project-report.md) &nbsp;·&nbsp;
[**🔌 Wiring guide**](docs/wiring-guide.md)

![Arduino Uno](https://img.shields.io/badge/Arduino-Uno%20R3-00979D?logo=arduino&logoColor=white)
![Servos](https://img.shields.io/badge/Servos-2%20%C3%97%20MG995-f97316)
![CAD](https://img.shields.io/badge/CAD-SolidWorks-DA291C)
![Website](https://img.shields.io/badge/Website-GitHub%20Pages-222222?logo=github)
![3D](https://img.shields.io/badge/3D%20simulator-three.js-049EF4?logo=threedotjs&logoColor=white)

B.Tech Mechanical Engineering · Sanjivani University · Group 1 · First Semester 2026–27

</div>

---

## ✨ Explore the website

The project site is a fast, dependency-free static page (no build step) designed to be explored, not just read:

| | Feature | What you can do |
|---|---|---|
| 🎮 | **3D hand simulator** | Drag the **thumb (D9)** and **fingers (D10)** servo sliders or tap a gesture (open, grip, pinch, thumbs-up, fist). The hand moves at real MG995 speed and you can rotate the view. |
| 📈 | **Live PWM scope** | Watch the 50 Hz servo pulses widen as the angle changes — the exact pulse width the Arduino `Servo` library sends. |
| 🧩 | **Sequence → Arduino code** | Record a gesture sequence, play it back, then copy or download a ready-to-upload `.ino` sketch. |
| 🔌 | **Interactive wiring diagram** | Step through the 5-stage working principle or click any block (adapter, distribution block, servos, Uno, PC) to see what it does and what it connects to. Filter by +5 V, GND, signal or USB. |
| 🧰 | **Hardware reference** | Pin map, wire-colour guide, searchable bill of materials (copy as CSV), MG995 specs and the SolidWorks part list. |
| ✅ | **Build checklist** | Seven wiring steps with progress saved in your browser, plus safety notes. |
| 🖼️ | **Gallery + video** | Filterable photos (prototype, electronics, CAD, poster) in a keyboard- and swipe-friendly lightbox. |
| 🧠 | **Quick quiz** | Five questions with instant feedback. |
| 🌗 | **Comfort** | Light/dark theme, mobile layout, keyboard navigation and reduced-motion support. |

## 🖐️ How it works

```mermaid
flowchart LR
    A["5 V DC adapter<br/>(regulated)"] -->|"+5 V / GND"| B["Barrel jack →<br/>screw terminal"]
    B --> C["Distribution block"]
    C -->|"+5 V / GND"| D["MG995 · Thumb"]
    C -->|"+5 V / GND"| E["MG995 · Fingers"]
    C -->|"common GND"| F["Arduino Uno"]
    F -->|"D9 · PWM"| D
    F -->|"D10 · PWM"| E
    G["PC · Arduino IDE"] -->|"USB"| F
```

1. **Power supply** — a regulated 5 V DC adapter feeds a barrel-jack → 2-screw-terminal adapter.
2. **Distribution** — a distribution block splits +5 V and GND to both servos and ties the Arduino GND to the same ground.
3. **Control signals** — the Arduino Uno sends a servo pulse every 20 ms on **D9** (thumb) and **D10** (fingers).
4. **Actuation** — each MG995 turns the pulse width into a shaft angle; linkages bend and straighten the digits.
5. **Programming** — the sketch is uploaded from the Arduino IDE over USB (which does not power the servos).

`Servo.write(θ)` produces a pulse of **544 + θ × (2400 − 544) / 180 µs** (Arduino `Servo` library defaults): 0° → 544 µs, 90° → 1472 µs, 180° → 2400 µs.

## 🔌 Pin map

| Arduino pin | Connected to | Note |
|---|---|---|
| **D9** | MG995 thumb servo — signal | servo pulses |
| **D10** | MG995 fingers servo — signal | servo pulses |
| **GND** | Distribution block GND | common ground with the 5 V adapter |
| **USB** | Programming computer | code upload only — servo power is external |

> ⚠️ Never power the servos from the Arduino's 5 V pin, check the adapter polarity with a multimeter, and always share a common ground. Full details: [docs/wiring-guide.md](docs/wiring-guide.md).

## 🧾 Bill of materials

| # | Component | Qty | Role |
|---|---|---|---|
| 1 | Arduino Uno R3 | 1 | Microcontroller — servo pulses on D9 and D10 |
| 2 | MG995 servo motor | 2 | Actuators — “Thumb” (D9) and “Fingers” (D10) |
| 3 | 5 V DC regulated adapter | 1 | External servo power (e.g. 5 V, 3 A or higher) |
| 4 | DC barrel jack → 2-screw terminal adapter | 1 | Connector only — not a regulator |
| 5 | Distribution block | 1 | Distributes +5 V and common GND |
| 6 | USB cable (Type-A to Type-B) | 1 | Programming connection |

Machine-readable copy: [`hardware/bom.csv`](hardware/bom.csv).

## 🧠 Firmware

[`firmware/bionic_hand/bionic_hand.ino`](firmware/bionic_hand/bionic_hand.ino) is a reference sketch that matches the wiring. It runs a demo loop on start-up and accepts Serial Monitor commands (9600 baud):

| Key | Action | Key | Action |
|---|---|---|---|
| `o` | open hand | `c` | close (fist) |
| `g` | power grip | `p` | pinch |
| `t` | thumbs up | `r` | relaxed |
| `d` | demo loop on/off | `?` | help |
| `T90` | thumb servo to 90° | `F120` | fingers servo to 120° |

Calibrate the `*_OPEN` / `*_CLOSED` angles for your linkage before attaching the hand. See [firmware/README.md](firmware/README.md).

## 🖼️ Poster

<a href="poster/bionic-hand-poster.pdf"><img src="poster/bionic-hand-poster-thumb.jpg" alt="Bionic Hand A1 poster" width="320" align="right"></a>

A print-ready **A1 portrait (594 × 841 mm)** poster: problem, solution, objectives, photos, CAD, system architecture, pin map, working principle, PWM control, BOM, results, conclusion and future scope — with a QR code to the website.

- [`poster/bionic-hand-poster.pdf`](poster/bionic-hand-poster.pdf) — vector PDF for printing (scales cleanly to A0/A2/A3)
- [`poster/bionic-hand-poster.png`](poster/bionic-hand-poster.png) — full-size image for screens
- [`poster/bionic-hand-poster.html`](poster/bionic-hand-poster.html) — editable source ([how to rebuild](poster/README.md))

<br clear="right"/>

## 📁 Repository structure

```text
bionic-hand/
├── index.html                  # the website (single page, no build step)
├── 404.html                    # friendly not-found page for GitHub Pages
├── assets/
│   ├── css/style.css           # design system, light/dark themes, layouts
│   ├── js/main.js              # UI: simulator controls, PWM scope, code generator,
│   │                           #     wiring diagram, checklist, gallery, quiz
│   ├── js/hand3d.js            # interactive 3D hand (three.js module)
│   ├── img/                    # photos, CAD renders, social preview, thumbs/
│   ├── video/                  # prototype demo video
│   └── vendor/three/           # three.js r170 (MIT) — vendored, no CDN needed
├── docs/
│   ├── project-report.md       # abstract, objectives, method, results, scope
│   └── wiring-guide.md         # connection table, safety, step-by-step, troubleshooting
├── hardware/
│   ├── bom.csv                 # bill of materials
│   └── README.md
├── firmware/
│   ├── bionic_hand/bionic_hand.ino   # reference Arduino sketch
│   └── README.md
└── poster/
    ├── bionic-hand-poster.pdf  # A1 print file
    ├── bionic-hand-poster.png  # full-size preview
    ├── bionic-hand-poster.html # editable poster source
    ├── build-poster.ps1        # re-export PDF + PNG with Chrome/Edge
    └── img/, qr-website.svg
```

## 🚀 Run the website locally

The 3D simulator loads JavaScript modules, so serve the folder instead of double-clicking `index.html`:

```bash
git clone https://github.com/ganeshdange657-web/bionic-hand.git
cd bionic-hand
python -m http.server 8000
# open http://localhost:8000
```

Deploys automatically with **GitHub Pages** from the `main` branch (root folder).

## 👥 Team

| Team member |
|---|
| Jagdhane Om Valmik |
| Ganesh Shivnath Dange — [@ganeshdange657-web](https://github.com/ganeshdange657-web) |
| Rohit Vilas Kadam |
| Chaitanya Nitin Matere |

**Project guide:** Dr. Kiran Wakchaure · **Institution:** Sanjivani University, Department of Mechanical Engineering (B.Tech) · **Presented:** 17 November 2026

## 📌 Scope & limitations

This is an **educational demonstration model** focused on basic open, close and grip actions. It is **not** a clinically tested or functional medical prosthetic device. Results are qualitative observations; no quantitative measurements are claimed. The 3D simulator is an illustrative model of the two-servo control scheme, not the SolidWorks geometry.

## 🙏 Credits

- Original documentation site: [mj-9191.github.io/bionic-hand](https://mj-9191.github.io/bionic-hand/) — this repository restructures that content into an interactive site and a new poster.
- [three.js](https://threejs.org/) (MIT) for the 3D simulator · [Lucide](https://lucide.dev/) icon shapes (ISC) · fonts Inter, Space Grotesk and JetBrains Mono via Google Fonts (OFL).
- MG995 values are typical figures from TowerPro datasheets; servo pulse maths follows the Arduino `Servo` library defaults.
