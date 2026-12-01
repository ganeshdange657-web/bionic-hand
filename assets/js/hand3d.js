/* ==========================================================================
   Bionic Hand — interactive 3D view (three.js r170, vendored)
   Illustrative model that mirrors the real control scheme:
   thumb servo on D9, one servo for all four fingers on D10.
   Proportions follow the team's SolidWorks part list: two-segment fingers
   (Proximal_Finger + Distal_Long / Distal_Short), two-segment thumb,
   pinned knuckles, wrist pins and a formed gauntlet.
   ========================================================================== */
import * as THREE from "../vendor/three/three.module.min.js";
import { RoomEnvironment } from "../vendor/three/RoomEnvironment.js";

const stage = document.getElementById("hand-stage");
const host = document.getElementById("hand-canvas-host");
const statusText = document.getElementById("stage-status");

function fail(message) {
  if (!stage) return;
  stage.classList.add("is-failed");
  if (statusText) statusText.textContent = message;
}

function webglAvailable() {
  try {
    const canvas = document.createElement("canvas");
    return Boolean(window.WebGLRenderingContext && (canvas.getContext("webgl2") || canvas.getContext("webgl")));
  } catch (error) {
    return false;
  }
}

function whenHandSimReady(callback) {
  if (window.HandSim) {
    callback(window.HandSim);
    return;
  }
  window.addEventListener("bh:handsim-ready", () => callback(window.HandSim), { once: true });
}


/* ---------------------------------------------------------------- geometry helpers */

// Rounded box with smooth normals (same approach as three.js RoundedBoxGeometry)
function roundedBox(width, height, depth, radius, segments = 3) {
  const steps = segments * 2 + 1;
  const r = Math.min(radius, width / 2, height / 2, depth / 2);
  const geometry = new THREE.BoxGeometry(1, 1, 1, steps, steps, steps).toNonIndexed();
  const positions = geometry.attributes.position.array;
  const normals = geometry.attributes.normal.array;
  const inner = new THREE.Vector3(width, height, depth).divideScalar(2).subScalar(r);
  const point = new THREE.Vector3();
  const normal = new THREE.Vector3();
  const half = 0.5 / steps;
  for (let i = 0; i < positions.length; i += 3) {
    point.fromArray(positions, i);
    normal.copy(point);
    normal.x -= Math.sign(normal.x) * half;
    normal.y -= Math.sign(normal.y) * half;
    normal.z -= Math.sign(normal.z) * half;
    normal.normalize();
    positions[i] = inner.x * Math.sign(point.x) + normal.x * r;
    positions[i + 1] = inner.y * Math.sign(point.y) + normal.y * r;
    positions[i + 2] = inner.z * Math.sign(point.z) + normal.z * r;
    normals[i] = normal.x;
    normals[i + 1] = normal.y;
    normals[i + 2] = normal.z;
  }
  geometry.deleteAttribute("uv");
  geometry.attributes.position.needsUpdate = true;
  geometry.attributes.normal.needsUpdate = true;
  geometry.computeBoundingSphere();
  return geometry;
}

// Cylinder lying along the X axis (hinge barrels and pins)
function barrelX(radius, length, radial = 28) {
  const geometry = new THREE.CylinderGeometry(radius, radius, length, radial);
  geometry.rotateZ(Math.PI / 2);
  return geometry;
}

// Cylinder whose axis points along +Z (servo shaft, pulley)
function discZ(radius, height, radial = 36) {
  const geometry = new THREE.CylinderGeometry(radius, radius, height, radial);
  geometry.rotateX(Math.PI / 2);
  return geometry;
}

// Curved gauntlet shell: an annular sector extruded along +Y
function gauntletShell(radius, thickness, spreadRadians, length) {
  const start = Math.PI / 2 - spreadRadians;
  const end = Math.PI / 2 + spreadRadians;
  const shape = new THREE.Shape();
  shape.absarc(0, 0, radius, start, end, false);
  shape.absarc(0, 0, radius - thickness, end, start, true);
  shape.closePath();
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: length,
    bevelEnabled: true,
    bevelThickness: 0.12,
    bevelSize: 0.12,
    bevelSegments: 3,
    curveSegments: 48,
  });
  geometry.rotateX(-Math.PI / 2); // extrusion now runs along +Y, arc bottom faces -Z
  return geometry;
}

const lerp = (a, b, t) => a + (b - a) * t;

