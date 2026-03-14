const SPLASH_DURATION_MS = 1500;

const splash = document.getElementById("splash");
const scene = document.getElementById("scene");
const canvas = document.getElementById("orbital-canvas");
const ctx = canvas.getContext("2d");

const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const backgroundImage = new Image();
backgroundImage.src = "assets/fundo_espaco.jpeg";

const orbiters = [
  { radiusFactor: 0.22, size: 11, speed: 0.95, angle: 1.15, type: "satellite", color: "#65f4d6", tilt: 0.52, rotation: -0.4 },
  { radiusFactor: 0.31, size: 9, speed: -0.6, angle: 4.3, type: "probe", color: "#97d8ff", tilt: 0.64, rotation: 0.2 },
  { radiusFactor: 0.4, size: 13, speed: 0.42, angle: 2.2, type: "station", color: "#ffe1a3", tilt: 0.48, rotation: 0.65 },
  { radiusFactor: 0.5, size: 8, speed: 0.32, angle: 5.1, type: "debris", color: "#8dc4ff", tilt: 0.58, rotation: -0.85 },
  { radiusFactor: 0.6, size: 10, speed: -0.25, angle: 0.45, type: "satellite", color: "#7bd7ff", tilt: 0.44, rotation: 1.1 }
];

let starLayers = [];
let frameId = null;
let lastTime = performance.now();
let sceneTime = 0;

const dataNodes = [
  { xFactor: 0.22, yFactor: 0.24, phase: 0.3, size: 4.2 },
  { xFactor: 0.31, yFactor: 0.36, phase: 1.8, size: 3.6 },
  { xFactor: 0.43, yFactor: 0.21, phase: 0.9, size: 4.8 },
  { xFactor: 0.69, yFactor: 0.26, phase: 1.3, size: 4.4 },
  { xFactor: 0.78, yFactor: 0.38, phase: 2.6, size: 3.4 },
  { xFactor: 0.61, yFactor: 0.17, phase: 0.4, size: 3.8 }
];

const dataLinks = [
  [0, 1],
  [1, 2],
  [2, 3],
  [3, 4],
  [2, 5],
  [5, 3]
];

function resizeCanvas() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const width = window.innerWidth;
  const height = window.innerHeight;

  canvas.width = Math.floor(width * dpr);
  canvas.height = Math.floor(height * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  const area = width * height;
  starLayers = [
    createStarfield(width, height, Math.floor(area / 11000), 0.14, 0.6),
    createStarfield(width, height, Math.floor(area / 8500), 0.28, 0.95),
    createStarfield(width, height, Math.floor(area / 6500), 0.5, 1.25)
  ];
}

function createStarfield(width, height, count, driftSpeed, intensity) {
  return Array.from({ length: count }, () => ({
    x: Math.random() * width,
    y: Math.random() * height,
    size: (Math.random() * 1.8 + 0.3) * intensity,
    alpha: Math.random() * 0.5 + 0.2,
    phase: Math.random() * Math.PI * 2,
    driftSpeed
  }));
}

