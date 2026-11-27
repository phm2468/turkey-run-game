// Turkey Run — world.js
// The simulation: game state, the turkey's physics, obstacle and pickup
// spawning, collisions, and the farmer who gains on every stumble. Nothing
// here draws; game.js renders whatever this module computes.

// A small seedable random generator, so screenshot and test runs can be
// reproduced exactly. (Ordinary play seeds it from the clock.)
function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// The sizes each entity collides with, by kind: [width, height] standing on
// the ground (cleavers and pickups use their own heights, set at spawn).
const ENTITY_SIZE = {
  fence: [66, 58],
  hay: [72, 66],
  oven: [84, 108],
  cleaver: [62, 36],
  corn: [26, 40],
  pie: [52, 26],
};

function createGame(seed) {
  const state = {
    mode: 'title',           // title | play | paused | caught | escaped
    time: 0,                 // seconds since the page loaded (for animation)
    rng: mulberry32(seed),
    seed,
    endReason: '',           // 'farmer' or 'cleaver' once caught
    shake: 0,
    finalStats: null,
  };
  resetRun(state);
  return state;
}

// (Re)sets everything a single run needs. The mode is left to the caller.
function resetRun(state) {
  state.distance = 0;        // metres run
  state.scroll = 0;          // pixels scrolled
  state.bonus = 0;           // points from pickups
  state.corn = 0;
  state.lives = START_LIVES;
  state.speed = START_SPEED;
  state.farmerGap = FARMER_START_GAP;
  state.stumble = 0;
  state.invulnerable = 0;
  state.entities = [];
  state.spawnIn = 520;       // pixels until the first spawn
  state.turkey = {
    y: 0,                    // vertical offset from the ground (<= 0)
    vy: 0,
    grounded: true,
    slideLeft: 0,
    legPhase: 0,
    flap: 0,
  };
}

function scoreOf(state) {
  return Math.floor(state.distance) * SCORE_PER_METRE + state.bonus;
}

// ------------------------------------------------------------ player input

function startJump(state) {
  const t = state.turkey;
  if (state.mode !== 'play') return;
  if (t.grounded) {
    t.vy = JUMP_VELOCITY;
    t.grounded = false;
    t.slideLeft = 0;
    SoundFX.jump();
  }
}

function startSlide(state) {
  const t = state.turkey;
  if (state.mode !== 'play') return;
  if (!t.grounded) {
    t.vy = Math.max(t.vy, 1250);   // slam down, then slide on landing
    t.wantSlide = true;
  } else if (t.slideLeft <= 0) {
    t.slideLeft = SLIDE_SECONDS;
    SoundFX.slide();
  }
}

// ------------------------------------------------------------ spawning

function addEntity(state, kind, x, yCenter) {
  const [w, h] = ENTITY_SIZE[kind];
  state.entities.push({ kind, x, w, h, yCenter: yCenter || 0, spin: state.rng() * 6, hit: false });
}

// Chooses the next pattern: a hazard to dodge, food to grab, or both.
function spawnNext(state) {
  const r = state.rng();
  const base = VIEW_W + 120;
  if (r < 0.40) {
    // One ground hazard.
    const kinds = ['fence', 'hay', 'oven', 'fence', 'hay'];
    addEntity(state, kinds[Math.floor(state.rng() * kinds.length)], base);
    if (state.rng() < 0.5) {
      // A line of corn just past it, rewarding a clean jump.
      for (let i = 0; i < 3; i++) addEntity(state, 'corn', base + 170 + i * 54, GROUND_Y - 118);
    }
  } else if (r < 0.58) {
    // A flying cleaver: slide!
    addEntity(state, 'cleaver', base, GROUND_Y - 92);
    if (state.rng() < 0.45) addEntity(state, 'corn', base + 150, GROUND_Y - 42);
  } else if (r < 0.74) {
    // Two hazards with a breather between them.
    addEntity(state, state.rng() < 0.5 ? 'fence' : 'hay', base);
    addEntity(state, state.rng() < 0.4 ? 'oven' : 'fence', base + 430);
  } else if (r < 0.90) {
    // A corn trail along the ground.
    for (let i = 0; i < 4; i++) addEntity(state, 'corn', base + i * 58, GROUND_Y - 42);
  } else {
    // Pumpkin pie: points and a feather back.
    addEntity(state, 'pie', base, GROUND_Y - 20);
  }
  // The gap before the next spawn: room to react, shrinking as speed grows.
  const seconds = 0.62 + state.rng() * 0.55;
  state.spawnIn = state.speed * seconds + 130;
}