/* ---------------------------------------------------------------- scene */
function start() {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  host.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.75;

  const camera = new THREE.PerspectiveCamera(30, 1, 0.5, 300);

  const keyLight = new THREE.DirectionalLight(0xffffff, 2.1);
  keyLight.position.set(14, 20, 22);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(1024, 1024);
  Object.assign(keyLight.shadow.camera, { left: -16, right: 16, top: 16, bottom: -18, near: 1, far: 80 });
  keyLight.shadow.bias = -0.0004;
  keyLight.shadow.normalBias = 0.03;
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0x9fd8ff, 1.1);
  rimLight.position.set(-16, 10, -14);
  scene.add(rimLight);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x2a3446, 0.45));

  /* ---------- materials ---------- */
  const materials = {
    plastic: new THREE.MeshStandardMaterial({ color: 0xf2f0ea, roughness: 0.48, metalness: 0 }),
    plasticShade: new THREE.MeshStandardMaterial({ color: 0xe3e0d8, roughness: 0.55, metalness: 0 }),
    vent: new THREE.MeshStandardMaterial({ color: 0x252b36, roughness: 0.9, metalness: 0 }),
    red: new THREE.MeshStandardMaterial({ color: 0xd3283b, roughness: 0.42, metalness: 0 }),
    servo: new THREE.MeshStandardMaterial({ color: 0x1b1e25, roughness: 0.5, metalness: 0.1 }),
    sticker: new THREE.MeshStandardMaterial({ color: 0x8b3fd1, roughness: 0.5, metalness: 0 }),
    steel: new THREE.MeshStandardMaterial({ color: 0xcfd3da, roughness: 0.28, metalness: 1 }),
    mark: new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4, emissive: 0x333333 }),
  };

  function mesh(geometry, material, parent, { x = 0, y = 0, z = 0 } = {}) {
    const item = new THREE.Mesh(geometry, material);
    item.position.set(x, y, z);
    item.castShadow = true;
    item.receiveShadow = true;
    parent.add(item);
    return item;
  }

  /* ---------- hand (left hand, palm facing +Z, units ≈ cm) ---------- */
  const pivot = new THREE.Group(); // rotated by the user
  scene.add(pivot);
  const hand = new THREE.Group();
  hand.position.y = 1.2;
  pivot.add(hand);

  const PALM = { width: 8.2, height: 8.4, depth: 2.1 };
  mesh(roundedBox(PALM.width, PALM.height, PALM.depth, 0.7, 4), materials.plastic, hand);

  // Grid of square vents on the palm, like the CAD part Palm_Left
  const ventGeometry = roundedBox(0.44, 0.44, 0.12, 0.06, 1);
  const vents = new THREE.InstancedMesh(ventGeometry, materials.vent, 49);
  const ventMatrix = new THREE.Matrix4();
  let ventIndex = 0;
  for (let row = 0; row < 7; row += 1) {
    for (let col = 0; col < 7; col += 1) {
      ventMatrix.makeTranslation(-2.7 + col * 0.9, -2.9 + row * 0.9, PALM.depth / 2 + 0.01);
      vents.setMatrixAt(ventIndex, ventMatrix);
      ventIndex += 1;
    }
  }
  vents.receiveShadow = true;
  hand.add(vents);

  // Knuckle bridge along the top of the palm
  mesh(barrelX(0.55, PALM.width - 0.6), materials.plasticShade, hand, { y: PALM.height / 2 - 0.15 });

  function hinge(parent, width, radius, y = 0) {
    mesh(barrelX(radius, width * 0.9), materials.plastic, parent, { y });
    mesh(barrelX(radius * 0.34, width + 0.34, 16), materials.steel, parent, { y });
  }

  const FINGERS = [
    { name: "index", x: -2.85, baseY: 0.0, width: 1.72, proximal: 3.4, distal: 3.3, splay: 0.07 },
    { name: "middle", x: -0.95, baseY: 0.25, width: 1.78, proximal: 3.7, distal: 3.5, splay: 0.0 },
    { name: "ring", x: 0.95, baseY: 0.0, width: 1.72, proximal: 3.4, distal: 2.9, splay: -0.04 },
    { name: "little", x: 2.8, baseY: -0.45, width: 1.55, proximal: 2.8, distal: 2.5, splay: -0.1 },
  ];

  const fingers = FINGERS.map((spec) => {
    const root = new THREE.Group();
    root.position.set(spec.x, PALM.height / 2 + 0.25 + spec.baseY, 0);
    hand.add(root);

    const proximal = new THREE.Group();
    root.add(proximal);
    hinge(proximal, spec.width, 0.62);
    mesh(roundedBox(spec.width, spec.proximal, 1.5, 0.5, 3), materials.plastic, proximal, { y: spec.proximal / 2 });

    const distal = new THREE.Group();
    distal.position.y = spec.proximal;
    proximal.add(distal);
    hinge(distal, spec.width * 0.96, 0.56);
    const tipRadius = spec.width * 0.46;
    const tip = mesh(
      new THREE.CapsuleGeometry(tipRadius, Math.max(0.2, spec.distal - tipRadius * 2), 10, 24),
      materials.plastic,
      distal,
      { y: spec.distal / 2 }
    );
    tip.scale.z = 0.8;

    return { ...spec, root, proximal, distal };
  });

  // Thumb: two segments (Proximal_Thumb, Distal_Thumb) on a base pin (Pin_E_Thumb_Base)
  const thumbRoot = new THREE.Group();
  thumbRoot.position.set(-PALM.width / 2 + 0.35, -1.7, 0.35);
  hand.add(thumbRoot);
  mesh(new THREE.SphereGeometry(0.95, 32, 20), materials.plasticShade, thumbRoot);

  const thumbSwing = new THREE.Group();
  thumbRoot.add(thumbSwing);
  const thumbProximal = new THREE.Group();
  thumbSwing.add(thumbProximal);
  hinge(thumbProximal, 1.9, 0.66);
  mesh(roundedBox(1.9, 3.0, 1.65, 0.58, 3), materials.plastic, thumbProximal, { y: 1.5 });

  const thumbDistal = new THREE.Group();
  thumbDistal.position.y = 3.0;
  thumbProximal.add(thumbDistal);
  hinge(thumbDistal, 1.82, 0.6);
  const thumbTip = mesh(new THREE.CapsuleGeometry(0.9, 1.0, 10, 24), materials.plastic, thumbDistal, { y: 1.4 });
  thumbTip.scale.z = 0.82;

  /* ---------- wrist, gauntlet and servo bed ---------- */
  const wristY = -PALM.height / 2 - 0.35;
  [-1, 1].forEach((side) => {
    mesh(barrelX(0.8, 1.1), materials.plastic, hand, { x: side * (PALM.width / 2 - 0.2), y: wristY });
    mesh(barrelX(0.42, 0.3, 20), materials.steel, hand, { x: side * (PALM.width / 2 + 0.5), y: wristY });
  });

  const FOREARM_LENGTH = 9.6;
  const gauntlet = mesh(gauntletShell(4.35, 0.38, 1.02, FOREARM_LENGTH), materials.plastic, hand);
  gauntlet.position.set(0, wristY - FOREARM_LENGTH - 0.4, 2.55);

  const bed = mesh(roundedBox(6.0, 7.6, 0.8, 0.3, 2), materials.red, hand, { y: wristY - 5.4, z: -0.95 });
  bed.castShadow = true;
  mesh(roundedBox(6.0, 1.1, 1.8, 0.35, 2), materials.red, hand, { y: wristY - 1.9, z: -0.55 });

  // Two MG995 servos, lying on the bed with their output shafts facing the viewer
  const SERVO = { width: 1.97, length: 4.07, height: 2.0 };
  function makeServo(x) {
    const group = new THREE.Group();
    group.position.set(x, wristY - 6.3, -0.55 + SERVO.height / 2);
    hand.add(group);
    mesh(roundedBox(SERVO.width, SERVO.length, SERVO.height, 0.12, 1), materials.servo, group);
    mesh(roundedBox(SERVO.width, 5.4, 0.22, 0.08, 1), materials.servo, group, { z: 0.35 });
    mesh(roundedBox(SERVO.width * 0.82, 1.6, 0.04, 0.02, 1), materials.sticker, group, { y: -0.8, z: SERVO.height / 2 + 0.01 });
    [-1, 1].forEach((sx) =>
      [-1, 1].forEach((sy) => mesh(discZ(0.17, 0.3, 12), materials.steel, group, { x: sx * 0.55, y: sy * 2.45, z: 0.55 }))
    );
    const pulley = new THREE.Group();
    pulley.position.set(0, 1.0, SERVO.height / 2 + 0.22);
    group.add(pulley);
    mesh(discZ(0.98, 0.36), materials.red, pulley);
    mesh(discZ(0.16, 0.5, 16), materials.steel, pulley);
    mesh(new THREE.BoxGeometry(0.16, 0.7, 0.08), materials.mark, pulley, { y: 0.55, z: 0.2 });
    return pulley;
  }
  const pulleys = { thumb: makeServo(-1.45), fingers: makeServo(1.45) };

  /* ---------- labels anchored to the thumb and fingers ---------- */
  const labels = {
    thumb: document.getElementById("label-thumb"),
    fingers: document.getElementById("label-fingers"),
  };
  const anchors = {
    thumb: thumbDistal,
    fingers: fingers[3].distal,
  };
  const labelOffset = { thumb: [-1.3, 0.2, 0.5], fingers: [1.6, 0.6, 0.4] };
  const worldPoint = new THREE.Vector3();

  /* ---------- pose ---------- */
  let poseThumb = 0;
  let poseFingers = 0;

  function applyPose(thumbAngle, fingersAngle) {
    poseThumb = thumbAngle;
    poseFingers = fingersAngle;
    const f = fingersAngle / 180;
    fingers.forEach((finger) => {
      finger.proximal.rotation.x = f * 1.38;
      finger.distal.rotation.x = f * 1.62;
      finger.root.rotation.z = finger.splay * (1 - 0.75 * f);
    });
    const t = thumbAngle / 180;
    thumbSwing.rotation.z = lerp(0.95, 0.28, t);
    thumbSwing.rotation.y = lerp(-0.25, -0.75, t);
    thumbProximal.rotation.x = lerp(0.18, 0.9, t);
    thumbDistal.rotation.x = lerp(0.08, 1.05, t);
    pulleys.thumb.rotation.z = (thumbAngle * Math.PI) / 180;
    pulleys.fingers.rotation.z = (fingersAngle * Math.PI) / 180;
    labels.thumb.querySelector("b").textContent = `${Math.round(thumbAngle)}°`;
    labels.fingers.querySelector("b").textContent = `${Math.round(fingersAngle)}°`;
    needsRender = true;
  }

  /* ---------- camera + interaction ---------- */
  // Frame the whole model (open hand + forearm) whatever the stage aspect ratio
  const MODEL = { centerY: -0.1, halfHeight: 13.7, halfWidth: 8.8 };
  const DEFAULT_VIEW = { yaw: 0.62, pitch: 0.12 };
  const TARGET_Y = MODEL.centerY;
  let zoom = 1;
  function fitDistance() {
    const tanHalf = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    return Math.max(MODEL.halfHeight / tanHalf, MODEL.halfWidth / (tanHalf * camera.aspect)) * 1.04;
  }
  const view = { ...DEFAULT_VIEW, distance: 54 };
  const goal = { ...view };
  let autoRotate = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let dragging = false;
  let lastPointer = null;
  let needsRender = true;
  let visible = true;
  let firstFrame = true;
  let clockStart = performance.now();

  const autoButton = document.getElementById("view-auto");
  function setAuto(enabled) {
    autoRotate = enabled;
    autoButton.classList.toggle("is-active", enabled);
    autoButton.setAttribute("aria-pressed", String(enabled));
    if (enabled) clockStart = performance.now() - Math.asin(Math.max(-1, Math.min(1, (goal.yaw - DEFAULT_VIEW.yaw) / 0.45))) / 0.35 * 1000;
  }
  setAuto(autoRotate);

  function updateCamera() {
    camera.position.set(
      Math.sin(view.yaw) * Math.cos(view.pitch) * view.distance,
      TARGET_Y + Math.sin(view.pitch) * view.distance,
      Math.cos(view.yaw) * Math.cos(view.pitch) * view.distance
    );
    camera.lookAt(0, TARGET_Y, 0);
  }

  const canvas = renderer.domElement;
  canvas.addEventListener("pointerdown", (event) => {
    dragging = true;
    lastPointer = { x: event.clientX, y: event.clientY };
    canvas.setPointerCapture(event.pointerId);
    if (autoRotate) setAuto(false);
  });
  canvas.addEventListener("pointermove", (event) => {
    if (!dragging || !lastPointer) return;
    const dx = event.clientX - lastPointer.x;
    const dy = event.clientY - lastPointer.y;
    lastPointer = { x: event.clientX, y: event.clientY };
    goal.yaw -= dx * 0.008;
    goal.pitch = Math.max(-0.55, Math.min(0.95, goal.pitch + dy * 0.006));
    needsRender = true;
  });
  const endDrag = () => {
    dragging = false;
    lastPointer = null;
  };
  canvas.addEventListener("pointerup", endDrag);
  canvas.addEventListener("pointercancel", endDrag);
  function resetView() {
    zoom = 1;
    Object.assign(goal, DEFAULT_VIEW, { distance: fitDistance() });
    needsRender = true;
  }
  function setZoom(next) {
    zoom = Math.max(0.5, Math.min(1.6, next));
    goal.distance = fitDistance() * zoom;
    needsRender = true;
  }
  canvas.addEventListener("dblclick", resetView);
  document.getElementById("view-zoom-in").addEventListener("click", () => setZoom(zoom * 0.86));
  document.getElementById("view-zoom-out").addEventListener("click", () => setZoom(zoom * 1.16));
  document.getElementById("view-reset").addEventListener("click", resetView);
  autoButton.addEventListener("click", () => setAuto(!autoRotate));

  /* ---------- sizing + visibility ---------- */
  function resize() {
    const width = host.clientWidth || 1;
    const height = host.clientHeight || 1;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    goal.distance = fitDistance() * zoom;
    if (firstFrame) view.distance = goal.distance;
    needsRender = true;
  }
  new ResizeObserver(resize).observe(host);
  resize();

  new IntersectionObserver((entries) => {
    visible = entries[0].isIntersecting;
    if (visible) needsRender = true;
  }).observe(stage);

  window.addEventListener("bh:themechange", (event) => {
    renderer.toneMappingExposure = event.detail.theme === "light" ? 0.95 : 1.05;
    needsRender = true;
  });
  if (document.documentElement.getAttribute("data-theme") === "light") renderer.toneMappingExposure = 0.95;

  function placeLabels() {
    const width = host.clientWidth;
    const height = host.clientHeight;
    Object.entries(anchors).forEach(([key, anchor]) => {
      const [ox, oy, oz] = labelOffset[key];
      worldPoint.set(ox, oy, oz);
      anchor.localToWorld(worldPoint);
      worldPoint.project(camera);
      const x = (worldPoint.x * 0.5 + 0.5) * width;
      const y = (-worldPoint.y * 0.5 + 0.5) * height;
      const clampedX = Math.max(70, Math.min(width - 70, x));
      const clampedY = Math.max(24, Math.min(height - 54, y));
      labels[key].style.transform = `translate(${clampedX}px, ${clampedY}px) translate(-50%, -50%)`;
    });
  }

  /* ---------- loop ---------- */
  function frame(now) {
    requestAnimationFrame(frame);
    if (!visible) return;

    if (autoRotate && !dragging) {
      goal.yaw = DEFAULT_VIEW.yaw + Math.sin(((now - clockStart) / 1000) * 0.35) * 0.45;
      needsRender = true;
    }

    const ease = 0.12;
    const settling =
      Math.abs(goal.yaw - view.yaw) > 1e-4 || Math.abs(goal.pitch - view.pitch) > 1e-4 || Math.abs(goal.distance - view.distance) > 1e-3;
    if (settling) {
      view.yaw += (goal.yaw - view.yaw) * ease;
      view.pitch += (goal.pitch - view.pitch) * ease;
      view.distance += (goal.distance - view.distance) * ease;
      needsRender = true;
    }

    if (!needsRender) return;
    needsRender = false;
    updateCamera();
    renderer.render(scene, camera);
    placeLabels();

    if (firstFrame) {
      firstFrame = false;
      stage.classList.add("is-ready");
    }
  }

  applyPose(0, 0);
  whenHandSimReady((sim) => {
    sim.subscribe((state) => applyPose(state.current.thumb, state.current.fingers));
  });
  requestAnimationFrame(frame);

  // Expose for debugging and automated previews
  window.__bionicHand3D = {
    setView(partial) {
      Object.assign(goal, partial);
      Object.assign(view, partial);
      needsRender = true;
    },
    resetView,
    setAuto,
    get pose() {
      return { thumb: poseThumb, fingers: poseFingers };
    },
  };
}

/* ---------------------------------------------------------------- boot */
if (stage && host) {
  if (!webglAvailable()) {
    fail("3D preview needs WebGL — showing the CAD model instead. The sliders still work.");
  } else {
    try {
      start();
    } catch (error) {
      console.error(error);
      fail("The 3D preview could not start — showing the CAD model instead.");
    }
  }
}
