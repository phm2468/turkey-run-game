// Turkey Run — sprites.js
// Every picture in the game is drawn here with canvas vector shapes: the
// turkey, the farmer, the hazards, the pickups and the parallax farm. No
// image files anywhere. Each draw function takes the 2D context and the
// position to draw at; animation comes from the phase/time values passed in.

function ellipse(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function circle(ctx, x, y, r) {
  ellipse(ctx, x, y, r, r);
}

function roundedRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

// ---------------------------------------------------------------- turkey

// Draws the turkey with its feet on feetY. pose: { legPhase, airborne,
// sliding, flap } — legPhase advances while running, flap wiggles the wing.
function drawTurkey(ctx, x, feetY, pose) {
  const slide = pose.sliding ? 1 : 0;
  const bodyY = feetY - 46 + slide * 20;      // body centre
  const bodyTilt = slide ? 0.38 : (pose.airborne ? -0.08 : 0);
  const run = Math.sin(pose.legPhase);

  ctx.save();
  ctx.translate(x, bodyY);
  ctx.rotate(bodyTilt);

  // Tail fan: five feathers fanned behind the body, tips in autumn colours.
  const tailCols = [PALETTE.featherA, PALETTE.featherB, PALETTE.featherC, PALETTE.featherB, PALETTE.featherA];
  for (let i = 0; i < 5; i++) {
    const a = -0.5 - i * 0.34 + slide * 0.25;
    ctx.save();
    ctx.translate(-34, -6);
    ctx.rotate(a);
    ctx.fillStyle = tailCols[i];
    ellipse(ctx, -26, 0, 30, 10.5);
    ctx.fillStyle = 'rgba(255,235,190,0.55)';
    ellipse(ctx, -46, 0, 8, 5);
    ctx.restore();
  }

  // Legs (drawn before the body so the body overlaps their tops).
  ctx.strokeStyle = PALETTE.beak;
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  const legSpread = pose.airborne ? 6 : run * 15;
  const legLen = 30 - slide * 16;
  for (const s of [-1, 1]) {
    const hipX = s * 13;
    const footX = hipX + (s < 0 ? -legSpread : legSpread) * (pose.airborne ? 0.4 : 1);
    const footY = 46 - slide * 20 + (pose.airborne ? 8 : Math.abs(run) * -4);
    ctx.beginPath();
    ctx.moveTo(hipX, 22);
    ctx.lineTo(footX, footY - legLen + 22);
    ctx.lineTo(footX + 5, footY);
    ctx.stroke();
  }

  // Plump body and belly.
  ctx.fillStyle = PALETTE.turkeyBody;
  ellipse(ctx, 0, 0, 47, 37);
  ctx.fillStyle = PALETTE.turkeyBelly;
  ellipse(ctx, 10, 10, 30, 22);

  // Wing, flapping while airborne.
  ctx.save();
  ctx.translate(-2, -4);
  ctx.rotate(pose.airborne ? Math.sin(pose.flap) * 0.55 : 0.12);
  ctx.fillStyle = PALETTE.turkeyDark;
  ellipse(ctx, -6, 4, 24, 13);
  ctx.fillStyle = PALETTE.featherC;
  ellipse(ctx, -10, 2, 13, 6);
  ctx.restore();

  // Neck and head, up at the front.
  ctx.strokeStyle = PALETTE.turkeyBody;
  ctx.lineWidth = 15;
  ctx.beginPath();
  ctx.moveTo(32, -18);
  ctx.quadraticCurveTo(46, -34, 44 + slide * 8, -44 - (slide ? 6 : 0));
  ctx.stroke();
  const headX = 46 + slide * 9;
  const headY = -50 - (slide ? 6 : 0);
  ctx.fillStyle = '#b98a52';
  circle(ctx, headX, headY, 16.5);

  // Snood and wattle, the red dangly bits.
  ctx.fillStyle = PALETTE.wattle;
  ellipse(ctx, headX + 13, headY - 6, 4.5, 9);
  ctx.beginPath();
  ctx.moveTo(headX + 8, headY + 6);
  ctx.quadraticCurveTo(headX + 16, headY + 22, headX + 7, headY + 27);
  ctx.quadraticCurveTo(headX + 0, headY + 20, headX + 3, headY + 7);
  ctx.closePath();
  ctx.fill();

  // Beak and a determined eye.
  ctx.fillStyle = PALETTE.beak;
  ctx.beginPath();
  ctx.moveTo(headX + 12, headY - 2);
  ctx.lineTo(headX + 27, headY + 2);
  ctx.lineTo(headX + 12, headY + 7);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#20130a';
  circle(ctx, headX + 5, headY - 4, 3.1);
  ctx.fillStyle = '#ffffff';
  circle(ctx, headX + 6.2, headY - 5.2, 1.1);

  ctx.restore();
}

// ---------------------------------------------------------------- farmer

// Draws the farmer mid-chase with his feet on feetY, pitchfork raised.
function drawFarmer(ctx, x, feetY, legPhase) {
  const run = Math.sin(legPhase);
  ctx.save();
  ctx.translate(x, feetY);

  // Legs in overalls, pumping.
  ctx.strokeStyle = PALETTE.farmerOveralls;
  ctx.lineWidth = 13;
  ctx.lineCap = 'round';
  for (const s of [-1, 1]) {
    const footX = s * run * 22;
    ctx.beginPath();
    ctx.moveTo(s * 8, -78);
    ctx.lineTo(footX * 0.5, -40);
    ctx.lineTo(footX, -4);
    ctx.stroke();
    ctx.fillStyle = '#4a2f16';
    roundedRect(ctx, footX - 4, -9, 20, 9, 3);
    ctx.fill();
  }

  // Torso: red shirt under a blue overall bib.
  ctx.fillStyle = PALETTE.farmerShirt;
  roundedRect(ctx, -21, -128, 44, 56, 9);
  ctx.fill();
  ctx.fillStyle = PALETTE.farmerOveralls;
  roundedRect(ctx, -16, -106, 34, 34, 5);
  ctx.fill();
  ctx.fillStyle = PALETTE.farmerHat;
  circle(ctx, -6, -92, 2.6);
  circle(ctx, 10, -92, 2.6);

  // Back arm pumping, front arm holding the pitchfork up.
  ctx.strokeStyle = PALETTE.farmerShirt;
  ctx.lineWidth = 11;
  ctx.beginPath();
  ctx.moveTo(-16, -118);
  ctx.lineTo(-30, -92 + run * 8);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(18, -118);
  ctx.lineTo(38, -100);
  ctx.stroke();

  // Pitchfork: long handle and three prongs, tilted forward.
  ctx.save();
  ctx.translate(40, -102);
  ctx.rotate(0.5);
  ctx.strokeStyle = '#8a5a2b';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(0, 26);
  ctx.lineTo(0, -44);
  ctx.stroke();
  ctx.strokeStyle = PALETTE.cleaverBlade;
  ctx.lineWidth = 4;
  for (const px of [-10, 0, 10]) {
    ctx.beginPath();
    ctx.moveTo(px, -44);
    ctx.lineTo(px, -62);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(-10, -44);
  ctx.lineTo(10, -44);
  ctx.stroke();
  ctx.restore();

  // Head with a straw hat and a scowl.
  ctx.fillStyle = PALETTE.farmerSkin;
  circle(ctx, 2, -142, 16);
  ctx.fillStyle = '#7c4a21';
  ellipse(ctx, 8, -132, 8, 4.5); // moustache
  ctx.fillStyle = PALETTE.farmerHat;
  ellipse(ctx, 2, -152, 27, 7);
  ctx.beginPath();
  ctx.ellipse(2, -158, 14, 9, 0, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#20130a';
  circle(ctx, 9, -143, 2.4);
  ctx.strokeStyle = '#20130a';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(4, -150);
  ctx.lineTo(13, -148);
  ctx.stroke();

  ctx.restore();
}

// ---------------------------------------------------------------- hazards

function drawFence(ctx, x) {
  ctx.fillStyle = '#9a6a35';
  for (const px of [4, 52]) {
    roundedRect(ctx, x + px, GROUND_Y - 58, 9, 58, 2);
    ctx.fill();
  }
  ctx.fillStyle = '#b07f42';
  roundedRect(ctx, x, GROUND_Y - 52, 66, 11, 3);
  ctx.fill();
  roundedRect(ctx, x, GROUND_Y - 28, 66, 11, 3);
  ctx.fill();
  ctx.fillStyle = 'rgba(90,55,20,0.5)';
  ctx.fillRect(x + 6, GROUND_Y - 47, 54, 2);
  ctx.fillRect(x + 6, GROUND_Y - 23, 54, 2);
}

function drawHayBale(ctx, x) {
  const cx = x + 36;
  const cy = GROUND_Y - 33;
  ctx.fillStyle = PALETTE.wheat;
  circle(ctx, cx, cy, 34);
  ctx.strokeStyle = PALETTE.wheatDark;
  ctx.lineWidth = 3;
  for (const r of [26, 18, 10]) {
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0.4, Math.PI * 1.7);
    ctx.stroke();
  }
  ctx.strokeStyle = '#a5711f';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(cx - 34, cy);
  ctx.lineTo(cx + 34, cy);
  ctx.stroke();
}

function drawOven(ctx, x, t) {
  const w = 84;
  const h = 108;
  const top = GROUND_Y - h;
  // Body and domed top.
  ctx.fillStyle = PALETTE.ovenBody;
  roundedRect(ctx, x, top + 14, w, h - 14, 8);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(x + w / 2, top + 16, w / 2, 18, 0, Math.PI, Math.PI * 2);
  ctx.fill();
  // Chimney with drifting smoke puffs.
  ctx.fillStyle = '#2c2c31';
  ctx.fillRect(x + w - 26, top - 22, 13, 26);
  ctx.fillStyle = 'rgba(240,240,240,0.75)';
  for (let i = 0; i < 3; i++) {
    const p = (t * 0.45 + i / 3) % 1;
    circle(ctx, x + w - 19 + Math.sin(p * 5 + i) * 6 + p * 14, top - 30 - p * 44, 6 + p * 10);
  }
  // Glowing door window with a flicker.
  const flicker = 0.82 + Math.sin(t * 11 + x) * 0.18;
  ctx.fillStyle = PALETTE.ovenGlow;
  ctx.globalAlpha = flicker;
  roundedRect(ctx, x + 16, top + 44, w - 32, 40, 6);
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#ffd23d';
  roundedRect(ctx, x + 26, top + 56, w - 52, 16, 4);
  ctx.fill();
  // Door frame, handle and little feet.
  ctx.strokeStyle = '#232328';
  ctx.lineWidth = 4;
  roundedRect(ctx, x + 16, top + 44, w - 32, 40, 6);
  ctx.stroke();
  ctx.fillStyle = '#232328';
  ctx.fillRect(x + 8, GROUND_Y - 6, 12, 6);
  ctx.fillRect(x + w - 20, GROUND_Y - 6, 12, 6);
  // A warning stripe so it reads as danger at a glance.
  ctx.fillStyle = '#e9c46a';
  ctx.fillRect(x + 6, top + 30, w - 12, 6);
}

function drawCleaver(ctx, x, y, spin) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(Math.sin(spin) * 0.35);
  // Blade: a broad steel rectangle with a bright edge.
  ctx.fillStyle = PALETTE.cleaverBlade;
  roundedRect(ctx, -24, -17, 42, 34, 5);
  ctx.fill();
  ctx.fillStyle = PALETTE.cleaverEdge;
  ctx.fillRect(-24, 11, 42, 6);
  circle(ctx, -15, -8, 3.2);
  ctx.fillStyle = PALETTE.ovenBody;
  circle(ctx, -15, -8, 3.2);
  // Handle.
  ctx.fillStyle = PALETTE.cleaverHandle;
  roundedRect(ctx, 16, -5, 20, 10, 4);
  ctx.fill();
  // Glint.
  ctx.strokeStyle = 'rgba(255,255,255,0.9)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(-18, -12);
  ctx.lineTo(-6, 2);
  ctx.stroke();
  ctx.restore();
}

// ---------------------------------------------------------------- pickups

function drawCorn(ctx, x, y, t) {
  const bob = Math.sin(t * 3 + x * 0.05) * 4;
  ctx.save();
  ctx.translate(x, y + bob);
  ctx.fillStyle = PALETTE.cornHusk;
  ctx.beginPath();
  ctx.moveTo(-8, 16);
  ctx.quadraticCurveTo(-18, 2, -12, -10);
  ctx.quadraticCurveTo(-4, 4, -2, 14);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(8, 16);
  ctx.quadraticCurveTo(18, 2, 12, -10);
  ctx.quadraticCurveTo(4, 4, 2, 14);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.cornYellow;
  ellipse(ctx, 0, 0, 9.5, 17);
  ctx.fillStyle = '#e0aa12';
  for (let r = -12; r <= 12; r += 6) {
    for (let c = -6; c <= 6; c += 6) {
      circle(ctx, c + (r % 12 === 0 ? 0 : 3), r, 1.7);
    }
  }
  ctx.restore();
}

function drawPie(ctx, x, y, t) {
  const bob = Math.sin(t * 3 + x * 0.05) * 4;
  ctx.save();
  ctx.translate(x, y + bob);
  // Steam curls.
  ctx.strokeStyle = 'rgba(255,250,235,0.85)';
  ctx.lineWidth = 2.5;
  for (const sx of [-8, 4]) {
    ctx.beginPath();
    ctx.moveTo(sx, -16);
    ctx.quadraticCurveTo(sx + 5, -24, sx, -31);
    ctx.stroke();
  }
  // Tin and filling.
  ctx.fillStyle = '#9aa3ab';
  ctx.beginPath();
  ctx.moveTo(-24, 2);
  ctx.lineTo(24, 2);
  ctx.lineTo(18, 13);
  ctx.lineTo(-18, 13);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.pieFilling;
  ellipse(ctx, 0, 1, 23, 8);
  // Lattice crust.
  ctx.strokeStyle = PALETTE.pieCrust;
  ctx.lineWidth = 4;
  for (const off of [-12, 0, 12]) {
    ctx.beginPath();
    ctx.moveTo(off - 6, -5);
    ctx.lineTo(off + 6, 6);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(off + 6, -5);
    ctx.lineTo(off - 6, 6);
    ctx.stroke();
  }
  ctx.restore();
}

// ---------------------------------------------------------------- background

// The whole parallax farm. scroll is the world distance in pixels; layers
// move at fractions of it. t is seconds, for the windmill and clouds.
function drawBackground(ctx, scroll, t) {
  // Sky.
  const sky = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
  sky.addColorStop(0, PALETTE.skyTop);
  sky.addColorStop(1, PALETTE.skyBottom);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW_W, GROUND_Y);

  // Sun, low and warm, with a soft halo.
  ctx.fillStyle = 'rgba(255,243,176,0.45)';
  circle(ctx, 1090, 128, 74);
  ctx.fillStyle = PALETTE.sun;
  circle(ctx, 1090, 128, 50);

  // Clouds drifting almost imperceptibly.
  ctx.fillStyle = 'rgba(255,248,225,0.9)';
  for (let i = 0; i < 4; i++) {
    const cx = ((i * 430 + 130 - scroll * 0.05 - t * 4) % (VIEW_W + 240) + VIEW_W + 240) % (VIEW_W + 240) - 120;
    const cy = 74 + (i % 3) * 52;
    ellipse(ctx, cx, cy, 52, 17);
    ellipse(ctx, cx + 30, cy + 5, 38, 13);
    ellipse(ctx, cx - 34, cy + 6, 34, 12);
  }

  // Far hills.
  ctx.fillStyle = PALETTE.hillFar;
  ctx.beginPath();
  ctx.moveTo(0, GROUND_Y);
  for (let x = 0; x <= VIEW_W; x += 40) {
    const off = x + scroll * 0.12;
    ctx.lineTo(x, 470 - Math.sin(off * 0.004) * 46 - Math.sin(off * 0.0013) * 30);
  }
  ctx.lineTo(VIEW_W, GROUND_Y);
  ctx.closePath();
  ctx.fill();

  drawFarmLayer(ctx, scroll);
  drawWheatLayer(ctx, scroll);

  // Ground: a grass lip and the dirt track with scrolling pebbles.
  ctx.fillStyle = PALETTE.grass;
  ctx.fillRect(0, GROUND_Y, VIEW_W, 12);
  ctx.fillStyle = PALETTE.dirt;
  ctx.fillRect(0, GROUND_Y + 12, VIEW_W, VIEW_H - GROUND_Y - 12);
  ctx.fillStyle = PALETTE.dirtDark;
  const spacing = 90;
  const off = scroll % spacing;
  for (let x = -off; x < VIEW_W; x += spacing) {
    ellipse(ctx, x + 30, GROUND_Y + 52, 15, 4.5);
    ellipse(ctx, x + 66, GROUND_Y + 96, 10, 3.5);
  }
}

