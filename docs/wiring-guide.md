# Wiring Guide — Arduino Uno + 2 × MG995

![Wiring diagram](../assets/img/wiring-diagram.jpg)

## ⚠️ Safety first

- Check that the adapter label says **regulated 5 V DC** (not AC).
- Check the polarity (+ and −) with a multimeter — do **not** rely on the screw-terminal orientation, it varies between adapters.
- The DC barrel-jack → 2-screw-terminal adapter is only a **connector**, not a voltage regulator.
- Use one 5 V supply (the external adapter) for the servos. Do **not** connect it to the Arduino 5 V pin.
- Always share a **common ground** between the adapter and the Arduino.

## Wire colours

| Colour | Meaning |
|---|---|
| 🟡 Yellow / 🟠 orange | Servo signal (D9 / D10) |
| 🔴 Red | +5 V from the adapter |
| ⚫ Black | GND from the adapter |
| 🟤 Brown / black | Servo GND |

## Connection table

| From | To | Wire colour | Notes |
|---|---|---|---|
| Adapter +5 V (barrel jack) | Distribution block +5 V | Red | Powers both servos |
| Adapter GND (barrel jack) | Distribution block GND | Black | Common ground |
| Distribution block +5 V | Servo 1 red | Red | 5 V to servo 1 |
| Distribution block +5 V | Servo 2 red | Red | 5 V to servo 2 |
| Distribution block GND | Servo 1 brown/black | Brown/Black | Ground to servo 1 |
| Distribution block GND | Servo 2 brown/black | Brown/Black | Ground to servo 2 |
| Servo 1 orange/yellow | Arduino D9 | Yellow/Orange | Signal (thumb) |
| Servo 2 orange/yellow | Arduino D10 | Yellow/Orange | Signal (fingers) |
| Distribution block GND | Arduino GND | Black | Common ground |
| USB cable | Arduino USB port | — | Program and power the Arduino |

## Step by step

1. Connect the 5 V adapter to the DC barrel jack → 2-screw-terminal adapter (check polarity!).
2. Connect the adapter's two wires to the distribution block (+5 V red, GND black).
3. Connect both servos: red to +5 V, brown/black to GND on the distribution block.
4. Connect the servo signals: servo 1 (thumb) → D9, servo 2 (fingers) → D10.
5. Connect Arduino GND to the same distribution-block GND.
6. Plug in the USB cable and upload the code from the Arduino IDE.
7. Test the servos with the hand mechanism disconnected at first, then attach the linkages.

The interactive version of this checklist (with saved progress) is on the [website](https://ganeshdange657-web.github.io/bionic-hand/#build).

![Real wiring](../assets/img/electronics-real.jpg)

## Troubleshooting (general tips)

| Symptom | Likely cause | What to check |
|---|---|---|
| Servos jitter or twitch | Missing common ground or a weak supply | Arduino GND tied to the distribution-block GND; adapter rating |
| Arduino resets when the servos move | Servos powered from the Arduino | Servo power must come only from the external adapter |
| A servo hums or gets warm at the end of travel | It is pushing against a mechanical stop | Reduce the `*_OPEN` / `*_CLOSED` angles in the sketch |
| A servo moves the wrong way | Mounting direction | Swap its OPEN and CLOSED values in the sketch |
| Nothing moves | Signal on the wrong pin or no 5 V at the block | D9/D10 wiring; measure 5 V across the block terminals |
