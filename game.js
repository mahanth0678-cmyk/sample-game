const canvas = document.getElementById("arena");
const ctx = canvas.getContext("2d");

const healthBarFill = document.getElementById("health-bar-fill");
const healthText = document.getElementById("health-text");
const scoreText = document.getElementById("score-text");
const waveText = document.getElementById("wave-text");
const zoneText = document.getElementById("zone-text");
const abilityText = document.getElementById("ability-text");
const shieldText = document.getElementById("shield-text");
const switchesText = document.getElementById("switches-text");
const collisionsText = document.getElementById("collisions-text");
const comboText = document.getElementById("combo-text");
const bonusText = document.getElementById("bonus-text");
const tutorialStepText = document.getElementById("tutorial-step-text");
const tutorialProgress = document.getElementById("tutorial-progress");
const tutorialCompleteOverlay = document.getElementById("tutorial-complete");
const restartBtn = document.getElementById("restart-btn");
const level2CompleteOverlay = document.getElementById("level2-complete");
const finalScoreText = document.getElementById("final-score-text");
const playAgainBtn = document.getElementById("play-again-btn");
const level3CompleteOverlay = document.getElementById("level3-complete");
const level3ScoreText = document.getElementById("level3-score-text");
const playAgainL3Btn = document.getElementById("play-again-l3-btn");
const level4CompleteOverlay = document.getElementById("level4-complete");
const level4ScoreText = document.getElementById("level4-score-text");
const playAgainL4Btn = document.getElementById("play-again-l4-btn");
const level5CompleteOverlay = document.getElementById("level5-complete");
const level5ScoreText = document.getElementById("level5-score-text");
const replayFinalBtn = document.getElementById("replay-final-btn");
const playAgainL5Btn = document.getElementById("play-again-l5-btn");
const gameOverOverlay = document.getElementById("game-over");
const retryBtn = document.getElementById("retry-btn");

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
  level: 1,
  level2Timer: 30,
  level2Completed: false,
  level3Timer: 40,
  level3Completed: false,
  level4Timer: 60,
  level4Completed: false,
  level5Timer: 75,
  level5Completed: false,
  objectiveTimer: 10,
  gameOver: false,
  activeZone: null,
  previousZoneId: null,
  lastVisitedZoneId: null,
  abilityBuffZone: null,
  abilityBuffTimer: 0,
  surgeZoneId: null,
  surgeTimer: 0,
  surgeCooldown: 6,
  successfulSwitches: 0,
  collisions: 0,
  comboMultiplier: 1,
  comboTimer: 0,
  abilitiesUsed: new Set(),
  zoneSwitchIdleTimer: 0,
  bestScore: Number(localStorage.getItem("arenaBestScore") || 0),
  targetZoneId: "magnet",
  survivalTimer: 0,
  elapsedTime: 0,
  shakeTimer: 0,
  damageFlash: 0,
  bonusMessage: "",
  bonusTimer: 0,
  abilityBursts: [],
  tutorial: {
    moved: false,
    visitedZones: new Set(),
    targetScore: 50,
    completed: false,
  },
  keys: new Set(),
  mouse: { x: ARENA.width / 2, y: ARENA.height / 2 },
};

// Moving arena hazards (6 simultaneous with crossing & orbit patterns)
const hazards = [
  { x: 240, y: 240, radius: 14, vx: 175, vy: 0, pattern: "patrol", color: "#ff7b72" },
  { x: 720, y: 360, radius: 14, vx: 0, vy: 165, pattern: "sine", phase: 0, color: "#ff7b72" },
  { x: 480, y: 120, radius: 16, vx: 140, vy: 125, pattern: "seeker", turnTimer: 1.8, color: "#ffa657" },
  { x: 180, y: 140, radius: 13, vx: 160, vy: 120, pattern: "patrol", color: "#f85149" },
  { x: 780, y: 480, radius: 13, vx: -160, vy: -120, pattern: "patrol", color: "#f85149" },
  { x: 480, y: 300, radius: 15, vx: 0, vy: 0, pattern: "orbit", angle: 0, orbitRadius: 150, color: "#ff7b72" },
  { x: 480, y: 300, radius: 15, vx: 0, vy: 0, pattern: "orbit", angle: Math.PI, orbitRadius: 215, orbitSpeed: -2.1, finalOnly: true, color: "#d2a8ff" },
];

// Golden bonus orb for high-value scoring challenge
const goldenOrb = {
  x: 480,
  y: 300,
  radius: 12,
  active: false,
  timer: 0,
  cooldown: 7,
};

// Collectible score orbs
const orbs = [
  { x: 320, y: 260, radius: 9, collected: false },
  { x: 640, y: 260, radius: 9, collected: false },
  { x: 320, y: 380, radius: 9, collected: false },
  { x: 640, y: 380, radius: 9, collected: false },
  { x: 480, y: 180, radius: 9, collected: false },
];

