# Firmware

[`bionic_hand/bionic_hand.ino`](bionic_hand/bionic_hand.ino) is a reference Arduino sketch for the project wiring:

- Thumb servo signal → **D9**, fingers servo signal → **D10** (standard `Servo` library).
- Both servos powered from the external 5 V supply; Arduino GND shared with the distribution block.
- Moves both servos together in 1° steps for gentler, coordinated motion.
- Runs a demo loop on start-up; take control from the Serial Monitor (9600 baud).

## Serial commands

| Key | Action | Key | Action |
|---|---|---|---|
| `o` | open hand | `c` | close (fist) |
| `g` | power grip | `p` | pinch |
| `t` | thumbs up | `r` | relaxed |
| `d` | demo loop on/off | `?` | help |
| `T<angle>` | thumb servo angle, e.g. `T90` | `F<angle>` | fingers servo angle, e.g. `F120` |

## Before you attach the hand

1. Upload the sketch with the linkages **disconnected** and watch both servo horns.
2. Edit `THUMB_OPEN`, `THUMB_CLOSED`, `FINGERS_OPEN` and `FINGERS_CLOSED` so neither servo pushes against a mechanical stop. Swap a pair if that servo moves the wrong way.
3. Attach the linkages and try each gesture.

Gestures are stored as *percent closed*, so they follow your calibration automatically.

## Upload

1. Open `bionic_hand/bionic_hand.ino` in the Arduino IDE.
2. **Tools → Board → Arduino Uno**, then choose the COM port.
3. Click **Upload** and open the Serial Monitor at 9600 baud.

The project website's simulator can also generate a sketch from a recorded gesture sequence.

> Status: the sketch compiles with the standard `Servo` library; it has not been run on the team's hardware, so check every angle on your build.
