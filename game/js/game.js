// Turkey Run — game.js
// The frame: input, the main loop, and every screen — title, the run with
// its HUD, pause, and the two endings. Simulation lives in world.js and all
// drawing of creatures and scenery in sprites.js; this file composes them.

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(location.search);
const seed = params.has('seed') ? Number(params.get('seed')) >>> 0 : (Date.now() % 2147483647);
const state = createGame(seed);

// Clickable regions, redrawn each frame; the click handler reads this list.
let buttons = [];

function addButton(x, y, w, h, label, action, primary) {
  buttons.push({ x, y, w, h, action });
  ctx.save();
  ctx.fillStyle = primary ? '#e07b26' : '#7c4a21';
  roundedRect(ctx, x, y, w, h, 12);
  ctx.fill();
  ctx.strokeStyle = PALETTE.cream;
  ctx.lineWidth = 3;
  roundedRect(ctx, x, y, w, h, 12);
  ctx.stroke();
  ctx.fillStyle = PALETTE.cream;
  ctx.font = 'bold 26px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x + w / 2, y + h / 2 + 2);
  ctx.restore();
}

function bigTitle(text, y, size, color) {
  ctx.save();
  ctx.font = `bold ${size}px Georgia, serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = size / 9;
  ctx.strokeStyle = PALETTE.panelBrown;
  ctx.strokeText(text, VIEW_W / 2, y);
  ctx.fillStyle = color;
  ctx.fillText(text, VIEW_W / 2, y);
  ctx.restore();
}

function centreText(text, y, size, color, bold) {
  ctx.save();
  ctx.font = `${bold ? 'bold ' : ''}${size}px Georgia, serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(text, VIEW_W / 2, y);
  ctx.restore();
}

// ------------------------------------------------------------ HUD