// ------------------------------------------------------------ collisions

// The turkey's collision box for its current pose.
function turkeyBox(state) {
  const t = state.turkey;
  const sliding = t.slideLeft > 0 && t.grounded;
  const feetY = GROUND_Y + t.y;
  const h = sliding ? 54 : 102;
  return { x0: TURKEY_X - 30, x1: TURKEY_X + 34, y0: feetY - h, y1: feetY - 4 };
}

function entityBox(e) {
  if (e.kind === 'cleaver') {
    return { x0: e.x, x1: e.x + e.w, y0: e.yCenter - e.h / 2, y1: e.yCenter + e.h / 2 };
  }
  if (e.kind === 'corn' || e.kind === 'pie') {
    return { x0: e.x - e.w / 2, x1: e.x + e.w / 2, y0: e.yCenter - e.h / 2, y1: e.yCenter + e.h / 2 };
  }
  return { x0: e.x, x1: e.x + e.w, y0: GROUND_Y - e.h, y1: GROUND_Y };
}

// Forgiving overlap: boxes are shrunk a little so near misses feel fair.
function overlaps(a, b) {
  const shrink = 7;
  return a.x0 + shrink < b.x1 - shrink && a.x1 - shrink > b.x0 + shrink &&
         a.y0 + shrink < b.y1 - shrink && a.y1 - shrink > b.y0 + shrink;
}

function loseFeather(state, reason) {
  state.lives -= 1;
  state.endReason = reason;
  if (state.lives <= 0) {
    state.lives = 0;
    state.mode = 'caught';
    state.finalStats = { score: scoreOf(state), distance: Math.floor(state.distance), corn: state.corn };
    SoundFX.caughtSting();
  }
}

// Clipping a ground obstacle: no feather lost, but the farmer closes in.
function stumbleOn(state, e) {
  e.hit = true;
  state.stumble = STUMBLE_SECONDS;
  state.invulnerable = INVULNERABLE_SECONDS;
  state.farmerGap = Math.max(FARMER_CATCH_GAP - 6, state.farmerGap - FARMER_GAIN_ON_STUMBLE);
  state.shake = 0.35;
  SoundFX.thud();
  SoundFX.gobble();
}

// The farmer's hands close on the turkey: a feather, and he falls back.
function farmerCatch(state) {
  loseFeather(state, 'farmer');
  if (state.mode === 'play') {
    state.farmerGap = FARMER_MAX_GAP - 30;
    state.invulnerable = Math.max(state.invulnerable, 1.5);
    state.stumble = 0.4;
    state.shake = 0.5;
    SoundFX.thud();
  }
}

// ------------------------------------------------------------ the update

