# Bionic Hand — Project Report

**A servo-actuated prosthetic hand prototype controlled by an Arduino Uno**

| | |
|---|---|
| **Institution** | Sanjivani University — Department of Mechanical Engineering |
| **Programme** | B.Tech · First Semester · Academic Year 2026–27 |
| **Group** | Group 1 |
| **Team** | Jagdhane Om Valmik · Ganesh Shivnath Dange · Rohit Vilas Kadam · Chaitanya Nitin Matere |
| **Project guide** | Dr. Kiran Wakchaure |
| **Presentation** | 17 November 2026 |

---

## 1. Abstract

This project presents the electronics and control arrangement of a Bionic Hand prototype. The control system is built around an **Arduino Uno** microcontroller, which drives two **MG995 servo motors** — one designated *Thumb* and one designated *Fingers*. Power is supplied by an external regulated **5 V DC adapter**, routed through a DC barrel-jack-to-2-screw-terminal adapter into a distribution block that feeds both servo motors and shares a common ground with the Arduino Uno. The thumb servo signal wire connects to digital pin **D9** and the fingers servo signal wire to digital pin **D10**. The Arduino is connected to a programming computer via USB.

The aim of the project is to design and develop a low-cost bionic hand prototype that demonstrates the movement of a human hand using an Arduino Uno and servo motors, with the potential to support assistive applications for individuals with hand disabilities. The project demonstrates a functional electronic control system in which two MG995 servo motors independently control the thumb and fingers, providing a basic demonstration of robotic hand movement and control.

## 2. Problem statement

People with hand disabilities or limb loss may face difficulties performing daily activities such as holding, gripping and handling objects. Conventional prosthetic hands can be expensive and may not be easily accessible to everyone. There is therefore a need to explore affordable and simple bionic hand prototypes that demonstrate basic hand movements.

## 3. Proposed solution

A bionic hand prototype using an Arduino Uno and two MG995 servo motors. The servos control the thumb and the fingers independently to demonstrate basic opening, closing and gripping movements. The system uses an external regulated 5 V supply for the servo motors.

## 4. Objectives

1. Design and develop a bionic hand prototype using an Arduino Uno and two MG995 servo motors.
2. Control the movement of the thumb and fingers independently using programmed servo motor signals.
3. Demonstrate basic hand movements, including opening, closing and gripping objects.

### Measurable success criteria

1. Both MG995 servo motors respond correctly to the control signals from Arduino pins D9 and D10.
2. The thumb and fingers move according to the programmed servo angles without unwanted interference between their movements.
3. The hand performs basic opening and closing movements and can grip and release a suitable lightweight object.

## 5. System description

### 5.1 Components

| # | Component | Qty | Role |
|---|---|---|---|
| 1 | Arduino Uno R3 | 1 | Microcontroller — generates the servo pulses on D9 and D10 |
| 2 | MG995 servo motor | 2 | Actuators — “Thumb” (D9) and “Fingers” (D10) |
| 3 | 5 V DC regulated adapter | 1 | External power source for the servo motors (e.g. 5 V, 3 A or higher) |
| 4 | DC barrel jack → 2-screw terminal adapter | 1 | Converts the DC barrel connector to screw terminals |
| 5 | Distribution block | 1 | Distributes 5 V and common GND to both servos and the Arduino |
| 6 | USB cable (Type-A to Type-B) | 1 | Arduino programming connection to the PC |

### 5.2 Power flow

5 V adapter → barrel-jack/screw-terminal adapter → distribution block → 2 × MG995 servos. The servo supply shares a common ground with the Arduino Uno; the USB connection is used for uploading code and does not carry servo power.

### 5.3 Pin mapping

| Arduino pin | Connected to | Notes |
|---|---|---|
| D9 | MG995 thumb servo — signal | Servo pulse output |
| D10 | MG995 fingers servo — signal | Servo pulse output |
| GND | Distribution block GND | Common ground with the 5 V adapter |
| USB | Programming computer | Code upload only |

### 5.4 Mechanical design

