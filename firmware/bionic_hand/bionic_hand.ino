/*
  Bionic Hand - reference sketch
  ---------------------------------------------------------------
  Arduino Uno + 2 x MG995 servo motors
    Thumb servo   signal -> D9
    Fingers servo signal -> D10   (one servo moves all four fingers)

  Power: both servos are powered from the external regulated 5 V
  adapter through the distribution block - NOT from the Arduino 5 V pin.
  The Arduino GND must be connected to the same distribution-block GND.

  On start-up the hand runs a demo loop (open / close / grip ...).
  Open the Serial Monitor at 9600 baud to take control:
    o  open hand          c  close (fist)
    g  power grip         p  pinch
    t  thumbs up          r  relaxed
    d  demo loop on/off   ?  show this help
    T<angle>  move the thumb servo,   e.g. T90
    F<angle>  move the fingers servo, e.g. F120

  Calibration: set the *_OPEN and *_CLOSED angles below for your
  linkage so a servo never pushes against a mechanical end stop
  (a stalled MG995 draws a lot of current and gets hot).
  Swap OPEN/CLOSED if a servo moves the wrong way.

  This is a reference sketch that matches the project wiring.
  Check every angle on your own build before attaching the hand.
*/

#include <Servo.h>

// ---------- pins ----------
const int THUMB_PIN = 9;
const int FINGERS_PIN = 10;

// ---------- calibration (degrees) ----------
const int THUMB_OPEN = 0;
const int THUMB_CLOSED = 180;
const int FINGERS_OPEN = 0;
const int FINGERS_CLOSED = 180;

// Delay between 1-degree steps while moving. Larger = slower, gentler moves.
const unsigned int STEP_DELAY_MS = 6;

// Time each demo gesture is held.
const unsigned long DEMO_HOLD_MS = 1200;

// ---------- gestures (percent closed: 0 = open, 100 = closed) ----------
struct Gesture {
  const char *name;
  int thumbPercent;
  int fingersPercent;
};

const Gesture GESTURES[] = {
  {"open", 0, 0},
  {"relaxed", 22, 28},
  {"grip", 67, 75},
  {"pinch", 83, 39},
  {"thumbs up", 0, 100},
  {"fist", 100, 100},
};

enum GestureId { OPEN = 0, RELAXED, GRIP, PINCH, THUMBS_UP, FIST };

// Demo order: open, fist, open, grip, open, thumbs up, open, pinch
const int DEMO_SEQUENCE[] = {OPEN, FIST, OPEN, GRIP, OPEN, THUMBS_UP, OPEN, PINCH};
const int DEMO_LENGTH = sizeof(DEMO_SEQUENCE) / sizeof(DEMO_SEQUENCE[0]);

Servo thumbServo;
Servo fingersServo;

int thumbAngle = THUMB_OPEN;
int fingersAngle = FINGERS_OPEN;
bool demoMode = true;
int demoIndex = 0;
unsigned long lastDemoMove = 0;

// ---------- helpers ----------
int clampBetween(int value, int limitA, int limitB) {
  int low = min(limitA, limitB);
  int high = max(limitA, limitB);
  return constrain(value, low, high);
}

int thumbFromPercent(int percent) {
  return map(constrain(percent, 0, 100), 0, 100, THUMB_OPEN, THUMB_CLOSED);
}

int fingersFromPercent(int percent) {
  return map(constrain(percent, 0, 100), 0, 100, FINGERS_OPEN, FINGERS_CLOSED);
}

// Move both servos one degree at a time so they start and finish together.
void moveTo(int thumbTarget, int fingersTarget) {
  thumbTarget = clampBetween(thumbTarget, THUMB_OPEN, THUMB_CLOSED);
  fingersTarget = clampBetween(fingersTarget, FINGERS_OPEN, FINGERS_CLOSED);

  const int startThumb = thumbAngle;
  const int startFingers = fingersAngle;
  const int steps = max(abs(thumbTarget - startThumb), abs(fingersTarget - startFingers));

  for (int i = 1; i <= steps; i++) {
    thumbServo.write(startThumb + (int)((long)(thumbTarget - startThumb) * i / steps));
    fingersServo.write(startFingers + (int)((long)(fingersTarget - startFingers) * i / steps));
    delay(STEP_DELAY_MS);
  }

  thumbAngle = thumbTarget;
  fingersAngle = fingersTarget;
  thumbServo.write(thumbAngle);
  fingersServo.write(fingersAngle);
}

void reportPosition() {
  Serial.print(F("Thumb (D9): "));
  Serial.print(thumbAngle);
  Serial.print(F(" deg   Fingers (D10): "));
  Serial.print(fingersAngle);
  Serial.println(F(" deg"));
}

void applyGesture(int id) {
  const Gesture &gesture = GESTURES[id];
  Serial.print(F("Gesture: "));
  Serial.println(gesture.name);
  moveTo(thumbFromPercent(gesture.thumbPercent), fingersFromPercent(gesture.fingersPercent));
}

void printHelp() {
  Serial.println(F("Bionic Hand - commands"));
  Serial.println(F("  o open   c close (fist)   g grip   p pinch   t thumbs up   r relaxed"));
  Serial.println(F("  d demo loop on/off   T<angle> thumb   F<angle> fingers   ? help"));
}

void selectGesture(int id) {
  demoMode = false;
  applyGesture(id);
  reportPosition();
}

void handleSerial() {
  if (!Serial.available()) {
    return;
  }

  const char command = Serial.read();
  switch (command) {
    case 'o':
      selectGesture(OPEN);
      break;
    case 'r':
      selectGesture(RELAXED);
      break;
    case 'g':
      selectGesture(GRIP);
      break;
    case 'p':
      selectGesture(PINCH);
      break;
    case 't':
      selectGesture(THUMBS_UP);
      break;
    case 'c':
      selectGesture(FIST);
      break;
    case 'd':
      demoMode = !demoMode;
      Serial.println(demoMode ? F("Demo loop ON") : F("Demo loop OFF"));
      break;
    case 'T': {
      const int angle = Serial.parseInt();
      demoMode = false;
      moveTo(angle, fingersAngle);
      reportPosition();
      break;
    }
    case 'F': {
      const int angle = Serial.parseInt();
      demoMode = false;
      moveTo(thumbAngle, angle);
      reportPosition();
      break;
    }
    case '?':
      printHelp();
      break;
    default:
      // ignore line endings and unknown characters
      break;
  }
}

// ---------- Arduino entry points ----------
void setup() {
  Serial.begin(9600);

  thumbServo.attach(THUMB_PIN);
  fingersServo.attach(FINGERS_PIN);
  thumbServo.write(thumbAngle);
  fingersServo.write(fingersAngle);
  delay(500);

  printHelp();
  reportPosition();
}

void loop() {
  handleSerial();

  if (demoMode && millis() - lastDemoMove >= DEMO_HOLD_MS) {
    applyGesture(DEMO_SEQUENCE[demoIndex]);
    demoIndex = (demoIndex + 1) % DEMO_LENGTH;
    lastDemoMove = millis();
  }
}
