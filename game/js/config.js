// Turkey Run — config.js
// Every tuning constant and the autumn palette live here, so the rest of the
// game can stay about behaviour and drawing.

// Logical canvas size. The canvas is always rendered at this size and CSS
// scales it to the page, so screenshots and gameplay agree pixel for pixel.
const VIEW_W = 1280;
const VIEW_H = 800;

// The dirt track the turkey runs on: its top edge, in canvas pixels.
const GROUND_Y = 668;

// Where the turkey sits on screen; the world scrolls past it.
const TURKEY_X = 300;

// Physics, in pixels and seconds.
const GRAVITY = 2500;          // downward pull while airborne
const JUMP_VELOCITY = -975;    // initial upward speed of a jump
const SLIDE_SECONDS = 0.48;    // how long one slide lasts

// Run tuning.
const START_SPEED = 335;       // scroll speed at the first step, px/s
const TOP_SPEED = 660;         // scroll speed cap, px/s
const SPEED_GAIN = 3.1;        // extra px/s for every metre run
const ESCAPE_DISTANCE = 1500;  // metres to the woods: run this far and you are free
const START_LIVES = 3;

// The farmer runs behind the turkey. FARMER_MAX_GAP is his comfortable
// distance; stumbles let him close in, clean running opens the gap again.
// When the gap closes to FARMER_CATCH_GAP he grabs a feather.
const FARMER_MAX_GAP = 265;
const FARMER_START_GAP = 215;
const FARMER_CATCH_GAP = 34;
const FARMER_RECOVER = 7.5;    // px of gap regained per clean second
const FARMER_GAIN_ON_STUMBLE = 105;
const STUMBLE_SECONDS = 0.85;  // slow-down after clipping an obstacle
const INVULNERABLE_SECONDS = 1.25;

// Scoring.
const SCORE_PER_METRE = 1;
const CORN_SCORE = 50;
const PIE_SCORE = 150;

// The warm autumn palette, shared by every sprite.
const PALETTE = {
  skyTop: '#f9d976',
  skyBottom: '#f39f5a',
  sun: '#fff3b0',
  hillFar: '#d98e4a',
  hillNear: '#b8641f',
  barnRed: '#a52a21',
  barnRoof: '#6e3b1e',
  wheat: '#e9b949',
  wheatDark: '#c98f2a',
  dirt: '#8a5a2b',
  dirtDark: '#6f4520',
  grass: '#7a9a3d',
  turkeyBody: '#7c4a21',
  turkeyBelly: '#a9743c',
  turkeyDark: '#5b3413',
  featherA: '#8a5a2b',
  featherB: '#c97b2d',
  featherC: '#e0a458',
  wattle: '#d42a1e',
  beak: '#f39c12',
  farmerSkin: '#f0b27a',
  farmerShirt: '#b03a2e',
  farmerOveralls: '#2e5f8a',
  farmerHat: '#e9c46a',
  ovenBody: '#3d3d44',
  ovenGlow: '#ff7b24',
  cleaverBlade: '#cfd6dd',
  cleaverEdge: '#f4f8fb',
  cleaverHandle: '#7c4a21',
  cornYellow: '#ffd83d',
  cornHusk: '#5d8a3c',
  pieCrust: '#d98e4a',
  pieFilling: '#e07b26',
  ink: '#3a220d',
  cream: '#fff6e3',
  panelBrown: '#5b3413',
};