// Barn, silo, windmill and autumn trees, repeating every 1700 px at 0.35x.
function drawFarmLayer(ctx, scroll) {
  const span = 1700;
  const base = -(scroll * 0.35 % span);
  for (let x = base - span; x < VIEW_W + span; x += span) {
    // Red barn with a white-crossed door.
    const bx = x + 180;
    const by = GROUND_Y - 118;
    ctx.fillStyle = PALETTE.barnRed;
    ctx.fillRect(bx, by, 190, 118);
    ctx.fillStyle = PALETTE.barnRoof;
    ctx.beginPath();
    ctx.moveTo(bx - 14, by);
    ctx.lineTo(bx + 95, by - 62);
    ctx.lineTo(bx + 204, by);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#7c1f18';
    ctx.fillRect(bx + 66, by + 52, 58, 66);
    ctx.strokeStyle = '#f5e9d0';
    ctx.lineWidth = 4;
    ctx.strokeRect(bx + 66, by + 52, 58, 66);
    ctx.beginPath();
    ctx.moveTo(bx + 66, by + 52);
    ctx.lineTo(bx + 124, by + 118);
    ctx.moveTo(bx + 124, by + 52);
    ctx.lineTo(bx + 66, by + 118);
    ctx.stroke();
    ctx.fillStyle = '#f5e9d0';
    ctx.fillRect(bx + 78, by + 14, 34, 26);

    // Silo.
    ctx.fillStyle = '#b9c0c7';
    ctx.fillRect(x + 420, GROUND_Y - 168, 52, 168);
    ctx.beginPath();
    ctx.ellipse(x + 446, GROUND_Y - 168, 26, 13, 0, Math.PI, Math.PI * 2);
    ctx.fill();

    // Windmill with slowly turning blades.
    const wx = x + 640;
    ctx.strokeStyle = '#6e4520';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(wx - 26, GROUND_Y);
    ctx.lineTo(wx, GROUND_Y - 190);
    ctx.lineTo(wx + 26, GROUND_Y);
    ctx.stroke();
    ctx.save();
    ctx.translate(wx, GROUND_Y - 196);
    ctx.rotate(scroll * 0.002 + 0.6);
    ctx.fillStyle = '#e8ddc4';
    for (let i = 0; i < 4; i++) {
      ctx.rotate(Math.PI / 2);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(9, -14);
      ctx.lineTo(4, -52);
      ctx.lineTo(-7, -50);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
    ctx.fillStyle = '#6e4520';
    circle(ctx, wx, GROUND_Y - 196, 6);

    // Autumn trees.
    for (const tx of [x + 880, x + 1230]) {
      ctx.fillStyle = '#6e4520';
      ctx.fillRect(tx - 7, GROUND_Y - 74, 14, 74);
      ctx.fillStyle = '#d2691e';
      circle(ctx, tx, GROUND_Y - 108, 42);
      ctx.fillStyle = '#e07b26';
      circle(ctx, tx - 26, GROUND_Y - 88, 28);
      circle(ctx, tx + 28, GROUND_Y - 90, 30);
    }

    // Pumpkins resting in the field.
    for (const px of [x + 1020, x + 1480]) {
      ctx.fillStyle = '#e07b26';
      ellipse(ctx, px, GROUND_Y - 13, 24, 15);
      ctx.strokeStyle = '#b85c14';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(px - 10, GROUND_Y - 26);
      ctx.lineTo(px - 10, GROUND_Y - 2);
      ctx.moveTo(px + 10, GROUND_Y - 26);
      ctx.lineTo(px + 10, GROUND_Y - 2);
      ctx.stroke();
      ctx.fillStyle = '#5d8a3c';
      ctx.fillRect(px - 3, GROUND_Y - 31, 6, 7);
    }
  }
}

// The wheat band between the farm and the track, scrolling at 0.6x.
function drawWheatLayer(ctx, scroll) {
  ctx.fillStyle = '#dcb84e';
  ctx.fillRect(0, GROUND_Y - 46, VIEW_W, 46);
  ctx.strokeStyle = PALETTE.wheatDark;
  ctx.lineWidth = 2.5;
  const spacing = 34;
  const off = (scroll * 0.6) % spacing;
  for (let x = -off; x < VIEW_W; x += spacing) {
    const sway = Math.sin(x * 0.11) * 3;
    ctx.beginPath();
    ctx.moveTo(x, GROUND_Y);
    ctx.lineTo(x + sway, GROUND_Y - 34);
    ctx.stroke();
    ctx.fillStyle = PALETTE.wheat;
    ellipse(ctx, x + sway, GROUND_Y - 37, 4.5, 8);
  }
}

// A feather used for the lives display: a small plume in body browns.
function drawFeatherLife(ctx, x, y, filled) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(0.5);
  ctx.fillStyle = filled ? PALETTE.featherB : 'rgba(120,120,120,0.45)';
  ellipse(ctx, 0, 0, 8, 17);
  ctx.fillStyle = filled ? PALETTE.featherC : 'rgba(160,160,160,0.45)';
  ellipse(ctx, -2, -3, 4.5, 11);
  ctx.strokeStyle = filled ? PALETTE.turkeyDark : 'rgba(90,90,90,0.5)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(3, 16);
  ctx.lineTo(-2, -15);
  ctx.stroke();
  ctx.restore();
}