function updateGame(state, dt) {
  state.time += dt;
  if (state.shake > 0) state.shake = Math.max(0, state.shake - dt);
  if (state.mode !== 'play') return;

  const t = state.turkey;

  // Speed rises with distance and sags while stumbling.
  const cruise = Math.min(TOP_SPEED, START_SPEED + state.distance * SPEED_GAIN);
  state.speed = cruise * (state.stumble > 0 ? 0.45 : 1);
  if (state.stumble > 0) state.stumble -= dt;
  if (state.invulnerable > 0) state.invulnerable -= dt;

  // Scroll the world.
  const dx = state.speed * dt;
  state.scroll += dx;
  state.distance = state.scroll / 50;

  // Turkey physics.
  if (!t.grounded) {
    t.vy += GRAVITY * dt;
    t.y += t.vy * dt;
    if (t.y >= 0) {
      t.y = 0;
      t.vy = 0;
      t.grounded = true;
      if (t.wantSlide) {
        t.wantSlide = false;
        t.slideLeft = SLIDE_SECONDS;
        SoundFX.slide();
      }
    }
  }
  if (t.slideLeft > 0) t.slideLeft -= dt;
  t.legPhase += dt * (state.speed / 26);
  t.flap += dt * 14;

  // The farmer: clean running opens the gap, pressure always closes it a
  // little, and a stumble lets him sprint.
  if (state.stumble > 0) {
    state.farmerGap -= 26 * dt;
  } else {
    state.farmerGap += (FARMER_RECOVER - 1.6) * dt;
  }
  state.farmerGap = Math.min(FARMER_MAX_GAP, state.farmerGap);
  if (state.farmerGap <= FARMER_CATCH_GAP) farmerCatch(state);
  if (state.mode !== 'play') return;

  // Spawning.
  state.spawnIn -= dx;
  if (state.spawnIn <= 0) spawnNext(state);

  // Entities drift with the world and are tested against the turkey.
  const box = turkeyBox(state);
  const kept = [];
  for (const e of state.entities) {
    e.x -= dx;
    e.spin += dt * 3;
    if (e.x < -160) continue;
    if (!e.hit && state.invulnerable <= 0 || (e.kind === 'corn' || e.kind === 'pie')) {
      if (overlaps(box, entityBox(e))) {
        if (e.kind === 'corn') {
          state.corn += 1;
          state.bonus += CORN_SCORE;
          SoundFX.pickup();
          continue;   // collected: drop it
        }
        if (e.kind === 'pie') {
          state.bonus += PIE_SCORE;
          state.lives = Math.min(START_LIVES, state.lives + 1);
          SoundFX.pieFanfare();
          continue;
        }
        if (e.kind === 'cleaver') {
          e.hit = true;
          state.stumble = STUMBLE_SECONDS;
          state.invulnerable = INVULNERABLE_SECONDS;
          state.shake = 0.4;
          SoundFX.thud();
          loseFeather(state, 'cleaver');
          if (state.mode !== 'play') { kept.push(e); continue; }
        } else {
          stumbleOn(state, e);
        }
      }
    }
    kept.push(e);
  }
  state.entities = kept;

  // Freedom.
  if (state.distance >= ESCAPE_DISTANCE && state.mode === 'play') {
    state.mode = 'escaped';
    state.finalStats = { score: scoreOf(state), distance: Math.floor(state.distance), corn: state.corn };
    SoundFX.escapedFanfare();
  }
}

// ------------------------------------------------------------ autopilot

// A simple autopilot used by the screenshot setup and the self-test: it
// jumps ground hazards, slides under cleavers and otherwise runs clean.
function autoPlayStep(state) {
  if (state.mode !== 'play') return;
  const t = state.turkey;
  let nearest = null;
  for (const e of state.entities) {
    const ahead = e.x - TURKEY_X;
    if (ahead > -20 && (nearest === null || e.x < nearest.x)) nearest = e;
  }
  if (!nearest) return;
  const ahead = nearest.x - TURKEY_X;
  if (nearest.kind === 'cleaver') {
    if (ahead < 120 && ahead > 30) startSlide(state);
  } else if (nearest.kind !== 'corn' && nearest.kind !== 'pie') {
    if (ahead < 105 && ahead > 10 && t.grounded) startJump(state);
  }
}

// Steps the simulation at a fixed rate with the autopilot driving, for a
// deterministic mid-game scene or a hands-free play-test.
function simulateWithAutopilot(state, seconds) {
  const step = 1 / 60;
  const steps = Math.floor(seconds / step);
  for (let i = 0; i < steps; i++) {
    autoPlayStep(state);
    updateGame(state, step);
    if (state.mode !== 'play') break;
  }
}