// Colored arena zones
const zones = [
  {
    id: "heal",
    label: "HEAL ZONE",
    ability: "REGENERATION",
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
    ability: "OVERDRIVE",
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
    ability: "PLASMA SURGE",
    x: 480,
    y: 470,
    radius: 75,
    color: "#f85149",
    fill: "rgba(248, 81, 73, 0.16)",
    activeFill: "rgba(248, 81, 73, 0.32)",
  },
  {
    id: "magnet",
    label: "MAGNET ZONE",
    ability: "ORBIT MAGNET",
    x: 170,
    y: 440,
    radius: 62,
    color: "#a371f7",
    fill: "rgba(163, 113, 247, 0.16)",
    activeFill: "rgba(163, 113, 247, 0.32)",
  },
  {
    id: "frost",
    label: "FROST ZONE",
    ability: "CRYO FIELD",
    x: 790,
    y: 440,
    radius: 62,
    color: "#39c5cf",
    fill: "rgba(57, 197, 207, 0.16)",
    activeFill: "rgba(57, 197, 207, 0.32)",
  },
];

// Player character
const player = {
  x: ARENA.width / 2,
  y: ARENA.height / 2,
  radius: 16,
  baseSpeed: 260,
  speed: 260, // pixels per second
  angle: 0,
  hp: 100,
  maxHp: 100,
  invulnTimer: 0,
  shieldTimer: 0,
  shieldCooldown: 0,
  color: "#58a6ff",
};