function drawHUD() {
  ctx.save();
  // A soft dark panel so the numbers read against the bright sky.
  ctx.fillStyle = 'rgba(43,24,8,0.55)';
  roundedRect(ctx, 14, 12, 356, 96, 10);
  ctx.fill();
  roundedRect(ctx, VIEW_W - 300, 12, 286, 96, 10);
  ctx.fill();

  ctx.fillStyle = PALETTE.cream;
  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'left';
  ctx.font = 'bold 30px Georgia, serif';
  ctx.fillText(`SCORE ${scoreOf(state)}`, 30, 52);

  // Corn count, with a little cob.
  drawCorn(ctx, 44, 84, state.time);
  ctx.font = 'bold 24px Georgia, serif';
  ctx.fillText(`× ${state.corn}`, 62, 93);

  // Feathers for lives, beside the corn.
  for (let i = 0; i < START_LIVES; i++) {
    drawFeatherLife(ctx, 150 + i * 34, 82, i < state.lives);
  }

  // Distance and the way out.
  ctx.textAlign = 'right';
  ctx.font = 'bold 30px Georgia, serif';
  ctx.fillText(`${Math.floor(state.distance)} m`, VIEW_W - 30, 52);
  ctx.font = '20px Georgia, serif';
  ctx.fillStyle = '#ffd98a';
  ctx.fillText(`woods at ${ESCAPE_DISTANCE} m`, VIEW_W - 30, 82);

  // Escape progress: a thin track across the top centre.
  const px = 420;
  const pw = VIEW_W - 2 * 420 - 40;
  ctx.fillStyle = 'rgba(43,24,8,0.55)';
  roundedRect(ctx, px, 26, pw, 16, 8);
  ctx.fill();
  ctx.fillStyle = '#e07b26';
  const fill = Math.min(1, state.distance / ESCAPE_DISTANCE);
  if (fill > 0.01) {
    roundedRect(ctx, px + 3, 29, (pw - 6) * fill, 10, 5);
    ctx.fill();
  }
  // A little pine marks the woods at the end of the track.
  ctx.fillStyle = '#3f6126';
  ctx.beginPath();
  ctx.moveTo(px + pw + 14, 12);
  ctx.lineTo(px + pw + 26, 38);
  ctx.lineTo(px + pw + 2, 38);
  ctx.closePath();
  ctx.fill();

  // Warning when the farmer is close enough to smell.
  if (state.farmerGap < 105 && state.mode === 'play') {
    const pulse = 0.65 + Math.sin(state.time * 10) * 0.35;
    ctx.globalAlpha = pulse;
    ctx.fillStyle = '#d42a1e';
    ctx.font = 'bold 30px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('HE’S RIGHT BEHIND YOU!', VIEW_W / 2, 84);
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}

// ------------------------------------------------------------ screens

function drawWorld() {
  drawBackground(ctx, state.scroll, state.time);
  for (const e of state.entities) {
    if (e.kind === 'fence') drawFence(ctx, e.x);
    else if (e.kind === 'hay') drawHayBale(ctx, e.x);
    else if (e.kind === 'oven') drawOven(ctx, e.x, state.time);
    else if (e.kind === 'cleaver') drawCleaver(ctx, e.x + e.w / 2, e.yCenter, e.spin);
    else if (e.kind === 'corn') drawCorn(ctx, e.x, e.yCenter, state.time);
    else if (e.kind === 'pie') drawPie(ctx, e.x, e.yCenter, state.time);
  }
  // The farmer, as far behind as the gap says.
  const farmerX = TURKEY_X - state.farmerGap - 52;
  drawFarmer(ctx, farmerX, GROUND_Y, state.turkey.legPhase * 1.15);
  // The turkey, blinking while untouchable after a hit.
  const t = state.turkey;
  ctx.save();
  if (state.invulnerable > 0 && state.mode === 'play' && Math.floor(state.time * 12) % 2 === 0) {
    ctx.globalAlpha = 0.45;
  }
  drawTurkey(ctx, TURKEY_X, GROUND_Y + t.y, {
    legPhase: t.legPhase,
    airborne: !t.grounded,
    sliding: t.slideLeft > 0 && t.grounded,
    flap: t.flap,
  });
  ctx.restore();
}

function drawTitle() {
  drawBackground(ctx, state.scroll, state.time);
  // The chase, staged: farmer bursting in from the left, turkey mid-stride.
  drawFarmer(ctx, 128, GROUND_Y, state.time * 9);
  ctx.save();
  ctx.translate(452, GROUND_Y);
  ctx.scale(1.55, 1.55);
  drawTurkey(ctx, 0, 0, { legPhase: state.time * 9, airborne: false, sliding: false, flap: 0 });
  ctx.restore();
  drawOven(ctx, 1050, state.time);
  drawCleaver(ctx, 950, GROUND_Y - 210, state.time * 3);

  ctx.fillStyle = 'rgba(43,24,8,0.35)';
  ctx.fillRect(0, 66, VIEW_W, 190);
  bigTitle('TURKEY RUN', 138, 96, PALETTE.cream);
  centreText('Outrun the farmer · dodge the oven · beat Thanksgiving', 224, 27, '#ffe9bd', false);

  addButton(VIEW_W / 2 - 150, 300, 300, 64, 'START THE RUN', startRun, true);
  centreText('↑ / W / Space — jump      ↓ / S — slide under cleavers', 428, 23, PALETTE.ink, true);
  centreText('Grab corn for points and pumpkin pie for a feather back.', 462, 23, PALETTE.ink, false);
  centreText(`Run ${ESCAPE_DISTANCE} m to the woods and you are free. Three feathers is all you get.`, 494, 23, PALETTE.ink, false);
}

function drawCaught() {
  drawBackground(ctx, state.scroll, state.time);
  // The dinner table, centre stage.
  const tableY = GROUND_Y - 66;
  ctx.fillStyle = '#7c4a21';
  ctx.fillRect(300, tableY, 680, 20);
  ctx.fillRect(330, tableY + 20, 18, 66);
  ctx.fillRect(932, tableY + 20, 18, 66);
  ctx.fillStyle = '#fff6e3';
  ellipse(ctx, 640, tableY - 2, 128, 20);       // the platter
  ctx.fillStyle = '#cfd6dd';
  ellipse(ctx, 640, tableY - 6, 108, 15);
  // The turkey, trussed on the platter, seeing stars.
  ctx.save();
  ctx.translate(640, tableY - 16);
  ctx.scale(0.92, 0.92);
  drawTurkey(ctx, 0, 0, { legPhase: 0, airborne: false, sliding: false, flap: 0 });
  ctx.restore();
  ctx.strokeStyle = '#e8ddc4';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(596, tableY - 62);
  ctx.lineTo(684, tableY - 30);
  ctx.moveTo(684, tableY - 62);
  ctx.lineTo(596, tableY - 30);
  ctx.stroke();
  ctx.fillStyle = '#ffd23d';
  for (const [sx, sy] of [[586, tableY - 108], [700, tableY - 116], [646, tableY - 128]]) {
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(state.time * 2 + sx);
    ctx.fillRect(-2, -9, 4, 18);
    ctx.fillRect(-9, -2, 18, 4);
    ctx.restore();
  }
  // The farmer, triumphant at the table's side.
  drawFarmer(ctx, 205, GROUND_Y, 0);

  ctx.fillStyle = 'rgba(43,24,8,0.45)';
  ctx.fillRect(0, 60, VIEW_W, 168);
  bigTitle('CAUGHT!', 118, 84, '#ffb59d');
  centreText(
    state.endReason === 'cleaver'
      ? 'A flying cleaver clipped your last feather.'
      : 'The farmer finally ran you down.',
    186, 26, '#ffe9bd', false);
  drawStats(268);
  addButton(VIEW_W / 2 - 140, 330, 280, 60, 'RUN AGAIN', startRun, true);
}

function drawEscaped() {
  drawBackground(ctx, state.scroll, state.time);
  // Evening settles over the woods.
  ctx.fillStyle = 'rgba(38,32,84,0.28)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  // Pine silhouettes at the field's edge.
  ctx.fillStyle = '#2c4a1e';
  for (const tx of [60, 150, 1130, 1215]) {
    ctx.beginPath();
    ctx.moveTo(tx, GROUND_Y - 190);
    ctx.lineTo(tx + 34, GROUND_Y);
    ctx.lineTo(tx - 34, GROUND_Y);
    ctx.closePath();
    ctx.fill();
  }
  // The campfire.
  const fx = 700;
  ctx.fillStyle = '#5b3413';
  ctx.save();
  ctx.translate(fx, GROUND_Y - 6);
  ctx.rotate(0.5);
  ctx.fillRect(-34, -6, 68, 11);
  ctx.rotate(-1.0);
  ctx.fillRect(-34, -6, 68, 11);
  ctx.restore();
  const flick = Math.sin(state.time * 9) * 5;
  ctx.fillStyle = '#e07b26';
  ctx.beginPath();
  ctx.moveTo(fx - 22, GROUND_Y - 8);
  ctx.quadraticCurveTo(fx - 6, GROUND_Y - 58 - flick, fx, GROUND_Y - 74 - flick);
  ctx.quadraticCurveTo(fx + 8, GROUND_Y - 52, fx + 22, GROUND_Y - 8);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ffd23d';
  ctx.beginPath();
  ctx.moveTo(fx - 11, GROUND_Y - 8);
  ctx.quadraticCurveTo(fx, GROUND_Y - 40 - flick, fx + 11, GROUND_Y - 8);
  ctx.closePath();
  ctx.fill();
  // The turkey, safe by the fire, marshmallow on a stick.
  drawTurkey(ctx, 520, GROUND_Y, { legPhase: 0, airborne: false, sliding: false, flap: 0 });
  ctx.strokeStyle = '#8a5a2b';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(566, GROUND_Y - 52);
  ctx.lineTo(668, GROUND_Y - 66);
  ctx.stroke();
  ctx.fillStyle = '#fff6e3';
  roundedRect(ctx, 662, GROUND_Y - 76, 15, 15, 5);
  ctx.fill();

  ctx.fillStyle = 'rgba(24,18,54,0.5)';
  ctx.fillRect(0, 60, VIEW_W, 168);
  bigTitle('ESCAPED!', 118, 84, '#c8ffb0');
  centreText('You made it to the woods — no dinner table for you this year.', 186, 26, '#ffe9bd', false);
  drawStats(268);
  addButton(VIEW_W / 2 - 140, 330, 280, 60, 'RUN AGAIN', startRun, true);
}

function drawStats(y) {
  const s = state.finalStats || { score: scoreOf(state), distance: Math.floor(state.distance), corn: state.corn };
  centreText(`Score ${s.score}    ·    Distance ${s.distance} m    ·    Corn × ${s.corn}`, y, 27, PALETTE.ink, true);
}

function drawPaused() {
  drawWorld();
  drawHUD();
  ctx.fillStyle = 'rgba(30,17,5,0.55)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  bigTitle('PAUSED', 360, 72, PALETTE.cream);
  centreText('Press P to keep running', 440, 25, '#ffe9bd', false);
}

// ------------------------------------------------------------ flow

function startRun() {
  SoundFX.unlock();
  resetRun(state);
  state.mode = 'play';
  SoundFX.gobble();
}

function togglePause() {
  if (state.mode === 'play') state.mode = 'paused';
  else if (state.mode === 'paused') state.mode = 'play';
}

function render() {
  buttons = [];
  ctx.save();
  if (state.shake > 0) {
    const m = state.shake * 14;
    ctx.translate((Math.random() - 0.5) * m, (Math.random() - 0.5) * m);
  }
  if (state.mode === 'title') drawTitle();
  else if (state.mode === 'play') { drawWorld(); drawHUD(); }
  else if (state.mode === 'paused') drawPaused();
  else if (state.mode === 'caught') drawCaught();
  else if (state.mode === 'escaped') drawEscaped();
  ctx.restore();
}

let lastStamp = 0;
function frame(stamp) {
  const dt = Math.min(0.033, lastStamp ? (stamp - lastStamp) / 1000 : 0.016);
  lastStamp = stamp;
  if (state.mode === 'title') {
    state.time += dt;
    state.scroll += 26 * dt;      // a slow drift behind the title
    state.turkey.legPhase += dt * 9;
  } else if (state.mode !== 'paused') {
    updateGame(state, dt);
  }
  render();
  requestAnimationFrame(frame);
}

// ------------------------------------------------------------ input

window.addEventListener('keydown', (ev) => {
  if (['ArrowUp', 'ArrowDown', 'Space'].includes(ev.code)) ev.preventDefault();
  SoundFX.unlock();
  if (ev.code === 'KeyP') { togglePause(); return; }
  if (ev.code === 'KeyR') {
    if (state.mode !== 'title') startRun();
    return;
  }
  if (ev.code === 'ArrowUp' || ev.code === 'KeyW' || ev.code === 'Space' || ev.code === 'Enter') {
    if (state.mode === 'title' || state.mode === 'caught' || state.mode === 'escaped') startRun();
    else if (state.mode === 'play') startJump(state);
  }
  if (ev.code === 'ArrowDown' || ev.code === 'KeyS') {
    if (state.mode === 'play') startSlide(state);
  }
});

canvas.addEventListener('click', (ev) => {
  SoundFX.unlock();
  const rect = canvas.getBoundingClientRect();
  const mx = (ev.clientX - rect.left) * (VIEW_W / rect.width);
  const my = (ev.clientY - rect.top) * (VIEW_H / rect.height);
  for (const b of buttons) {
    if (mx >= b.x && mx <= b.x + b.w && my >= b.y && my <= b.y + b.h) {
      b.action();
      return;
    }
  }
  if (state.mode === 'play') startJump(state);
  else if (state.mode === 'title') startRun();
});

// ------------------------------------------------------------ screenshots & self-test

// ?screen=play|caught|escaped stages a deterministic scene of the real game
// for the maker's screenshots; ordinary play never passes it.
function stageScreen(name) {
  if (name === 'play') {
    resetRun(state);
    state.mode = 'play';
    simulateWithAutopilot(state, 8);
    if (state.mode !== 'play') {   // the autopilot had a bad day: restage shorter
      resetRun(state);
      state.mode = 'play';
      simulateWithAutopilot(state, 5);
    }
    // Stage the chase so the farmer is in frame, hot on the turkey's tail.
    if (state.mode === 'play') state.farmerGap = 150;
  } else if (name === 'caught') {
    resetRun(state);
    state.distance = 438;
    state.scroll = 438 * 50;
    state.bonus = 350;
    state.corn = 7;
    state.lives = 0;
    state.endReason = 'farmer';
    state.finalStats = { score: scoreOf(state), distance: 438, corn: 7 };
    state.mode = 'caught';
  } else if (name === 'escaped') {
    resetRun(state);
    state.distance = ESCAPE_DISTANCE;
    state.scroll = ESCAPE_DISTANCE * 50;
    state.bonus = 900;
    state.corn = 12;
    state.finalStats = { score: scoreOf(state), distance: ESCAPE_DISTANCE, corn: 12 };
    state.mode = 'escaped';
  }
}

// ?test=1 plays the game hands-free and writes a PASS/FAIL log into the
// page, so a headless browser can verify the whole loop end to end.
function runSelfTest() {
  const lines = [];
  const check = (name, ok) => lines.push(`${ok ? 'PASS' : 'FAIL'} ${name}`);

  const g = createGame(7);
  check('boots to title', g.mode === 'title');
  resetRun(g);
  g.mode = 'play';
  startJump(g);
  check('jump leaves the ground', g.turkey.vy < 0 && !g.turkey.grounded);
  for (let i = 0; i < 90; i++) updateGame(g, 1 / 60);
  check('lands again', g.turkey.grounded && g.turkey.y === 0);

  const g2 = createGame(11);
  resetRun(g2);
  g2.mode = 'play';
  simulateWithAutopilot(g2, 8);
  check('autopilot run covers distance', g2.distance > 45);
  check('autopilot still running at 8s', g2.mode === 'play');

  const g3 = createGame(3);
  resetRun(g3);
  g3.mode = 'play';
  addEntity(g3, 'corn', TURKEY_X + 4, GROUND_Y - 42);
  updateGame(g3, 1 / 60);
  check('corn is collected', g3.corn === 1 && g3.bonus === CORN_SCORE);

  const g4 = createGame(5);
  resetRun(g4);
  g4.mode = 'play';
  g4.farmerGap = FARMER_CATCH_GAP - 1;
  updateGame(g4, 1 / 60);
  check('farmer catch costs a feather', g4.lives === START_LIVES - 1 && g4.mode === 'play');
  g4.lives = 1;
  g4.farmerGap = FARMER_CATCH_GAP - 1;
  g4.invulnerable = 0;
  updateGame(g4, 1 / 60);
  check('third catch ends the run', g4.mode === 'caught');

  const g5 = createGame(9);
  resetRun(g5);
  g5.mode = 'play';
  g5.scroll = (ESCAPE_DISTANCE - 1) * 50;
  g5.distance = ESCAPE_DISTANCE - 1;
  updateGame(g5, 0.2);
  check('reaching the woods escapes', g5.mode === 'escaped');

  const log = document.getElementById('testlog');
  log.hidden = false;
  log.textContent = lines.join('\n');
  document.title = lines.every((l) => l.startsWith('PASS')) ? 'TESTLOG ALL PASS' : 'TESTLOG FAILURES PRESENT';
}

if (params.has('screen')) stageScreen(params.get('screen'));
if (params.has('test')) runSelfTest();
// ?shot=1 frames the page as exactly the canvas, for the maker's screenshots.
if (params.has('shot')) {
  document.body.style.padding = '0';
  document.getElementById('stage').style.width = '100vw';
  document.getElementById('hint').style.display = 'none';
  canvas.style.border = 'none';
  canvas.style.borderRadius = '0';
  canvas.style.boxShadow = 'none';
}
requestAnimationFrame(frame);