function drawBackground(width, height, time) {
  const gradient = ctx.createRadialGradient(
    width * 0.5,
    height * 0.5,
    40,
    width * 0.5,
    height * 0.5,
    Math.max(width, height) * 0.7
  );

  gradient.addColorStop(0, "#0a214f");
  gradient.addColorStop(0.45, "#071731");
  gradient.addColorStop(1, "#01040b");

  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, width, height);

  if (backgroundImage.complete && backgroundImage.naturalWidth > 0) {
    const scale = Math.max(width / backgroundImage.naturalWidth, height / backgroundImage.naturalHeight);
    const drawWidth = backgroundImage.naturalWidth * scale;
    const drawHeight = backgroundImage.naturalHeight * scale;
    const offsetX = (width - drawWidth) / 2;
    const offsetY = (height - drawHeight) / 2;

    ctx.globalAlpha = 0.25;
    ctx.drawImage(backgroundImage, offsetX, offsetY, drawWidth, drawHeight);
    ctx.globalAlpha = 1;
  }

  for (const layer of starLayers) {
    for (const star of layer) {
      const drift = Math.sin(time * star.driftSpeed + star.phase) * 16;
      const twinkle = 0.6 + 0.4 * Math.sin(time * 1.25 + star.phase * 1.3);
      const x = star.x + drift;
      const y = star.y + drift * 0.4;

      ctx.fillStyle = `rgba(190, 230, 255, ${star.alpha * twinkle})`;
      ctx.beginPath();
      ctx.arc(x, y, star.size, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawDataScienceLayer(width, height, time) {
  const nodePositions = dataNodes.map((node) => ({
    x: width * node.xFactor + Math.sin(time * 0.9 + node.phase) * 10,
    y: height * node.yFactor + Math.cos(time * 0.75 + node.phase) * 7,
    size: node.size
  }));

  ctx.save();

  for (const [from, to] of dataLinks) {
    const a = nodePositions[from];
    const b = nodePositions[to];
    const pulse = 0.35 + 0.25 * Math.sin(time * 1.3 + from + to);

    ctx.strokeStyle = `rgba(110, 210, 255, ${pulse})`;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  }

  for (const node of nodePositions) {
    const glow = 0.5 + 0.5 * Math.sin(time * 1.8 + node.x * 0.01);
    ctx.fillStyle = `rgba(124, 231, 255, ${0.5 + glow * 0.4})`;
    ctx.beginPath();
    ctx.arc(node.x, node.y, node.size, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function drawAIHud(width, height, time) {
  const panelWidth = Math.min(width * 0.16, 190);
  const baseX = width * 0.06;
  const hudHeight = 58;
  const desktopBaseY = height - hudHeight - 16;
  const mobileBaseY = 16;
  const baseY = width <= 700 ? mobileBaseY : desktopBaseY;

  ctx.save();
  ctx.globalAlpha = 0.55;
  ctx.strokeStyle = "rgba(118, 228, 255, 0.6)";
  ctx.strokeRect(baseX, baseY, panelWidth, hudHeight);

  for (let i = 0; i < 14; i += 1) {
    const x = baseX + 8 + i * ((panelWidth - 16) / 13);
    const heightBar = 8 + (Math.sin(time * 2.2 + i * 0.75) + 1) * 16;
    ctx.fillStyle = "rgba(102, 244, 214, 0.68)";
    ctx.fillRect(x, baseY + 48 - heightBar, 4, heightBar);
  }

  ctx.fillStyle = "rgba(185, 237, 255, 0.9)";
  ctx.font = '11px "Orbitron", sans-serif';
  ctx.fillText("IA MODEL INFERENCE", baseX + 8, baseY + 14);
  ctx.restore();
}

function drawOrbitRing(centerX, centerY, radiusX, radiusY, rotation, alpha) {
  ctx.strokeStyle = `rgba(139, 217, 255, ${alpha})`;
  ctx.lineWidth = 1;

  ctx.beginPath();
  ctx.ellipse(centerX, centerY, radiusX, radiusY, rotation, 0, Math.PI * 2);
  ctx.stroke();

  // Front arc gets more energy to sell depth and perspective.
  ctx.strokeStyle = `rgba(131, 233, 255, ${alpha * 1.35})`;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.ellipse(centerX, centerY, radiusX, radiusY, rotation, 0, Math.PI);
  ctx.stroke();
}

function drawSatellite(x, y, size, color) {
  ctx.fillStyle = color;
  ctx.fillRect(x - size * 0.45, y - size * 0.25, size * 0.9, size * 0.5);
  ctx.fillStyle = "rgba(115, 197, 255, 0.85)";
  ctx.fillRect(x - size * 1.2, y - size * 0.18, size * 0.55, size * 0.36);
  ctx.fillRect(x + size * 0.65, y - size * 0.18, size * 0.55, size * 0.36);
}

function drawProbe(x, y, size, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x, y - size * 0.55);
  ctx.lineTo(x + size * 0.4, y + size * 0.55);
  ctx.lineTo(x - size * 0.4, y + size * 0.55);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = "rgba(145, 219, 255, 0.85)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(x, y + size * 0.55);
  ctx.lineTo(x, y + size * 1.2);
  ctx.stroke();
}

function drawStation(x, y, size, color) {
  ctx.strokeStyle = "rgba(145, 219, 255, 0.85)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(x, y, size * 0.7, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, size * 0.35, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = "rgba(101, 244, 214, 0.8)";
  ctx.beginPath();
  ctx.moveTo(x - size * 1.1, y);
  ctx.lineTo(x + size * 1.1, y);
  ctx.moveTo(x, y - size * 1.1);
  ctx.lineTo(x, y + size * 1.1);
  ctx.stroke();
}

function drawDebris(x, y, size, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, size * 0.35, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "rgba(155, 222, 255, 0.7)";
  ctx.fillRect(x + size * 0.2, y - size * 0.1, size * 0.4, size * 0.2);
}

function getOrbiterPose(orbiter, centerX, centerY, baseRadius) {
  const radiusX = baseRadius * orbiter.radiusFactor;
  const radiusY = radiusX * orbiter.tilt;
  const localX = Math.cos(orbiter.angle) * radiusX;
  const localY = Math.sin(orbiter.angle) * radiusY;

  const cosR = Math.cos(orbiter.rotation);
  const sinR = Math.sin(orbiter.rotation);
  const x = centerX + localX * cosR - localY * sinR;
  const y = centerY + localX * sinR + localY * cosR;

  // -1 far/back, +1 near/front
  const depth = Math.sin(orbiter.angle);
  const scale = 0.7 + ((depth + 1) / 2) * 0.7;
  const alpha = 0.35 + ((depth + 1) / 2) * 0.6;

  return { x, y, depth, scale, alpha, radiusX, radiusY };
}

function drawOrbiter(orbiter, pose) {
  const size = orbiter.size * pose.scale;

  ctx.globalAlpha = pose.alpha;
  ctx.shadowBlur = 8 + 12 * pose.scale;
  ctx.shadowColor = orbiter.color;

  if (orbiter.type === "satellite") {
    drawSatellite(pose.x, pose.y, size, orbiter.color);
  } else if (orbiter.type === "probe") {
    drawProbe(pose.x, pose.y, size, orbiter.color);
  } else if (orbiter.type === "station") {
    drawStation(pose.x, pose.y, size, orbiter.color);
  } else {
    drawDebris(pose.x, pose.y, size, orbiter.color);
  }

  ctx.globalAlpha = 1;
  ctx.shadowBlur = 0;
}

function drawDepthGlow(centerX, centerY, baseRadius, time) {
  const pulse = 0.78 + Math.sin(time * 0.9) * 0.08;
  const glow = ctx.createRadialGradient(centerX, centerY, 20, centerX, centerY, baseRadius * 0.26);
  glow.addColorStop(0, "rgba(123, 215, 255, 0.23)");
  glow.addColorStop(1, "rgba(123, 215, 255, 0)");

  ctx.save();
  ctx.globalAlpha = pulse;
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(centerX, centerY, baseRadius * 0.26, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function renderFrame(now) {
  const delta = Math.min((now - lastTime) / 1000, 0.03);
  lastTime = now;
  sceneTime += delta;

  const width = window.innerWidth;
  const height = window.innerHeight;
  const centerX = width / 2;
  const centerY = height / 2;
  const baseRadius = Math.min(width, height) * 0.78;

  drawBackground(width, height, sceneTime);
  drawDataScienceLayer(width, height, sceneTime);
  drawAIHud(width, height, sceneTime);
  drawDepthGlow(centerX, centerY, baseRadius, sceneTime);

  const visibleOrbiters = [];

  for (const orbiter of orbiters) {
    orbiter.angle += delta * orbiter.speed;
    const pose = getOrbiterPose(orbiter, centerX, centerY, baseRadius);
    visibleOrbiters.push({ orbiter, pose });

    drawOrbitRing(
      centerX,
      centerY,
      pose.radiusX,
      pose.radiusY,
      orbiter.rotation,
      0.12 + orbiter.radiusFactor * 0.15
    );
  }

  visibleOrbiters.sort((a, b) => a.pose.depth - b.pose.depth);
  for (const item of visibleOrbiters) {
    drawOrbiter(item.orbiter, item.pose);
  }

  frameId = requestAnimationFrame(renderFrame);
}

function drawStaticFrame() {
  const width = window.innerWidth;
  const height = window.innerHeight;
  const centerX = width / 2;
  const centerY = height / 2;
  const baseRadius = Math.min(width, height) * 0.78;

  drawBackground(width, height, 0);
  drawDataScienceLayer(width, height, 0);
  drawAIHud(width, height, 0);
  drawDepthGlow(centerX, centerY, baseRadius, 0);

  const visibleOrbiters = [];
  for (const orbiter of orbiters) {
    const pose = getOrbiterPose(orbiter, centerX, centerY, baseRadius);
    visibleOrbiters.push({ orbiter, pose });
    drawOrbitRing(
      centerX,
      centerY,
      pose.radiusX,
      pose.radiusY,
      orbiter.rotation,
      0.12 + orbiter.radiusFactor * 0.15
    );
  }

  visibleOrbiters.sort((a, b) => a.pose.depth - b.pose.depth);
  for (const item of visibleOrbiters) {
    drawOrbiter(item.orbiter, item.pose);
  }
}

function showScene() {
  splash.classList.add("is-leaving");

  window.setTimeout(() => {
    splash.style.display = "none";
    scene.classList.add("is-visible");
    scene.setAttribute("aria-hidden", "false");

    if (prefersReducedMotion) {
      drawStaticFrame();
      return;
    }

    frameId = requestAnimationFrame(renderFrame);
  }, 450);
}

function handleVisibilityChange() {
  if (prefersReducedMotion) {
    return;
  }

  if (document.hidden) {
    if (frameId !== null) {
      cancelAnimationFrame(frameId);
      frameId = null;
    }
  } else if (scene.classList.contains("is-visible") && frameId === null) {
    lastTime = performance.now();
    frameId = requestAnimationFrame(renderFrame);
  }
}

window.addEventListener("resize", () => {
  resizeCanvas();
  if (prefersReducedMotion && scene.classList.contains("is-visible")) {
    drawStaticFrame();
  }
});

document.addEventListener("visibilitychange", handleVisibilityChange);

resizeCanvas();
window.setTimeout(showScene, SPLASH_DURATION_MS);