// Input listeners
window.addEventListener("keydown", (e) => {
  const key = e.key.toLowerCase();
  if (["w", "a", "s", "d", "arrowup", "arrowdown", "arrowleft", "arrowright"].includes(key)) {
    e.preventDefault();
    state.keys.add(key);
  }
  if (e.code === "Space" && !state.gameOver && !state.tutorial.completed) {
    e.preventDefault();
    if (player.shieldTimer <= 0 && player.shieldCooldown <= 0) {
      player.shieldTimer = 2.5;
      player.shieldCooldown = 8.0;
      state.abilitiesUsed.add("shield");
      if (state.activeZone) {
        state.comboMultiplier = Math.min(3, state.comboMultiplier + 1);
        state.comboTimer = 4.5;
      }
      state.abilityBursts.push({
        x: player.x,
        y: player.y,
        radius: player.radius,
        maxRadius: player.radius + 44,
        alpha: 0.95,
        color: "#79c0ff",
      });
    }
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

  if (dx !== 0 || dy !== 0) {
    state.tutorial.moved = true;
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

function pickNextTargetZone(excludeId) {
  const candidates = zones.filter((z) => z.id !== excludeId);
  const next = candidates[Math.floor(Math.random() * candidates.length)];
  state.targetZoneId = next.id;
}

function triggerBonus(amount, label) {
  const total = amount * state.comboMultiplier;
  state.score += total;
  state.bonusMessage = state.comboMultiplier > 1 ? `+${total} ${label} (${state.comboMultiplier}x)` : `+${total} ${label}`;
  state.bonusTimer = 2.0;
}

function updateSurvivalAndBonuses(dt) {
  state.elapsedTime += dt;
  if (state.comboTimer > 0) {
    state.comboTimer = Math.max(0, state.comboTimer - dt);
    if (state.comboTimer <= 0) {
      state.comboMultiplier = 1;
    }
  }
  state.survivalTimer += dt;
  if (state.survivalTimer >= 10) {
    state.survivalTimer -= 10;
    triggerBonus(25, "SURVIVAL");
  }
  if (state.bonusTimer > 0) {
    state.bonusTimer = Math.max(0, state.bonusTimer - dt);
  }

  // Timed Surge Opportunity
  if (state.surgeTimer > 0) {
    state.surgeTimer = Math.max(0, state.surgeTimer - dt);
    if (state.surgeTimer <= 0) {
      state.surgeZoneId = null;
      state.surgeCooldown = 8;
    }
  } else {
    state.surgeCooldown -= dt;
    if (state.surgeCooldown <= 0) {
      const next = zones[Math.floor(Math.random() * zones.length)];
      state.surgeZoneId = next.id;
      state.surgeTimer = 5.0;
    }
  }

  // Golden bonus orb spawn/despawn
  if (goldenOrb.active) {
    goldenOrb.timer -= dt;
    if (goldenOrb.timer <= 0) {
      goldenOrb.active = false;
      goldenOrb.cooldown = 9;
    }
  } else {
    goldenOrb.cooldown -= dt;
    if (goldenOrb.cooldown <= 0) {
      const pad = ARENA.wallThickness + 80;
      goldenOrb.x = pad + Math.random() * (ARENA.width - pad * 2);
      goldenOrb.y = pad + Math.random() * (ARENA.height - pad * 2);
      goldenOrb.active = true;
      goldenOrb.timer = 6.0;
    }
  }
}

function applyZoneAbility(dt) {
  if (player.shieldTimer > 0) {
    player.shieldTimer = Math.max(0, player.shieldTimer - dt);
  }
  if (player.shieldCooldown > 0) {
    player.shieldCooldown = Math.max(0, player.shieldCooldown - dt);
  }

  const currentId = state.activeZone ? state.activeZone.id : null;

  // Trigger visual burst when entering a new zone
  if (currentId !== state.previousZoneId) {
    if (state.activeZone) {
      state.abilityBuffZone = state.activeZone;
      state.abilityBuffTimer = 3.5;
      state.abilitiesUsed.add(state.activeZone.id);

      if (state.surgeZoneId === currentId && state.surgeTimer > 0) {
        triggerBonus(40, "SURGE");
        state.surgeZoneId = null;
        state.surgeTimer = 0;
        state.surgeCooldown = 8;
      }

      if (state.lastVisitedZoneId && state.lastVisitedZoneId !== currentId) {
        state.zoneSwitchIdleTimer = 0;
        if (state.comboTimer > 0) {
          state.comboMultiplier = Math.min(3, state.comboMultiplier + 1);
        }
        state.comboTimer = 4.5;
        triggerBonus(15, "ZONE SWITCH");
      }
      if (state.level >= 2 && currentId === state.targetZoneId) {
        state.successfulSwitches += 1;
        if (state.level === 3) {
          triggerBonus(35, "TIMED OBJECTIVE");
          state.objectiveTimer = 10;
        } else {
          triggerBonus(20, "CORRECT ZONE");
        }
        pickNextTargetZone(currentId);
      }
      state.lastVisitedZoneId = currentId;

      state.abilityBursts.push({
        x: player.x,
        y: player.y,
        radius: player.radius,
        maxRadius: player.radius + 48,
        alpha: 0.9,
        color: state.activeZone.color,
      });
    }
    state.previousZoneId = currentId;
  }

  if (state.abilityBuffTimer > 0) {
    state.abilityBuffTimer = Math.max(0, state.abilityBuffTimer - dt);
    if (state.abilityBuffTimer <= 0) {
      state.abilityBuffZone = null;
    }
  }

  // Reset speed to base before applying active ability
  player.speed = player.baseSpeed;

  const effectiveZone = state.activeZone || (state.abilityBuffTimer > 0 ? state.abilityBuffZone : null);
  if (!effectiveZone) return;

  if (state.activeZone) {
    state.tutorial.visitedZones.add(state.activeZone.id);
    state.abilityBuffTimer = 3.5;
    state.abilityBuffZone = state.activeZone;
  }

  switch (effectiveZone.id) {
    case "heal":
      player.hp = Math.min(player.maxHp, player.hp + 18 * dt);
      break;
    case "boost":
      player.speed = player.baseSpeed * 1.65;
      break;
    case "hazard":
      if (player.shieldTimer <= 0) {
        player.hp = Math.max(0, player.hp - 12 * dt);
      }
      state.score += 30 * dt;
      break;
  }
}

function updateHazards(dt) {
  const levelMult = state.level === 5 ? 1.55 : state.level === 4 ? 1.5 : state.level === 3 ? 1.45 : state.level === 2 ? 1.35 : 1.15;
  const activeAbilityId = state.activeZone ? state.activeZone.id : (state.abilityBuffTimer > 0 && state.abilityBuffZone ? state.abilityBuffZone.id : null);
  const frostMult = activeAbilityId === "frost" ? 0.55 : 1;
  const speedMult = levelMult * frostMult * (1 + Math.min(0.9, state.elapsedTime / 45));

  for (const h of hazards) {
    if (h.finalOnly && state.level < 5) continue;
    if (h.pattern === "orbit") {
      h.angle += (h.orbitSpeed || 1.8) * speedMult * dt;
      h.x = ARENA.width / 2 + Math.cos(h.angle) * h.orbitRadius;
      h.y = ARENA.height / 2 + Math.sin(h.angle) * h.orbitRadius;
    } else if (h.pattern === "sine") {
      h.phase += dt * 4;
      h.x += Math.cos(h.phase) * 90 * speedMult * dt;
      h.y += h.vy * speedMult * dt;
    } else if (h.pattern === "seeker") {
      h.turnTimer -= dt;
      if (h.turnTimer <= 0) {
        h.turnTimer = 2.2;
        const angle = Math.atan2(player.y - h.y, player.x - h.x);
        const speed = Math.hypot(h.vx, h.vy) || 150;
        h.vx = Math.cos(angle) * speed;
        h.vy = Math.sin(angle) * speed;
      }
      h.x += h.vx * speedMult * dt;
      h.y += h.vy * speedMult * dt;
    } else {
      h.x += h.vx * speedMult * dt;
      h.y += h.vy * speedMult * dt;
    }

    const minX = ARENA.wallThickness + h.radius;
    const maxX = ARENA.width - ARENA.wallThickness - h.radius;
    const minY = ARENA.wallThickness + h.radius;
    const maxY = ARENA.height - ARENA.wallThickness - h.radius;

    if (h.x <= minX || h.x >= maxX) {
      h.x = Math.max(minX, Math.min(maxX, h.x));
      h.vx *= -1;
    }
    if (h.y <= minY || h.y >= maxY) {
      h.y = Math.max(minY, Math.min(maxY, h.y));
      h.vy *= -1;
    }
  }
}

function checkHazardCollisions(dt) {
  if (player.invulnTimer > 0) {
    player.invulnTimer = Math.max(0, player.invulnTimer - dt);
    return;
  }
  if (player.shieldTimer > 0) {
    return;
  }

  for (const h of hazards) {
    if (h.finalOnly && state.level < 5) continue;
    const distance = Math.hypot(player.x - h.x, player.y - h.y);
    if (distance <= player.radius + h.radius) {
      state.collisions += 1;
      player.hp = Math.max(0, player.hp - 20);
      player.invulnTimer = 0.8;
      state.shakeTimer = 0.25;
      state.damageFlash = 0.35;
      state.abilityBursts.push({
        x: player.x,
        y: player.y,
        radius: player.radius,
        maxRadius: player.radius + 36,
        alpha: 0.9,
        color: "#f85149",
      });
      if (player.hp <= 0) {
        state.gameOver = true;
        gameOverOverlay.classList.remove("hidden");
      }
      break;
    }
  }
}

function checkOrbCollisions(dt) {
  const pad = ARENA.wallThickness + 24;
  for (const orb of orbs) {
    if (orb.collected) {
      orb.respawnTimer = (orb.respawnTimer || 0) - dt;
      if (orb.respawnTimer <= 0) {
        orb.x = pad + Math.random() * (ARENA.width - pad * 2);
        orb.y = pad + Math.random() * (ARENA.height - pad * 2);
        orb.collected = false;
      }
      continue;
    }
    const distance = Math.hypot(player.x - orb.x, player.y - orb.y);
    const activeAbilityId = state.activeZone ? state.activeZone.id : (state.abilityBuffTimer > 0 && state.abilityBuffZone ? state.abilityBuffZone.id : null);
    if (activeAbilityId === "magnet" && distance < 240 && distance > 1) {
      const pull = 220 * dt;
      orb.x += ((player.x - orb.x) / distance) * pull;
      orb.y += ((player.y - orb.y) / distance) * pull;
    }
    if (distance <= player.radius + orb.radius) {
      orb.collected = true;
      orb.respawnTimer = 4.0;
      state.score += state.level === 3 ? 15 : 10;
    }
  }

  if (goldenOrb.active) {
    const gDist = Math.hypot(player.x - goldenOrb.x, player.y - goldenOrb.y);
    if (gDist <= player.radius + goldenOrb.radius) {
      goldenOrb.active = false;
      goldenOrb.cooldown = 9;
      triggerBonus(50, "GOLDEN ORB");
    }
  }
}

function updateTutorial() {
  const t = state.tutorial;
  const stepsDone =
    (t.moved ? 1 : 0) +
    (t.visitedZones.has("heal") ? 1 : 0) +
    (t.visitedZones.has("boost") ? 1 : 0) +
    (t.visitedZones.has("hazard") ? 1 : 0) +
    (state.score >= t.targetScore ? 1 : 0);

  tutorialProgress.textContent = `${stepsDone} / 5`;

  if (!t.moved) {
    tutorialStepText.textContent = "Objective: Move using WASD or Arrow Keys";
  } else if (!t.visitedZones.has("heal")) {
    tutorialStepText.textContent = "Objective: Enter the green HEAL ZONE (top-left)";
  } else if (!t.visitedZones.has("boost")) {
    tutorialStepText.textContent = "Objective: Enter the amber BOOST ZONE (top-right)";
  } else if (!t.visitedZones.has("hazard")) {
    tutorialStepText.textContent = "Objective: Enter the red HAZARD ZONE (bottom)";
  } else if (state.score < t.targetScore) {
    tutorialStepText.textContent = `Objective: Collect orbs to reach ${t.targetScore} SCORE`;
  } else if (!t.completed) {
    t.completed = true;
    tutorialStepText.textContent = "Tutorial Complete! All objectives cleared.";
    tutorialCompleteOverlay.classList.remove("hidden");
  }
}

function startLevel2() {
  state.level = 2;
  state.wave = 2;
  state.level2Timer = 30;
  state.level2Completed = false;
  state.tutorial.completed = false;
  state.successfulSwitches = 0;
  pickNextTargetZone(state.activeZone ? state.activeZone.id : null);

  player.x = ARENA.width / 2;
  player.y = ARENA.height / 2;
  player.hp = player.maxHp;
  player.invulnTimer = 0;
  player.shieldTimer = 0;
  player.shieldCooldown = 0;

  tutorialCompleteOverlay.classList.add("hidden");
  updateHUD();
}

function updateLevel2(dt) {
  state.level2Timer = Math.max(0, state.level2Timer - dt);
  const targetZone = zones.find((z) => z.id === state.targetZoneId);
  const targetLabel = targetZone ? `${targetZone.label} (${targetZone.ability})` : "ANY ZONE";
  tutorialStepText.textContent = `Challenge: Switch to ${targetLabel}`;
  tutorialProgress.textContent = `TIME: ${state.level2Timer.toFixed(1)}s`;

  if (state.level2Timer <= 0 && !state.level2Completed) {
    state.level2Completed = true;
    finalScoreText.textContent = `You survived Level 2! Score: ${Math.floor(state.score)} | Switches: ${state.successfulSwitches}`;
    level2CompleteOverlay.classList.remove("hidden");
  }
}

function startLevel3() {
  state.level = 3;
  state.wave = 3;
  state.level3Timer = 40;
  state.level3Completed = false;
  state.level4Timer = 60;
  state.level4Completed = false;
  state.level5Timer = 75;
  state.level5Completed = false;
  state.objectiveTimer = 10;
  pickNextTargetZone(state.activeZone ? state.activeZone.id : null);

  player.x = ARENA.width / 2;
  player.y = ARENA.height / 2;
  player.hp = player.maxHp;
  player.invulnTimer = 0;
  player.shieldTimer = 0;
  player.shieldCooldown = 0;

  level2CompleteOverlay.classList.add("hidden");
  updateHUD();
}

function updateLevel3(dt) {
  state.level3Timer = Math.max(0, state.level3Timer - dt);
  state.objectiveTimer -= dt;
  if (state.objectiveTimer <= 0) {
    state.objectiveTimer = 10;
    pickNextTargetZone(state.targetZoneId);
  }

  const targetZone = zones.find((z) => z.id === state.targetZoneId);
  const targetLabel = targetZone ? `${targetZone.label} (${targetZone.ability})` : "ANY ZONE";
  tutorialStepText.textContent = `Level 3 Objective (${state.objectiveTimer.toFixed(1)}s): Switch to ${targetLabel}`;
  tutorialProgress.textContent = `TIME: ${state.level3Timer.toFixed(1)}s`;

  if (state.level3Timer <= 0 && !state.level3Completed) {
    state.level3Completed = true;
    level3ScoreText.textContent = `You conquered Advanced Survival! Final Score: ${Math.floor(state.score)} | Switches: ${state.successfulSwitches}`;
    level3CompleteOverlay.classList.remove("hidden");
  }
}

function startLevel4() {
  state.level = 4;
  state.wave = 4;
  state.level4Timer = 60;
  state.level4Completed = false;
  state.level5Timer = 75;
  state.level5Completed = false;
  state.objectiveTimer = 10;
  pickNextTargetZone(state.activeZone ? state.activeZone.id : null);

  player.x = ARENA.width / 2;
  player.y = ARENA.height / 2;
  player.hp = player.maxHp;
  player.invulnTimer = 0;
  player.shieldTimer = 0;
  player.shieldCooldown = 0;

  level3CompleteOverlay.classList.add("hidden");
  updateHUD();
}

function updateLevel4(dt) {
  state.level4Timer = Math.max(0, state.level4Timer - dt);
  state.objectiveTimer -= dt;
  if (state.objectiveTimer <= 0) {
    state.objectiveTimer = 10;
    pickNextTargetZone(state.targetZoneId);
  }

  const targetZone = zones.find((z) => z.id === state.targetZoneId);
  const targetLabel = targetZone ? `${targetZone.label} (${targetZone.ability})` : "ANY ZONE";
  tutorialStepText.textContent = `Survival Trial (${state.objectiveTimer.toFixed(1)}s): Switch to ${targetLabel}`;
  tutorialProgress.textContent = `TIME: ${state.level4Timer.toFixed(1)}s`;

  if (state.level4Timer <= 0 && !state.level4Completed) {
    state.level4Completed = true;
    level4ScoreText.textContent = `Final Level Unlocked! Survival Time: 60.0s | Final Score: ${Math.floor(state.score)} | Switches: ${state.successfulSwitches}`;
    level4CompleteOverlay.classList.remove("hidden");
  }
}

function startLevel5() {
  state.level = 5;
  state.wave = 5;
  state.level5Timer = 75;
  state.level5Completed = false;
  state.objectiveTimer = 10;
  pickNextTargetZone(state.activeZone ? state.activeZone.id : null);

  player.x = ARENA.width / 2;
  player.y = ARENA.height / 2;
  player.hp = player.maxHp;
  player.invulnTimer = 0;
  player.shieldTimer = 0;
  player.shieldCooldown = 0;

  level4CompleteOverlay.classList.add("hidden");
  updateHUD();
}

function updateLevel5(dt) {
  state.level5Timer = Math.max(0, state.level5Timer - dt);
  state.zoneSwitchIdleTimer += dt;
  state.objectiveTimer -= dt;
  if (state.objectiveTimer <= 0) {
    state.objectiveTimer = 10;
    pickNextTargetZone(state.targetZoneId);
  }

  const pct = Math.min(100, Math.round(((75 - state.level5Timer) / 75) * 100));
  const targetZone = zones.find((z) => z.id === state.targetZoneId);
  const targetLabel = targetZone ? `${targetZone.label} (${targetZone.ability})` : "ANY ZONE";
  const idleWarn = state.zoneSwitchIdleTimer > 8 ? " [SWITCH ZONES!]" : "";
  tutorialStepText.textContent = `FINAL ARENA (${state.objectiveTimer.toFixed(1)}s): Switch to ${targetLabel}${idleWarn}`;
  tutorialProgress.textContent = `FINAL: ${state.level5Timer.toFixed(1)}s (${pct}%)`;

  if (state.level5Timer <= 0 && !state.level5Completed) {
    state.level5Completed = true;
    const finalScore = Math.floor(state.score);
    if (finalScore > state.bestScore) {
      state.bestScore = finalScore;
      localStorage.setItem("arenaBestScore", String(finalScore));
    }
    const mastery = state.abilitiesUsed.size >= 6 ? "MASTERED!" : `${state.abilitiesUsed.size}/6 Abilities`;
    level5ScoreText.textContent = `Levels Completed: 5 / 5 | Final Score: ${finalScore} (Best: ${state.bestScore}) | Switches: ${state.successfulSwitches} | ${mastery}`;
    level5CompleteOverlay.classList.remove("hidden");
  }
}

function restartTutorial() {
  state.level = 1;
  state.wave = 1;
  state.level2Timer = 30;
  state.level2Completed = false;
  state.level3Timer = 40;
  state.level3Completed = false;
  state.level4Timer = 60;
  state.level4Completed = false;
  state.level5Timer = 75;
  state.level5Completed = false;
  state.objectiveTimer = 10;

  player.x = ARENA.width / 2;
  player.y = ARENA.height / 2;
  player.hp = player.maxHp;
  player.speed = player.baseSpeed;
  player.invulnTimer = 0;
  player.shieldTimer = 0;
  player.shieldCooldown = 0;

  state.score = 0;
  state.gameOver = false;
  state.activeZone = null;
  state.previousZoneId = null;
  state.lastVisitedZoneId = null;
  state.abilityBuffZone = null;
  state.abilityBuffTimer = 0;
  state.surgeZoneId = null;
  state.surgeTimer = 0;
  state.surgeCooldown = 6;
  state.successfulSwitches = 0;
  state.collisions = 0;
  state.comboMultiplier = 1;
  state.comboTimer = 0;
  state.abilitiesUsed.clear();
  state.zoneSwitchIdleTimer = 0;
  state.targetZoneId = "magnet";
  state.survivalTimer = 0;
  state.elapsedTime = 0;
  state.shakeTimer = 0;
  state.damageFlash = 0;
  state.bonusMessage = "";
  state.bonusTimer = 0;
  state.abilityBursts = [];
  state.tutorial.moved = false;
  state.tutorial.visitedZones.clear();
  state.tutorial.completed = false;

  for (const orb of orbs) {
    orb.collected = false;
    orb.respawnTimer = 0;
  }
  goldenOrb.active = false;
  goldenOrb.timer = 0;
  goldenOrb.cooldown = 7;

  tutorialCompleteOverlay.classList.add("hidden");
  level2CompleteOverlay.classList.add("hidden");
  level3CompleteOverlay.classList.add("hidden");
  level4CompleteOverlay.classList.add("hidden");
  level5CompleteOverlay.classList.add("hidden");
  gameOverOverlay.classList.add("hidden");
  updateHUD();
  updateTutorial();
}

restartBtn.addEventListener("click", startLevel2);
playAgainBtn.addEventListener("click", startLevel3);
playAgainL3Btn.addEventListener("click", startLevel4);
playAgainL4Btn.addEventListener("click", startLevel5);
replayFinalBtn.addEventListener("click", () => {
  level5CompleteOverlay.classList.add("hidden");
  startLevel5();
});
playAgainL5Btn.addEventListener("click", restartTutorial);
retryBtn.addEventListener("click", restartTutorial);

function updateHUD() {
  const hpPct = Math.max(0, Math.min(100, (player.hp / player.maxHp) * 100));
  healthBarFill.style.width = `${hpPct}%`;
  healthText.textContent = `${Math.round(player.hp)} / ${player.maxHp}`;
  scoreText.textContent = Math.floor(state.score).toString();
  waveText.textContent = `WAVE ${state.wave}`;

  const effectiveAbilityZone = state.activeZone || (state.abilityBuffTimer > 0 ? state.abilityBuffZone : null);
  if (effectiveAbilityZone) {
    const dur = state.abilityBuffTimer > 0 ? ` (${state.abilityBuffTimer.toFixed(1)}s)` : "";
    abilityText.textContent = `ABILITY: ${effectiveAbilityZone.ability}${dur}`;
    abilityText.style.color = effectiveAbilityZone.color;
    abilityText.style.borderColor = effectiveAbilityZone.color;
  } else {
    abilityText.textContent = "ABILITY: NONE";
    abilityText.style.color = "";
    abilityText.style.borderColor = "";
  }

  if (player.shieldTimer > 0) {
    shieldText.textContent = `SHIELD: ${player.shieldTimer.toFixed(1)}s`;
    shieldText.style.color = "#79c0ff";
    shieldText.style.borderColor = "#79c0ff";
  } else if (player.shieldCooldown > 0) {
    shieldText.textContent = `SHIELD: CD ${player.shieldCooldown.toFixed(1)}s`;
    shieldText.style.color = "#8b9bb4";
    shieldText.style.borderColor = "#30363d";
  } else {
    shieldText.textContent = "SHIELD: READY";
    shieldText.style.color = "#3fb950";
    shieldText.style.borderColor = "#3fb950";
  }

  switchesText.textContent = `SWITCHES: ${state.successfulSwitches}`;
  collisionsText.textContent = `HITS: ${state.collisions}`;
  comboText.textContent = `COMBO: ${state.comboMultiplier}x`;
  comboText.style.color = state.comboMultiplier > 1 ? "#d29922" : "";
  comboText.style.borderColor = state.comboMultiplier > 1 ? "#d29922" : "";

  if (state.bonusTimer > 0) {
    bonusText.style.display = "inline-block";
    bonusText.textContent = state.bonusMessage;
    bonusText.style.color = "#d29922";
    bonusText.style.borderColor = "#d29922";
  } else {
    bonusText.style.display = "none";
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

    // Timed Surge Opportunity highlight
    if (state.surgeZoneId === zone.id && state.surgeTimer > 0) {
      ctx.beginPath();
      ctx.arc(zone.x, zone.y, zone.radius + 10, 0, Math.PI * 2);
      ctx.strokeStyle = "#f0f6fc";
      ctx.globalAlpha = 0.9;
      ctx.lineWidth = 2.5;
      ctx.setLineDash([6, 4]);
      ctx.stroke();
      ctx.setLineDash([]);
    }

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

function drawAbilityEffects(dt) {
  // Temporary shield barrier around player
  if (player.shieldTimer > 0) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(player.x, player.y, player.radius + 15, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(121, 192, 255, 0.14)";
    ctx.fill();
    ctx.strokeStyle = "#79c0ff";
    ctx.lineWidth = 2.5;
    ctx.setLineDash([6, 4]);
    ctx.stroke();
    ctx.restore();
  }

  // Active ability aura around player
  if (state.activeZone) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(player.x, player.y, player.radius + 10, 0, Math.PI * 2);
    ctx.strokeStyle = state.activeZone.color;
    ctx.lineWidth = 2.5;
    ctx.globalAlpha = 0.75;
    ctx.stroke();
    ctx.restore();
  }

  // Expanding burst rings on ability change
  for (let i = state.abilityBursts.length - 1; i >= 0; i--) {
    const burst = state.abilityBursts[i];
    burst.radius += 140 * dt;
    burst.alpha -= 1.8 * dt;

    if (burst.alpha <= 0 || burst.radius >= burst.maxRadius) {
      state.abilityBursts.splice(i, 1);
      continue;
    }

    ctx.save();
    ctx.beginPath();
    ctx.arc(burst.x, burst.y, burst.radius, 0, Math.PI * 2);
    ctx.strokeStyle = burst.color;
    ctx.lineWidth = 3;
    ctx.globalAlpha = Math.max(0, burst.alpha);
    ctx.stroke();
    ctx.restore();
  }

  if (goldenOrb.active) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(goldenOrb.x, goldenOrb.y + bob, goldenOrb.radius + 6, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(210, 153, 34, 0.28)";
    ctx.fill();

    ctx.beginPath();
    ctx.arc(goldenOrb.x, goldenOrb.y + bob, goldenOrb.radius, 0, Math.PI * 2);
    ctx.fillStyle = "#d29922";
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = "#f0f6fc";
    ctx.stroke();
    ctx.restore();
  }
}

function drawOrbs(now) {
  const bob = Math.sin(now / 250) * 2.5;
  for (const orb of orbs) {
    if (orb.collected) continue;
    ctx.save();
    ctx.beginPath();
    ctx.arc(orb.x, orb.y + bob, orb.radius + 4, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(121, 192, 255, 0.2)";
    ctx.fill();

    ctx.beginPath();
    ctx.arc(orb.x, orb.y + bob, orb.radius, 0, Math.PI * 2);
    ctx.fillStyle = "#79c0ff";
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = "#f0f6fc";
    ctx.stroke();
    ctx.restore();
  }

  if (goldenOrb.active) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(goldenOrb.x, goldenOrb.y + bob, goldenOrb.radius + 6, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(210, 153, 34, 0.28)";
    ctx.fill();

    ctx.beginPath();
    ctx.arc(goldenOrb.x, goldenOrb.y + bob, goldenOrb.radius, 0, Math.PI * 2);
    ctx.fillStyle = "#d29922";
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = "#f0f6fc";
    ctx.stroke();
    ctx.restore();
  }
}

function drawHazards(now) {
  const spin = now / 180;
  for (const h of hazards) {
    if (h.finalOnly && state.level < 5) continue;
    ctx.save();
    ctx.translate(h.x, h.y);
    ctx.rotate(spin);

    // Outer danger glow
    ctx.beginPath();
    ctx.arc(0, 0, h.radius + 4, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(248, 81, 73, 0.2)";
    ctx.fill();

    // Hazard core
    ctx.beginPath();
    ctx.arc(0, 0, h.radius, 0, Math.PI * 2);
    ctx.fillStyle = h.color;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = "#f0f6fc";
    ctx.stroke();

    // Crosshair/blade indicator
    ctx.beginPath();
    ctx.moveTo(-h.radius * 0.7, 0);
    ctx.lineTo(h.radius * 0.7, 0);
    ctx.moveTo(0, -h.radius * 0.7);
    ctx.lineTo(0, h.radius * 0.7);
    ctx.strokeStyle = "#0b0e14";
    ctx.lineWidth = 2.5;
    ctx.stroke();

    ctx.restore();
  }
}

function drawPlayer() {
  // Flash player while invulnerable
  if (player.invulnTimer > 0 && Math.floor(player.invulnTimer * 15) % 2 === 0) {
    return;
  }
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

  const isPaused =
    state.gameOver ||
    (state.level === 1 && state.tutorial.completed) ||
    (state.level === 2 && state.level2Completed) ||
    (state.level === 3 && state.level3Completed) ||
    (state.level === 4 && state.level4Completed) ||
    (state.level === 5 && state.level5Completed);

  if (!isPaused) {
    updatePlayer(dt);
    updateHazards(dt);
    updateSurvivalAndBonuses(dt);
    checkZoneCollisions();
    applyZoneAbility(dt);
    checkHazardCollisions(dt);
    checkOrbCollisions(dt);
    if (state.level === 1) {
      updateTutorial();
    } else if (state.level === 2) {
      updateLevel2(dt);
    } else if (state.level === 3) {
      updateLevel3(dt);
    } else if (state.level === 4) {
      updateLevel4(dt);
    } else {
      updateLevel5(dt);
    }
  }
  updateHUD();

  if (state.shakeTimer > 0) state.shakeTimer = Math.max(0, state.shakeTimer - dt);
  if (state.damageFlash > 0) state.damageFlash = Math.max(0, state.damageFlash - dt);

  ctx.save();
  if (state.shakeTimer > 0) {
    const mag = 6 * (state.shakeTimer / 0.25);
    ctx.translate((Math.random() - 0.5) * mag * 2, (Math.random() - 0.5) * mag * 2);
  }

  drawArena();
  drawZones(now);
  drawOrbs(now);
  drawHazards(now);
  drawAbilityEffects(dt);
  drawPlayer();

  if (state.damageFlash > 0) {
    ctx.fillStyle = `rgba(248, 81, 73, ${state.damageFlash * 0.6})`;
    ctx.fillRect(0, 0, ARENA.width, ARENA.height);
  }
  ctx.restore();

  requestAnimationFrame(gameLoop);
}

// Initialize HUD and start loop
updateHUD();
requestAnimationFrame(gameLoop);
