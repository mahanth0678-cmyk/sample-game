const canvas = document.getElementById("arena");
const ctx = canvas.getContext("2d");

const healthBarFill = document.getElementById("health-bar-fill");
const healthText = document.getElementById("health-text");
const scoreText = document.getElementById("score-text");
const waveText = document.getElementById("wave-text");
const zoneText = document.getElementById("zone-text");

// Arena configuration & boundaries
const ARENA = {
  width: canvas.width,
  height: canvas.height,
  wallThickness: 12,
  gridSize: 40,
};

// Game state
const state = {
  score: 0,
  wave: 1,
  activeZone: null,
  keys: new Set(),
  mouse: { x: ARENA.width / 2, y: ARENA.height / 2 },
};

// Colored arena zones
const zones = [
  {
    id: "heal",
    label: "HEAL ZONE",
    x: 170,
    y: 160,
    radius: 65,
    color: "#3fb950",
    fill: "rgba(63, 185, 80, 0.16)",
    activeFill: "rgba(63, 185, 80, 0.32)",
  },
  {
    id: "boost",
    label: "BOOST ZONE",
    x: 790,
    y: 160,
    radius: 65,
    color: "#d29922",
    fill: "rgba(210, 153, 34, 0.16)",
    activeFill: "rgba(210, 153, 34, 0.32)",
  },
  {
    id: "hazard",
    label: "HAZARD ZONE",
    x: 480,
    y: 470,
    radius: 75,
    color: "#f85149",
    fill: "rgba(248, 81, 73, 0.16)",
    activeFill: "rgba(248, 81, 73, 0.32)",
  },
];

// Player character
const player = {
  x: ARENA.width / 2,
  y: ARENA.height / 2,
  radius: 16,
  speed: 260, // pixels per second
  angle: 0,
  hp: 100,
  maxHp: 100,
  color: "#58a6ff",
};

// Input listeners
window.addEventListener("keydown", (e) => {
  const key = e.key.toLowerCase();
  if (["w", "a", "s", "d", "arrowup", "arrowdown", "arrowleft", "arrowright"].includes(key)) {
    e.preventDefault();
    state.keys.add(key);
  }
});

window.addEventListener("keyup", (e) => {
  state.keys.delete(e.key.toLowerCase());
});

canvas.addEventListener("mousemove", (e) => {
  const rect = canvas.getBoundingClientRect();
  const scaleX = canvas.width / rect.width;
  const scaleY = canvas.height / rect.height;
  state.mouse.x = (e.clientX - rect.left) * scaleX;
  state.mouse.y = (e.clientY - rect.top) * scaleY;
});

function updatePlayer(dt) {
  let dx = 0;
  let dy = 0;

  if (state.keys.has("w") || state.keys.has("arrowup")) dy -= 1;
  if (state.keys.has("s") || state.keys.has("arrowdown")) dy += 1;
  if (state.keys.has("a") || state.keys.has("arrowleft")) dx -= 1;
  if (state.keys.has("d") || state.keys.has("arrowright")) dx += 1;

  // Normalize diagonal movement
  if (dx !== 0 && dy !== 0) {
    const inv = 1 / Math.SQRT2;
    dx *= inv;
    dy *= inv;
  }

  player.x += dx * player.speed * dt;
  player.y += dy * player.speed * dt;

  // Enforce arena boundaries
  const minX = ARENA.wallThickness + player.radius;
  const maxX = ARENA.width - ARENA.wallThickness - player.radius;
  const minY = ARENA.wallThickness + player.radius;
  const maxY = ARENA.height - ARENA.wallThickness - player.radius;

  player.x = Math.max(minX, Math.min(maxX, player.x));
  player.y = Math.max(minY, Math.min(maxY, player.y));

  // Face mouse cursor
  player.angle = Math.atan2(state.mouse.y - player.y, state.mouse.x - player.x);
}

function checkZoneCollisions() {
  state.activeZone = null;
  for (const zone of zones) {
    const dx = player.x - zone.x;
    const dy = player.y - zone.y;
    const distance = Math.hypot(dx, dy);
    const isInside = distance <= zone.radius + player.radius;
    zone.active = isInside;
    if (isInside) {
      state.activeZone = zone;
    }
  }
}