The hand was modelled as a SolidWorks assembly. The visible part of the feature tree includes the palm (`Palm_Left`), four proximal finger segments (`Proximal_Finger`), two long and two short distal segments (`Distal_Long`, `Distal_Short`), a two-segment thumb (`Proximal_Thumb`, `Distal_Thumb`), finger, knuckle, thumb and wrist pins (`Pin_A_Finger`, `Pin_B_Short_Knuckle`, `Pin_C_Long_Knuckle`, `Pin_D_Thumb_Mid`, `Pin_E_Thumb_Base`, `Pin_F_Wrist`), wrist pin caps and a formed gauntlet (`Gauntlet_Formed`). In the built prototype both servos are mounted on a forearm servo bed.

## 6. Working principle

1. **External power supply** — the regulated 5 V DC adapter connects through the barrel-jack-to-screw-terminal adapter, which converts the round DC connector into screw-terminal outputs and feeds the distribution block.
2. **Power distribution** — the distribution block splits the 5 V rail and ground to both MG995 servos and routes GND back to the Arduino Uno to establish a common reference.
3. **Arduino control signals** — the Arduino Uno (powered over USB) generates servo pulses on D9 (thumb) and D10 (fingers). The pulse width encodes the desired servo angle.
4. **Servo actuation** — each MG995 receives its pulse on the signal wire and 5 V from the distribution block; its internal circuit converts the pulse width into a shaft angle. The rotation is transferred to the hand mechanism through linkages, so the fingers and thumb bend and straighten to open, close and grip.
5. **Programming interface** — the control sketch is written in the Arduino IDE and uploaded over USB. The program sets servo angles to produce opening and closing movements.

### 6.1 Servo control signal

The Arduino `Servo` library sends one pulse every 20 ms (50 Hz). `Servo.write(θ)` maps the angle to a pulse width using the library defaults:

$$t_{pulse} = 544\ \mu s + \theta \cdot \frac{2400 - 544}{180}\ \mu s$$

| Angle θ | Pulse width | Duty cycle (of 20 ms) |
|---|---|---|
| 0° | 544 µs | 2.7 % |
| 90° | 1472 µs | 7.4 % |
| 180° | 2400 µs | 12.0 % |

The exact angles used for each finger position depend on the linkage and must be calibrated on the build.

### 6.2 Why a separate servo supply?

MG995 servos can draw well over an ampere when they stall or move quickly (datasheets list stall currents up to about 1.2 A). Powering them from the Arduino's 5 V pin risks brown-outs or resets of the microcontroller, so the external adapter supplies the servos while the common ground keeps the signal levels referenced correctly.

## 7. Results and observations

1. The Arduino Uno successfully generated control signals to operate the two MG995 servo motors connected to pins D9 and D10.
2. The thumb and fingers responded to the servo movements, demonstrating their independent movement through the electronic control system.
3. The bionic hand prototype was evaluated for opening, closing and gripping movements to observe its basic functionality and mechanical performance.

The results are qualitative observations; no quantitative measurements are claimed.

## 8. Conclusion

Two inexpensive MG995 servos and an Arduino Uno are sufficient to demonstrate independent thumb and finger movement and basic grip-and-release, providing a working foundation for an affordable assistive hand.

## 9. Scope and limitations

The scope of this project is a basic servo-controlled bionic hand prototype that demonstrates thumb and finger movements using an Arduino Uno and two MG995 servo motors, focused on opening, closing and gripping. It is an educational demonstration model and **not** a clinically tested or fully functional medical prosthetic device. One servo moves all four fingers together, so individual finger motion is not possible in this version.

## 10. Future scope (proposed)

- Muscle-signal (EMG) or other sensor-based control instead of pre-programmed angles.
- Individual actuation of each finger for more grip patterns.
- Grip-force or touch feedback, and a lighter, more compact forearm.

## 11. Background

The project is based on the principles of robotics, embedded systems, servo motor control and prosthetic hand mechanisms. Arduino microcontrollers are widely used in educational robotics to control motor movement, and servo motors provide controlled angular movement in robotic mechanisms.

## 12. Tools and references

- **SolidWorks** — 3D CAD assembly of the hand.
- **Arduino IDE** with the standard `Servo` library — programming.
- Arduino `Servo` library documentation — https://docs.arduino.cc/libraries/servo/
- TowerPro MG995 servo datasheet (typical: 4.8–7.2 V, ≈ 0.20 s/60° at 4.8 V, 55 g, 40.7 × 19.7 × 42.9 mm).