function updateHUD() {
  const hpPct = Math.max(0, Math.min(100, (player.hp / player.maxHp) * 100));
  healthBarFill.style.width = `${hpPct}%`;
  healthText.textContent = `${player.hp} / ${player.maxHp}`;
  scoreText.textContent = state.score.toString();
  waveText.textContent = `WAVE ${state.wave}`;

  if (state.activeZone) {
    zoneText.textContent = `ZONE: ${state.activeZone.label}`;
    zoneText.style.color = state.activeZone.color;
    zoneText.style.borderColor = state.activeZone.color;
  } else {
    zoneText.textContent = "ZONE: NONE";
    zoneText.style.color = "";
    zoneText.style.borderColor = "";
  }
}

function drawArena() {
  // Background
  ctx.fillStyle = "#0f141d";
  ctx.fillRect(0, 0, ARENA.width, ARENA.height);

  // Subtle floor grid
  ctx.strokeStyle = "#192231";
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = ARENA.gridSize; x < ARENA.width; x += ARENA.gridSize) {
    ctx.moveTo(x, ARENA.wallThickness);
    ctx.lineTo(x, ARENA.height - ARENA.wallThickness);
  }
  for (let y = ARENA.gridSize; y < ARENA.height; y += ARENA.gridSize) {
    ctx.moveTo(ARENA.wallThickness, y);
    ctx.lineTo(ARENA.width - ARENA.wallThickness, y);
  }
  ctx.stroke();

  // Arena boundary walls
  ctx.strokeStyle = "#388bfd";
  ctx.lineWidth = ARENA.wallThickness;
  const halfWall = ARENA.wallThickness / 2;
  ctx.strokeRect(
    halfWall,
    halfWall,
    ARENA.width - ARENA.wallThickness,
    ARENA.height - ARENA.wallThickness
  );
}

function drawZones(now) {
  const pulse = (Math.sin(now / 350) + 1) / 2; // 0..1

  for (const zone of zones) {
    ctx.save();

    // Zone fill
    ctx.beginPath();
    ctx.arc(zone.x, zone.y, zone.radius, 0, Math.PI * 2);
    ctx.fillStyle = zone.active ? zone.activeFill : zone.fill;
    ctx.fill();

    // Zone border
    ctx.lineWidth = zone.active ? 3 : 2;
    ctx.strokeStyle = zone.color;
    ctx.stroke();

    // Pulsing outer indicator ring
    ctx.beginPath();
    ctx.arc(zone.x, zone.y, zone.radius + 4 + pulse * 6, 0, Math.PI * 2);
    ctx.strokeStyle = zone.color;
    ctx.globalAlpha = zone.active ? 0.65 : 0.25;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Zone label
    ctx.globalAlpha = 1;
    ctx.fillStyle = zone.color;
    ctx.font = "700 12px 'Segoe UI', system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(zone.label, zone.x, zone.y);

    ctx.restore();
  }
}

function drawPlayer() {
  ctx.save();
  ctx.translate(player.x, player.y);
  ctx.rotate(player.angle);

  // Outer glow
  ctx.beginPath();
  ctx.arc(0, 0, player.radius + 4, 0, Math.PI * 2);
  ctx.fillStyle = "rgba(88, 166, 255, 0.18)";
  ctx.fill();

  // Player body
  ctx.beginPath();
  ctx.arc(0, 0, player.radius, 0, Math.PI * 2);
  ctx.fillStyle = player.color;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = "#c9d1d9";
  ctx.stroke();

  // Directional indicator (barrel/nose)
  ctx.beginPath();
  ctx.moveTo(player.radius * 0.4, 0);
  ctx.lineTo(player.radius + 6, 0);
  ctx.lineWidth = 4;
  ctx.strokeStyle = "#f0f6fc";
  ctx.lineCap = "round";
  ctx.stroke();

  ctx.restore();
}

let lastTime = performance.now();

function gameLoop(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;

  updatePlayer(dt);
  checkZoneCollisions();
  updateHUD();

  drawArena();
  drawZones(now);
  drawPlayer();

  requestAnimationFrame(gameLoop);
}

// Initialize HUD and start loop
updateHUD();
requestAnimationFrame(gameLoop);
